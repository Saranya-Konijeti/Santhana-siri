import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { InvestigationStatus, Role, Sex } from '@prisma/client';
import {
  clinicalAssessmentDetailsSchema,
  clinicalClassificationSchema,
  clinicalExaminationSchema,
  doctorReviewSchema,
  investigationsSchema,
  investigationReviewSchema,
  managementPlanSchema,
  preliminaryClinicalAssessmentSchema,
  caseSummarySchema,
  type CaseSheetClinicalSave,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { ClinicalWorkflowService } from './clinical-workflow.service';

const coupleId = 'synthetic-clinical-case';
const counsellor: AuthPrincipal = {
  sub: 'synthetic-counsellor',
  role: Role.COUNSELLOR,
  username: 'synthetic.counsellor',
  personId: null,
  forcePasswordChange: false,
};
const doctor: AuthPrincipal = {
  ...counsellor,
  sub: 'synthetic-doctor',
  role: Role.DOCTOR,
  username: 'synthetic.doctor',
};
const catalogueId = 'synthetic-semen-catalogue';

function createHarness() {
  const state: {
    examinations: Array<Record<string, unknown>>;
    investigations: Array<Record<string, unknown>>;
    assessmentDetails: Record<string, unknown> | null;
    preliminary: Record<string, unknown> | null;
    classification: Record<string, unknown> | null;
    plan: Array<Record<string, unknown>>;
    summary: Record<string, unknown> | null;
    versions: Array<Record<string, unknown>>;
    audits: Array<Record<string, unknown>>;
  } = {
    examinations: [],
    investigations: [],
    assessmentDetails: null,
    preliminary: null,
    classification: null,
    plan: [],
    summary: null,
    versions: [],
    audits: [],
  };
  const queueQuery: { where: unknown } = { where: null };
  let idCounter = 0;
  const tx = {
    clinicalExamination: {
      findMany: jest.fn(() => state.examinations),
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
          const index = state.examinations.findIndex(
            (item) => item.partnerSex === where.coupleId_partnerSex.partnerSex,
          );
          const updated = {
            ...(index < 0 ? create : state.examinations[index]),
            ...update,
          };
          if (index < 0) state.examinations.push(updated);
          else state.examinations[index] = updated;
          return updated;
        },
      ),
    },
    investigationCatalogue: {
      findUnique: jest.fn(({ where }: { where: { id: string } }) =>
        where.id === catalogueId
          ? {
              id: catalogueId,
              partnerSex: Sex.MALE,
              active: true,
              nameEnglish: 'Semen analysis',
              staffNoteEnglish:
                'A single abnormal semen analysis does not establish sterility.',
              staffNoteTelugu: 'సింథటిక్ ల్యాబ్ సూచన',
            }
          : null,
      ),
      findMany: jest.fn().mockResolvedValue([
        {
          id: catalogueId,
          code: 'SEMEN',
          nameEnglish: 'Semen analysis',
          nameTelugu: 'వీర్య విశ్లేషణ',
          partnerSex: Sex.MALE,
        },
      ]),
    },
    investigation: {
      findMany: jest.fn(() =>
        state.investigations
          .filter(
            (item) => item.archivedAt === undefined || item.archivedAt === null,
          )
          .map((item) => ({
            ...item,
            catalogue: {
              staffNoteEnglish:
                'A single abnormal semen analysis does not establish sterility.',
              staffNoteTelugu: 'సింథటిక్ ల్యాబ్ సూచన',
            },
          })),
      ),
      findFirst: jest.fn(
        ({
          where,
        }: {
          where: { id: string; coupleId: string; archivedAt?: null };
        }) =>
          state.investigations.find(
            (item) =>
              item.id === where.id &&
              item.coupleId === where.coupleId &&
              (item.archivedAt === undefined || item.archivedAt === null),
          ) ?? null,
      ),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const record = {
          ...data,
          id: `investigation-${++idCounter}`,
          result: null,
        };
        state.investigations.push(record);
        return { id: record.id };
      }),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const index = state.investigations.findIndex(
            (item) => item.id === where.id,
          );
          state.investigations[index] = {
            ...state.investigations[index],
            ...data,
          };
          return state.investigations[index];
        },
      ),
    },
    investigationResult: {
      upsert: jest.fn(
        ({
          where,
          create,
          update,
        }: {
          where: { investigationId: string };
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          const record = state.investigations.find(
            (item) => item.id === where.investigationId,
          );
          const current = (record?.result as Record<string, unknown>) ?? null;
          const updated = {
            ...(current ?? create),
            ...update,
            id: current?.id ?? `result-${where.investigationId}`,
            investigationId: where.investigationId,
          };
          if (record) record.result = updated;
          return updated;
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
          const record = state.investigations.find(
            (item) =>
              (item.result as Record<string, unknown> | null)?.id === where.id,
          );
          if (record?.result) {
            record.result = { ...record.result, ...data };
          }
          return record?.result;
        },
      ),
    },
    clinicalAssessmentDetails: {
      findUnique: jest.fn(() => state.assessmentDetails),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.assessmentDetails = {
            ...(state.assessmentDetails ?? create),
            ...update,
          };
          return state.assessmentDetails;
        },
      ),
    },
    preliminaryAssessment: {
      findUnique: jest.fn(() => state.preliminary),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.preliminary = { ...(state.preliminary ?? create), ...update };
          return state.preliminary;
        },
      ),
    },
    clinicalClassification: {
      findUnique: jest.fn(() => state.classification),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.classification = {
            ...(state.classification ?? create),
            ...update,
          };
          return state.classification;
        },
      ),
    },
    managementPlanItem: {
      findMany: jest.fn(() => state.plan),
      upsert: jest.fn(
        ({
          where,
          create,
          update,
        }: {
          where: { coupleId_code: { code: string } };
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          const index = state.plan.findIndex(
            (item) => item.code === where.coupleId_code.code,
          );
          const row = {
            ...(index < 0 ? create : state.plan[index]),
            ...update,
          };
          if (index < 0) state.plan.push(row);
          else state.plan[index] = row;
          return row;
        },
      ),
    },
    caseSummary: {
      findUnique: jest.fn(() => state.summary),
      upsert: jest.fn(
        ({
          create,
          update,
        }: {
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          state.summary = { ...(state.summary ?? create), ...update };
          return state.summary;
        },
      ),
    },
    caseSheetVersion: {
      findFirst: jest.fn(
        ({ where }: { where: { coupleId: string; section: string } }) =>
          state.versions
            .filter(
              (version) =>
                version.coupleId === where.coupleId &&
                version.section === where.section,
            )
            .sort(
              (left, right) =>
                Number(right.versionNumber) - Number(left.versionNumber),
            )[0] ?? null,
      ),
      findMany: jest.fn(() =>
        [...state.versions].sort(
          (left, right) =>
            new Date(String(right.changedAt)).getTime() -
            new Date(String(left.changedAt)).getTime(),
        ),
      ),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const version = {
          ...data,
          id: `version-${++idCounter}`,
          changedAt: new Date(),
        };
        state.versions.push(version);
        return version;
      }),
    },
    doctorProfile: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'doctor-profile',
        user: { person: { name: 'Synthetic Medical Officer' } },
      }),
    },
    user: {
      findMany: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.map((id) => ({
          id,
          role: id === doctor.sub ? Role.DOCTOR : Role.COUNSELLOR,
          username: id,
          person: {
            name:
              id === doctor.sub
                ? 'Synthetic Medical Officer'
                : 'Synthetic Counsellor',
          },
        })),
      ),
    },
    couple: {
      findMany: jest.fn(({ where }: { where: unknown }) => {
        queueQuery.where = where;
        return [];
      }),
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
  const service = new ClinicalWorkflowService(
    prisma as never,
    { requireCoupleAccess } as never,
  );
  return { service, state, tx, requireCoupleAccess, queueQuery };
}

const examinations = clinicalExaminationSchema.parse({
  partners: [
    {
      partnerSex: 'FEMALE',
      heightCm: 160,
      weightKg: 64,
      waistCircumferenceCm: 82,
      bloodPressure: '118/76',
      pulseBpm: 72,
      pallor: 'NO',
      thyroidEnlargement: 'NOT_ASKED',
      signsOfAndrogenExcess: 'NO',
      secondarySexualCharacteristics: null,
      testicularSize: null,
      testicularConsistency: null,
      testicularPosition: null,
      varicocele: 'NOT_ASKED',
      epididymis: null,
      bothVasaDeferentiaPresent: 'NOT_ASKED',
      otherGenitalFindings: null,
      otherSignificantFindings: 'Synthetic female findings',
    },
    {
      partnerSex: 'MALE',
      heightCm: 178,
      weightKg: 78,
      waistCircumferenceCm: 88,
      bloodPressure: '124/80',
      pulseBpm: 74,
      pallor: 'NOT_ASKED',
      thyroidEnlargement: 'NO',
      signsOfAndrogenExcess: 'NOT_ASKED',
      secondarySexualCharacteristics: 'Synthetic characteristics',
      testicularSize: 'Synthetic size note',
      testicularConsistency: 'Synthetic consistency note',
      testicularPosition: 'Synthetic position note',
      varicocele: 'NO',
      epididymis: 'Synthetic epididymis finding',
      bothVasaDeferentiaPresent: 'YES',
      otherGenitalFindings: 'Synthetic genital findings',
      otherSignificantFindings: 'Synthetic male findings',
    },
  ],
});

const investigations = investigationsSchema.parse({
  records: [
    {
      catalogueId,
      partnerSex: 'MALE',
      testName: 'Semen analysis',
      indicated: true,
      testDate: '2026-12-10',
      indication: 'Synthetic test indication',
      status: 'RESULT_RECEIVED',
      notes: 'Synthetic investigation note',
      result: {
        result: 'Synthetic laboratory narrative',
        units: 'Synthetic units',
        referenceInformation: 'Synthetic laboratory reference',
        volumeMl: 2.4,
        ph: 7.6,
        spermConcentrationMillionPerMl: 24,
        totalSpermMillion: 57.6,
        motilityPercent: 55,
        morphologyPercent: 5,
        vitalityPercent: 70,
        laboratoryName: 'Synthetic laboratory',
        laboratoryDetails: 'Synthetic lab details',
      },
    },
    {
      partnerSex: 'FEMALE',
      testName: 'Synthetic additional investigation',
      indicated: false,
      testDate: null,
      indication: 'Synthetic specialist direction',
      status: 'NOT_DONE',
      notes: 'Synthetic not-done note',
      result: {},
    },
  ],
});

const preliminaryAssessment = preliminaryClinicalAssessmentSchema.parse({
  ovulatoryDysfunction: 'SUSPECTED',
  pcos: 'NOT_SUSPECTED',
  tubalFactor: 'NOT_ASSESSED',
  uterineFactor: 'SUSPECTED',
  endometriosis: 'NOT_SUSPECTED',
  maleFactor: 'SUSPECTED',
  sexualDysfunction: 'NOT_ASSESSED',
  endocrineDisorder: 'SUSPECTED',
  unexplainedInfertility: 'NOT_ASSESSED',
  combinedFactors: 'NOT_ASSESSED',
  findingsByCause: {
    ovulatoryDysfunction: 'Synthetic ovulatory findings',
    pcos: null,
    tubalFactor: null,
    uterineFactor: 'Synthetic uterine findings',
    endometriosis: null,
    maleFactor: 'Synthetic male-factor findings',
    sexualDysfunction: null,
    endocrineDisorder: null,
    unexplainedInfertility: null,
    combinedFactors: null,
  },
  findings: 'Synthetic assessment findings',
});

const classification = clinicalClassificationSchema.parse({
  classification: 'COMBINED',
  classifications: ['COMBINED', 'FEMALE_FACTOR', 'MALE_FACTOR'],
});

const assessmentDetailsDefaults = clinicalAssessmentDetailsSchema.parse({});
const assessmentDetails = clinicalAssessmentDetailsSchema.parse({
  clinicalNotes: 'Synthetic clinical notes',
  investigationChecklist: assessmentDetailsDefaults.investigationChecklist.map(
    (row) =>
      row.code === 'CBC'
        ? {
            ...row,
            femaleSelected: true,
            maleSelected: true,
            notesResult: 'Synthetic CBC result',
          }
        : row,
  ),
});

const managementPlan = managementPlanSchema.parse({
  items: [
    'COUPLE_COUNSELLING',
    'FERTILE_WINDOW_EDUCATION',
    'NUTRITION_WEIGHT_MANAGEMENT',
    'TOBACCO_ALCOHOL_CESSATION',
    'DIABETES_THYROID_MANAGEMENT',
    'MEDICATION_REVIEW',
    'FOLIC_ACID_COUNSELLING',
    'BASIC_INVESTIGATIONS',
    'MALE_PARTNER_EVALUATED',
    'SPECIALIST_REFERRAL',
    'FOLLOW_UP_DATE_ASSIGNED',
  ].map((code, index) => ({
    code,
    status: index % 2 === 0 ? 'COMPLETED' : 'PENDING',
    notes: `Synthetic plan note ${index}`,
    followUpDate: index === 10 ? '2027-01-10' : null,
    treatmentRequiredDecision: index === 0 ? 'YES' : 'NOT_ASKED',
  })),
});

const caseSummary = caseSummarySchema.parse({
  provisionalDiagnosis: 'Synthetic provisional diagnosis',
  identifiedRiskFactors: 'Synthetic identified risks',
  managementAdvised: 'Synthetic management advice',
  referralRecommendation: 'Synthetic referral recommendation',
  referralPriority: 'AMBER',
  treatmentRequiredDecision: 'YES',
  nextFollowUpDate: '2027-01-20',
});

const saves: CaseSheetClinicalSave[] = [
  { section: 'clinicalExamination', expectedVersion: 0, data: examinations },
  { section: 'investigations', expectedVersion: 0, data: investigations },
  {
    section: 'clinicalAssessmentDetails',
    expectedVersion: 0,
    data: assessmentDetails,
  },
  {
    section: 'preliminaryAssessment',
    expectedVersion: 0,
    data: preliminaryAssessment,
  },
  {
    section: 'clinicalClassification',
    expectedVersion: 0,
    data: classification,
  },
  { section: 'managementPlan', expectedVersion: 0, data: managementPlan },
  { section: 'caseSummary', expectedVersion: 0, data: caseSummary },
];

describe('ClinicalWorkflowService', () => {
  it('requires recorded consent before documenting a female pelvic examination', () => {
    const female = examinations.partners[0];
    const male = examinations.partners[1];
    expect(() =>
      clinicalExaminationSchema.parse({
        partners: [
          {
            ...female,
            pelvicExaminationPerformed: 'YES',
            pelvicExaminationConsentRecorded: false,
          },
          male,
        ],
      }),
    ).toThrow();
    expect(() =>
      clinicalExaminationSchema.parse({
        partners: [
          {
            ...female,
            pelvicExaminationPerformed: 'YES',
            pelvicExaminationConsentRecorded: true,
          },
          male,
        ],
      }),
    ).not.toThrow();
  });

  it('round-trips examination, investigation checklist, assessment, classification, plan and summary fields', async () => {
    const { service, state } = createHarness();

    for (const input of saves) {
      await service.saveClinical(
        input.section === 'clinicalExamination' ||
          input.section === 'investigations' ||
          input.section === 'clinicalAssessmentDetails' ||
          input.section === 'preliminaryAssessment'
          ? counsellor
          : doctor,
        coupleId,
        input,
      );
    }

    const result = await service.getClinical(counsellor, coupleId);
    const actualFemale = result.examinations.find(
      (item) => item.partnerSex === 'FEMALE',
    );
    const actualMale = result.examinations.find(
      (item) => item.partnerSex === 'MALE',
    );
    expect(actualFemale).toMatchObject(examinations.partners[0]);
    expect(actualFemale?.bmi).toBe(25);
    expect(actualMale).toMatchObject(examinations.partners[1]);
    expect(actualMale?.bmi).toBe(24.6);
    expect(result.investigations).toHaveLength(2);
    expect(result.investigations[0]).toMatchObject({
      ...investigations.records[0],
      id: result.investigations[0].id,
    });
    expect(result.investigations[0].id.length).toBeGreaterThan(0);
    expect(result.investigations[0].result).toMatchObject({
      ...investigations.records[0].result,
      id: result.investigations[0].result?.id,
      reviewedAt: null,
    });
    expect(result.investigations[0].result?.id.length).toBeGreaterThan(0);
    expect(result.investigations[1]).toMatchObject({
      ...investigations.records[1],
      id: result.investigations[1].id,
    });
    expect(result.investigations[1].id.length).toBeGreaterThan(0);
    expect(result.assessmentDetails).toMatchObject(assessmentDetails);
    expect(result.preliminaryAssessment).toMatchObject(preliminaryAssessment);
    expect(result.classification).toMatchObject(classification);
    expect(result.managementPlan).toHaveLength(managementPlan.items.length);
    for (const item of managementPlan.items) {
      expect(
        result.managementPlan.find((row) => row.code === item.code),
      ).toMatchObject(item);
    }
    expect(result.caseSummary).toMatchObject(caseSummary);
    expect(result.sectionVersions).toEqual({
      clinicalExamination: 1,
      investigations: 1,
      clinicalAssessmentDetails: 1,
      preliminaryAssessment: 1,
      clinicalClassification: 1,
      managementPlan: 1,
      caseSummary: 1,
    });
    expect(state.versions).toHaveLength(7);
  });

  it('loads an empty clinical record for an in-scope doctor', async () => {
    const { service, state, tx, requireCoupleAccess } = createHarness();

    const result = await service.getClinical(doctor, coupleId);

    expect(requireCoupleAccess).toHaveBeenCalledWith(doctor, coupleId);
    expect(result).toMatchObject({
      coupleId,
      examinations: [],
      investigations: [],
      assessmentDetails: null,
      preliminaryAssessment: null,
      classification: null,
      managementPlan: [],
      caseSummary: null,
      sectionVersions: {},
    });
    expect(tx.clinicalAssessmentDetails.findUnique).toHaveBeenCalledWith({
      where: { coupleId },
    });
    expect(state.audits).toContainEqual(
      expect.objectContaining({
        actorUserId: doctor.sub,
        coupleId,
        action: 'VIEW_CASE_SHEET_CLINICAL',
      }),
    );
  });

  it('allows a doctor to add a versioned examination update without replacing the counsellor version', async () => {
    const { service, state } = createHarness();
    const examinationSave = saves.find(
      (save) => save.section === 'clinicalExamination',
    )!;

    await service.saveClinical(counsellor, coupleId, examinationSave);
    const doctorExamination = clinicalExaminationSchema.parse({
      partners: examinations.partners.map((partner) => ({
        ...partner,
        otherSignificantFindings: 'Synthetic Doctor examination addendum',
      })),
    });
    await service.saveClinical(doctor, coupleId, {
      section: 'clinicalExamination',
      expectedVersion: 1,
      data: doctorExamination,
    });

    expect(state.versions).toHaveLength(2);
    expect(state.versions[0]).toMatchObject({
      changedByUserId: counsellor.sub,
      versionNumber: 1,
      snapshot: examinations,
    });
    expect(state.versions[1]).toMatchObject({
      changedByUserId: doctor.sub,
      versionNumber: 2,
      snapshot: doctorExamination,
    });
  });

  it('archives removed investigation records in a versioned save and omits them from active results', async () => {
    const { service, state } = createHarness();
    const investigationSave = saves.find(
      (save) => save.section === 'investigations',
    )!;
    await service.saveClinical(counsellor, coupleId, investigationSave);
    const removedId = String(state.investigations[0].id);

    await service.saveClinical(counsellor, coupleId, {
      section: 'investigations',
      expectedVersion: 1,
      data: { records: [], removedRecordIds: [removedId] },
    });

    expect(state.investigations[0].archivedAt).toBeInstanceOf(Date);
    expect(state.versions).toHaveLength(2);
    expect(state.versions[1]).toMatchObject({
      section: 'investigations',
      versionNumber: 2,
      changeSummary: 'Investigation sections archived',
    });
    expect(state.audits).toContainEqual(
      expect.objectContaining({
        action: 'ARCHIVE_INVESTIGATION',
        entityType: 'INVESTIGATION',
        entityId: removedId,
      }),
    );
    const active = await service.getClinical(counsellor, coupleId);
    expect(active.investigations).toHaveLength(1);
    expect(state.investigations[0].id).toBe(removedId);
  });

  it('allows both roles to save preliminary assessments while keeping other sections role-owned', async () => {
    const assessmentSave = saves.find(
      (save) => save.section === 'preliminaryAssessment',
    )!;
    for (const principal of [counsellor, doctor]) {
      const { service, state } = createHarness();
      await expect(
        service.saveClinical(principal, coupleId, assessmentSave),
      ).resolves.toMatchObject({
        section: 'preliminaryAssessment',
        versionNumber: 1,
        changedByUserId: principal.sub,
      });
      expect(state.preliminary).toMatchObject(preliminaryAssessment);
    }
  });

  it('allows doctor edits to shared sections and rejects counsellor edits to doctor-only decisions', async () => {
    const { service } = createHarness();
    for (const input of saves.slice(0, 3)) {
      await expect(
        service.saveClinical(doctor, coupleId, input),
      ).resolves.toMatchObject({
        section: input.section,
        versionNumber: 1,
        changedByUserId: doctor.sub,
      });
    }
    for (const input of saves.slice(4)) {
      await expect(
        service.saveClinical(counsellor, coupleId, input),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
  });

  it('signs and locks a summary version, then preserves it when a later version is created', async () => {
    const { service, state } = createHarness();
    const summarySave = saves.find((save) => save.section === 'caseSummary')!;
    const signed = await service.signOff(doctor, coupleId, summarySave);
    expect(signed).toMatchObject({
      versionNumber: 1,
      medicalOfficerName: 'Synthetic Medical Officer',
      signedByUserId: doctor.sub,
    });
    expect(state.versions[0]).toMatchObject({
      section: 'caseSummary',
      signedLocked: true,
    });
    expect(state.summary).toMatchObject({
      signedByUserId: doctor.sub,
      medicalOfficerName: 'Synthetic Medical Officer',
      referralPriority: 'AMBER',
    });

    await service.saveClinical(doctor, coupleId, {
      ...summarySave,
      expectedVersion: 1,
      data: {
        ...caseSummary,
        provisionalDiagnosis: 'Updated synthetic diagnosis',
      },
    });
    expect(state.versions).toHaveLength(2);
    expect(state.versions[0].signedLocked).toBe(true);
    expect(state.versions[1]).toMatchObject({
      section: 'caseSummary',
      versionNumber: 2,
      signedLocked: false,
      changeSummary: 'Summary addendum draft',
    });
    expect(state.summary).toMatchObject({
      signedByUserId: doctor.sub,
      medicalOfficerName: 'Synthetic Medical Officer',
      provisionalDiagnosis: 'Updated synthetic diagnosis',
    });
    expect(state.summary?.signedAt).toBeInstanceOf(Date);
  });

  it('allows a doctor to review results and request more information without altering result values', async () => {
    const { service, state } = createHarness();
    const investigationsSave = saves.find(
      (save) => save.section === 'investigations',
    )!;
    await service.saveClinical(counsellor, coupleId, investigationsSave);
    const investigation = state.investigations[0];
    const resultBeforeReview = { ...(investigation.result as object) };

    await service.reviewInvestigation(
      doctor,
      coupleId,
      investigationReviewSchema.parse({
        expectedVersion: 0,
        investigationId: investigation.id,
        doctorReview: 'Synthetic review note',
      }),
    );
    expect(state.investigations[0]).toMatchObject({
      doctorReview: 'Synthetic review note',
      status: InvestigationStatus.REVIEWED,
    });
    expect(state.investigations[0].result).toMatchObject({
      ...resultBeforeReview,
      reviewedByUserId: doctor.sub,
    });
    expect(
      (state.investigations[0].result as { reviewedAt?: unknown }).reviewedAt,
    ).toBeInstanceOf(Date);

    const review = doctorReviewSchema.parse({
      expectedVersion: 0,
      action: 'REQUEST_MORE_INFORMATION',
      note: 'Please add the missing synthetic laboratory details.',
      comparedVersionIds: ['version-1'],
    });
    await service.addDoctorReview(doctor, coupleId, review);
    expect(state.versions.at(-1)).toMatchObject({
      section: 'doctorReview',
      snapshot: review,
      changeSummary: 'More information requested',
    });

    const reviewedRecord = state.investigations[0];
    await service.saveClinical(counsellor, coupleId, {
      ...saves[1],
      expectedVersion: 1,
      data: {
        records: [
          {
            ...reviewedRecord,
            notes: 'Updated synthetic counsellor note',
            testDate: '2026-12-25',
          },
        ],
      },
    });
    expect(state.investigations[0]).toMatchObject({
      status: InvestigationStatus.REVIEWED,
      doctorReview: 'Synthetic review note',
      notes: 'Updated synthetic counsellor note',
    });
  });

  it('refuses wrong roles and out-of-scope staff on clinical reads and writes', async () => {
    const { service, requireCoupleAccess } = createHarness();
    for (const role of [Role.ADMIN, Role.COUPLE]) {
      const principal = { ...counsellor, role };
      await expect(
        service.getClinical(principal, coupleId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.saveClinical(principal, coupleId, saves[0]),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
    requireCoupleAccess.mockRejectedValue(new NotFoundException());
    await expect(
      service.getClinical(counsellor, coupleId),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.saveClinical(counsellor, coupleId, saves[0]),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('protects catalogue, queue, review and sign-off endpoints by role and record scope', async () => {
    const { service, tx, requireCoupleAccess, queueQuery } = createHarness();

    await expect(
      service.getDoctorReviewQueue(counsellor),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await service.getDoctorReviewQueue(doctor);
    expect(tx.couple.findMany).toHaveBeenCalledTimes(1);
    expect(queueQuery.where).toEqual({
      archivedAt: null,
      phc: {
        doctorAssignments: {
          some: { active: true, doctor: { userId: doctor.sub } },
        },
      },
    });

    for (const operation of [
      () => service.getCatalogue({ ...counsellor, role: Role.ADMIN }, coupleId),
      () => service.reviewInvestigation(counsellor, coupleId, {}),
      () => service.addDoctorReview(counsellor, coupleId, {}),
      () => service.signOff(counsellor, coupleId, {}),
    ]) {
      await expect(operation()).rejects.toBeInstanceOf(ForbiddenException);
    }

    requireCoupleAccess.mockRejectedValue(new NotFoundException());
    for (const operation of [
      () => service.getCatalogue(counsellor, coupleId),
      () => service.reviewInvestigation(doctor, coupleId, {}),
      () => service.addDoctorReview(doctor, coupleId, {}),
      () => service.signOff(doctor, coupleId, {}),
    ]) {
      await expect(operation()).rejects.toBeInstanceOf(NotFoundException);
    }
  });

  it('rejects stale clinical versions and prevents counsellors from setting reviewed status', async () => {
    const { service, state } = createHarness();
    const examinationSave = saves.find(
      (save) => save.section === 'clinicalExamination',
    )!;
    const investigationsSave = saves.find(
      (save) => save.section === 'investigations',
    )!;
    await service.saveClinical(counsellor, coupleId, examinationSave);
    await expect(
      service.saveClinical(counsellor, coupleId, examinationSave),
    ).rejects.toMatchObject({ status: 409 });
    expect(state.versions).toHaveLength(1);

    await expect(
      service.saveClinical(counsellor, coupleId, {
        ...investigationsSave,
        data: {
          records: [
            {
              ...investigations.records[0],
              status: 'REVIEWED',
            },
          ],
        },
      }),
    ).rejects.toMatchObject({ status: 403 });
  });
});
