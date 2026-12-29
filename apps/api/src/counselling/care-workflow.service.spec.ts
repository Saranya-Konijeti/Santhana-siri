import { ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  PregnancyOutcomeType,
  ReferralStatus,
  Role,
  SessionStatus,
} from '@prisma/client';
import { followUpVisitSchema } from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { CareWorkflowService } from './care-workflow.service';

const coupleId = 'synthetic-care-couple';
const counsellor: AuthPrincipal = {
  sub: 'synthetic-care-counsellor',
  role: Role.COUNSELLOR,
  username: 'synthetic.counsellor',
  personId: null,
  forcePasswordChange: false,
};
const doctor: AuthPrincipal = {
  ...counsellor,
  sub: 'synthetic-care-doctor',
  role: Role.DOCTOR,
  username: 'synthetic.doctor',
};

function createHarness() {
  const state = {
    sessions: [] as Array<Record<string, unknown>>,
    referrals: [] as Array<Record<string, unknown>>,
    referralHistory: [] as Array<Record<string, unknown>>,
    appointments: [] as Array<Record<string, unknown>>,
    followUps: [] as Array<Record<string, unknown>>,
    visits: [] as Array<Record<string, unknown>>,
    pregnancies: [] as Array<Record<string, unknown>>,
    treatments: [] as Array<Record<string, unknown>>,
    notifications: [] as Array<Record<string, unknown>>,
    audits: [] as Array<Record<string, unknown>>,
  };
  let id = 0;
  const tx = {
    couple: {
      findFirst: jest.fn().mockResolvedValue({
        coupleId: 'SL-WG-2026-000001-C',
        registration: {
          registrationDate: new Date('2026-12-20T00:00:00.000Z'),
          historyStatus: 'COMPLETE',
        },
      }),
    },
    counsellorProfile: {
      findUnique: jest.fn().mockResolvedValue({ id: 'synthetic-profile' }),
    },
    counsellingSession: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = {
          ...data,
          status: SessionStatus.SCHEDULED,
          id: `session-${++id}`,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        state.sessions.push(row);
        return row;
      }),
      findMany: jest.fn(() => state.sessions),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; coupleId: string } }) =>
          state.sessions.find(
            (session) =>
              session.id === where.id && session.coupleId === where.coupleId,
          ) ?? null,
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const session = state.sessions.find((row) => row.id === where.id);
          if (!session) return null;
          Object.assign(session, data);
          return session;
        },
      ),
    },
    referral: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = {
          ...data,
          id: `referral-${++id}`,
          status: ReferralStatus.CREATED,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        state.referrals.push(row);
        return row;
      }),
      findMany: jest.fn(() =>
        state.referrals.map((referral) => ({
          ...referral,
          statusHistory: state.referralHistory.filter(
            (history) => history.referralId === referral.id,
          ),
        })),
      ),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; coupleId: string } }) => {
          const referral = state.referrals.find(
            (referral) =>
              referral.id === where.id && referral.coupleId === where.coupleId,
          );
          return referral
            ? {
                ...referral,
                couple: {
                  coupleId: 'SL-WG-2026-000001-C',
                  phc: { code: 'SYN', name: 'Synthetic PHC' },
                },
              }
            : null;
        },
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const referral = state.referrals.find((row) => row.id === where.id);
          if (!referral) return null;
          Object.assign(referral, data);
          return referral;
        },
      ),
    },
    referralStatusHistory: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = {
          ...data,
          id: `referral-history-${++id}`,
          changedAt: new Date(),
        };
        state.referralHistory.push(row);
        return row;
      }),
    },
    appointment: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = {
          ...data,
          id: `appointment-${++id}`,
          createdAt: new Date(),
        };
        state.appointments.push(row);
        return row;
      }),
      findMany: jest.fn(() => state.appointments),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; coupleId: string } }) =>
          state.appointments.find(
            (appointment) =>
              appointment.id === where.id &&
              appointment.coupleId === where.coupleId,
          ) ?? null,
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const appointment = state.appointments.find(
            (row) => row.id === where.id,
          );
          if (!appointment) return null;
          Object.assign(appointment, data);
          return appointment;
        },
      ),
    },
    followUp: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = { ...data, id: `follow-up-${++id}`, completedAt: null };
        state.followUps.push(row);
        return row;
      }),
      findMany: jest.fn(() => state.followUps),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; coupleId: string } }) =>
          state.followUps.find(
            (followUp) =>
              followUp.id === where.id && followUp.coupleId === where.coupleId,
          ) ?? null,
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const followUp = state.followUps.find((row) => row.id === where.id);
          if (!followUp) return null;
          Object.assign(followUp, data);
          return followUp;
        },
      ),
    },
    followUpVisit: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = { ...data, id: `visit-${++id}`, createdAt: new Date() };
        state.visits.push(row);
        return row;
      }),
      findMany: jest.fn(() => state.visits),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; coupleId: string } }) =>
          state.visits.find(
            (visit) =>
              visit.id === where.id && visit.coupleId === where.coupleId,
          ) ?? null,
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const visit = state.visits.find((row) => row.id === where.id);
          if (!visit) return null;
          Object.assign(visit, data);
          return visit;
        },
      ),
    },
    pregnancyOutcome: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = { ...data, id: `pregnancy-${++id}`, createdAt: new Date() };
        state.pregnancies.push(row);
        return row;
      }),
      findMany: jest.fn(() => state.pregnancies),
    },
    treatmentRecord: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = { ...data, id: `treatment-${++id}`, createdAt: new Date() };
        state.treatments.push(row);
        return row;
      }),
    },
    investigation: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'synthetic-test',
          testName: 'Synthetic investigation',
          status: 'REVIEWED',
        },
      ]),
    },
    caseSheetVersion: {
      findMany: jest.fn().mockResolvedValue([{ section: 'femaleHistory' }]),
    },
    notification: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const row = {
          ...data,
          id: `notification-${++id}`,
          readAt: null,
          createdAt: new Date(),
        };
        state.notifications.push(row);
        return row;
      }),
      findMany: jest.fn(({ where }: { where: { userId: string } }) =>
        state.notifications.filter((row) => row.userId === where.userId),
      ),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; userId: string } }) =>
          state.notifications.find(
            (row) => row.id === where.id && row.userId === where.userId,
          ) ?? null,
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const notification = state.notifications.find(
            (row) => row.id === where.id,
          );
          if (!notification) return null;
          Object.assign(notification, data);
          return { id: notification.id, readAt: notification.readAt };
        },
      ),
    },
    auditLog: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        state.audits.push(data);
        return data;
      }),
    },
  };
  const prisma = {
    ...tx,
    $transaction: jest.fn(
      (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    ),
  };
  const requireCoupleAccess = jest.fn().mockResolvedValue(undefined);
  const service = new CareWorkflowService(
    prisma as never,
    { requireCoupleAccess } as never,
  );
  return { service, state, tx, requireCoupleAccess };
}

const sessionInput = {
  sessionDate: '2026-12-24',
  category: 'INFERTILITY',
  mode: 'IN_PERSON',
  participants: 'Both partners',
  consentRecordedBeforeStart: true,
  topics: ['UNDERSTANDING_INFERTILITY', 'EMOTIONAL_SUPPORT'],
  topicsFreeText: null,
  assessmentNotes: 'Synthetic private assessment note',
  counsellingProvided: 'Synthetic counselling provided',
  recommendations: 'Synthetic recommendation',
  summaryForCouple: 'Synthetic summary for the couple',
  referralRequired: 'YES',
  followUpRequired: 'YES',
  nextAppointmentDate: '2026-12-29',
};

describe('CareWorkflowService', () => {
  it('records a registered couple workflow through counselling, referral and live birth', async () => {
    const { service, state } = createHarness();
    const session = await service.createSession(
      counsellor,
      coupleId,
      sessionInput,
    );
    expect(session).toMatchObject({
      category: 'INFERTILITY',
      consentRecordedBeforeStart: true,
      status: SessionStatus.SCHEDULED,
    });
    expect(state.appointments).toHaveLength(1);
    expect(state.followUps).toHaveLength(1);
    expect(state.notifications[0]).toMatchObject({
      userId: counsellor.sub,
      titleCode: 'APPOINTMENT_SCHEDULED',
      bodyCode: 'APPOINTMENT_SCHEDULED',
    });

    await service.updateSessionStatus(
      counsellor,
      coupleId,
      String(session.id),
      { status: 'COMPLETED' },
    );
    const dueFollowUpId = String(state.followUps[0]?.id);
    const referral = await service.createReferral(counsellor, coupleId, {
      referralDate: '2026-12-25',
      referredTo: 'Synthetic specialist',
      specialistType: 'INFERTILITY_REPRODUCTIVE_MEDICINE',
      hospitalInstitution: 'Synthetic hospital',
      reason: 'Synthetic referral reason',
      priority: 'AMBER',
      investigationsAttached: ['synthetic-test'],
      appointmentDate: '2026-12-30',
    });
    expect(state.referralHistory).toHaveLength(1);
    expect(referral).toMatchObject({
      priority: 'AMBER',
      status: ReferralStatus.CREATED,
    });

    await service.updateReferralStatus(
      counsellor,
      coupleId,
      String(referral.id),
      {
        status: 'SENT',
        outcome: null,
        followUpNotes: 'Synthetic status note',
      },
    );
    expect(state.referralHistory).toHaveLength(2);
    expect(state.referralHistory[1]).toMatchObject({
      status: 'SENT',
      changedByUserId: counsellor.sub,
    });
    const slip = await service.getReferralSlip(
      counsellor,
      coupleId,
      String(referral.id),
    );
    expect(slip).toMatchObject({
      referralId: referral.referralId,
      couple: { coupleId: 'SL-WG-2026-000001-C' },
    });
    expect(slip).not.toHaveProperty('sexualHistory');
    expect(slip).not.toHaveProperty('partners');

    const followUp = await service.createFollowUpVisit(counsellor, coupleId, {
      followUpId: dueFollowUpId,
      visitDate: '2026-12-30',
      coupleAttended: 'YES',
      investigationsCompleted: 'YES',
      specialistConsultation: 'YES',
      treatmentInitiated: 'YES',
      treatmentInitiationDate: '2026-12-28',
      treatmentTypeText: 'Synthetic assisted reproduction',
      treatmentFacility: 'Synthetic facility',
      pregnancyAchieved: 'YES',
      pregnancyAchievedDate: '2026-12-29',
      pregnancyConfirmation: 'Synthetic confirmation method',
      pregnancyOutcome: 'LIVE_BIRTH',
      furtherReferralRequired: 'NO',
    });
    expect(followUp).toMatchObject({
      pregnancyAchieved: 'YES',
      pregnancyOutcome: PregnancyOutcomeType.LIVE_BIRTH,
      createdByUserId: counsellor.sub,
    });
    expect(state.visits).toHaveLength(1);
    expect(state.pregnancies).toHaveLength(1);
    expect(state.pregnancies[0]).toMatchObject({
      outcome: PregnancyOutcomeType.LIVE_BIRTH,
      achievedDate: new Date('2026-12-29T00:00:00.000Z'),
    });
    expect(state.treatments).toHaveLength(1);
    expect(state.followUps[0]).toMatchObject({ status: 'COMPLETED' });

    const workflow = await service.getWorkflow(counsellor, coupleId);
    expect(workflow.pathway).toEqual([
      { code: 'REGISTRATION', complete: true },
      { code: 'INITIAL_ASSESSMENT', complete: true },
      { code: 'INFORMATION_AND_EDUCATION', complete: true },
      { code: 'INDIVIDUALISED_COUNSELLING', complete: true },
      { code: 'REFERRAL', complete: true },
      { code: 'FOLLOW_UP', complete: true },
    ]);
    expect(workflow.registration).toMatchObject({
      registrationDate: '2026-12-20',
      historyStatus: 'COMPLETE',
    });
    expect(workflow.pregnancyOutcomes).toHaveLength(1);
    expect(workflow.followUpVisits).toHaveLength(1);
  });

  it('enforces role, couple scope and notification ownership', async () => {
    const { service, requireCoupleAccess } = createHarness();
    await expect(
      service.createSession(doctor, coupleId, sessionInput),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.getWorkflow({ ...counsellor, role: Role.ADMIN }, coupleId),
    ).rejects.toBeInstanceOf(ForbiddenException);

    requireCoupleAccess.mockRejectedValue(new NotFoundException());
    const outOfScopeOperations = [
      () => service.getWorkflow(counsellor, coupleId),
      () => service.createSession(counsellor, coupleId, {}),
      () => service.updateSessionStatus(counsellor, coupleId, 'session-id', {}),
      () => service.createAppointment(counsellor, coupleId, {}),
      () =>
        service.updateAppointmentStatus(
          counsellor,
          coupleId,
          'appointment-id',
          {},
        ),
      () => service.createReferral(counsellor, coupleId, {}),
      () =>
        service.updateReferralStatus(counsellor, coupleId, 'referral-id', {}),
      () => service.getReferralSlip(counsellor, coupleId, 'referral-id'),
      () => service.createFollowUpVisit(counsellor, coupleId, {}),
      () => service.getOverdueFollowUps(counsellor, coupleId),
    ];
    for (const operation of outOfScopeOperations) {
      await expect(operation()).rejects.toBeInstanceOf(NotFoundException);
    }

    await expect(
      service.getNotifications({ ...counsellor, role: Role.COUPLE }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows an in-scope doctor to schedule an appointment and follow-up', async () => {
    const { service, state, requireCoupleAccess } = createHarness();

    const appointment = await service.createAppointment(doctor, coupleId, {
      appointmentDate: '2026-12-30',
      purpose: 'Doctor verification follow-up',
      location: 'Synthetic PHC',
    });

    expect(requireCoupleAccess).toHaveBeenCalledWith(doctor, coupleId);
    expect(appointment).toMatchObject({
      coupleId,
      createdByUserId: doctor.sub,
      appointmentDate: new Date('2026-12-30T00:00:00.000Z'),
      status: 'SCHEDULED',
    });
    expect(state.followUps).toContainEqual(
      expect.objectContaining({
        coupleId,
        dueDate: new Date('2026-12-30T00:00:00.000Z'),
        status: 'PENDING',
      }),
    );
  });

  it('lets doctors manage follow-up plans and review counsellor visit updates', async () => {
    const { service, state } = createHarness();
    const plan = await service.createFollowUp(doctor, coupleId, {
      dueDate: '2027-01-12',
      reason: 'Review investigations',
      type: 'INVESTIGATION',
      priority: 'SOON',
      instructions: 'Bring reports',
    });
    expect(plan).toMatchObject({
      createdByUserId: doctor.sub,
      reason: 'Review investigations',
      type: 'INVESTIGATION',
    });

    await service.updateFollowUp(doctor, coupleId, String(plan.id), {
      dueDate: '2027-01-14',
      reason: 'Review completed investigations',
      priority: 'URGENT',
    });
    expect(state.followUps[0]).toMatchObject({
      updatedByUserId: doctor.sub,
      priority: 'URGENT',
    });

    await service.cancelFollowUp(doctor, coupleId, String(plan.id));
    expect(state.followUps[0]).toMatchObject({
      status: 'CANCELLED',
      updatedByUserId: doctor.sub,
    });

    const visit = await service.createFollowUpVisit(counsellor, coupleId, {
      visitDate: '2027-01-10',
      coupleAttended: 'YES',
      contactStatus: 'REACHED',
      progress: 'Completed the advised tests.',
    });
    expect(visit).toMatchObject({
      contactStatus: 'REACHED',
      progress: 'Completed the advised tests.',
    });
    await service.reviewFollowUpVisit(doctor, coupleId, String(visit.id), {
      clinicalRemarks: 'Review reports at next visit.',
    });
    expect(state.visits[0]).toMatchObject({
      reviewedByUserId: doctor.sub,
      clinicalRemarks: 'Review reports at next visit.',
    });
    await expect(
      service.createFollowUp(counsellor, coupleId, {}),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.reviewFollowUpVisit(counsellor, coupleId, String(visit.id), {}),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('only lists and marks notifications owned by the authenticated staff member', async () => {
    const { service, state } = createHarness();
    state.notifications.push({
      id: 'counsellor-notification',
      userId: counsellor.sub,
      titleCode: 'APPOINTMENT_SCHEDULED',
      bodyCode: 'APPOINTMENT_SCHEDULED',
      readAt: null,
      createdAt: new Date(),
    });

    expect(await service.getNotifications(doctor)).toEqual([]);
    await expect(
      service.markNotificationRead(doctor, 'counsellor-notification'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(await service.getNotifications(counsellor)).toHaveLength(1);
    await expect(
      service.markNotificationRead(counsellor, 'counsellor-notification'),
    ).resolves.toMatchObject({ id: 'counsellor-notification' });
  });

  it('rejects invalid category topics and unconfirmed pregnancy outcomes', async () => {
    const { service, state } = createHarness();
    await expect(
      service.createSession(counsellor, coupleId, {
        ...sessionInput,
        category: 'PSYCHOLOGICAL',
      }),
    ).rejects.toThrow();
    await expect(
      service.createFollowUpVisit(counsellor, coupleId, {
        visitDate: '2026-12-30',
        pregnancyAchieved: 'NO',
        pregnancyOutcome: 'LIVE_BIRTH',
      }),
    ).rejects.toThrow();
    expect(state.sessions).toHaveLength(0);
    expect(state.visits).toHaveLength(0);
  });

  it('normalizes blank optional form fields on follow-up visits', () => {
    expect(
      followUpVisitSchema.parse({
        followUpId: '',
        visitDate: '2026-12-30',
        pregnancyOutcome: '',
        contactStatus: '',
      }),
    ).toMatchObject({
      followUpId: null,
      pregnancyOutcome: null,
      contactStatus: null,
    });
  });
});
