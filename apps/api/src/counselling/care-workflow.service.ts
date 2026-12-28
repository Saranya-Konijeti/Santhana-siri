import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PregnancyOutcomeType,
  Prisma,
  ReferralStatus,
  Role,
  SessionStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  appointmentCreateSchema,
  appointmentStatusSchema,
  counsellingSessionSchema,
  counsellingSessionStatusSchema,
  followUpVisitSchema,
  followUpPlanSchema,
  followUpPlanUpdateSchema,
  followUpReviewSchema,
  referralCreateSchema,
  referralStatusUpdateSchema,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { RecordAccessService } from '../auth/record-access.service';
import { PrismaService } from '../prisma/prisma.service';

const historySections = [
  'presentingComplaint',
  'femaleHistory',
  'obstetricHistory',
  'maleHistory',
  'sexualHistory',
  'lifestyleHistory',
];

function fromDateOnly(value: string | null): Date | null {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

function toDateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

@Injectable()
export class CareWorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recordAccess: RecordAccessService,
  ) {}

  private requireStaff(principal: AuthPrincipal): void {
    if (principal.role !== Role.COUNSELLOR && principal.role !== Role.DOCTOR) {
      throw new ForbiddenException();
    }
  }

  private requireCounsellor(principal: AuthPrincipal): void {
    if (principal.role !== Role.COUNSELLOR) {
      throw new ForbiddenException(
        'Only counsellors can record counselling sessions.',
      );
    }
  }

  private requireDoctor(principal: AuthPrincipal): void {
    if (principal.role !== Role.DOCTOR) {
      throw new ForbiddenException(
        'Only doctors can manage clinical follow-ups.',
      );
    }
  }

  private async requireAccess(
    principal: AuthPrincipal,
    coupleId: string,
  ): Promise<void> {
    this.requireStaff(principal);
    await this.recordAccess.requireCoupleAccess(principal, coupleId);
  }

  private async audit(
    tx: Prisma.TransactionClient,
    principal: AuthPrincipal,
    coupleId: string,
    action: string,
    entityId: string,
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId,
        action,
        entityType: 'CARE_WORKFLOW',
        entityId,
      },
    });
  }

  private async notifyActor(
    tx: Prisma.TransactionClient,
    principal: AuthPrincipal,
    titleCode: string,
    bodyCode: string,
  ): Promise<void> {
    await tx.notification.create({
      data: {
        userId: principal.sub,
        titleCode,
        bodyCode,
      },
    });
  }

  /** Loads workflow history only after role and couple assignment checks. */
  async getWorkflow(principal: AuthPrincipal, coupleId: string) {
    await this.requireAccess(principal, coupleId);
    const [
      couple,
      sessions,
      referrals,
      appointments,
      followUpVisits,
      pregnancyOutcomes,
      investigations,
      followUps,
      historyVersions,
    ] = await Promise.all([
      this.prisma.couple.findFirst({
        where: { id: coupleId, archivedAt: null },
        select: {
          coupleId: true,
          registration: {
            select: { registrationDate: true, historyStatus: true },
          },
        },
      }),
      this.prisma.counsellingSession.findMany({
        where: { coupleId },
        orderBy: [{ sessionDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.referral.findMany({
        where: { coupleId },
        include: {
          statusHistory: { orderBy: { changedAt: 'desc' } },
        },
        orderBy: [{ referralDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.appointment.findMany({
        where: { coupleId },
        include: {
          createdBy: {
            select: {
              username: true,
              person: { select: { name: true } },
            },
          },
        },
        orderBy: [{ appointmentDate: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.followUpVisit.findMany({
        where: { coupleId },
        include: {
          createdBy: {
            select: {
              username: true,
              person: { select: { name: true } },
            },
          },
        },
        orderBy: [{ visitDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.pregnancyOutcome.findMany({
        where: { coupleId },
        orderBy: [{ achievedDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.investigation.findMany({
        where: { coupleId, archivedAt: null },
        select: { id: true, testName: true, status: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.followUp.findMany({
        where: { coupleId },
        orderBy: { dueDate: 'asc' },
        include: {
          createdBy: {
            select: { username: true, person: { select: { name: true } } },
          },
          updatedBy: {
            select: { username: true, person: { select: { name: true } } },
          },
        },
      }),
      this.prisma.caseSheetVersion.findMany({
        where: { coupleId, section: { in: historySections } },
        select: { section: true },
      }),
    ]);
    if (!couple) throw new NotFoundException();

    await this.prisma.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId,
        action: 'VIEW_COUNSELLING_REFERRAL_FOLLOW_UP',
        entityType: 'CARE_WORKFLOW',
        entityId: coupleId,
      },
    });

    const completedSessions = sessions.filter(
      (session) => session.status === SessionStatus.COMPLETED,
    );
    const hasTopics = completedSessions.some(
      (session) => Array.isArray(session.topics) && session.topics.length > 0,
    );
    const hasCounsellingRecord = completedSessions.some((session) =>
      Boolean(session.counsellingProvided),
    );
    const pathway = [
      {
        code: 'REGISTRATION',
        complete: couple.registration !== null,
      },
      {
        code: 'INITIAL_ASSESSMENT',
        complete: historyVersions.length > 0,
      },
      { code: 'INFORMATION_AND_EDUCATION', complete: hasTopics },
      { code: 'INDIVIDUALISED_COUNSELLING', complete: hasCounsellingRecord },
      { code: 'REFERRAL', complete: referrals.length > 0 },
      { code: 'FOLLOW_UP', complete: followUpVisits.length > 0 },
    ];

    return {
      coupleId: couple.coupleId,
      registration: couple.registration
        ? {
            ...couple.registration,
            registrationDate: toDateOnly(couple.registration.registrationDate),
          }
        : null,
      pathway,
      sessions: sessions.map((session) => ({
        ...session,
        sessionDate: toDateOnly(session.sessionDate),
        nextAppointmentDate: toDateOnly(session.nextAppointmentDate),
      })),
      referrals: referrals.map((referral) => ({
        ...referral,
        referralDate: toDateOnly(referral.referralDate),
        appointmentDate: toDateOnly(referral.appointmentDate),
        statusHistory: referral.statusHistory.map((item) => ({
          ...item,
          changedAt: item.changedAt.toISOString(),
        })),
      })),
      appointments: appointments.map((appointment) => ({
        ...appointment,
        appointmentDate: toDateOnly(appointment.appointmentDate),
      })),
      followUpVisits: followUpVisits.map((visit) => ({
        ...visit,
        visitDate: toDateOnly(visit.visitDate),
        treatmentInitiationDate: toDateOnly(visit.treatmentInitiationDate),
        pregnancyAchievedDate: toDateOnly(visit.pregnancyAchievedDate),
      })),
      pregnancyOutcomes: pregnancyOutcomes.map((pregnancy) => ({
        ...pregnancy,
        achievedDate: toDateOnly(pregnancy.achievedDate),
        outcomeDate: toDateOnly(pregnancy.outcomeDate),
      })),
      investigations,
      followUps: followUps.map((followUp) => ({
        ...followUp,
        dueDate: toDateOnly(followUp.dueDate),
      })),
      overdueFollowUps: followUps
        .filter(
          (followUp) =>
            followUp.dueDate < new Date() &&
            followUp.completedAt === null &&
            followUp.status !== 'COMPLETED' &&
            followUp.status !== 'CANCELLED',
        )
        .map((followUp) => ({
          id: followUp.id,
          dueDate: toDateOnly(followUp.dueDate),
          status: followUp.status,
        })),
    };
  }

  async createFollowUp(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    this.requireDoctor(principal);
    await this.requireAccess(principal, coupleId);
    const data = followUpPlanSchema.parse(input);
    return this.prisma.$transaction(async (tx) => {
      const followUp = await tx.followUp.create({
        data: {
          coupleId,
          createdByUserId: principal.sub,
          updatedByUserId: principal.sub,
          dueDate: new Date(`${data.dueDate}T00:00:00.000Z`),
          status: 'PENDING',
          reason: data.reason,
          type: data.type,
          priority: data.priority,
          instructions: data.instructions,
        },
      });
      await this.audit(
        tx,
        principal,
        coupleId,
        'CREATE_FOLLOW_UP',
        followUp.id,
      );
      return { ...followUp, dueDate: toDateOnly(followUp.dueDate) };
    });
  }

  async updateFollowUp(
    principal: AuthPrincipal,
    coupleId: string,
    followUpId: string,
    input: unknown,
  ) {
    this.requireDoctor(principal);
    await this.requireAccess(principal, coupleId);
    const data = followUpPlanUpdateSchema.parse(input);
    const existing = await this.prisma.followUp.findFirst({
      where: { id: followUpId, coupleId },
    });
    if (!existing) throw new NotFoundException();
    if (existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
      throw new ForbiddenException(
        'Completed or cancelled follow-ups cannot be edited.',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.followUp.update({
        where: { id: followUpId },
        data: {
          ...(data.dueDate !== undefined
            ? { dueDate: new Date(`${data.dueDate}T00:00:00.000Z`) }
            : {}),
          ...(data.reason !== undefined ? { reason: data.reason } : {}),
          ...(data.type !== undefined ? { type: data.type } : {}),
          ...(data.priority !== undefined ? { priority: data.priority } : {}),
          ...(data.instructions !== undefined
            ? { instructions: data.instructions }
            : {}),
          updatedByUserId: principal.sub,
        },
      });
      await this.audit(tx, principal, coupleId, 'UPDATE_FOLLOW_UP', followUpId);
      return { ...updated, dueDate: toDateOnly(updated.dueDate) };
    });
  }

  async cancelFollowUp(
    principal: AuthPrincipal,
    coupleId: string,
    followUpId: string,
  ) {
    this.requireDoctor(principal);
    await this.requireAccess(principal, coupleId);
    const followUp = await this.prisma.followUp.findFirst({
      where: { id: followUpId, coupleId },
    });
    if (!followUp) throw new NotFoundException();
    if (followUp.status === 'COMPLETED')
      throw new ForbiddenException('Completed follow-ups cannot be cancelled.');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.followUp.update({
        where: { id: followUpId },
        data: { status: 'CANCELLED', updatedByUserId: principal.sub },
      });
      await this.audit(tx, principal, coupleId, 'CANCEL_FOLLOW_UP', followUpId);
      return updated;
    });
  }

  async reviewFollowUpVisit(
    principal: AuthPrincipal,
    coupleId: string,
    visitId: string,
    input: unknown,
  ) {
    this.requireDoctor(principal);
    await this.requireAccess(principal, coupleId);
    const data = followUpReviewSchema.parse(input);
    const visit = await this.prisma.followUpVisit.findFirst({
      where: { id: visitId, coupleId },
      select: { id: true },
    });
    if (!visit) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.followUpVisit.update({
        where: { id: visitId },
        data: {
          clinicalRemarks: data.clinicalRemarks,
          reviewedByUserId: principal.sub,
          reviewedAt: new Date(),
        },
      });
      await this.audit(
        tx,
        principal,
        coupleId,
        'REVIEW_FOLLOW_UP_VISIT',
        visitId,
      );
      return updated;
    });
  }

  /** Creates a consented counselling session and schedules any requested next visit atomically. */
  async createSession(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    this.requireCounsellor(principal);
    await this.requireAccess(principal, coupleId);
    const data = counsellingSessionSchema.parse(input);
    return this.prisma.$transaction(async (tx) => {
      const counsellor = await tx.counsellorProfile.findUnique({
        where: { userId: principal.sub },
        select: { id: true },
      });
      if (!counsellor) throw new NotFoundException();

      const session = await tx.counsellingSession.create({
        data: {
          sessionId: `CS-${randomUUID()}`,
          coupleId,
          counsellorId: counsellor.id,
          sessionDate: new Date(`${data.sessionDate}T00:00:00.000Z`),
          category: data.category,
          mode: data.mode,
          participants: data.participants,
          consentRecordedBeforeStart: true,
          topics: asJson(data.topics),
          topicsFreeText: data.topicsFreeText,
          assessmentNotes: data.assessmentNotes,
          counsellingProvided: data.counsellingProvided,
          recommendations: data.recommendations,
          summaryForCouple: data.summaryForCouple,
          referralRequired: data.referralRequired,
          followUpRequired: data.followUpRequired,
          nextAppointmentDate: fromDateOnly(data.nextAppointmentDate),
        },
      });

      if (data.nextAppointmentDate) {
        const appointmentDate = fromDateOnly(data.nextAppointmentDate);
        if (!appointmentDate) throw new NotFoundException();
        await tx.appointment.create({
          data: {
            coupleId,
            createdByUserId: principal.sub,
            appointmentDate,
            status: 'SCHEDULED',
            purpose: 'Counselling follow-up',
          },
        });
        await tx.followUp.create({
          data: {
            coupleId,
            createdByUserId: principal.sub,
            updatedByUserId: principal.sub,
            dueDate: appointmentDate,
            status: 'PENDING',
          },
        });
        await this.notifyActor(
          tx,
          principal,
          'APPOINTMENT_SCHEDULED',
          'APPOINTMENT_SCHEDULED',
        );
      }

      await this.audit(
        tx,
        principal,
        coupleId,
        'CREATE_COUNSELLING_SESSION',
        session.id,
      );
      return session;
    });
  }

  async updateSessionStatus(
    principal: AuthPrincipal,
    coupleId: string,
    sessionId: string,
    input: unknown,
  ) {
    this.requireCounsellor(principal);
    await this.requireAccess(principal, coupleId);
    const { status } = counsellingSessionStatusSchema.parse(input);
    const session = await this.prisma.counsellingSession.findFirst({
      where: { id: sessionId, coupleId },
      select: { id: true },
    });
    if (!session) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.counsellingSession.update({
        where: { id: session.id },
        data: { status },
      });
      await this.audit(
        tx,
        principal,
        coupleId,
        'UPDATE_COUNSELLING_SESSION',
        session.id,
      );
      return updated;
    });
  }

  async createAppointment(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    await this.requireAccess(principal, coupleId);
    const data = appointmentCreateSchema.parse(input);
    const appointmentDate = fromDateOnly(data.appointmentDate);
    if (!appointmentDate) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.create({
        data: {
          coupleId,
          createdByUserId: principal.sub,
          appointmentDate,
          status: 'SCHEDULED',
          purpose: data.purpose,
          location: data.location,
        },
      });
      await tx.followUp.create({
        data: {
          coupleId,
          createdByUserId: principal.sub,
          updatedByUserId: principal.sub,
          dueDate: appointmentDate,
          status: 'PENDING',
        },
      });
      await this.notifyActor(
        tx,
        principal,
        'APPOINTMENT_SCHEDULED',
        'APPOINTMENT_SCHEDULED',
      );
      await this.audit(
        tx,
        principal,
        coupleId,
        'CREATE_APPOINTMENT',
        appointment.id,
      );
      return appointment;
    });
  }

  async updateAppointmentStatus(
    principal: AuthPrincipal,
    coupleId: string,
    appointmentId: string,
    input: unknown,
  ) {
    this.requireCounsellor(principal);
    await this.requireAccess(principal, coupleId);
    const { status } = appointmentStatusSchema.parse(input);
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, coupleId },
      select: { id: true },
    });
    if (!appointment) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.appointment.update({
        where: { id: appointment.id },
        data: { status },
      });
      await this.audit(
        tx,
        principal,
        coupleId,
        'UPDATE_APPOINTMENT',
        appointment.id,
      );
      return updated;
    });
  }

  async createReferral(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    await this.requireAccess(principal, coupleId);
    const data = referralCreateSchema.parse(input);
    const referralDate = fromDateOnly(data.referralDate);
    if (!referralDate) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const referral = await tx.referral.create({
        data: {
          referralId: `REF-${randomUUID()}`,
          coupleId,
          referralDate,
          referredByUserId: principal.sub,
          referredTo: data.referredTo,
          specialistType: data.specialistType,
          hospitalInstitution: data.hospitalInstitution,
          reason: data.reason,
          priority: data.priority,
          investigationsAttached: asJson(data.investigationsAttached),
          appointmentDate: fromDateOnly(data.appointmentDate),
        },
      });
      await tx.referralStatusHistory.create({
        data: {
          referralId: referral.id,
          status: ReferralStatus.CREATED,
          changedByUserId: principal.sub,
        },
      });
      if (data.appointmentDate) {
        const appointmentDate = fromDateOnly(data.appointmentDate);
        if (!appointmentDate) throw new NotFoundException();
        await tx.appointment.create({
          data: {
            coupleId,
            createdByUserId: principal.sub,
            appointmentDate,
            status: 'SCHEDULED',
            purpose: 'Referral appointment',
            location: data.referredTo,
          },
        });
        await tx.followUp.create({
          data: {
            coupleId,
            createdByUserId: principal.sub,
            updatedByUserId: principal.sub,
            dueDate: appointmentDate,
            status: 'PENDING',
          },
        });
      }
      await this.notifyActor(
        tx,
        principal,
        'REFERRAL_CREATED',
        'REFERRAL_CREATED',
      );
      await this.audit(tx, principal, coupleId, 'CREATE_REFERRAL', referral.id);
      return referral;
    });
  }

  async updateReferralStatus(
    principal: AuthPrincipal,
    coupleId: string,
    referralId: string,
    input: unknown,
  ) {
    await this.requireAccess(principal, coupleId);
    const data = referralStatusUpdateSchema.parse(input);
    const referral = await this.prisma.referral.findFirst({
      where: { id: referralId, coupleId },
      select: { id: true },
    });
    if (!referral) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.referral.update({
        where: { id: referral.id },
        data: {
          status: data.status,
          outcome: data.outcome,
          followUpNotes: data.followUpNotes,
        },
      });
      await tx.referralStatusHistory.create({
        data: {
          referralId: referral.id,
          status: data.status,
          changedByUserId: principal.sub,
          note: data.followUpNotes,
        },
      });
      await this.audit(
        tx,
        principal,
        coupleId,
        'UPDATE_REFERRAL_STATUS',
        referral.id,
      );
      return updated;
    });
  }

  /** Returns only information needed on a printable referral slip, never private history. */
  async getReferralSlip(
    principal: AuthPrincipal,
    coupleId: string,
    referralId: string,
  ) {
    await this.requireAccess(principal, coupleId);
    const referral = await this.prisma.referral.findFirst({
      where: { id: referralId, coupleId },
      select: {
        referralId: true,
        referralDate: true,
        referredTo: true,
        specialistType: true,
        hospitalInstitution: true,
        reason: true,
        priority: true,
        appointmentDate: true,
        status: true,
        couple: {
          select: {
            coupleId: true,
            phc: { select: { name: true, code: true } },
          },
        },
      },
    });
    if (!referral) throw new NotFoundException();
    await this.prisma.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId,
        action: 'VIEW_REFERRAL_SLIP',
        entityType: 'REFERRAL',
        entityId: referralId,
      },
    });
    return {
      ...referral,
      referralDate: toDateOnly(referral.referralDate),
      appointmentDate: toDateOnly(referral.appointmentDate),
    };
  }

  async createFollowUpVisit(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
  ) {
    this.requireCounsellor(principal);
    await this.requireAccess(principal, coupleId);
    const { followUpId, ...data } = followUpVisitSchema.parse(input);
    return this.prisma.$transaction(async (tx) => {
      if (followUpId) {
        const followUp = await tx.followUp.findFirst({
          where: { id: followUpId, coupleId },
          select: { id: true },
        });
        if (!followUp) throw new NotFoundException();
        await tx.followUp.update({
          where: { id: followUp.id },
          data: { completedAt: new Date(), status: 'COMPLETED' },
        });
      }

      const visit = await tx.followUpVisit.create({
        data: {
          coupleId,
          createdByUserId: principal.sub,
          visitDate: new Date(`${data.visitDate}T00:00:00.000Z`),
          coupleAttended: data.coupleAttended,
          investigationsCompleted: data.investigationsCompleted,
          specialistConsultation: data.specialistConsultation,
          treatmentInitiated: data.treatmentInitiated,
          treatmentInitiationDate: fromDateOnly(data.treatmentInitiationDate),
          treatmentTypeText: data.treatmentTypeText,
          treatmentFacility: data.treatmentFacility,
          pregnancyAchieved: data.pregnancyAchieved,
          pregnancyAchievedDate: fromDateOnly(data.pregnancyAchievedDate),
          pregnancyConfirmation: data.pregnancyConfirmation,
          pregnancyOutcome: data.pregnancyOutcome,
          furtherReferralRequired: data.furtherReferralRequired,
          contactStatus: data.contactStatus,
          progress: data.progress,
        },
      });

      if (data.treatmentInitiated === 'YES') {
        if (!data.treatmentInitiationDate || !data.treatmentTypeText) {
          throw new ForbiddenException('Treatment details are required.');
        }
        await tx.treatmentRecord.create({
          data: {
            coupleId,
            initiatedDate: new Date(
              `${data.treatmentInitiationDate}T00:00:00.000Z`,
            ),
            treatmentTypeText: data.treatmentTypeText,
            facility: data.treatmentFacility,
            initiatedByUserId: principal.sub,
          },
        });
      }

      if (data.pregnancyAchieved === 'YES') {
        if (!data.pregnancyAchievedDate || !data.pregnancyConfirmation) {
          throw new ForbiddenException(
            'Pregnancy confirmation details are required.',
          );
        }
        await tx.pregnancyOutcome.create({
          data: {
            coupleId,
            outcome: data.pregnancyOutcome ?? PregnancyOutcomeType.ONGOING,
            achievedDate: new Date(
              `${data.pregnancyAchievedDate}T00:00:00.000Z`,
            ),
            confirmationMethod: data.pregnancyConfirmation,
            outcomeDate:
              data.pregnancyOutcome && data.pregnancyOutcome !== 'ONGOING'
                ? new Date(`${data.visitDate}T00:00:00.000Z`)
                : null,
          },
        });
      }

      if (data.furtherReferralRequired === 'YES') {
        await this.notifyActor(
          tx,
          principal,
          'FOLLOW_UP_REFERRAL_REQUIRED',
          'FOLLOW_UP_REFERRAL_REQUIRED',
        );
      }
      await this.audit(
        tx,
        principal,
        coupleId,
        'CREATE_FOLLOW_UP_VISIT',
        visit.id,
      );
      return visit;
    });
  }

  async getOverdueFollowUps(principal: AuthPrincipal, coupleId: string) {
    await this.requireAccess(principal, coupleId);
    return this.prisma.followUp.findMany({
      where: {
        coupleId,
        dueDate: { lt: new Date() },
        completedAt: null,
        status: { notIn: ['COMPLETED', 'CANCELLED'] },
      },
      orderBy: { dueDate: 'asc' },
      select: { id: true, dueDate: true, status: true },
    });
  }

  async getNotifications(principal: AuthPrincipal) {
    this.requireStaff(principal);
    return this.prisma.notification.findMany({
      where: { userId: principal.sub },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        titleCode: true,
        bodyCode: true,
        readAt: true,
        createdAt: true,
      },
      take: 50,
    });
  }

  async markNotificationRead(principal: AuthPrincipal, notificationId: string) {
    this.requireStaff(principal);
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId: principal.sub },
      select: { id: true },
    });
    if (!notification) throw new NotFoundException();
    return this.prisma.notification.update({
      where: { id: notification.id },
      data: { readAt: new Date() },
      select: { id: true, readAt: true },
    });
  }
}
