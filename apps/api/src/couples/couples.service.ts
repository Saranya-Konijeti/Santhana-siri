import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CoupleStatus, Role, Sex, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import type {
  coupleRegistrationSchema,
  registrationDuplicateCheckSchema,
} from '@santhana/validation';
import type { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthPrincipal } from '../auth/auth.types';
import { RecordAccessService } from '../auth/record-access.service';

type RegistrationInput = z.infer<typeof coupleRegistrationSchema>;
type DuplicateCheckInput = z.infer<typeof registrationDuplicateCheckSchema>;
type RegistrationDatabase = Pick<
  Prisma.TransactionClient,
  'coupleRegistration' | 'counsellorAssignment'
>;

const consentPolicyVersion = '2026-01';

function normalizeContactNumber(value: string): string {
  return value.replace(/\D/g, '');
}

function parseDate(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException('A registration date is invalid');
  }
  return date;
}

function durationInMonths(start: Date | undefined, end: Date): number | null {
  if (!start) return null;
  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth();
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

function newTemporaryPassword(): string {
  return `Temp-${randomBytes(12).toString('base64url')}`;
}

@Injectable()
export class CouplesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recordAccess: RecordAccessService,
  ) {}

  private requireCounsellor(principal: AuthPrincipal): void {
    if (principal.role !== Role.COUNSELLOR) throw new ForbiddenException();
  }

  private async requirePhcAssignment(
    db: RegistrationDatabase,
    principal: AuthPrincipal,
    phcId: string,
  ): Promise<void> {
    const assignment = await db.counsellorAssignment.findFirst({
      where: {
        phcId,
        active: true,
        counsellor: { userId: principal.sub },
      },
      select: { id: true },
    });
    if (!assignment) throw new NotFoundException();
  }

  private async findPotentialDuplicates(
    db: RegistrationDatabase,
    input: DuplicateCheckInput,
    principal: AuthPrincipal,
  ) {
    const normalizedContact = normalizeContactNumber(input.contactNumber);
    const candidates = await db.coupleRegistration.findMany({
      where: {
        OR: [
          { contactNumber: normalizedContact },
          {
            femaleName: {
              equals: input.femaleName.trim(),
              mode: 'insensitive',
            },
            femaleAge: {
              gte: Math.max(18, input.femaleAge - 2),
              lte: input.femaleAge + 2,
            },
            maleName: { equals: input.maleName.trim(), mode: 'insensitive' },
            maleAge: {
              gte: Math.max(21, input.maleAge - 2),
              lte: input.maleAge + 2,
            },
            couple: { villageId: input.villageId },
          },
        ],
      },
      select: {
        couple: {
          select: {
            phcId: true,
            assignments: {
              where: { active: true },
              select: { counsellor: { select: { userId: true } } },
            },
          },
        },
      },
    });

    const requiresDoctorReview = candidates.some(
      ({ couple }) =>
        couple.phcId !== input.phcId ||
        !couple.assignments.some(
          ({ counsellor }) => counsellor.userId === principal.sub,
        ),
    );
    return {
      possibleMatch: candidates.length > 0,
      requiresDoctorReview,
    };
  }

  /** Checks potential matches without disclosing identities or records. */
  async checkDuplicates(
    principal: AuthPrincipal,
    input: DuplicateCheckInput & { phcId: string },
  ) {
    this.requireCounsellor(principal);
    await this.requirePhcAssignment(this.prisma, principal, input.phcId);
    return this.findPotentialDuplicates(this.prisma, input, principal);
  }

  /** Creates a couple, both person accounts, consent, and initial assignment atomically. */
  async register(principal: AuthPrincipal, input: RegistrationInput) {
    this.requireCounsellor(principal);
    const registrationDate = parseDate(input.registrationDate);
    const marriageDate = input.dateOfMarriage
      ? parseDate(input.dateOfMarriage)
      : undefined;
    const cohabitationStartDate = input.cohabitationStartDate
      ? parseDate(input.cohabitationStartDate)
      : undefined;
    if (
      (marriageDate && marriageDate > registrationDate) ||
      (cohabitationStartDate && cohabitationStartDate > registrationDate)
    ) {
      throw new BadRequestException(
        'Marriage and cohabitation dates cannot be after registration',
      );
    }

    const femaleTemporaryPassword = newTemporaryPassword();
    const maleTemporaryPassword = newTemporaryPassword();
    const femalePasswordHash = await argon2.hash(femaleTemporaryPassword);
    const malePasswordHash = await argon2.hash(maleTemporaryPassword);
    const year = registrationDate.getUTCFullYear();

    return this.prisma.$transaction(
      async (tx) => {
        await this.requirePhcAssignment(tx, principal, input.phcId);
        const duplicates = await this.findPotentialDuplicates(
          tx,
          input,
          principal,
        );
        if (duplicates.requiresDoctorReview) {
          throw new ForbiddenException(
            'A possible match exists. Contact your doctor before continuing.',
          );
        }
        if (duplicates.possibleMatch && !input.duplicateReason?.trim()) {
          throw new BadRequestException(
            'A possible duplicate exists. Provide a reason to continue.',
          );
        }

        const [{ id: coupleId }] = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT public.generate_couple_id(${year}::INTEGER) AS id
        `;
        const [{ id: femalePersonId }] = await tx.$queryRaw<
          Array<{ id: string }>
        >`SELECT public.generate_person_id(${year}::INTEGER) AS id`;
        const [{ id: malePersonId }] = await tx.$queryRaw<
          Array<{ id: string }>
        >`SELECT public.generate_person_id(${year}::INTEGER) AS id`;

        const couple = await tx.couple.create({
          data: {
            coupleId,
            status: CoupleStatus.REGISTERED,
            phcId: input.phcId,
            villageId: input.villageId,
          },
          select: { id: true, coupleId: true },
        });
        const femalePerson = await tx.person.create({
          data: {
            personId: femalePersonId,
            name: input.femaleName.trim(),
            sex: Sex.FEMALE,
            age: input.femaleAge,
            occupation: input.femaleOccupation?.trim() || null,
          },
          select: { id: true, personId: true },
        });
        const malePerson = await tx.person.create({
          data: {
            personId: malePersonId,
            name: input.maleName.trim(),
            sex: Sex.MALE,
            age: input.maleAge,
            occupation: input.maleOccupation?.trim() || null,
          },
          select: { id: true, personId: true },
        });
        await tx.user.create({
          data: {
            username: femalePerson.personId,
            role: Role.COUPLE,
            passwordHash: femalePasswordHash,
            forcePasswordChange: true,
            personId: femalePerson.id,
          },
          select: { id: true },
        });
        await tx.user.create({
          data: {
            username: malePerson.personId,
            role: Role.COUPLE,
            passwordHash: malePasswordHash,
            forcePasswordChange: true,
            personId: malePerson.id,
          },
          select: { id: true },
        });
        await tx.partnerProfile.createMany({
          data: [
            {
              coupleId: couple.id,
              personId: femalePerson.id,
              sex: Sex.FEMALE,
              isPrimaryContact: true,
            },
            {
              coupleId: couple.id,
              personId: malePerson.id,
              sex: Sex.MALE,
              isPrimaryContact: false,
            },
          ],
        });
        await tx.coupleRegistration.create({
          data: {
            coupleId: couple.id,
            registrationDate,
            address: input.address.trim(),
            contactNumber: normalizeContactNumber(input.contactNumber),
            socioeconomicStatus: input.socioeconomicStatus?.trim() || null,
            dateOfMarriage: marriageDate,
            durationOfMarriageMonths: durationInMonths(
              marriageDate,
              registrationDate,
            ),
            cohabitationStartDate,
            durationOfCohabitationMonths: durationInMonths(
              cohabitationStartDate,
              registrationDate,
            ),
            consanguineousMarriage: input.consanguineousMarriage,
            referredBy: input.referredBy?.trim() || null,
            previousFacilityConsulted:
              input.previousFacilityConsulted?.trim() || null,
            duplicateReason: input.duplicateReason?.trim() || null,
            femaleName: input.femaleName.trim(),
            femaleAge: input.femaleAge,
            maleName: input.maleName.trim(),
            maleAge: input.maleAge,
            femaleOccupation: input.femaleOccupation?.trim() || null,
            maleOccupation: input.maleOccupation?.trim() || null,
          },
        });
        const counsellorId = await this.getCounsellorProfileId(tx, principal);
        const assignment = await tx.coupleAssignment.create({
          data: {
            coupleId: couple.id,
            counsellorId,
            active: true,
          },
        });
        await tx.coupleAssignmentHistory.create({
          data: {
            coupleId: couple.id,
            assignmentId: assignment.id,
            counsellorId,
            action: 'REGISTERED_AND_ASSIGNED',
            reason: 'Initial assignment during registration',
            changedByUserId: principal.sub,
          },
        });
        await tx.consentRecord.createMany({
          data: [
            {
              coupleId: couple.id,
              personId: femalePerson.id,
              purpose: 'COUPLE_REGISTRATION_AND_ACCOUNT_CREATION',
              policyVersion: consentPolicyVersion,
              language: input.consentLanguage,
              givenByUserId: principal.sub,
            },
            {
              coupleId: couple.id,
              personId: malePerson.id,
              purpose: 'COUPLE_REGISTRATION_AND_ACCOUNT_CREATION',
              policyVersion: consentPolicyVersion,
              language: input.consentLanguage,
              givenByUserId: principal.sub,
            },
          ],
        });
        await tx.auditLog.create({
          data: {
            actorUserId: principal.sub,
            coupleId: couple.id,
            action: 'REGISTER_COUPLE',
            entityType: 'COUPLE',
            entityId: couple.id,
          },
        });

        return {
          coupleId: couple.coupleId,
          female: {
            personId: femalePerson.personId,
            username: femalePerson.personId,
            temporaryPassword: femaleTemporaryPassword,
          },
          male: {
            personId: malePerson.personId,
            username: malePerson.personId,
            temporaryPassword: maleTemporaryPassword,
          },
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private async getCounsellorProfileId(
    tx: Prisma.TransactionClient,
    principal: AuthPrincipal,
  ): Promise<string> {
    const profile = await tx.counsellorProfile.findUnique({
      where: { userId: principal.sub },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException();
    return profile.id;
  }

  /** Lists only active couple assignments owned by the authenticated counsellor. */
  async listMyCouples(principal: AuthPrincipal) {
    this.requireCounsellor(principal);
    return this.prisma.couple.findMany({
      where: {
        archivedAt: null,
        assignments: {
          some: {
            active: true,
            counsellor: { userId: principal.sub },
          },
        },
      },
      select: {
        id: true,
        coupleId: true,
        status: true,
        phc: { select: { code: true, name: true } },
        village: { select: { name: true } },
        registration: {
          select: {
            registrationDate: true,
            femaleName: true,
            femaleAge: true,
            maleName: true,
            maleAge: true,
            contactNumber: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Requires active assignment before returning the registration overview. */
  async getCoupleOverview(principal: AuthPrincipal, coupleId: string) {
    this.requireCounsellor(principal);
    await this.recordAccess.requireCoupleAccess(principal, coupleId);
    const couple = await this.prisma.couple.findUnique({
      where: { id: coupleId, archivedAt: null },
      select: {
        id: true,
        coupleId: true,
        status: true,
        phc: { select: { code: true, name: true } },
        village: { select: { name: true } },
        registration: true,
        partners: {
          select: {
            sex: true,
            person: {
              select: {
                personId: true,
                name: true,
                age: true,
                occupation: true,
                user: { select: { username: true } },
              },
            },
          },
        },
      },
    });
    if (!couple) throw new NotFoundException();
    return couple;
  }
}
