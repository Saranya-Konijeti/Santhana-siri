import { Role } from '@prisma/client';
import { OrganisationService } from './organisation.service';

describe('OrganisationService scope', () => {
  const doctor = {
    sub: 'doctor-1',
    role: Role.DOCTOR,
    username: 'doctor',
    personId: null,
    forcePasswordChange: false,
  };
  const counsellor = { ...doctor, sub: 'counsellor-1', role: Role.COUNSELLOR };

  it('refuses a doctor from a couple outside an assigned PHC', async () => {
    const prisma = {
      couple: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 'couple-1', phcId: 'phc-other' }),
      },
      doctorAssignment: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    const audit = { append: jest.fn() };
    const service = new OrganisationService(prisma as never, audit as never);

    await expect(
      service.assignCouple(
        doctor,
        'couple-1',
        'counsellor-1',
        'Reassignment for clinic coverage',
      ),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('refuses a doctor from updating a counsellor outside assigned PHCs', async () => {
    const prisma = {
      counsellorProfile: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'counsellor-1',
          userId: 'user-1',
          phcAssignments: [{ phcId: 'phc-other' }],
        }),
      },
      doctorAssignment: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    const audit = { append: jest.fn() };
    const service = new OrganisationService(prisma as never, audit as never);

    await expect(
      service.updateCounsellor(doctor, 'counsellor-1', {
        designation: 'Changed',
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('allows a doctor to list only an assigned PHC', async () => {
    const prisma = {
      pHC: {
        findMany: jest.fn().mockResolvedValue([{ id: 'phc-1', code: 'PHC-1' }]),
      },
    };
    const audit = { append: jest.fn() };
    const service = new OrganisationService(prisma as never, audit as never);

    await expect(service.listPhcs(doctor)).resolves.toEqual([
      { id: 'phc-1', code: 'PHC-1' },
    ]);
  });

  it('limits counsellor PHC choices to active assignments', async () => {
    const findMany = jest
      .fn()
      .mockResolvedValue([{ id: 'phc-1', code: 'PHC-1' }]);
    const service = new OrganisationService(
      { pHC: { findMany } } as never,
      {} as never,
    );

    await expect(service.listPhcs(counsellor)).resolves.toEqual([
      { id: 'phc-1', code: 'PHC-1' },
    ]);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        archivedAt: null,
        counsellorAssignments: {
          some: {
            active: true,
            counsellor: { userId: counsellor.sub },
          },
        },
      },
      orderBy: { code: 'asc' },
    });
  });

  it('refuses counsellors from listing villages outside their assigned PHCs', async () => {
    const findMany = jest.fn();
    const service = new OrganisationService(
      {
        counsellorAssignment: { findFirst: jest.fn().mockResolvedValue(null) },
        village: { findMany },
      } as never,
      {} as never,
    );

    await expect(
      service.listVillages(counsellor, 'phc-other'),
    ).rejects.toMatchObject({ status: 404 });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('refuses non-admins from creating villages', async () => {
    const service = new OrganisationService({} as never, {} as never);

    await expect(
      service.createVillage(doctor, 'phc-1', { name: 'Test village' }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('limits doctor couple search to assigned PHCs and returns no names', async () => {
    type CoupleSearchQuery = {
      where: Record<string, unknown>;
      select: Record<string, unknown>;
      take: number;
    };
    let capturedQuery: CoupleSearchQuery | undefined;
    const coupleFindMany = jest.fn((query: CoupleSearchQuery) => {
      capturedQuery = query;
      return Promise.resolve([]);
    });
    const service = new OrganisationService(
      { couple: { findMany: coupleFindMany } } as never,
      {} as never,
    );

    await service.searchCouples(doctor, 'SL-WG');

    expect(capturedQuery?.where).toMatchObject({
      phc: { doctorAssignments: { some: { doctor: { userId: doctor.sub } } } },
    });
    expect(capturedQuery?.select).toMatchObject({
      id: true,
      coupleId: true,
      status: true,
      phc: { select: { code: true, name: true } },
    });
    expect(capturedQuery?.select).not.toHaveProperty('partners');
    expect(capturedQuery?.select).not.toHaveProperty('femaleName');
    expect(capturedQuery?.take).toBeLessThanOrEqual(20);
  });

  it('refuses counsellors from searching district-wide couples', async () => {
    const service = new OrganisationService({} as never, {} as never);

    await expect(
      service.searchCouples(counsellor, 'SL-WG'),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('refuses doctors from editing doctor profiles', async () => {
    const service = new OrganisationService({} as never, {} as never);

    await expect(
      service.updateDoctor(doctor, 'doctor-profile-1', { name: 'Changed' }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('refuses non-admins from updating facilities or assigning doctors', async () => {
    const service = new OrganisationService({} as never, {} as never);

    await expect(
      service.updatePhc(doctor, 'phc-1', { name: 'Changed PHC' }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      service.updateVillage(doctor, 'village-1', { name: 'Changed village' }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      service.assignDoctorToPhc(doctor, 'doctor-profile-1', 'phc-1'),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('shows doctors active teams with only in-scope member details', async () => {
    type TeamQuery = {
      where: { active: boolean };
      include: { members: { where: Record<string, unknown> } };
    };
    let capturedQuery: TeamQuery | undefined;
    const teamFindMany = jest.fn((query: TeamQuery) => {
      capturedQuery = query;
      return Promise.resolve([]);
    });
    const service = new OrganisationService(
      { counsellingTeam: { findMany: teamFindMany } } as never,
      {} as never,
    );

    await service.listTeams(doctor);

    expect(capturedQuery?.where).toEqual({ active: true });
    expect(capturedQuery?.include.members.where).toMatchObject({
      counsellor: {
        phcAssignments: {
          some: {
            active: true,
            phc: {
              doctorAssignments: {
                some: { active: true, doctor: { userId: doctor.sub } },
              },
            },
          },
        },
      },
    });
  });
});
