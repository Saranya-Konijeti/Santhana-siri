import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, Role, SectionStatus, Sex } from '@prisma/client';
import {
  caseSheetHistorySaveSchema,
  femaleHistorySchema,
  lifestyleHistorySchema,
  maleHistorySchema,
  presentingComplaintHistorySchema,
  sexualHistoryDataSchema,
} from '@santhana/validation';
import type { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import type { AuthPrincipal } from '../auth/auth.types';
import { RecordAccessService } from '../auth/record-access.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  decryptSensitiveJson,
  encryptSensitiveJson,
} from '../common/field-encryption';

type HistorySaveInput = z.infer<typeof caseSheetHistorySaveSchema>;
type HistorySection = HistorySaveInput['section'];

const historySections: HistorySection[] = [
  'presentingComplaint',
  'femaleHistory',
  'maleHistory',
  'sexualHistory',
  'lifestyleHistory',
];
const sexualHistoryConsentPolicyVersion = '2026-01';

function dateOnly(value: Date | null | undefined): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function jsonSnapshot(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

@Injectable()
export class CaseSheetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recordAccess: RecordAccessService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  private async requireHistoryAccess(
    principal: AuthPrincipal,
    coupleId: string,
  ): Promise<void> {
    if (principal.role !== Role.COUNSELLOR && principal.role !== Role.DOCTOR) {
      throw new ForbiddenException();
    }
    await this.recordAccess.requireCoupleAccess(principal, coupleId);
  }

  private encryptionKey(): string {
    const key = this.config.get<string>('CASE_SHEET_ENCRYPTION_KEY');
    if (!key) {
      throw new ServiceUnavailableException(
        'Sensitive history encryption is not configured',
      );
    }
    return key;
  }

  /** Reads the history draft and records an ID-only clinical access audit event. */
  async getHistory(principal: AuthPrincipal, coupleId: string) {
    await this.requireHistoryAccess(principal, coupleId);

    const [
      registration,
      female,
      obstetricHistory,
      male,
      sexual,
      lifestyleRows,
      versions,
    ] = await Promise.all([
      this.prisma.coupleRegistration.findUnique({ where: { coupleId } }),
      this.prisma.femaleMedicalHistory.findUnique({ where: { coupleId } }),
      this.prisma.obstetricHistory.findMany({
        where: { coupleId },
        orderBy: { position: 'asc' },
      }),
      this.prisma.maleMedicalHistory.findUnique({ where: { coupleId } }),
      this.prisma.sexualHistory.findUnique({
        where: { coupleId },
        select: {
          consentRecorded: true,
          encryptedPayload: true,
          encryptedAtRest: true,
          status: true,
        },
      }),
      this.prisma.lifestyleHistory.findMany({ where: { coupleId } }),
      this.prisma.caseSheetVersion.findMany({
        where: { coupleId, section: { in: historySections } },
        orderBy: [{ changedAt: 'desc' }, { versionNumber: 'desc' }],
        select: {
          id: true,
          section: true,
          versionNumber: true,
          changedByUserId: true,
          changedAt: true,
          changeSummary: true,
          signedLocked: true,
        },
      }),
    ]);

    const authorIds = [
      ...new Set(versions.map((version) => version.changedByUserId)),
    ];
    const authors = authorIds.length
      ? await this.prisma.user.findMany({
          where: {
            id: { in: authorIds },
            role: { in: [Role.DOCTOR, Role.COUNSELLOR] },
          },
          select: {
            id: true,
            role: true,
            username: true,
            person: { select: { name: true } },
          },
        })
      : [];
    const authorsById = new Map(
      authors.map((author) => [
        author.id,
        {
          displayName: author.person?.name?.trim() || author.username,
          role: author.role,
        },
      ]),
    );

    if (sexual?.encryptedPayload && !sexual.encryptedAtRest) {
      throw new Error('Sensitive history encryption metadata is inconsistent');
    }
    const encryptedSexualPayload = sexual?.encryptedPayload;
    const sexualData =
      encryptedSexualPayload && sexual.encryptedAtRest
        ? sexualHistoryDataSchema.parse(
            decryptSensitiveJson(encryptedSexualPayload, this.encryptionKey()),
          )
        : sexualHistoryDataSchema.parse({});
    const femaleLifestyle = lifestyleRows.find(
      (row) => row.partnerSex === Sex.FEMALE,
    );
    const maleLifestyle = lifestyleRows.find(
      (row) => row.partnerSex === Sex.MALE,
    );
    const sectionVersions: Record<HistorySection, number> = {
      presentingComplaint: 0,
      femaleHistory: 0,
      maleHistory: 0,
      sexualHistory: 0,
      lifestyleHistory: 0,
    };
    for (const version of versions) {
      if (historySections.includes(version.section as HistorySection)) {
        const section = version.section as HistorySection;
        sectionVersions[section] = Math.max(
          sectionVersions[section],
          version.versionNumber,
        );
      }
    }

    await this.audit.append({
      actorUserId: principal.sub,
      coupleId,
      action: 'VIEW_CASE_SHEET_HISTORY',
      entityType: 'CASE_SHEET',
      entityId: coupleId,
    });

    return {
      coupleId,
      presentingComplaint: presentingComplaintHistorySchema.parse(
        registration ?? {},
      ),
      femaleHistory: femaleHistorySchema.parse({
        ...female,
        lastMenstrualPeriod: dateOnly(female?.lastMenstrualPeriod),
        obstetricHistory: obstetricHistory.map((record) => ({
          year: record.year,
          outcome: record.outcome,
          modeOfDelivery: record.modeOfDelivery,
          additionalDetails: record.additionalDetails,
        })),
      }),
      maleHistory: maleHistorySchema.parse(male ?? {}),
      sexualHistory: sexualData,
      lifestyleHistory: lifestyleHistorySchema.parse({
        female: femaleLifestyle ?? {},
        male: maleLifestyle ?? {},
      }),
      statuses: {
        presentingComplaint:
          registration?.historyStatus ?? SectionStatus.NOT_STARTED,
        femaleHistory: female?.status ?? SectionStatus.NOT_STARTED,
        maleHistory: male?.status ?? SectionStatus.NOT_STARTED,
        sexualHistory: sexual?.status ?? SectionStatus.NOT_STARTED,
        lifestyleHistory:
          femaleLifestyle?.status === SectionStatus.COMPLETE &&
          maleLifestyle?.status === SectionStatus.COMPLETE
            ? SectionStatus.COMPLETE
            : femaleLifestyle?.status === SectionStatus.IN_PROGRESS ||
                maleLifestyle?.status === SectionStatus.IN_PROGRESS
              ? SectionStatus.IN_PROGRESS
              : SectionStatus.NOT_STARTED,
      },
      sectionVersions,
      versions: versions.map((version) => ({
        ...version,
        changedBy: authorsById.get(version.changedByUserId) ?? null,
      })),
    };
  }

  /** Saves one draft section using optimistic concurrency and an encrypted sexual-history snapshot. */
  async saveHistory(
    principal: AuthPrincipal,
    coupleId: string,
    input: HistorySaveInput,
  ) {
    if (principal.role === Role.DOCTOR) {
      throw new ForbiddenException('Only counsellors can save history.');
    }
    await this.requireHistoryAccess(principal, coupleId);
    if (principal.role !== Role.COUNSELLOR) {
      throw new ForbiddenException(
        'Doctors may review history but cannot change counsellor entries.',
      );
    }
    const parsed = caseSheetHistorySaveSchema.parse(input);
    const encryptedPayload =
      parsed.section === 'sexualHistory'
        ? encryptSensitiveJson(parsed.data, this.encryptionKey())
        : null;

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const latest = await tx.caseSheetVersion.findFirst({
            where: { coupleId, section: parsed.section },
            orderBy: { versionNumber: 'desc' },
            select: { versionNumber: true, signedLocked: true },
          });
          const currentVersion = latest?.versionNumber ?? 0;
          if (latest?.signedLocked) {
            throw new ConflictException('This case-sheet version is locked.');
          }
          if (parsed.expectedVersion !== currentVersion) {
            throw new ConflictException({
              message: 'This draft changed elsewhere. Reload before saving.',
              expectedVersion: parsed.expectedVersion,
              currentVersion,
            });
          }

          if (parsed.section === 'presentingComplaint') {
            await tx.coupleRegistration.update({
              where: { coupleId },
              data: {
                ...parsed.data,
                timedAroundFertileWindow: parsed.data.timedAroundFertileWindow,
                historyStatus: SectionStatus.IN_PROGRESS,
              },
            });
          } else if (parsed.section === 'femaleHistory') {
            const { obstetricHistory, ...femaleData } = parsed.data;
            await tx.femaleMedicalHistory.upsert({
              where: { coupleId },
              create: {
                coupleId,
                ...femaleData,
                lastMenstrualPeriod: femaleData.lastMenstrualPeriod
                  ? new Date(`${femaleData.lastMenstrualPeriod}T00:00:00.000Z`)
                  : null,
                status: SectionStatus.IN_PROGRESS,
                version: currentVersion + 1,
              },
              update: {
                ...femaleData,
                lastMenstrualPeriod: femaleData.lastMenstrualPeriod
                  ? new Date(`${femaleData.lastMenstrualPeriod}T00:00:00.000Z`)
                  : null,
                status: SectionStatus.IN_PROGRESS,
                version: currentVersion + 1,
              },
            });
            await tx.obstetricHistory.deleteMany({ where: { coupleId } });
            if (obstetricHistory.length > 0) {
              await tx.obstetricHistory.createMany({
                data: obstetricHistory.map((record, index) => ({
                  coupleId,
                  recordLabel: `G${index + 1}`,
                  position: index,
                  year: record.year,
                  outcome: record.outcome,
                  modeOfDelivery: record.modeOfDelivery,
                  additionalDetails: record.additionalDetails,
                })),
              });
            }
          } else if (parsed.section === 'maleHistory') {
            await tx.maleMedicalHistory.upsert({
              where: { coupleId },
              create: {
                coupleId,
                ...parsed.data,
                status: SectionStatus.IN_PROGRESS,
                version: currentVersion + 1,
              },
              update: {
                ...parsed.data,
                status: SectionStatus.IN_PROGRESS,
                version: currentVersion + 1,
              },
            });
          } else if (parsed.section === 'sexualHistory') {
            const partners = await tx.partnerProfile.findMany({
              where: { coupleId },
              select: { personId: true },
            });
            if (partners.length !== 2) {
              throw new BadRequestException(
                'Both partner records are required before saving sexual history.',
              );
            }
            const existingConsents = await tx.consentRecord.findMany({
              where: {
                coupleId,
                purpose: 'SEXUAL_HISTORY_COLLECTION',
                withdrawnAt: null,
              },
              select: { personId: true },
            });
            const consentedPersonIds = new Set(
              existingConsents.map((consent) => consent.personId),
            );
            const missingConsentRecords = partners.filter(
              (partner) => !consentedPersonIds.has(partner.personId),
            );
            if (missingConsentRecords.length > 0) {
              await tx.consentRecord.createMany({
                data: missingConsentRecords.map((partner) => ({
                  coupleId,
                  personId: partner.personId,
                  purpose: 'SEXUAL_HISTORY_COLLECTION',
                  policyVersion: sexualHistoryConsentPolicyVersion,
                  language: parsed.data.consentLanguage,
                  givenByUserId: principal.sub,
                })),
              });
            }
            await tx.sexualHistory.upsert({
              where: { coupleId },
              create: {
                coupleId,
                consentRecorded: true,
                encryptedPayload: encryptedPayload as Prisma.InputJsonValue,
                encryptedAtRest: true,
                status: SectionStatus.IN_PROGRESS,
              },
              update: {
                consentRecorded: true,
                encryptedPayload: encryptedPayload as Prisma.InputJsonValue,
                encryptedAtRest: true,
                status: SectionStatus.IN_PROGRESS,
              },
            });
          } else {
            await Promise.all([
              tx.lifestyleHistory.upsert({
                where: {
                  coupleId_partnerSex: { coupleId, partnerSex: Sex.FEMALE },
                },
                create: {
                  coupleId,
                  partnerSex: Sex.FEMALE,
                  ...parsed.data.female,
                  status: SectionStatus.IN_PROGRESS,
                },
                update: {
                  ...parsed.data.female,
                  status: SectionStatus.IN_PROGRESS,
                },
              }),
              tx.lifestyleHistory.upsert({
                where: {
                  coupleId_partnerSex: { coupleId, partnerSex: Sex.MALE },
                },
                create: {
                  coupleId,
                  partnerSex: Sex.MALE,
                  ...parsed.data.male,
                  status: SectionStatus.IN_PROGRESS,
                },
                update: {
                  ...parsed.data.male,
                  status: SectionStatus.IN_PROGRESS,
                },
              }),
            ]);
          }

          const versionSnapshot = encryptedPayload ?? jsonSnapshot(parsed.data);
          const version = await tx.caseSheetVersion.create({
            data: {
              coupleId,
              section: parsed.section,
              versionNumber: currentVersion + 1,
              snapshot: versionSnapshot,
              changedByUserId: principal.sub,
              changeSummary: 'Draft autosaved',
            },
            select: {
              id: true,
              section: true,
              versionNumber: true,
              changedByUserId: true,
              changedAt: true,
              changeSummary: true,
              signedLocked: true,
            },
          });
          await tx.auditLog.create({
            data: {
              actorUserId: principal.sub,
              coupleId,
              action: 'SAVE_CASE_SHEET_DRAFT',
              entityType: 'CASE_SHEET',
              entityId: coupleId,
            },
          });
          return {
            section: parsed.section,
            id: version.id,
            versionNumber: version.versionNumber,
            status: SectionStatus.IN_PROGRESS,
            savedAt: version.changedAt,
            changedByUserId: version.changedByUserId,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'This draft changed elsewhere. Reload before saving.',
        );
      }
      throw error;
    }
  }

  /** Marks the counsellor-entered history complete after all five sections are saved. */
  async completeHistory(principal: AuthPrincipal, coupleId: string) {
    if (principal.role !== Role.COUNSELLOR) {
      throw new ForbiddenException('Only counsellors can complete history.');
    }
    await this.requireHistoryAccess(principal, coupleId);
    return this.prisma.$transaction(async (tx) => {
      const [
        registration,
        female,
        male,
        sexual,
        lifestyle,
        savedSections,
        completionVersion,
      ] = await Promise.all([
        tx.coupleRegistration.findUnique({
          where: { coupleId },
          select: { id: true },
        }),
        tx.femaleMedicalHistory.findUnique({
          where: { coupleId },
          select: { coupleId: true },
        }),
        tx.maleMedicalHistory.findUnique({
          where: { coupleId },
          select: { coupleId: true },
        }),
        tx.sexualHistory.findUnique({
          where: { coupleId },
          select: { consentRecorded: true },
        }),
        tx.lifestyleHistory.findMany({
          where: { coupleId },
          select: { partnerSex: true },
        }),
        tx.caseSheetVersion.findMany({
          where: { coupleId, section: { in: historySections } },
          distinct: ['section'],
          select: { section: true },
        }),
        tx.caseSheetVersion.count({
          where: { coupleId, section: 'historyCompletion' },
        }),
      ]);
      const completeSections = new Set(savedSections.map((row) => row.section));
      if (
        !registration ||
        !female ||
        !male ||
        !sexual?.consentRecorded ||
        !lifestyle.some((row) => row.partnerSex === Sex.FEMALE) ||
        !lifestyle.some((row) => row.partnerSex === Sex.MALE) ||
        historySections.some((section) => !completeSections.has(section))
      ) {
        throw new BadRequestException(
          'Save all history sections and record both partners’ consent before completing history.',
        );
      }
      await Promise.all([
        tx.coupleRegistration.update({
          where: { coupleId },
          data: { historyStatus: SectionStatus.COMPLETE },
        }),
        tx.femaleMedicalHistory.update({
          where: { coupleId },
          data: { status: SectionStatus.COMPLETE },
        }),
        tx.maleMedicalHistory.update({
          where: { coupleId },
          data: { status: SectionStatus.COMPLETE },
        }),
        tx.sexualHistory.update({
          where: { coupleId },
          data: { status: SectionStatus.COMPLETE },
        }),
        tx.lifestyleHistory.updateMany({
          where: { coupleId },
          data: { status: SectionStatus.COMPLETE },
        }),
        tx.caseSheetVersion.create({
          data: {
            coupleId,
            section: 'historyCompletion',
            versionNumber: completionVersion + 1,
            snapshot: { status: SectionStatus.COMPLETE },
            changedByUserId: principal.sub,
            changeSummary: 'History completed',
          },
        }),
        tx.auditLog.create({
          data: {
            actorUserId: principal.sub,
            coupleId,
            action: 'COMPLETE_CASE_SHEET_HISTORY',
            entityType: 'CASE_SHEET',
            entityId: coupleId,
          },
        }),
      ]);
      return { coupleId, status: SectionStatus.COMPLETE };
    });
  }
}
