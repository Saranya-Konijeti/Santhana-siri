import { Role } from '@prisma/client';
import { RecordAccessService } from './record-access.service';

describe('RecordAccessService', () => {
  it('refuses the admin from clinical couple records', async () => {
    const service = new RecordAccessService({} as never);
    await expect(
      service.requireCoupleAccess(
        {
          sub: 'admin-1',
          role: Role.ADMIN,
          username: 'admin',
          personId: null,
          forcePasswordChange: false,
        },
        'couple-1',
      ),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('refuses a counsellor assigned to a different couple', async () => {
    const prisma = {
      coupleAssignment: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new RecordAccessService(prisma as never);
    await expect(
      service.requireCoupleAccess(
        {
          sub: 'counsellor-1',
          role: Role.COUNSELLOR,
          username: 'counsellor',
          personId: null,
          forcePasswordChange: false,
        },
        'couple-other',
      ),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('allows a couple to access only an own partner record', async () => {
    const prisma = {
      partnerProfile: {
        findFirst: jest.fn().mockResolvedValue({ id: 'partner-1' }),
      },
    };
    const service = new RecordAccessService(prisma as never);
    await expect(
      service.requireCoupleAccess(
        {
          sub: 'couple-1',
          role: Role.COUPLE,
          username: 'couple',
          personId: 'person-1',
          forcePasswordChange: false,
        },
        'couple-1',
      ),
    ).resolves.toBeUndefined();
  });

  it('refuses couples from aggregate scope', async () => {
    const service = new RecordAccessService({} as never);
    await expect(
      service.requireAggregateScope({
        sub: 'couple-1',
        role: Role.COUPLE,
        username: 'couple',
        personId: 'person-1',
        forcePasswordChange: false,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('limits doctor aggregates to assigned PHCs', () => {
    const service = new RecordAccessService({} as never);
    expect(
      service.getAggregateCoupleScope({
        sub: 'doctor-user',
        role: Role.DOCTOR,
        username: 'doctor',
        personId: null,
        forcePasswordChange: false,
      }),
    ).toEqual({
      phc: {
        doctorAssignments: {
          some: { active: true, doctor: { userId: 'doctor-user' } },
        },
      },
    });
  });

  it('limits counsellor aggregates to actively assigned couples', () => {
    const service = new RecordAccessService({} as never);
    expect(
      service.getAggregateCoupleScope({
        sub: 'counsellor-user',
        role: Role.COUNSELLOR,
        username: 'counsellor',
        personId: null,
        forcePasswordChange: false,
      }),
    ).toEqual({
      assignments: {
        some: {
          active: true,
          counsellor: { userId: 'counsellor-user' },
        },
      },
    });
  });

  it('refuses couple accounts from aggregate couple scope', () => {
    const service = new RecordAccessService({} as never);
    expect(() =>
      service.getAggregateCoupleScope({
        sub: 'couple-user',
        role: Role.COUPLE,
        username: 'couple',
        personId: 'person-1',
        forcePasswordChange: false,
      }),
    ).toThrow();
  });
});
