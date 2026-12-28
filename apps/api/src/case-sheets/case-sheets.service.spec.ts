import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role, Sex } from '@prisma/client';
import {
  femaleHistorySchema,
  lifestyleHistorySchema,
  maleHistorySchema,
  presentingComplaintHistorySchema,
  sexualHistorySchema,
  type CaseSheetHistorySave,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { CaseSheetsService } from './case-sheets.service';

const counsellor: AuthPrincipal = {
  sub: 'synthetic-counsellor',
  role: Role.COUNSELLOR,
  username: 'synthetic.counsellor',
  personId: null,
  forcePasswordChange: false,
};
const coupleId = 'synthetic-couple';

function createHarness() {
  const state: {
    registration: Record<string, unknown> | null;
    female: Record<string, unknown> | null;
    obstetric: Record<string, unknown>[];
    male: Record<string, unknown> | null;
    sexual: Record<string, unknown> | null;
    lifestyle: Record<string, unknown>[];
    versions: Record<string, unknown>[];
    consents: Record<string, unknown>[];
    audit: Record<string, unknown>[];
  } = {
    registration: { coupleId },
    female: null,
    obstetric: [],
    male: null,
    sexual: null,
    lifestyle: [],
    versions: [],
    consents: [],
    audit: [],
  };
  let versionId = 0;
  const tx = {
    coupleRegistration: {
      findUnique: jest.fn(() => state.registration),
      update: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        state.registration = { ...state.registration, ...data };
        return state.registration;
      }),
    },
    femaleMedicalHistory: {
      findUnique: jest.fn(() => state.female),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.female = { ...(state.female ?? create), ...update };
          return state.female;
        },
      ),
    },
    obstetricHistory: {
      findMany: jest.fn(() => state.obstetric),
      deleteMany: jest.fn(() => {
        state.obstetric = [];
        return { count: 0 };
      }),
      createMany: jest.fn(({ data }: { data: Record<string, unknown>[] }) => {
        state.obstetric.push(...data);
        return { count: data.length };
      }),
    },
    maleMedicalHistory: {
      findUnique: jest.fn(() => state.male),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.male = { ...(state.male ?? create), ...update };
          return state.male;
        },
      ),
    },
    sexualHistory: {
      findUnique: jest.fn(() => state.sexual),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.sexual = { ...(state.sexual ?? create), ...update };
          return state.sexual;
        },
      ),
    },
    lifestyleHistory: {
      findMany: jest.fn(() => state.lifestyle),
      upsert: jest.fn(
        ({
          where,
          create,
          update,
        }: {
          where: { coupleId_partnerSex: { partnerSex: Sex } };
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          const index = state.lifestyle.findIndex(
            (row) => row.partnerSex === where.coupleId_partnerSex.partnerSex,
          );
          const row = {
            ...(index >= 0 ? state.lifestyle[index] : create),
            ...update,
          };
          if (index >= 0) state.lifestyle[index] = row;
          else state.lifestyle.push(row);
          return row;
        },
      ),
    },
    caseSheetVersion: {
      findFirst: jest.fn(({ where }: { where: { section: string } }) => {
        const sectionVersions = state.versions
          .filter((version) => version.section === where.section)
          .sort(
            (left, right) =>
              Number(right.versionNumber) - Number(left.versionNumber),
          );
        const latest = sectionVersions[0];
        return latest
          ? {
              versionNumber: latest.versionNumber,
              signedLocked: latest.signedLocked,
            }
          : null;
      }),
      findMany: jest.fn(() =>
        [...state.versions]
          .sort(
            (left, right) =>
              new Date(String(right.changedAt)).getTime() -
              new Date(String(left.changedAt)).getTime(),
          )
          .map(
            ({
              id,
              section,
              versionNumber,
              changedByUserId,
              changedAt,
              changeSummary,
              signedLocked,
            }) => ({
              id,
              section,
              versionNumber,
              changedByUserId,
              changedAt,
              changeSummary,
              signedLocked,
            }),
          ),
      ),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const version = {
          ...data,
          id: `version-${++versionId}`,
          changedAt: new Date(),
          signedLocked: false,
        };
        state.versions.push(version);
        return version;
      }),
    },
    user: {
      findMany: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.map((id) => ({
          id,
          role: Role.COUNSELLOR,
          username: id,
          person: { name: 'Synthetic Counsellor' },
        })),
      ),
    },
    partnerProfile: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { personId: 'female-person' },
          { personId: 'male-person' },
        ]),
    },
    consentRecord: {
      findMany: jest.fn(() => state.consents),
      createMany: jest.fn(({ data }: { data: Record<string, unknown>[] }) => {
        state.consents.push(...data);
        return { count: data.length };
      }),
    },
    auditLog: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        state.audit.push(data);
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
  const append = jest.fn().mockResolvedValue(undefined);
  const service = new CaseSheetsService(
    prisma as never,
    { requireCoupleAccess } as never,
    {
      get: jest.fn().mockReturnValue(Buffer.alloc(32, 11).toString('base64')),
    } as never,
    { append } as never,
  );

  return { service, state, tx, requireCoupleAccess, append };
}

const presentingData = presentingComplaintHistorySchema.parse({
  presentingPrimaryReason: 'Synthetic primary concern',
  unableToConceive: 'YES',
  recurrentPregnancyLoss: 'NO',
  irregularMenstruation: 'NOT_ASKED',
  previousInfertilityTreatment: 'YES',
  infertilityType: 'PRIMARY',
  infertilityDuration: '2-5_YEARS',
  regularUnprotectedIntercourse: 'YES',
  intercourseFrequency: '1-2_PER_WEEK',
  timedAroundFertileWindow: 'NO',
  previousFertilityConsultation: 'GOVERNMENT_FACILITY',
  previousInvestigations: 'Synthetic investigation history',
  previousTreatment: 'Synthetic prior treatment',
  previousInfertilityDiagnosis: 'Synthetic prior diagnosis',
  otherReason: 'Synthetic other reason',
});

const femaleData = femaleHistorySchema.parse({
  ageAtMenarche: 12,
  cycleRegularity: 'REGULAR',
  cycleIntervalDays: 28,
  bleedingDurationDays: 5,
  menstrualFlow: 'NORMAL',
  dysmenorrhoea: 'YES',
  intermenstrualBleeding: 'NO',
  amenorrhoea: 'NOT_ASKED',
  lastMenstrualPeriod: '2026-10-15',
  pcosFeatures: 'YES',
  hirsutismOrAcne: 'NO',
  galactorrhoea: 'NOT_ASKED',
  hotFlushes: 'NO',
  thyroidDisorder: 'YES',
  previousPid: 'NO',
  tuberculosisHistory: 'NOT_ASKED',
  endometriosis: 'YES',
  pelvicPain: 'NO',
  stiHistory: 'NOT_ASKED',
  abdominalPelvicSurgery: 'YES',
  chemotherapyRadiotherapy: 'NO',
  ectopicPregnancy: 'NOT_ASKED',
  miscarriage: 'YES',
  mtp: 'NO',
  stillbirth: 'NOT_ASKED',
  caesareanSection: 'YES',
  uterineOvarianSurgery: 'NO',
  pregnancyComplications: 'Synthetic complication details',
  otherRelevantHistory: 'Synthetic other female history',
  obstetricHistory: [
    {
      year: 2020,
      outcome: 'Live birth',
      modeOfDelivery: 'Vaginal',
      additionalDetails: 'Synthetic first record',
    },
    {
      year: 2023,
      outcome: 'Miscarriage',
      modeOfDelivery: 'Not applicable',
      additionalDetails: 'Synthetic second record',
    },
  ],
});

const maleData = maleHistorySchema.parse({
  previousPaternity: 'NOT_ASKED',
  undescendedTestis: 'NO',
  mumpsOrchitis: 'YES',
  testicularInjurySurgery: 'NO',
  genitalInfectionSti: 'NOT_ASKED',
  varicoceleDiagnosed: 'YES',
  erectileDysfunction: 'NO',
  ejaculatoryProblems: 'YES',
  reducedLibido: 'NO',
  genitalUrinarySurgery: 'NOT_ASKED',
  diabetesMellitus: 'YES',
  hypertension: 'NO',
  tuberculosis: 'NOT_ASKED',
  chemotherapyRadiotherapy: 'YES',
  testosteroneAnabolicSteroidUse: 'NO',
  regularMedication: 'Synthetic regular medication',
  occupationalHeatExposure: 'YES',
  pubertalHistory: 'Synthetic pubertal history',
  herniaRepair: 'NO',
  feverPastThreeMonths: 'NOT_ASKED',
  recreationalDrugs: 'NO',
  otherRelevantHistory: 'Synthetic other male history',
});

const sexualData = sexualHistorySchema.parse({
  consentRecorded: true,
  femaleConsent: true,
  maleConsent: true,
  consentLanguage: 'en',
  intercourseFrequency: 'Synthetic frequency details',
  painDuringIntercourse: 'NO',
  erectileOrEjaculatoryDifficulties: 'NOT_ASKED',
  vaginalDryness: 'NO',
  sexualDysfunctionAffectingConception: 'YES',
  pastContraceptiveUse: 'Synthetic contraceptive history',
  traumaOrSafetyConcern: 'Synthetic restricted concern',
  femalePrivateNotes: 'Synthetic female private note',
  malePrivateNotes: 'Synthetic male private note',
});

const lifestyleData = lifestyleHistorySchema.parse({
  female: {
    smokingTobacco: 'NO',
    alcohol: 'NOT_ASKED',
    obesityStatus: 'Synthetic female weight status',
    physicalInactivity: 'YES',
    occupationalChemicalExposure: 'NO',
    chronicStressSleepDisturbance: 'YES',
    familyInfertility: 'NO',
    familyPrematureMenopause: 'NOT_ASKED',
    geneticCongenitalDisorders: 'NO',
    psychosocialHistory: 'Synthetic female psychosocial history',
    emotionalConcerns: 'Synthetic female emotional concern',
    socialConcerns: 'Synthetic female social concern',
    culturalConcerns: 'Synthetic female cultural concern',
    financialConcerns: 'Synthetic female financial concern',
  },
  male: {
    smokingTobacco: 'YES',
    alcohol: 'NO',
    obesityStatus: 'Synthetic male weight status',
    physicalInactivity: 'NOT_ASKED',
    occupationalChemicalExposure: 'YES',
    chronicStressSleepDisturbance: 'NO',
    familyInfertility: 'YES',
    familyPrematureMenopause: 'NO',
    geneticCongenitalDisorders: 'NOT_ASKED',
    psychosocialHistory: 'Synthetic male psychosocial history',
    emotionalConcerns: 'Synthetic male emotional concern',
    socialConcerns: 'Synthetic male social concern',
    culturalConcerns: 'Synthetic male cultural concern',
    financialConcerns: 'Synthetic male financial concern',
  },
});

const allSectionSaves: CaseSheetHistorySave[] = [
  { section: 'presentingComplaint', expectedVersion: 0, data: presentingData },
  { section: 'femaleHistory', expectedVersion: 0, data: femaleData },
  { section: 'maleHistory', expectedVersion: 0, data: maleData },
  { section: 'sexualHistory', expectedVersion: 0, data: sexualData },
  { section: 'lifestyleHistory', expectedVersion: 0, data: lifestyleData },
];

describe('CaseSheetsService history', () => {
  it('saves and reads back every history field, including ordered obstetric records', async () => {
    const { service, state } = createHarness();

    for (const input of allSectionSaves) {
      await service.saveHistory(counsellor, coupleId, input);
    }

    const result = await service.getHistory(counsellor, coupleId);
    expect(result.presentingComplaint).toEqual(presentingData);
    expect(result.femaleHistory).toEqual(femaleData);
    expect(result.maleHistory).toEqual(maleData);
    expect(result.sexualHistory).toEqual({
      consentRecorded: true,
      consentLanguage: 'en',
      intercourseFrequency: sexualData.intercourseFrequency,
      painDuringIntercourse: sexualData.painDuringIntercourse,
      erectileOrEjaculatoryDifficulties:
        sexualData.erectileOrEjaculatoryDifficulties,
      vaginalDryness: sexualData.vaginalDryness,
      sexualDysfunctionAffectingConception:
        sexualData.sexualDysfunctionAffectingConception,
      pastContraceptiveUse: sexualData.pastContraceptiveUse,
      traumaOrSafetyConcern: sexualData.traumaOrSafetyConcern,
      femalePrivateNotes: sexualData.femalePrivateNotes,
      malePrivateNotes: sexualData.malePrivateNotes,
    });
    expect(result.lifestyleHistory).toEqual(lifestyleData);
    expect(state.obstetric.map((record) => record.position)).toEqual([0, 1]);
    expect(result.sectionVersions).toEqual({
      presentingComplaint: 1,
      femaleHistory: 1,
      maleHistory: 1,
      sexualHistory: 1,
      lifestyleHistory: 1,
    });
    expect(state.consents).toHaveLength(2);
    expect(state.versions).toHaveLength(5);
    const sexualSnapshot = state.versions.find(
      (version) => version.section === 'sexualHistory',
    )?.snapshot;
    expect(sexualSnapshot).toHaveProperty('format', 'aes-256-gcm-v1');
    expect(JSON.stringify(sexualSnapshot)).not.toContain(
      sexualData.femalePrivateNotes,
    );
  });

  it('keeps unanswered clinical questions as NOT_ASKED after saving drafts', async () => {
    const { service } = createHarness();
    const emptySectionSaves: CaseSheetHistorySave[] = [
      {
        section: 'presentingComplaint',
        expectedVersion: 0,
        data: presentingComplaintHistorySchema.parse({}),
      },
      {
        section: 'femaleHistory',
        expectedVersion: 0,
        data: femaleHistorySchema.parse({}),
      },
      {
        section: 'maleHistory',
        expectedVersion: 0,
        data: maleHistorySchema.parse({}),
      },
      {
        section: 'sexualHistory',
        expectedVersion: 0,
        data: sexualHistorySchema.parse({
          consentRecorded: true,
          femaleConsent: true,
          maleConsent: true,
          consentLanguage: 'te',
        }),
      },
      {
        section: 'lifestyleHistory',
        expectedVersion: 0,
        data: lifestyleHistorySchema.parse({ female: {}, male: {} }),
      },
    ];
    for (const input of emptySectionSaves) {
      await service.saveHistory(counsellor, coupleId, input);
    }

    const result = await service.getHistory(counsellor, coupleId);
    expect(result.presentingComplaint.unableToConceive).toBe('NOT_ASKED');
    expect(result.femaleHistory.dysmenorrhoea).toBe('NOT_ASKED');
    expect(result.maleHistory.previousPaternity).toBe('NOT_ASKED');
    expect(result.sexualHistory.painDuringIntercourse).toBe('NOT_ASKED');
    expect(result.lifestyleHistory.female.smokingTobacco).toBe('NOT_ASKED');
    expect(result.lifestyleHistory.male.alcohol).toBe('NOT_ASKED');
  });

  it('refuses admin and partner roles from reading and saving history', async () => {
    const { service, requireCoupleAccess } = createHarness();
    for (const principal of [
      { ...counsellor, role: Role.ADMIN },
      { ...counsellor, role: Role.COUPLE },
    ]) {
      await expect(
        service.getHistory(principal, coupleId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.saveHistory(principal, coupleId, allSectionSaves[0]),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
    await expect(
      service.saveHistory(
        { ...counsellor, role: Role.DOCTOR },
        coupleId,
        allSectionSaves[0],
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(requireCoupleAccess).not.toHaveBeenCalled();
  });

  it('refuses assigned-staff API access when the record is out of scope', async () => {
    const { service, requireCoupleAccess } = createHarness();
    requireCoupleAccess.mockRejectedValue(new NotFoundException());

    await expect(
      service.getHistory(counsellor, coupleId),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.saveHistory(counsellor, coupleId, allSectionSaves[0]),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(requireCoupleAccess).toHaveBeenCalledTimes(2);
  });

  it('rejects stale saves without replacing the current section', async () => {
    const { service, state } = createHarness();
    await service.saveHistory(counsellor, coupleId, allSectionSaves[0]);

    await expect(
      service.saveHistory(counsellor, coupleId, allSectionSaves[0]),
    ).rejects.toMatchObject({ status: 409 });
    expect(state.registration).toMatchObject({
      presentingPrimaryReason: presentingData.presentingPrimaryReason,
    });
    expect(state.versions).toHaveLength(1);
  });
});
