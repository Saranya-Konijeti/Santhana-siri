import { NotFoundException } from '@nestjs/common';
import { CoupleStatus, Role } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { AnalyticsFilter } from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { AnalyticsService } from './analytics.service';

function registeredCouple(id: string, registrationDate: Date) {
  return {
    id,
    coupleId: `SL-${id}`,
    status: CoupleStatus.REGISTERED,
    createdAt: registrationDate,
    registration: { registrationDate, infertilityType: 'UNKNOWN' },
    phc: { id: 'phc-1', code: 'PHC-1', name: 'Example PHC' },
    village: { id: 'village-1', name: 'Example village' },
    maleHistory: null,
    femaleHistory: null,
    examinations: [],
    investigations: [],
    referrals: [],
    managementPlan: [],
    caseSummary: null,
    treatmentRecords: [],
    pregnancyOutcomes: [],
    counsellingSessions: [],
    reports: [],
    appointments: [],
    followUps: [],
    followUpVisits: [],
  };
}

const principal: AuthPrincipal = {
  sub: 'doctor-user',
  role: Role.DOCTOR,
  username: 'doctor',
  personId: null,
  forcePasswordChange: false,
};
const filter: AnalyticsFilter = {
  from: '2026-01-01',
  to: '2026-12-31',
};

describe('AnalyticsService', () => {
  it('changes registration chart and PHC totals when source registrations change', async () => {
    const jan = new Date('2026-03-10T00:00:00.000Z');
    const feb = new Date('2026-03-14T00:00:00.000Z');
    const findManyArguments: Prisma.CoupleFindManyArgs[] = [];
    const responses: unknown[][] = [
      [registeredCouple('1', jan)],
      [],
      [registeredCouple('1', jan), registeredCouple('2', feb)],
      [],
    ];
    const findMany = jest.fn((args: Prisma.CoupleFindManyArgs) => {
      findManyArguments.push(args);
      return Promise.resolve(responses.shift() ?? []);
    });
    const prisma = {
      couple: { findMany },
      visitorAnalytics: { findMany: jest.fn() },
      doctorAssignment: {
        findMany: jest.fn().mockResolvedValue([{ phcId: 'phc-1' }]),
      },
      counsellorProfile: { count: jest.fn().mockResolvedValue(2) },
    };
    const recordAccess = {
      getAggregateCoupleScope: jest.fn().mockReturnValue({ phcId: 'phc-1' }),
    };
    const service = new AnalyticsService(
      prisma as never,
      recordAccess as never,
      {} as never,
    );

    const first = await service.getDashboard(principal, filter);
    const second = await service.getDashboard(principal, filter);

    expect(
      first.registrationsByMonth.find((item) => item.month === '2026-03'),
    ).toEqual({ month: '2026-03', count: 1 });
    expect(
      second.registrationsByMonth.find((item) => item.month === '2026-03'),
    ).toEqual({ month: '2026-03', count: 2 });
    expect(second.phcBreakdown).toEqual([
      { phcId: 'phc-1', label: 'PHC-1 — Example PHC', count: 2 },
    ]);
    const where = findManyArguments[0].where;
    const scopedConditions: Prisma.CoupleWhereInput[] = [];
    if (where && !Array.isArray(where) && where.AND) {
      if (Array.isArray(where.AND)) {
        scopedConditions.push(...where.AND);
      } else {
        scopedConditions.push(where.AND);
      }
    }
    expect(scopedConditions).toContainEqual({ phcId: 'phc-1' });
    expect(JSON.stringify(second)).not.toContain('coupleId');
  });

  it('refuses couple accounts before reading aggregate records', async () => {
    const findMany = jest.fn();
    const service = new AnalyticsService(
      { couple: { findMany } } as never,
      {
        getAggregateCoupleScope: () => {
          throw new NotFoundException();
        },
      } as never,
      {} as never,
    );
    await expect(
      service.getDashboard({ ...principal, role: Role.COUPLE }, filter),
    ).rejects.toMatchObject({ status: 404 });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('does not create announcements for a non-admin account', async () => {
    const create = jest.fn();
    const service = new AnalyticsService(
      { announcement: { create } } as never,
      {} as never,
      {} as never,
    );
    await expect(
      service.createAnnouncement(principal, {
        titleEnglish: 'Test',
        titleTelugu: 'పరీక్ష',
        bodyEnglish: 'Notice',
        bodyTelugu: 'ప్రకటన',
        published: true,
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(create).not.toHaveBeenCalled();
  });

  it('records an audit event when an administrator publishes an announcement', async () => {
    const announcement = {
      id: 'announcement-1',
      published: true,
    };
    const createArguments: Prisma.AnnouncementCreateArgs[] = [];
    const create = jest.fn((args: Prisma.AnnouncementCreateArgs) => {
      createArguments.push(args);
      return Promise.resolve(announcement);
    });
    const append = jest.fn().mockResolvedValue(undefined);
    const service = new AnalyticsService(
      { announcement: { create } } as never,
      {} as never,
      { append } as never,
    );

    await service.createAnnouncement(
      { ...principal, role: Role.ADMIN },
      {
        titleEnglish: 'Service hours',
        titleTelugu: 'సేవా సమయాలు',
        bodyEnglish: 'The programme office is open.',
        bodyTelugu: 'కార్యక్రమ కార్యాలయం తెరిచి ఉంది.',
        published: true,
      },
    );

    expect(createArguments[0].data).toMatchObject({
      approvedByUserId: 'doctor-user',
      published: true,
    });
    expect(append).toHaveBeenCalledWith({
      actorUserId: 'doctor-user',
      action: 'ANNOUNCEMENT_PUBLISHED',
      entityType: 'ANNOUNCEMENT',
      entityId: 'announcement-1',
    });
  });

  it('audits register exports without recording filter or row contents', async () => {
    const append = jest.fn().mockResolvedValue(undefined);
    const service = new AnalyticsService(
      {} as never,
      {} as never,
      { append } as never,
    );

    await service.auditRegisterExport(principal);

    expect(append).toHaveBeenCalledWith({
      actorUserId: 'doctor-user',
      action: 'EXPORT',
      entityType: 'PHC_REGISTER',
    });
  });

  it('returns exactly the approved PHC register columns', async () => {
    const registrationDate = new Date('2026-03-10T00:00:00.000Z');
    const service = new AnalyticsService(
      {
        couple: {
          findMany: jest
            .fn()
            .mockResolvedValue([registeredCouple('1', registrationDate)]),
        },
      } as never,
      {
        getAggregateCoupleScope: jest.fn().mockReturnValue({}),
      } as never,
      {} as never,
    );

    const [row] = await service.getRegister(principal, {
      from: '2026-01-01',
      to: '2026-12-31',
    });

    expect(Object.keys(row)).toEqual([
      'coupleId',
      'registrationDate',
      'phc',
      'infertilityType',
      'maleAssessmentStatus',
      'femaleAssessmentStatus',
      'investigationStatus',
      'referralStatus',
      'followUpStatus',
    ]);
    expect(row).not.toHaveProperty('village');
  });
});
