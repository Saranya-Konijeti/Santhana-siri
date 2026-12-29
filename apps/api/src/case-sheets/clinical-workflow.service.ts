import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InvestigationStatus,
  Prisma,
  Role,
  SectionStatus,
  Sex,
} from '@prisma/client';
import {
  caseSheetClinicalSaveSchema,
  doctorReviewSchema,
  investigationReviewSchema,
} from '@santhana/validation';
import type {
  CaseSummaryDraft,
  CaseSheetClinicalSection,
  ClinicalExaminationPartner,
  InvestigationRecord,
  ManagementPlanItem,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { RecordAccessService } from '../auth/record-access.service';
import { PrismaService } from '../prisma/prisma.service';

const clinicalSections: CaseSheetClinicalSection[] = [
  'clinicalExamination',
  'investigations',
  'clinicalAssessmentDetails',
  'preliminaryAssessment',
  'clinicalClassification',
  'managementPlan',
  'caseSummary',
];
const doctorSections: CaseSheetClinicalSection[] = [
  'clinicalClassification',
  'managementPlan',
  'caseSummary',
];

function dateOnly(value: Date | null | undefined): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

@Injectable()
export class ClinicalWorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recordAccess: RecordAccessService,
  ) {}

  private async requireClinicalAccess(
    principal: AuthPrincipal,
    coupleId: string,
  ): Promise<void> {
    if (principal.role !== Role.COUNSELLOR && principal.role !== Role.DOCTOR) {
      throw new ForbiddenException();
    }
    await this.recordAccess.requireCoupleAccess(principal, coupleId);
  }

  private requireDoctor(principal: AuthPrincipal): void {
    if (principal.role !== Role.DOCTOR) throw new ForbiddenException();
  }

  private async saveVersion(
    tx: Prisma.TransactionClient,
    coupleId: string,
    section: string,
    versionNumber: number,
    value: unknown,
    principal: AuthPrincipal,
    options: { signedLocked?: boolean; changeSummary?: string } = {},
  ) {
    return tx.caseSheetVersion.create({
      data: {
        coupleId,
        section,
        versionNumber,
        snapshot: asJson(value),
        changedByUserId: principal.sub,
        changeSummary: options.changeSummary ?? 'Clinical draft saved',
        signedLocked: options.signedLocked ?? false,
      },
      select: {
        id: true,
        section: true,
        versionNumber: true,
        changedByUserId: true,
        changedAt: true,
        changeSummary: true,
        signedLocked: true,
        snapshot: true,
      },
    });
  }

  private async audit(
    tx: Prisma.TransactionClient,
    principal: AuthPrincipal,
    coupleId: string,
    action: string,
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId,
        action,
        entityType: 'CASE_SHEET',
        entityId: coupleId,
      },
    });
  }

  /** Loads examinations, investigations, clinical decisions and version snapshots for authorized staff. */
  async getClinical(principal: AuthPrincipal, coupleId: string) {
    await this.requireClinicalAccess(principal, coupleId);
    const [
      examinations,
      investigations,
      assessmentDetails,
      preliminaryAssessment,
      classification,
      managementPlan,
      caseSummary,
      versions,
    ] = await Promise.all([
      this.prisma.clinicalExamination.findMany({
        where: { coupleId },
        orderBy: { partnerSex: 'asc' },
      }),
      this.prisma.investigation.findMany({
        where: { coupleId, archivedAt: null },
        include: {
          result: true,
          catalogue: {
            select: { staffNoteEnglish: true, staffNoteTelugu: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.clinicalAssessmentDetails.findUnique({ where: { coupleId } }),
      this.prisma.preliminaryAssessment.findUnique({ where: { coupleId } }),
      this.prisma.clinicalClassification.findUnique({ where: { coupleId } }),
      this.prisma.managementPlanItem.findMany({
        where: { coupleId },
        orderBy: { code: 'asc' },
      }),
      this.prisma.caseSummary.findUnique({ where: { coupleId } }),
      this.prisma.caseSheetVersion.findMany({
        where: {
          coupleId,
          section: {
            in: [...clinicalSections, 'investigationReview', 'doctorReview'],
          },
        },
        orderBy: [{ changedAt: 'desc' }, { versionNumber: 'desc' }],
        select: {
          id: true,
          section: true,
          versionNumber: true,
          changedByUserId: true,
          changedAt: true,
          changeSummary: true,
          signedLocked: true,
          snapshot: true,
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

    await this.prisma.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId,
        action: 'VIEW_CASE_SHEET_CLINICAL',
        entityType: 'CASE_SHEET',
        entityId: coupleId,
      },
    });
    const sectionVersions: Record<string, number> = {};
    for (const version of versions) {
      sectionVersions[version.section] = Math.max(
        sectionVersions[version.section] ?? 0,
        version.versionNumber,
      );
    }

    return {
      coupleId,
      examinations: examinations.map((exam) => ({
        ...exam,
        bmi:
          exam.heightCm && exam.weightKg
            ? Number((exam.weightKg / (exam.heightCm / 100) ** 2).toFixed(1))
            : null,
      })),
      investigations: investigations.map((investigation) => ({
        ...investigation,
        testDate: dateOnly(investigation.testDate),
        result: investigation.result
          ? {
              ...investigation.result,
              reviewedAt:
                investigation.result.reviewedAt?.toISOString() ?? null,
            }
          : null,
      })),
      assessmentDetails,
      preliminaryAssessment,
      classification,
      managementPlan: managementPlan.map((item) => ({
        ...item,
        followUpDate: dateOnly(item.followUpDate),
      })),
      caseSummary: caseSummary
        ? {
            ...caseSummary,
            nextFollowUpDate: dateOnly(caseSummary.nextFollowUpDate),
            signedAt: caseSummary.signedAt?.toISOString() ?? null,
          }
        : null,
      sectionVersions,
      versions: versions.map((version) => ({
        ...version,
        changedBy: authorsById.get(version.changedByUserId) ?? null,
      })),
    };
  }

  /** Saves authorized clinical sections as optimistic, append-only versions. */
  async saveClinical(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    await this.requireClinicalAccess(principal, coupleId);
    const parsed = caseSheetClinicalSaveSchema.parse(input);
    if (
      principal.role === Role.COUNSELLOR &&
      doctorSections.includes(parsed.section)
    ) {
      throw new ForbiddenException('This clinical decision is doctor-only.');
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const latest = await tx.caseSheetVersion.findFirst({
            where: { coupleId, section: parsed.section },
            orderBy: { versionNumber: 'desc' },
            select: { versionNumber: true, signedLocked: true },
          });
          const currentVersion = latest?.versionNumber ?? 0;
          const summaryAddendum =
            parsed.section === 'caseSummary' && latest?.signedLocked === true;
          if (latest?.signedLocked && !summaryAddendum) {
            throw new ConflictException(
              'This clinical version is signed and locked. Save a new addendum instead.',
            );
          }
          if (currentVersion !== parsed.expectedVersion) {
            throw new ConflictException({
              message:
                'This clinical section changed elsewhere. Reload before saving.',
              expectedVersion: parsed.expectedVersion,
              currentVersion,
            });
          }

          if (parsed.section === 'clinicalExamination') {
            await this.saveExaminations(
              tx,
              coupleId,
              parsed.data.partners,
              currentVersion + 1,
            );
          } else if (parsed.section === 'investigations') {
            await this.saveInvestigations(
              tx,
              principal,
              coupleId,
              parsed.data.records,
              parsed.data.removedRecordIds,
            );
          } else if (parsed.section === 'clinicalAssessmentDetails') {
            await tx.clinicalAssessmentDetails.upsert({
              where: { coupleId },
              create: {
                coupleId,
                clinicalNotes: parsed.data.clinicalNotes,
                investigationChecklist: asJson(
                  parsed.data.investigationChecklist,
                ),
              },
              update: {
                clinicalNotes: parsed.data.clinicalNotes,
                investigationChecklist: asJson(
                  parsed.data.investigationChecklist,
                ),
              },
            });
          } else if (parsed.section === 'preliminaryAssessment') {
            await tx.preliminaryAssessment.upsert({
              where: { coupleId },
              create: { coupleId, ...parsed.data },
              update: parsed.data,
            });
          } else if (parsed.section === 'clinicalClassification') {
            const profile = await tx.doctorProfile.findUnique({
              where: { userId: principal.sub },
              select: { id: true },
            });
            if (!profile) throw new ForbiddenException();
            const selectedClassifications =
              parsed.data.classifications.length > 0
                ? parsed.data.classifications
                : parsed.data.classification
                  ? [parsed.data.classification]
                  : [];
            const confirmation = {
              classification: selectedClassifications[0] ?? null,
              classifications: asJson(selectedClassifications),
              confirmedByDoctorId: profile.id,
              confirmedAt: new Date(),
            };
            await tx.clinicalClassification.upsert({
              where: { coupleId },
              create: { coupleId, ...confirmation },
              update: confirmation,
            });
          } else if (parsed.section === 'managementPlan') {
            await this.saveManagementPlan(tx, coupleId, parsed.data.items);
          } else {
            await this.saveSummaryDraft(tx, coupleId, parsed.data);
          }

          const version = await this.saveVersion(
            tx,
            coupleId,
            parsed.section,
            currentVersion + 1,
            parsed.data,
            principal,
            summaryAddendum
              ? { changeSummary: 'Summary addendum draft' }
              : parsed.section === 'investigations' &&
                  parsed.data.removedRecordIds.length > 0
                ? { changeSummary: 'Investigation sections archived' }
                : undefined,
          );
          await this.audit(tx, principal, coupleId, 'SAVE_CASE_SHEET_CLINICAL');
          return {
            section: parsed.section,
            id: version.id,
            versionNumber: version.versionNumber,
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
          'This clinical section changed elsewhere. Reload before saving.',
        );
      }
      throw error;
    }
  }

  private async saveExaminations(
    tx: Prisma.TransactionClient,
    coupleId: string,
    partners: ClinicalExaminationPartner[],
    version: number,
  ): Promise<void> {
    for (const partner of partners) {
      const { partnerSex, heightCm, weightKg, ...rest } = partner;
      const bmi =
        heightCm !== null && weightKg !== null && heightCm > 0
          ? Number((weightKg / (heightCm / 100) ** 2).toFixed(1))
          : null;
      await tx.clinicalExamination.upsert({
        where: {
          coupleId_partnerSex: {
            coupleId,
            partnerSex: partnerSex,
          },
        },
        create: {
          coupleId,
          partnerSex: partnerSex,
          ...rest,
          heightCm,
          weightKg,
          bmi,
          status: SectionStatus.IN_PROGRESS,
          version,
        },
        update: {
          ...rest,
          heightCm,
          weightKg,
          bmi,
          status: SectionStatus.IN_PROGRESS,
          version,
        },
      });
    }
  }

  private async saveInvestigations(
    tx: Prisma.TransactionClient,
    principal: AuthPrincipal,
    coupleId: string,
    records: InvestigationRecord[],
    removedRecordIds: string[],
  ): Promise<void> {
    const recordIds = new Set(
      records.flatMap((record) => (record.id ? [record.id] : [])),
    );
    if (removedRecordIds.some((id) => recordIds.has(id))) {
      throw new BadRequestException(
        'An investigation cannot be saved and removed in the same request.',
      );
    }
    for (const id of removedRecordIds) {
      const existing = await tx.investigation.findFirst({
        where: { id, coupleId, archivedAt: null },
        select: { id: true },
      });
      if (!existing) throw new NotFoundException();
      await tx.investigation.update({
        where: { id },
        data: { archivedAt: new Date() },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: principal.sub,
          coupleId,
          action: 'ARCHIVE_INVESTIGATION',
          entityType: 'INVESTIGATION',
          entityId: id,
        },
      });
    }

    for (const record of records) {
      if (record.catalogueId) {
        const catalogue = await tx.investigationCatalogue.findUnique({
          where: { id: record.catalogueId },
          select: { partnerSex: true, active: true, nameEnglish: true },
        });
        if (
          !catalogue ||
          !catalogue.active ||
          catalogue.partnerSex !== record.partnerSex
        ) {
          throw new BadRequestException(
            'Select an active catalogue item for the matching partner.',
          );
        }
        record.testName = catalogue.nameEnglish;
      }
      const { result, id, testDate, ...fields } = record;
      let persistedStatus = record.status;
      const values = {
        ...fields,
        testDate: testDate ? new Date(`${testDate}T00:00:00.000Z`) : null,
      };
      let investigationId = id;
      if (id) {
        const existing = await tx.investigation.findFirst({
          where: { id, coupleId, archivedAt: null },
          select: { id: true, status: true },
        });
        if (!existing) throw new NotFoundException();
        if (principal.role === Role.COUNSELLOR) {
          if (
            record.status === InvestigationStatus.REVIEWED &&
            existing.status !== InvestigationStatus.REVIEWED
          ) {
            throw new ForbiddenException(
              'Only a doctor can review an investigation.',
            );
          }
          if (existing.status === InvestigationStatus.REVIEWED) {
            persistedStatus = InvestigationStatus.REVIEWED;
          }
        }
        await tx.investigation.update({
          where: { id },
          data: { ...values, status: persistedStatus },
        });
      } else {
        if (
          principal.role === Role.COUNSELLOR &&
          record.status === InvestigationStatus.REVIEWED
        ) {
          throw new ForbiddenException(
            'Only a doctor can review an investigation.',
          );
        }
        investigationId = (
          await tx.investigation.create({
            data: { coupleId, ...values, status: persistedStatus },
            select: { id: true },
          })
        ).id;
      }
      if (!investigationId) throw new BadRequestException();
      await tx.investigationResult.upsert({
        where: { investigationId },
        create: { investigationId, ...result },
        update: result,
      });
    }
  }

  private async saveManagementPlan(
    tx: Prisma.TransactionClient,
    coupleId: string,
    items: ManagementPlanItem[],
  ): Promise<void> {
    for (const item of items) {
      const { followUpDate, ...values } = item;
      const date = followUpDate
        ? new Date(`${followUpDate}T00:00:00.000Z`)
        : null;
      await tx.managementPlanItem.upsert({
        where: { coupleId_code: { coupleId, code: item.code } },
        create: { coupleId, ...values, followUpDate: date },
        update: { ...values, followUpDate: date },
      });
    }
  }

  private async saveSummaryDraft(
    tx: Prisma.TransactionClient,
    coupleId: string,
    data: CaseSummaryDraft,
  ): Promise<void> {
    const { nextFollowUpDate, ...fields } = data;
    const date = nextFollowUpDate
      ? new Date(`${nextFollowUpDate}T00:00:00.000Z`)
      : null;
    const existing = await tx.caseSummary.findUnique({
      where: { coupleId },
      select: {
        signedByUserId: true,
        signedAt: true,
        medicalOfficerName: true,
      },
    });
    await tx.caseSummary.upsert({
      where: { coupleId },
      create: { coupleId, ...fields, nextFollowUpDate: date },
      update: {
        ...fields,
        nextFollowUpDate: date,
        ...(existing?.signedAt
          ? {
              medicalOfficerName: existing.medicalOfficerName,
              signedByUserId: existing.signedByUserId,
              signedAt: existing.signedAt,
            }
          : {}),
      },
    });
  }

  /** Returns catalogue entries only after validating the caller's couple scope. */
  async getCatalogue(
    principal: AuthPrincipal,
    coupleId: string,
    partnerSex?: string,
  ) {
    await this.requireClinicalAccess(principal, coupleId);
    if (partnerSex && partnerSex !== Sex.FEMALE && partnerSex !== Sex.MALE) {
      throw new BadRequestException('Partner sex filter is invalid.');
    }
    return this.prisma.investigationCatalogue.findMany({
      where: {
        active: true,
        ...(partnerSex ? { partnerSex: partnerSex as Sex } : {}),
      },
      orderBy: [{ partnerSex: 'asc' }, { nameEnglish: 'asc' }],
      select: {
        id: true,
        code: true,
        nameEnglish: true,
        nameTelugu: true,
        partnerSex: true,
        staffNoteEnglish: true,
        staffNoteTelugu: true,
      },
    });
  }

  /** Lists only cases at an active PHC assignment belonging to the signed-in doctor. */
  async getDoctorReviewQueue(principal: AuthPrincipal) {
    this.requireDoctor(principal);
    const couples = await this.prisma.couple.findMany({
      where: {
        archivedAt: null,
        phc: {
          doctorAssignments: {
            some: { active: true, doctor: { userId: principal.sub } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        coupleId: true,
        status: true,
        updatedAt: true,
        phc: { select: { code: true, name: true } },
        caseSummary: {
          select: { signedAt: true, medicalOfficerName: true },
        },
        versions: {
          where: { section: 'doctorReview' },
          orderBy: [{ changedAt: 'desc' }, { versionNumber: 'desc' }],
          take: 1,
          select: { snapshot: true, changedAt: true },
        },
      },
    });
    return couples.map(({ versions, ...couple }) => {
      const latest = versions[0];
      const snapshot = latest?.snapshot;
      const closed =
        typeof snapshot === 'object' &&
        snapshot !== null &&
        'action' in snapshot &&
        snapshot.action === 'CLOSE_REVIEW';
      return {
        ...couple,
        reviewClosed: closed,
        reviewClosedAt: closed ? (latest?.changedAt ?? null) : null,
      };
    });
  }

  /** Closes a fully signed review as an append-only, audited doctor action. */
  async closeReview(principal: AuthPrincipal, coupleId: string) {
    this.requireDoctor(principal);
    await this.requireClinicalAccess(principal, coupleId);
    return this.prisma.$transaction(
      async (tx) => {
        const summary = await tx.caseSummary.findUnique({
          where: { coupleId },
          select: { signedAt: true },
        });
        if (!summary?.signedAt) {
          throw new BadRequestException(
            'Sign the case summary before closing this review.',
          );
        }
        const profile = await tx.doctorProfile.findUnique({
          where: { userId: principal.sub },
          select: {
            user: {
              select: { username: true, person: { select: { name: true } } },
            },
          },
        });
        const doctorName =
          profile?.user.person?.name?.trim() || profile?.user.username;
        if (!doctorName) {
          throw new BadRequestException('Doctor identity is unavailable.');
        }
        const latest = await tx.caseSheetVersion.findFirst({
          where: { coupleId, section: 'doctorReview' },
          orderBy: [{ changedAt: 'desc' }, { versionNumber: 'desc' }],
          select: { versionNumber: true, snapshot: true },
        });
        if (
          typeof latest?.snapshot === 'object' &&
          latest.snapshot !== null &&
          'action' in latest.snapshot &&
          latest.snapshot.action === 'CLOSE_REVIEW'
        ) {
          throw new BadRequestException('This review is already closed.');
        }
        const closedAt = new Date();
        const versionNumber = (latest?.versionNumber ?? 0) + 1;
        const version = await tx.caseSheetVersion.create({
          data: {
            coupleId,
            section: 'doctorReview',
            versionNumber,
            snapshot: {
              action: 'CLOSE_REVIEW',
              doctorName,
              closedAt: closedAt.toISOString(),
            },
            changedByUserId: principal.sub,
            changeSummary: 'Doctor closed case review',
            signedLocked: true,
          },
          select: { id: true, changedAt: true, versionNumber: true },
        });
        await this.audit(tx, principal, coupleId, 'CLOSE_CASE_REVIEW');
        return { ...version, doctorName, closedAt: version.changedAt };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  /** Records a doctor-only investigation review without changing counsellor-entered data. */
  async reviewInvestigation(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    this.requireDoctor(principal);
    await this.requireClinicalAccess(principal, coupleId);
    const parsed = investigationReviewSchema.parse(input);
    return this.prisma.$transaction(
      async (tx) => {
        const latest = await tx.caseSheetVersion.findFirst({
          where: { coupleId, section: 'investigationReview' },
          orderBy: { versionNumber: 'desc' },
          select: { versionNumber: true },
        });
        const versionNumber = latest?.versionNumber ?? 0;
        if (parsed.expectedVersion !== versionNumber) {
          throw new ConflictException('Doctor review changed elsewhere.');
        }
        const investigation = await tx.investigation.findFirst({
          where: {
            id: parsed.investigationId,
            coupleId,
            archivedAt: null,
          },
          select: { id: true, result: { select: { id: true } } },
        });
        if (!investigation) throw new NotFoundException();
        const reviewedAt = new Date();
        await tx.investigation.update({
          where: { id: investigation.id },
          data: {
            doctorReview: parsed.doctorReview,
            status: InvestigationStatus.REVIEWED,
          },
        });
        if (investigation.result) {
          await tx.investigationResult.update({
            where: { id: investigation.result.id },
            data: { reviewedByUserId: principal.sub, reviewedAt },
          });
        }
        const version = await this.saveVersion(
          tx,
          coupleId,
          'investigationReview',
          versionNumber + 1,
          {
            investigationId: parsed.investigationId,
            doctorReview: parsed.doctorReview,
          },
          principal,
          { changeSummary: 'Investigation reviewed' },
        );
        await this.audit(tx, principal, coupleId, 'REVIEW_INVESTIGATION');
        return {
          id: version.id,
          versionNumber: version.versionNumber,
          savedAt: version.changedAt,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  /** Stores doctor notes and information requests as their own versioned review history. */
  async addDoctorReview(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    this.requireDoctor(principal);
    await this.requireClinicalAccess(principal, coupleId);
    const parsed = doctorReviewSchema.parse(input);
    const section = 'doctorReview';
    return this.prisma.$transaction(
      async (tx) => {
        const latest = await tx.caseSheetVersion.findFirst({
          where: { coupleId, section },
          orderBy: { versionNumber: 'desc' },
          select: { versionNumber: true },
        });
        const currentVersion = latest?.versionNumber ?? 0;
        if (parsed.expectedVersion !== currentVersion) {
          throw new ConflictException('Doctor review changed elsewhere.');
        }
        const version = await this.saveVersion(
          tx,
          coupleId,
          section,
          currentVersion + 1,
          parsed,
          principal,
          {
            changeSummary:
              parsed.action === 'REQUEST_MORE_INFORMATION'
                ? 'More information requested'
                : 'Doctor review note',
          },
        );
        await this.audit(
          tx,
          principal,
          coupleId,
          parsed.action === 'REQUEST_MORE_INFORMATION'
            ? 'REQUEST_CASE_SHEET_INFORMATION'
            : 'ADD_CASE_SHEET_REVIEW_NOTE',
        );
        return {
          id: version.id,
          versionNumber: version.versionNumber,
          savedAt: version.changedAt,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  /** Signs the final summary with the authenticated doctor and locks that version. */
  async signOff(principal: AuthPrincipal, coupleId: string, input: unknown) {
    this.requireDoctor(principal);
    await this.requireClinicalAccess(principal, coupleId);
    const parsed = caseSheetClinicalSaveSchema.parse(input);
    if (parsed.section !== 'caseSummary') {
      throw new BadRequestException(
        'Only the final case summary can be signed.',
      );
    }
    return this.prisma.$transaction(
      async (tx) => {
        const latest = await tx.caseSheetVersion.findFirst({
          where: { coupleId, section: 'caseSummary' },
          orderBy: { versionNumber: 'desc' },
          select: { versionNumber: true },
        });
        const currentVersion = latest?.versionNumber ?? 0;
        if (parsed.expectedVersion !== currentVersion) {
          throw new ConflictException('The summary changed elsewhere.');
        }
        const profile = await tx.doctorProfile.findUnique({
          where: { userId: principal.sub },
          select: { user: { select: { person: { select: { name: true } } } } },
        });
        const medicalOfficerName = profile?.user.person?.name?.trim();
        if (!medicalOfficerName) {
          throw new BadRequestException(
            'The signing doctor must have a staff name on their profile.',
          );
        }
        const signedAt = new Date();
        const { nextFollowUpDate, ...fields } = parsed.data;
        const summary = {
          ...fields,
          coupleId,
          medicalOfficerName,
          signedByUserId: principal.sub,
          signedAt,
          nextFollowUpDate: nextFollowUpDate
            ? new Date(`${nextFollowUpDate}T00:00:00.000Z`)
            : null,
        };
        await tx.caseSummary.upsert({
          where: { coupleId },
          create: summary,
          update: summary,
        });
        const version = await this.saveVersion(
          tx,
          coupleId,
          'caseSummary',
          currentVersion + 1,
          { ...parsed.data, medicalOfficerName, signedAt },
          principal,
          { signedLocked: true, changeSummary: 'Doctor sign-off' },
        );
        await this.audit(tx, principal, coupleId, 'SIGN_CASE_SUMMARY');
        return {
          id: version.id,
          versionNumber: version.versionNumber,
          signedAt: version.changedAt,
          medicalOfficerName,
          signedByUserId: principal.sub,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}
