import { CoupleStatus, Role } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import { coupleRegistrationSchema } from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { CouplesService } from './couples.service';

const counsellor: AuthPrincipal = {
  sub: 'counsellor-user-1',
  role: Role.COUNSELLOR,
  username: 'synthetic.counsellor',
  personId: null,
  forcePasswordChange: false,
};

const registrationInput = {
  femaleName: 'Synthetic Female',
  femaleAge: 28,
  maleName: 'Synthetic Male',
  maleAge: 31,
  contactNumber: '+91 90000 12345',
  phcId: 'c1234567890123456789012345',
  villageId: 'c1234567890123456789012346',
  registrationDate: '2026-12-25',
  address: 'Synthetic address for registration',
  consanguineousMarriage: 'NOT_ASKED' as const,
  femaleConsent: true as const,
  maleConsent: true as const,
  consentLanguage: 'en' as const,
};

describe('CouplesService registration', () => {
  it('rejects non-counsellors from duplicate checks and registration', async () => {
    const transaction = jest.fn();
    const service = new CouplesService(
      { $transaction: transaction } as never,
      {} as never,
    );
    const doctor = { ...counsellor, role: Role.DOCTOR };

    await expect(
      service.checkDuplicates(doctor, registrationInput),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      service.register(doctor, registrationInput),
    ).rejects.toMatchObject({ status: 403 });
    await expect(service.listMyCouples(doctor)).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      service.getCoupleOverview(doctor, 'couple-1'),
    ).rejects.toMatchObject({ status: 403 });
    expect(transaction).not.toHaveBeenCalled();
  });

  it('does not disclose out-of-scope duplicate identities', async () => {
    const service = new CouplesService(
      {
        counsellorAssignment: {
          findFirst: jest.fn().mockResolvedValue({ id: 'assignment-1' }),
        },
        coupleRegistration: {
          findMany: jest.fn().mockResolvedValue([
            {
              couple: {
                phcId: 'phc-other',
                assignments: [{ counsellor: { userId: 'other-user' } }],
              },
            },
          ]),
        },
      } as never,
      {} as never,
    );

    await expect(
      service.checkDuplicates(counsellor, registrationInput),
    ).resolves.toEqual({
      possibleMatch: true,
      requiresDoctorReview: true,
    });
  });

  it('requires a continuation reason for an in-scope possible duplicate', async () => {
    const tx = {
      counsellorAssignment: {
        findFirst: jest.fn().mockResolvedValue({ id: 'assignment-1' }),
      },
      coupleRegistration: {
        findMany: jest.fn().mockResolvedValue([
          {
            couple: {
              phcId: registrationInput.phcId,
              assignments: [{ counsellor: { userId: counsellor.sub } }],
            },
          },
        ]),
      },
      $queryRaw: jest.fn(),
    };
    const service = new CouplesService(
      {
        $transaction: jest.fn(
          (callback: (transaction: typeof tx) => Promise<unknown>) =>
            callback(tx),
        ),
      } as never,
      {} as never,
    );
    const input = coupleRegistrationSchema.parse(registrationInput);

    await expect(service.register(counsellor, input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it('limits couple listings and overviews to the authenticated counsellor', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const findUnique = jest.fn();
    const requireCoupleAccess = jest.fn().mockRejectedValue({ status: 404 });
    const service = new CouplesService(
      { couple: { findMany, findUnique } } as never,
      { requireCoupleAccess } as never,
    );

    await service.listMyCouples(counsellor);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          archivedAt: null,
          assignments: {
            some: {
              active: true,
              counsellor: { userId: counsellor.sub },
            },
          },
        },
      }),
    );
    await expect(
      service.getCoupleOverview(counsellor, 'outside-couple'),
    ).rejects.toMatchObject({ status: 404 });
    expect(requireCoupleAccess).toHaveBeenCalledWith(
      counsellor,
      'outside-couple',
    );
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects an out-of-range partner age and an impossible calendar date', () => {
    expect(() =>
      coupleRegistrationSchema.parse({
        ...registrationInput,
        femaleAge: 17,
      }),
    ).toThrow();
    expect(() =>
      coupleRegistrationSchema.parse({
        ...registrationInput,
        dateOfMarriage: '2026-02-30',
      }),
    ).toThrow();
  });

  it('leaves no records when an in-transaction registration step fails', async () => {
    const tables: Record<string, unknown[]> = {
      couples: [],
      people: [],
      users: [],
      partners: [],
      registrations: [],
      assignments: [],
      assignmentHistory: [],
      consents: [],
      audit: [],
    };
    const ids = [
      'SL-WG-2026-000131-C',
      'SLP-WG-2026-000131-A',
      'SLP-WG-2026-000132-B',
    ];
    const tx = {
      counsellorAssignment: {
        findFirst: jest.fn().mockResolvedValue({ id: 'phc-assignment-1' }),
      },
      coupleRegistration: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(({ data }: { data: unknown }) => {
          tables.registrations.push(data);
          return Promise.resolve(undefined);
        }),
      },
      $queryRaw: jest.fn(() => Promise.resolve([{ id: ids.shift() ?? '' }])),
      couple: {
        create: jest.fn(({ data }: { data: { id: string } }) => {
          tables.couples.push(data);
          return Promise.resolve({
            id: 'couple-record-1',
            coupleId: data.id,
          });
        }),
      },
      person: {
        create: jest.fn(({ data }: { data: { id?: string } }) => {
          const row = { ...data, id: `person-${tables.people.length + 1}` };
          tables.people.push(row);
          return Promise.resolve(row);
        }),
      },
      user: {
        create: jest.fn(({ data }: { data: unknown }) => {
          const row = { data, id: `user-${tables.users.length + 1}` };
          tables.users.push(row);
          return Promise.resolve(row);
        }),
      },
      partnerProfile: {
        createMany: jest.fn(({ data }: { data: unknown[] }) => {
          tables.partners.push(...data);
          return Promise.resolve({ count: data.length });
        }),
      },
      counsellorProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: 'counsellor-profile-1' }),
      },
      coupleAssignment: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          tables.assignments.push(data);
          return Promise.resolve({ ...data, id: 'assignment-1' });
        }),
      },
      coupleAssignmentHistory: {
        create: jest.fn(({ data }: { data: unknown }) => {
          tables.assignmentHistory.push(data);
          return Promise.resolve(undefined);
        }),
      },
      consentRecord: {
        createMany: jest
          .fn()
          .mockRejectedValue(new Error('Consent write failed')),
      },
      auditLog: {
        create: jest.fn(({ data }: { data: unknown }) => {
          tables.audit.push(data);
          return Promise.resolve(undefined);
        }),
      },
    };
    const transaction = jest.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) => {
        try {
          return await callback(tx);
        } catch (error) {
          for (const rows of Object.values(tables)) rows.length = 0;
          throw error;
        }
      },
    );
    const service = new CouplesService(
      { $transaction: transaction } as never,
      {} as never,
    );

    await expect(
      service.register(counsellor, registrationInput),
    ).rejects.toThrow('Consent write failed');
    expect(Object.values(tables).every((rows) => rows.length === 0)).toBe(true);
    expect(transaction).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ isolationLevel: 'Serializable' }),
    );
  });

  it('stores calculated durations, consent, both accounts, and a single active assignment', async () => {
    const writes: Record<string, unknown[]> = {
      people: [],
      users: [],
      registration: [],
      consent: [],
      assignments: [],
    };
    const tx = {
      counsellorAssignment: {
        findFirst: jest.fn().mockResolvedValue({ id: 'phc-assignment-1' }),
      },
      coupleRegistration: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(({ data }: { data: unknown }) => {
          writes.registration.push(data);
          return Promise.resolve(data);
        }),
      },
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ id: 'SL-WG-2026-000131-C' }])
        .mockResolvedValueOnce([{ id: 'SLP-WG-2026-000131-A' }])
        .mockResolvedValueOnce([{ id: 'SLP-WG-2026-000132-B' }]),
      couple: {
        create: jest.fn().mockResolvedValue({
          id: 'couple-record-1',
          coupleId: 'SL-WG-2026-000131-C',
        }),
      },
      person: {
        create: jest.fn(({ data }: { data: unknown }) => {
          const row = {
            ...(data as object),
            id: `person-${writes.people.length + 1}`,
          };
          writes.people.push(row);
          return Promise.resolve(row);
        }),
      },
      user: {
        create: jest.fn(({ data }: { data: unknown }) => {
          writes.users.push(data);
          return Promise.resolve({ id: `user-${writes.users.length}` });
        }),
      },
      partnerProfile: { createMany: jest.fn().mockResolvedValue({ count: 2 }) },
      counsellorProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: 'counsellor-profile-1' }),
      },
      coupleAssignment: {
        create: jest.fn(({ data }: { data: unknown }) => {
          writes.assignments.push(data);
          return Promise.resolve({ id: 'assignment-1' });
        }),
      },
      coupleAssignmentHistory: { create: jest.fn().mockResolvedValue({}) },
      consentRecord: {
        createMany: jest.fn(({ data }: { data: unknown[] }) => {
          writes.consent.push(...data);
          return Promise.resolve({ count: data.length });
        }),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    const service = new CouplesService(
      {
        $transaction: jest.fn(
          (callback: (transaction: typeof tx) => Promise<unknown>) =>
            callback(tx),
        ),
      } as never,
      {} as never,
    );

    const result = await service.register(counsellor, {
      ...registrationInput,
      dateOfMarriage: '2024-06-20',
      cohabitationStartDate: '2024-03-10',
    });

    expect(tx.couple.create).toHaveBeenCalledWith({
      data: {
        coupleId: 'SL-WG-2026-000131-C',
        status: CoupleStatus.REGISTERED,
        phcId: registrationInput.phcId,
        villageId: registrationInput.villageId,
      },
      select: { id: true, coupleId: true },
    });
    expect(writes.registration[0]).toMatchObject({
      durationOfMarriageMonths: 30,
      durationOfCohabitationMonths: 33,
      contactNumber: '919000012345',
    });
    expect(writes.people).toHaveLength(2);
    expect(writes.users).toHaveLength(1);
    expect(writes.consent).toHaveLength(2);
    expect(writes.assignments).toHaveLength(1);
    expect(result.username).toBe(result.coupleId);
    expect(writes.users[0]).toMatchObject({
      username: result.coupleId,
      role: Role.COUPLE,
      forcePasswordChange: true,
    });
  });
});
