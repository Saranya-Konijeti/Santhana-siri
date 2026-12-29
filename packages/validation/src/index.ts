import { z } from "zod";

const personSexSchema = z.enum(["MALE", "FEMALE", "OTHER", "UNKNOWN"]);

export const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    API_PORT: z.coerce.number().int().positive().default(3001),
    API_RATE_LIMIT_MAX_REQUESTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .default(100),
    API_ORIGIN: z.string().url().default("http://localhost:3001"),
    DATABASE_URL: z.string().min(1),
    TEST_DATABASE_URL: z.string().optional(),
    CASE_SHEET_ENCRYPTION_KEY: z.string().optional(),
    DOCUMENT_STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    DOCUMENT_STORAGE_ROOT: z.string().min(1).default("./private-documents"),
    DOCUMENT_DOWNLOAD_SECRET: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().min(32).optional(),
    ),
    S3_ENDPOINT: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().url().optional(),
    ),
    S3_REGION: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    S3_BUCKET: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    S3_ACCESS_KEY_ID: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    S3_SECRET_ACCESS_KEY: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    VIRUS_SCAN_HOST: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    VIRUS_SCAN_PORT: z.coerce.number().int().min(1).max(65535).default(3310),
    JWT_SECRET: z.string().min(32).optional(),
    JWT_REFRESH_SECRET: z.string().min(32).optional(),
    JWT_ACCESS_TTL: z.string().default("15m"),
    JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
    WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production") {
      if (!value.JWT_SECRET || value.JWT_SECRET.length < 32) {
        context.addIssue({
          code: "custom",
          path: ["JWT_SECRET"],
          message:
            "JWT_SECRET is required and must be at least 32 characters in production",
        });
      }
      if (!value.JWT_REFRESH_SECRET || value.JWT_REFRESH_SECRET.length < 32) {
        context.addIssue({
          code: "custom",
          path: ["JWT_REFRESH_SECRET"],
          message:
            "JWT_REFRESH_SECRET is required and must be at least 32 characters in production",
        });
      }
      if (!value.DOCUMENT_DOWNLOAD_SECRET) {
        context.addIssue({
          code: "custom",
          path: ["DOCUMENT_DOWNLOAD_SECRET"],
          message: "DOCUMENT_DOWNLOAD_SECRET is required in production",
        });
      }
      if (!value.VIRUS_SCAN_HOST) {
        context.addIssue({
          code: "custom",
          path: ["VIRUS_SCAN_HOST"],
          message: "VIRUS_SCAN_HOST is required in production",
        });
      }
    }
    if (value.DOCUMENT_STORAGE_DRIVER === "s3") {
      for (const field of [
        "S3_REGION",
        "S3_BUCKET",
        "S3_ACCESS_KEY_ID",
        "S3_SECRET_ACCESS_KEY",
      ] as const) {
        if (!value[field]) {
          context.addIssue({
            code: "custom",
            path: [field],
            message: `${field} is required when S3 storage is selected`,
          });
        }
      }
    }
  });

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(128),
  password: z.string().min(8).max(256),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(8).max(256),
  newPassword: z.string().min(12).max(256),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(32).optional(),
});

export const mobileSessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(32),
  forcePasswordChange: z.boolean(),
});

export const reportDownloadResponseSchema = z.object({
  downloadUrl: z.url(),
  fileName: z.string(),
  mimeType: z.enum(["application/pdf", "image/jpeg", "image/png"]),
  expiresAt: z.iso.datetime(),
});

export const authPrincipalSchema = z.object({
  sub: z.string(),
  role: z.enum(["ADMIN", "DOCTOR", "COUNSELLOR", "COUPLE"]),
  username: z.string(),
  personId: z.string().nullable(),
  forcePasswordChange: z.boolean(),
});

export const phcCreateSchema = z.object({
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(128),
  type: z.enum(["PHC", "UPHC"]),
});

export const phcUpdateSchema = z.object({
  code: z.string().trim().min(2).max(32).optional(),
  name: z.string().trim().min(2).max(128).optional(),
  type: z.enum(["PHC", "UPHC"]).optional(),
});

export const villageCreateSchema = z.object({
  name: z.string().trim().min(2).max(128),
  code: z.string().trim().min(1).max(32).optional(),
});

export const villageUpdateSchema = z.object({
  name: z.string().trim().min(2).max(128).optional(),
  code: z.string().trim().min(1).max(32).nullable().optional(),
});

export const staffCreateSchema = z.object({
  username: z.string().trim().min(3).max(128),
  name: z.string().trim().min(2).max(128),
  designation: z.string().trim().min(2).max(128).optional(),
  phcId: z.string().cuid().optional(),
  sex: personSexSchema.optional(),
});

export const staffUpdateSchema = z.object({
  name: z.string().trim().min(2).max(128).optional(),
  designation: z.string().trim().min(2).max(128).optional(),
});

export const doctorPhcAssignmentSchema = z.object({
  phcId: z.string().cuid(),
});

export const counsellorUpdateSchema = z.object({
  designation: z.string().trim().min(2).max(128).optional(),
  active: z.boolean().optional(),
});

export const assignmentSchema = z.object({
  counsellorId: z.string().cuid(),
  reason: z.string().trim().min(5).max(500),
});

export const coupleSearchSchema = z.string().trim().min(2).max(64);

const registrationIdentitySchema = z.object({
  femaleName: z.string().trim().min(2).max(128),
  femaleAge: z.number().int().min(18).max(120),
  maleName: z.string().trim().min(2).max(128),
  maleAge: z.number().int().min(21).max(120),
  contactNumber: z.string().trim().min(8).max(24),
  phcId: z.string().cuid(),
  villageId: z.string().cuid(),
});

const validateRegistrationContact = (
  value: z.infer<typeof registrationIdentitySchema>,
  context: z.RefinementCtx,
) => {
  const digits = value.contactNumber.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    context.addIssue({
      code: "custom",
      path: ["contactNumber"],
      message: "Contact number must contain 8 to 15 digits",
    });
  }
};

export const registrationDuplicateCheckSchema =
  registrationIdentitySchema.superRefine(validateRegistrationContact);

export const coupleRegistrationSchema = registrationIdentitySchema
  .extend({
    phcId: z.string().cuid(),
    registrationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    address: z.string().trim().min(5).max(500),
    femaleOccupation: z.string().trim().max(128).optional(),
    maleOccupation: z.string().trim().max(128).optional(),
    socioeconomicStatus: z.string().trim().max(128).optional(),
    dateOfMarriage: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    cohabitationStartDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    consanguineousMarriage: z
      .enum(["YES", "NO", "NOT_ASKED"])
      .default("NOT_ASKED"),
    referredBy: z.string().trim().max(128).optional(),
    previousFacilityConsulted: z.string().trim().max(128).optional(),
    duplicateReason: z.string().trim().min(5).max(500).optional(),
    femaleConsent: z.literal(true),
    maleConsent: z.literal(true),
    consentLanguage: z.enum(["en", "te"]),
  })
  .superRefine((value, context) => {
    validateRegistrationContact(value, context);
    const isDate = (date: string) => {
      const parsed = new Date(`${date}T00:00:00.000Z`);
      return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
      );
    };
    const registrationDate = new Date(
      `${value.registrationDate}T00:00:00.000Z`,
    );
    if (!isDate(value.registrationDate)) {
      context.addIssue({
        code: "custom",
        path: ["registrationDate"],
        message: "Registration date must be a valid calendar date",
      });
      return;
    }
    for (const field of ["dateOfMarriage", "cohabitationStartDate"] as const) {
      const date = value[field];
      if (!date) continue;
      const parsed = new Date(`${date}T00:00:00.000Z`);
      if (!isDate(date) || parsed > registrationDate) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Date must be valid and cannot be after registration",
        });
      }
    }
  });

export const registrationDuplicateResultSchema = z.object({
  possibleMatch: z.boolean(),
  requiresDoctorReview: z.boolean(),
});

export const coupleRegistrationCredentialsSchema = z.object({
  coupleId: z.string().min(1),
  username: z.string().min(1),
  temporaryPassword: z.string().min(1),
});

export const counsellorCoupleSchema = z.object({
  id: z.string().min(1),
  coupleId: z.string().min(1),
  status: z.string(),
  phc: z.object({ code: z.string(), name: z.string() }),
  village: z.object({ name: z.string() }),
  registration: z
    .object({
      registrationDate: z.string(),
      femaleName: z.string(),
      femaleAge: z.number(),
      maleName: z.string(),
      maleAge: z.number(),
      contactNumber: z.string(),
    })
    .nullable(),
});

export const counsellorPhcOptionSchema = z.object({
  id: z.string().cuid(),
  code: z.string(),
  name: z.string(),
  type: z.enum(["PHC", "UPHC"]),
});

export const counsellorVillageOptionSchema = z.object({
  id: z.string().cuid(),
  name: z.string(),
});

const historyText = (maximum: number) =>
  z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.string().trim().max(maximum).nullable().default(null),
  );

const historyInteger = z.preprocess(
  (value) =>
    value === "" || value === null || value === undefined
      ? null
      : Number(value),
  z.number().int().min(0).max(999).nullable().default(null),
);

const historyYear = z.preprocess(
  (value) =>
    value === "" || value === null || value === undefined
      ? null
      : Number(value),
  z.number().int().min(0).max(9999).nullable().default(null),
);

const historyDate = z
  .preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .default(null),
  )
  .refine((value) => {
    if (value === null) return true;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid calendar date");

const optionalHistoryEnum = <T extends readonly [string, ...string[]]>(
  values: T,
) =>
  z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.enum(values).nullable().default(null),
  );

const yesNoUnknownSchema = z
  .enum(["YES", "NO", "NOT_ASKED"])
  .default("NOT_ASKED");

export const presentingComplaintHistorySchema = z.object({
  presentingPrimaryReason: historyText(1000),
  unableToConceive: yesNoUnknownSchema,
  recurrentPregnancyLoss: yesNoUnknownSchema,
  irregularMenstruation: yesNoUnknownSchema,
  previousInfertilityTreatment: yesNoUnknownSchema,
  otherReason: historyText(1000),
  infertilityType: z
    .enum(["PRIMARY", "SECONDARY", "UNKNOWN"])
    .default("UNKNOWN"),
  infertilityDuration: optionalHistoryEnum([
    "LESS_THAN_1_YEAR",
    "1-2_YEARS",
    "2-5_YEARS",
    "MORE_THAN_5_YEARS",
  ]),
  regularUnprotectedIntercourse: yesNoUnknownSchema,
  intercourseFrequency: optionalHistoryEnum([
    "UNDER_1_PER_WEEK",
    "1-2_PER_WEEK",
    "3_OR_MORE_PER_WEEK",
    "IRREGULAR_OR_INFREQUENT",
  ]),
  timedAroundFertileWindow: z
    .enum(["YES", "NO", "NOT_AWARE", "NOT_ASKED"])
    .default("NOT_ASKED"),
  previousFertilityConsultation: optionalHistoryEnum([
    "NONE",
    "GOVERNMENT_FACILITY",
    "PRIVATE_FACILITY",
  ]),
  previousInvestigations: historyText(2000),
  previousTreatment: historyText(2000),
  previousInfertilityDiagnosis: historyText(1000),
});

export const obstetricHistoryRecordSchema = z.object({
  year: historyYear,
  outcome: historyText(128),
  modeOfDelivery: historyText(128),
  additionalDetails: historyText(2000),
});

export const femaleHistorySchema = z.object({
  ageAtMenarche: historyInteger,
  cycleRegularity: optionalHistoryEnum(["REGULAR", "IRREGULAR", "NOT_ASKED"]),
  cycleIntervalDays: historyInteger,
  bleedingDurationDays: historyInteger,
  menstrualFlow: optionalHistoryEnum([
    "SCANTY",
    "NORMAL",
    "HEAVY",
    "NOT_ASKED",
  ]),
  dysmenorrhoea: yesNoUnknownSchema,
  intermenstrualBleeding: yesNoUnknownSchema,
  amenorrhoea: yesNoUnknownSchema,
  lastMenstrualPeriod: historyDate,
  pcosFeatures: yesNoUnknownSchema,
  hirsutismOrAcne: yesNoUnknownSchema,
  galactorrhoea: yesNoUnknownSchema,
  hotFlushes: yesNoUnknownSchema,
  thyroidDisorder: yesNoUnknownSchema,
  previousPid: yesNoUnknownSchema,
  tuberculosisHistory: yesNoUnknownSchema,
  endometriosis: yesNoUnknownSchema,
  pelvicPain: yesNoUnknownSchema,
  stiHistory: yesNoUnknownSchema,
  abdominalPelvicSurgery: yesNoUnknownSchema,
  chemotherapyRadiotherapy: yesNoUnknownSchema,
  ectopicPregnancy: yesNoUnknownSchema,
  miscarriage: yesNoUnknownSchema,
  mtp: yesNoUnknownSchema,
  stillbirth: yesNoUnknownSchema,
  caesareanSection: yesNoUnknownSchema,
  uterineOvarianSurgery: yesNoUnknownSchema,
  pregnancyComplications: historyText(2000),
  otherRelevantHistory: historyText(2000),
  obstetricHistory: z.array(obstetricHistoryRecordSchema).max(50).default([]),
});

export const maleHistorySchema = z.object({
  previousPaternity: yesNoUnknownSchema,
  undescendedTestis: yesNoUnknownSchema,
  mumpsOrchitis: yesNoUnknownSchema,
  testicularInjurySurgery: yesNoUnknownSchema,
  genitalInfectionSti: yesNoUnknownSchema,
  varicoceleDiagnosed: yesNoUnknownSchema,
  erectileDysfunction: yesNoUnknownSchema,
  ejaculatoryProblems: yesNoUnknownSchema,
  reducedLibido: yesNoUnknownSchema,
  genitalUrinarySurgery: yesNoUnknownSchema,
  diabetesMellitus: yesNoUnknownSchema,
  hypertension: yesNoUnknownSchema,
  tuberculosis: yesNoUnknownSchema,
  chemotherapyRadiotherapy: yesNoUnknownSchema,
  testosteroneAnabolicSteroidUse: yesNoUnknownSchema,
  regularMedication: historyText(1000),
  occupationalHeatExposure: yesNoUnknownSchema,
  pubertalHistory: historyText(1000),
  herniaRepair: yesNoUnknownSchema,
  feverPastThreeMonths: yesNoUnknownSchema,
  recreationalDrugs: yesNoUnknownSchema,
  otherRelevantHistory: historyText(2000),
});

export const sexualHistoryDataSchema = z.object({
  consentRecorded: z.boolean().default(false),
  consentLanguage: z.enum(["en", "te"]).nullable().default(null),
  intercourseFrequency: historyText(128),
  painDuringIntercourse: yesNoUnknownSchema,
  erectileOrEjaculatoryDifficulties: yesNoUnknownSchema,
  vaginalDryness: yesNoUnknownSchema,
  sexualDysfunctionAffectingConception: yesNoUnknownSchema,
  pastContraceptiveUse: historyText(1000),
  traumaOrSafetyConcern: historyText(2000),
  femalePrivateNotes: historyText(2000),
  malePrivateNotes: historyText(2000),
});

export const sexualHistorySchema = sexualHistoryDataSchema.extend({
  consentRecorded: z.literal(true),
  femaleConsent: z.literal(true),
  maleConsent: z.literal(true),
  consentLanguage: z.enum(["en", "te"]),
});

export const lifestylePartnerHistorySchema = z.object({
  smokingTobacco: yesNoUnknownSchema,
  alcohol: yesNoUnknownSchema,
  obesityStatus: historyText(128),
  physicalInactivity: yesNoUnknownSchema,
  occupationalChemicalExposure: yesNoUnknownSchema,
  chronicStressSleepDisturbance: yesNoUnknownSchema,
  familyInfertility: yesNoUnknownSchema,
  familyPrematureMenopause: yesNoUnknownSchema,
  geneticCongenitalDisorders: yesNoUnknownSchema,
  psychosocialHistory: historyText(2000),
  emotionalConcerns: historyText(2000),
  socialConcerns: historyText(2000),
  culturalConcerns: historyText(2000),
  financialConcerns: historyText(2000),
});

export const lifestyleHistorySchema = z.object({
  female: lifestylePartnerHistorySchema,
  male: lifestylePartnerHistorySchema,
});

export const caseSheetHistorySaveSchema = z.discriminatedUnion("section", [
  z.object({
    section: z.literal("presentingComplaint"),
    expectedVersion: z.number().int().min(0),
    data: presentingComplaintHistorySchema,
  }),
  z.object({
    section: z.literal("femaleHistory"),
    expectedVersion: z.number().int().min(0),
    data: femaleHistorySchema,
  }),
  z.object({
    section: z.literal("maleHistory"),
    expectedVersion: z.number().int().min(0),
    data: maleHistorySchema,
  }),
  z.object({
    section: z.literal("sexualHistory"),
    expectedVersion: z.number().int().min(0),
    data: sexualHistorySchema,
  }),
  z.object({
    section: z.literal("lifestyleHistory"),
    expectedVersion: z.number().int().min(0),
    data: lifestyleHistorySchema,
  }),
]);

export type PresentingComplaintHistory = z.infer<
  typeof presentingComplaintHistorySchema
>;
export type ObstetricHistoryRecord = z.infer<
  typeof obstetricHistoryRecordSchema
>;
export type FemaleHistory = z.infer<typeof femaleHistorySchema>;
export type MaleHistory = z.infer<typeof maleHistorySchema>;
export type SexualHistory = z.infer<typeof sexualHistoryDataSchema>;
export type LifestyleHistory = z.infer<typeof lifestyleHistorySchema>;
export type CaseSheetHistorySave = z.infer<typeof caseSheetHistorySaveSchema>;
export type CaseSheetHistorySection = CaseSheetHistorySave["section"];

export const caseSheetHistoryResponseSchema = z.object({
  coupleId: z.string(),
  presentingComplaint: presentingComplaintHistorySchema,
  femaleHistory: femaleHistorySchema,
  maleHistory: maleHistorySchema,
  sexualHistory: sexualHistoryDataSchema,
  lifestyleHistory: lifestyleHistorySchema,
  statuses: z.object({
    presentingComplaint: z.string(),
    femaleHistory: z.string(),
    maleHistory: z.string(),
    sexualHistory: z.string(),
    lifestyleHistory: z.string(),
  }),
  sectionVersions: z.object({
    presentingComplaint: z.number().int().nonnegative(),
    femaleHistory: z.number().int().nonnegative(),
    maleHistory: z.number().int().nonnegative(),
    sexualHistory: z.number().int().nonnegative(),
    lifestyleHistory: z.number().int().nonnegative(),
  }),
  versions: z.array(
    z.object({
      id: z.string(),
      section: z.string(),
      versionNumber: z.number().int().positive(),
      changedByUserId: z.string(),
      changedAt: z.string(),
      changeSummary: z.string().nullable(),
      signedLocked: z.boolean(),
    }),
  ),
});

export const caseSheetHistorySaveResultSchema = z.object({
  section: z.enum([
    "presentingComplaint",
    "femaleHistory",
    "maleHistory",
    "sexualHistory",
    "lifestyleHistory",
  ]),
  id: z.string(),
  versionNumber: z.number().int().positive(),
  status: z.string(),
  savedAt: z.string(),
  changedByUserId: z.string(),
});

const clinicalNumber = (minimum: number, maximum: number) =>
  z.preprocess(
    (value) =>
      value === "" || value === null || value === undefined
        ? null
        : Number(value),
    z.number().finite().min(minimum).max(maximum).nullable().default(null),
  );

const clinicalDate = z
  .preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .default(null),
  )
  .refine((value) => {
    if (value === null) return true;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid calendar date");

const requiredClinicalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid calendar date");

const clinicalText = (maximum: number) =>
  z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.string().trim().max(maximum).nullable().default(null),
  );

const sexSchema = z.enum(["FEMALE", "MALE"]);
const assessmentStatusSchema = z.enum([
  "NOT_ASSESSED",
  "SUSPECTED",
  "NOT_SUSPECTED",
]);
const clinicalSectionBase = {
  expectedVersion: z.number().int().min(0),
};

export const clinicalExaminationPartnerSchema = z
  .object({
    partnerSex: sexSchema,
    heightCm: clinicalNumber(30, 250),
    weightKg: clinicalNumber(2, 500),
    waistCircumferenceCm: clinicalNumber(10, 250),
    bloodPressure: clinicalText(32),
    pulseBpm: clinicalNumber(0, 300).pipe(z.number().int().nullable()),
    pallor: yesNoUnknownSchema,
    thyroidEnlargement: yesNoUnknownSchema,
    signsOfAndrogenExcess: yesNoUnknownSchema,
    focusedThyroidFindings: clinicalText(2000),
    pcosHyperandrogenismFindings: clinicalText(2000),
    galactorrhoea: yesNoUnknownSchema,
    abdominalExamination: clinicalText(2000),
    pelvicExaminationPerformed: yesNoUnknownSchema,
    pelvicExaminationConsentRecorded: z.boolean().default(false),
    pelvicExaminationFindings: clinicalText(2000),
    secondarySexualCharacteristics: clinicalText(1000),
    testicularSize: clinicalText(128),
    testicularConsistency: clinicalText(128),
    testicularPosition: clinicalText(128),
    varicocele: yesNoUnknownSchema,
    epididymis: clinicalText(256),
    bothVasaDeferentiaPresent: yesNoUnknownSchema,
    otherGenitalFindings: clinicalText(2000),
    otherSignificantFindings: clinicalText(2000),
  })
  .superRefine((examination, context) => {
    if (
      examination.partnerSex === "FEMALE" &&
      examination.pelvicExaminationPerformed === "YES" &&
      !examination.pelvicExaminationConsentRecorded
    ) {
      context.addIssue({
        code: "custom",
        path: ["pelvicExaminationConsentRecorded"],
        message: "Document consent before recording a pelvic examination.",
      });
    }
  });

export const clinicalExaminationSchema = z.object({
  partners: z
    .array(clinicalExaminationPartnerSchema)
    .length(2)
    .refine(
      (partners) =>
        new Set(partners.map((partner) => partner.partnerSex)).size === 2,
      "Include one examination for each partner",
    ),
});

export const investigationResultSchema = z.object({
  result: clinicalText(4000),
  units: clinicalText(128),
  referenceInformation: clinicalText(512),
  volumeMl: clinicalNumber(0, 1000),
  ph: clinicalNumber(0, 14),
  spermConcentrationMillionPerMl: clinicalNumber(0, 10000),
  totalSpermMillion: clinicalNumber(0, 100000),
  motilityPercent: clinicalNumber(0, 100),
  morphologyPercent: clinicalNumber(0, 100),
  vitalityPercent: clinicalNumber(0, 100),
  laboratoryName: clinicalText(256),
  laboratoryDetails: clinicalText(2000),
});

export const investigationRecordSchema = z.object({
  id: z.string().min(1).nullable().default(null),
  catalogueId: z.string().min(1).nullable().default(null),
  partnerSex: sexSchema,
  testName: z.string().trim().min(1).max(256),
  indicated: z.boolean().default(true),
  testDate: clinicalDate,
  indication: clinicalText(1000),
  status: z.enum([
    "ADVISED",
    "SAMPLE_GIVEN",
    "RESULT_RECEIVED",
    "REVIEWED",
    "NOT_DONE",
  ]),
  notes: clinicalText(2000),
  result: investigationResultSchema,
});

export const investigationCatalogueItemSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  nameEnglish: z.string().min(1),
  nameTelugu: z.string().min(1),
  partnerSex: sexSchema,
  staffNoteEnglish: z.string().nullable(),
  staffNoteTelugu: z.string().nullable(),
});

export const investigationsSchema = z.object({
  records: z.array(investigationRecordSchema).max(100),
  removedRecordIds: z
    .array(z.string().min(1))
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length)
    .default([]),
});

const checklistRowSchema = z.object({
  code: z.enum([
    "CBC",
    "BLOOD_GLUCOSE_HBA1C",
    "TSH",
    "PROLACTIN",
    "PELVIC_ULTRASOUND",
    "OVULATION_ASSESSMENT",
    "SEMEN_ANALYSIS",
    "BLOOD_GROUP_RH",
    "INFECTIOUS_SCREEN",
  ]),
  femaleSelected: z.boolean().default(false),
  maleSelected: z.boolean().default(false),
  notesResult: clinicalText(2000),
});

export const clinicalAssessmentDetailsSchema = z.object({
  investigationChecklist: z
    .array(checklistRowSchema)
    .length(9)
    .default([
      {
        code: "CBC",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "BLOOD_GLUCOSE_HBA1C",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "TSH",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "PROLACTIN",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "PELVIC_ULTRASOUND",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "OVULATION_ASSESSMENT",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "SEMEN_ANALYSIS",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "BLOOD_GROUP_RH",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
      {
        code: "INFECTIOUS_SCREEN",
        femaleSelected: false,
        maleSelected: false,
        notesResult: null,
      },
    ]),
  clinicalNotes: clinicalText(4000),
});

export const investigationReviewSchema = z.object({
  expectedVersion: z.number().int().min(0),
  investigationId: z.string().min(1),
  doctorReview: z.string().trim().min(1).max(2000),
});

export const preliminaryClinicalAssessmentSchema = z.object({
  ovulatoryDysfunction: assessmentStatusSchema.default("NOT_ASSESSED"),
  pcos: assessmentStatusSchema.default("NOT_ASSESSED"),
  tubalFactor: assessmentStatusSchema.default("NOT_ASSESSED"),
  uterineFactor: assessmentStatusSchema.default("NOT_ASSESSED"),
  endometriosis: assessmentStatusSchema.default("NOT_ASSESSED"),
  maleFactor: assessmentStatusSchema.default("NOT_ASSESSED"),
  sexualDysfunction: assessmentStatusSchema.default("NOT_ASSESSED"),
  endocrineDisorder: assessmentStatusSchema.default("NOT_ASSESSED"),
  unexplainedInfertility: assessmentStatusSchema.default("NOT_ASSESSED"),
  combinedFactors: assessmentStatusSchema.default("NOT_ASSESSED"),
  findingsByCause: z
    .object({
      ovulatoryDysfunction: clinicalText(1000),
      pcos: clinicalText(1000),
      tubalFactor: clinicalText(1000),
      uterineFactor: clinicalText(1000),
      endometriosis: clinicalText(1000),
      maleFactor: clinicalText(1000),
      sexualDysfunction: clinicalText(1000),
      endocrineDisorder: clinicalText(1000),
      unexplainedInfertility: clinicalText(1000),
      combinedFactors: clinicalText(1000),
    })
    .default({
      ovulatoryDysfunction: null,
      pcos: null,
      tubalFactor: null,
      uterineFactor: null,
      endometriosis: null,
      maleFactor: null,
      sexualDysfunction: null,
      endocrineDisorder: null,
      unexplainedInfertility: null,
      combinedFactors: null,
    }),
  findings: clinicalText(4000),
});

const clinicalClassificationTypeSchema = z.enum([
  "PRIMARY",
  "SECONDARY",
  "FEMALE_FACTOR",
  "MALE_FACTOR",
  "COMBINED",
  "UNEXPLAINED",
  "RECURRENT_PREGNANCY_LOSS",
  "INFERTILITY_WITH_SEXUAL_DYSFUNCTION",
]);

export const clinicalClassificationSchema = z.object({
  classification: clinicalClassificationTypeSchema.nullable().default(null),
  classifications: z
    .array(clinicalClassificationTypeSchema)
    .max(8)
    .default([])
    .refine((values) => new Set(values).size === values.length, {
      message: "Choose each clinical classification only once.",
    }),
});

export const managementPlanItemSchema = z.object({
  code: z.enum([
    "COUPLE_COUNSELLING",
    "FERTILE_WINDOW_EDUCATION",
    "NUTRITION_WEIGHT_MANAGEMENT",
    "TOBACCO_ALCOHOL_CESSATION",
    "DIABETES_THYROID_MANAGEMENT",
    "MEDICATION_REVIEW",
    "FOLIC_ACID_COUNSELLING",
    "BASIC_INVESTIGATIONS",
    "MALE_PARTNER_EVALUATED",
    "SPECIALIST_REFERRAL",
    "FOLLOW_UP_DATE_ASSIGNED",
  ]),
  status: z.enum(["PENDING", "COMPLETED", "NOT_APPLICABLE"]),
  notes: clinicalText(2000),
  followUpDate: clinicalDate,
  treatmentRequiredDecision: yesNoUnknownSchema,
});

export const managementPlanSchema = z.object({
  items: z.array(managementPlanItemSchema).max(11),
});

export const caseSummarySchema = z.object({
  provisionalDiagnosis: clinicalText(2000),
  identifiedRiskFactors: clinicalText(3000),
  managementAdvised: clinicalText(3000),
  referralRecommendation: clinicalText(2000),
  referralPriority: z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.enum(["GREEN", "AMBER", "RED"]).nullable(),
  ),
  treatmentRequiredDecision: yesNoUnknownSchema,
  nextFollowUpDate: clinicalDate,
});

export const doctorReviewSchema = z.object({
  expectedVersion: z.number().int().min(0),
  action: z.enum(["ADD_NOTE", "REQUEST_MORE_INFORMATION"]),
  note: z.string().trim().min(1).max(2000),
  comparedVersionIds: z.array(z.string().min(1)).max(20).default([]),
});

export const doctorReviewQueueItemSchema = z.object({
  id: z.string(),
  coupleId: z.string(),
  status: z.string(),
  updatedAt: z.iso.datetime(),
  phc: z.object({ code: z.string(), name: z.string() }),
  caseSummary: z
    .object({
      signedAt: z.iso.datetime().nullable(),
      medicalOfficerName: z.string().nullable(),
    })
    .nullable(),
});

export const clinicalWorkspaceSchema = z.object({
  coupleId: z.string(),
  examinations: z.array(
    z
      .object({
        partnerSex: sexSchema,
        bmi: z.number().nullable(),
      })
      .passthrough(),
  ),
  investigations: z.array(
    z
      .object({
        id: z.string(),
        partnerSex: sexSchema,
        testName: z.string(),
        indicated: z.boolean(),
        status: z.string(),
        doctorReview: z.string().nullable(),
      })
      .passthrough(),
  ),
  assessmentDetails: clinicalAssessmentDetailsSchema.passthrough().nullable(),
  preliminaryAssessment: preliminaryClinicalAssessmentSchema
    .passthrough()
    .nullable(),
  classification: clinicalClassificationSchema.passthrough().nullable(),
  managementPlan: z.array(z.unknown()),
  caseSummary: caseSummarySchema
    .extend({
      coupleId: z.string(),
      medicalOfficerName: z.string().nullable(),
      signedByUserId: z.string().nullable(),
      signedAt: z.iso.datetime().nullable(),
    })
    .nullable(),
  sectionVersions: z.record(z.string(), z.number().int().nonnegative()),
  versions: z.array(
    z.object({
      id: z.string(),
      section: z.string(),
      versionNumber: z.number().int().positive(),
      changedByUserId: z.string(),
      changedAt: z.iso.datetime(),
      changeSummary: z.string().nullable(),
      signedLocked: z.boolean(),
      snapshot: z.unknown(),
    }),
  ),
});

export const staffDocumentSchema = z.object({
  id: z.string(),
  documentName: z.string(),
  category: z.string(),
  description: z.string().nullable(),
  partnerSex: sexSchema.nullable(),
  originalFileName: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number().int().nonnegative(),
  status: z.enum([
    "UPLOADED",
    "PENDING_REVIEW",
    "APPROVED_FOR_RELEASE",
    "RELEASED_TO_PATIENT",
    "REJECTED",
    "ARCHIVED",
  ]),
  uploadedAt: z.iso.datetime(),
  uploadedByUserId: z.string(),
  reviews: z.array(
    z.object({
      reviewStatus: z.string(),
      reviewNotes: z.string().nullable(),
      reviewerUserId: z.string(),
      createdAt: z.iso.datetime(),
      releasedAt: z.iso.datetime().nullable(),
      releasedToPartnerSex: sexSchema.nullable(),
    }),
  ),
});

export const counsellorMonitoringSchema = z
  .object({
    id: z.string(),
    counsellorId: z.string(),
    designation: z.string().nullable(),
    user: z.object({
      id: z.string(),
      username: z.string(),
      active: z.boolean(),
      person: z
        .object({
          name: z.string().nullable(),
          sex: personSexSchema.nullable(),
        })
        .nullable(),
    }),
    phcAssignments: z.array(
      z.object({
        phc: z.object({ code: z.string(), name: z.string() }),
      }),
    ),
    assignments: z.array(
      z.object({
        couple: z.object({ id: z.string(), coupleId: z.string() }),
      }),
    ),
  })
  .passthrough();

export const counsellorActivitySchema = z.object({
  counsellorId: z.string(),
  activeCases: z.number().int().nonnegative(),
  totalSessions: z.number().int().nonnegative(),
  active: z.boolean(),
  lastLoginAt: z.iso.datetime().nullable(),
});

export const careNotificationSchema = z.object({
  id: z.string(),
  titleCode: z.string(),
  bodyCode: z.string(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});

export const doctorReviewSaveResultSchema = z.object({
  id: z.string(),
  versionNumber: z.number().int().positive(),
  savedAt: z.iso.datetime(),
});

export const caseSheetClinicalSaveSchema = z.discriminatedUnion("section", [
  z.object({
    section: z.literal("clinicalExamination"),
    ...clinicalSectionBase,
    data: clinicalExaminationSchema,
  }),
  z.object({
    section: z.literal("investigations"),
    ...clinicalSectionBase,
    data: investigationsSchema,
  }),
  z.object({
    section: z.literal("clinicalAssessmentDetails"),
    ...clinicalSectionBase,
    data: clinicalAssessmentDetailsSchema,
  }),
  z.object({
    section: z.literal("preliminaryAssessment"),
    ...clinicalSectionBase,
    data: preliminaryClinicalAssessmentSchema,
  }),
  z.object({
    section: z.literal("clinicalClassification"),
    ...clinicalSectionBase,
    data: clinicalClassificationSchema,
  }),
  z.object({
    section: z.literal("managementPlan"),
    ...clinicalSectionBase,
    data: managementPlanSchema,
  }),
  z.object({
    section: z.literal("caseSummary"),
    ...clinicalSectionBase,
    data: caseSummarySchema,
  }),
]);

export const counsellingTopicCodes = [
  "PREGNANCY_PLANNING",
  "REPRODUCTIVE_HEALTH",
  "NUTRITION",
  "LIFESTYLE_MODIFICATION",
  "FOLIC_ACID_COUNSELLING",
  "IMMUNIZATION_ADVICE",
  "MEDICAL_RISK_FACTORS",
  "UNDERSTANDING_INFERTILITY",
  "CAUSES_OF_INFERTILITY",
  "MALE_FEMALE_REPRODUCTIVE_HEALTH",
  "INVESTIGATIONS",
  "TREATMENT_OPTIONS",
  "EMOTIONAL_SUPPORT",
  "OVULATION_INDUCTION",
  "IUI",
  "IVF",
  "ICSI",
  "DONOR_GAMETES",
  "ART_ETHICAL_CONSIDERATIONS",
  "STRESS",
  "ANXIETY",
  "DEPRESSION_SUPPORT",
  "COUPLE_COMMUNICATION",
  "FAMILY_PRESSURE",
  "SOCIAL_PRESSURE",
  "UNSUCCESSFUL_TREATMENT_COPING",
  "STIGMA_DISCRIMINATION_PREVENTION",
  "ADOPTION_INFORMATION",
  "ADOPTION_LEGAL_ASPECTS",
  "ADOPTION_ETHICAL_ASPECTS",
  "VOLUNTARY_ADOPTION_REFERRAL",
  "TREATMENT_ADHERENCE",
  "FOLLOW_UP_APPOINTMENTS",
  "PREGNANCY_CARE_AFTER_CONCEPTION",
] as const;

export const counsellingCategorySchema = z.enum([
  "PRE_CONCEPTION",
  "INFERTILITY",
  "ASSISTED_REPRODUCTION",
  "PSYCHOLOGICAL",
  "ALTERNATIVE_PARENT_HOOD",
  "FOLLOW_UP",
]);

const categoryTopicCodes: Record<
  z.infer<typeof counsellingCategorySchema>,
  readonly string[]
> = {
  PRE_CONCEPTION: counsellingTopicCodes.slice(0, 7),
  INFERTILITY: counsellingTopicCodes.slice(7, 13),
  ASSISTED_REPRODUCTION: counsellingTopicCodes.slice(13, 19),
  PSYCHOLOGICAL: counsellingTopicCodes.slice(19, 27),
  ALTERNATIVE_PARENT_HOOD: counsellingTopicCodes.slice(27, 31),
  FOLLOW_UP: counsellingTopicCodes.slice(31, 34),
};

export const counsellingTopicsByCategory = categoryTopicCodes;

export const counsellingSessionSchema = z
  .object({
    sessionDate: requiredClinicalDate,
    category: counsellingCategorySchema,
    mode: z.enum(["IN_PERSON", "OTHER"]),
    participants: clinicalText(500),
    consentRecordedBeforeStart: z.literal(true),
    topics: z.array(z.enum(counsellingTopicCodes)).max(34).default([]),
    topicsFreeText: clinicalText(4000),
    assessmentNotes: clinicalText(4000),
    counsellingProvided: clinicalText(4000),
    recommendations: clinicalText(4000),
    summaryForCouple: clinicalText(2000),
    referralRequired: yesNoUnknownSchema,
    followUpRequired: yesNoUnknownSchema,
    nextAppointmentDate: clinicalDate,
  })
  .superRefine((session, context) => {
    for (const topic of session.topics) {
      if (
        !categoryTopicCodes[session.category].some((code) => code === topic)
      ) {
        context.addIssue({
          code: "custom",
          path: ["topics"],
          message: "Choose topics from the selected counselling category",
        });
        break;
      }
    }
  });

export const counsellingSessionStatusSchema = z.object({
  status: z.enum(["SCHEDULED", "COMPLETED", "MISSED", "CANCELLED"]),
});

export const appointmentCreateSchema = z.object({
  appointmentDate: requiredClinicalDate,
  purpose: clinicalText(500),
  location: clinicalText(500),
});

export const appointmentStatusSchema = z.object({
  status: z.enum(["SCHEDULED", "COMPLETED", "MISSED", "CANCELLED"]),
});

export const referralCreateSchema = z.object({
  referralDate: requiredClinicalDate,
  referredTo: clinicalText(256),
  specialistType: z.enum([
    "GYNAECOLOGIST",
    "INFERTILITY_REPRODUCTIVE_MEDICINE",
    "ANDROLOGIST_UROLOGIST",
    "MENTAL_HEALTH_PROFESSIONAL",
    "OTHER",
  ]),
  hospitalInstitution: z.string().trim().min(2).max(256),
  reason: z.string().trim().min(2).max(2000),
  priority: z.enum(["GREEN", "AMBER", "RED"]),
  investigationsAttached: z
    .array(z.string().min(1).max(128))
    .max(50)
    .default([]),
  appointmentDate: clinicalDate,
});

export const referralCreatedSchema = z.object({
  id: z.string(),
  referralId: z.string(),
});

export const referralStatusUpdateSchema = z
  .object({
    status: z.enum([
      "CREATED",
      "SENT",
      "APPOINTMENT_BOOKED",
      "ATTENDED",
      "OUTCOME_RECORDED",
      "NOT_ATTENDED",
      "CANCELLED",
    ]),
    outcome: clinicalText(2000),
    followUpNotes: clinicalText(2000),
  })
  .superRefine((referral, context) => {
    if (referral.status === "OUTCOME_RECORDED" && !referral.outcome) {
      context.addIssue({
        code: "custom",
        path: ["outcome"],
        message: "Enter the referral outcome before recording it",
      });
    }
  });

export const followUpVisitSchema = z
  .object({
    followUpId: z.preprocess(
      (value) => (value === "" || value === undefined ? null : value),
      z.string().min(1).nullable().default(null),
    ),
    visitDate: requiredClinicalDate,
    coupleAttended: yesNoUnknownSchema,
    investigationsCompleted: yesNoUnknownSchema,
    specialistConsultation: yesNoUnknownSchema,
    treatmentInitiated: yesNoUnknownSchema,
    treatmentInitiationDate: clinicalDate,
    treatmentTypeText: clinicalText(500),
    treatmentFacility: clinicalText(256),
    pregnancyAchieved: yesNoUnknownSchema,
    pregnancyAchievedDate: clinicalDate,
    pregnancyConfirmation: clinicalText(500),
    pregnancyOutcome: z.preprocess(
      (value) => (value === "" || value === undefined ? null : value),
      z
        .enum([
          "ONGOING",
          "LIVE_BIRTH",
          "MISCARRIAGE",
          "ECTOPIC",
          "STILLBIRTH",
          "MTP",
          "LOST_TO_FOLLOW_UP",
        ])
        .nullable()
        .default(null),
    ),
    furtherReferralRequired: yesNoUnknownSchema,
    contactStatus: z.preprocess(
      (value) => (value === "" || value === undefined ? null : value),
      z.enum(["REACHED", "UNREACHABLE", "CALL_BACK_REQUESTED"]).nullable().default(null),
    ),
    progress: clinicalText(2000),
  })
  .superRefine((visit, context) => {
    if (
      visit.treatmentInitiated === "YES" &&
      (!visit.treatmentInitiationDate || !visit.treatmentTypeText)
    ) {
      context.addIssue({
        code: "custom",
        path: ["treatmentTypeText"],
        message:
          "Record the treatment date and type when treatment is initiated",
      });
    }
    if (
      visit.pregnancyAchieved === "YES" &&
      (!visit.pregnancyAchievedDate || !visit.pregnancyConfirmation)
    ) {
      context.addIssue({
        code: "custom",
        path: ["pregnancyConfirmation"],
        message: "Record the date and confirmation method for a pregnancy",
      });
    }
    if (visit.pregnancyOutcome && visit.pregnancyAchieved !== "YES") {
      context.addIssue({
        code: "custom",
        path: ["pregnancyOutcome"],
        message:
          "Record pregnancy outcome separately from pregnancy achievement",
      });
    }
  });

export const followUpPlanSchema = z.object({
  dueDate: requiredClinicalDate,
  reason: z.string().trim().min(2).max(1000),
  type: z.enum(["CLINICAL", "COUNSELLING", "INVESTIGATION", "REFERRAL"]),
  priority: z.enum(["ROUTINE", "SOON", "URGENT"]),
  instructions: clinicalText(2000),
});

export const followUpPlanUpdateSchema = followUpPlanSchema.partial();

export const followUpReviewSchema = z.object({
  clinicalRemarks: clinicalText(2000),
});

export const counsellorCareWorkflowSchema = z.object({
  coupleId: z.string(),
  pathway: z.array(z.object({ code: z.string(), complete: z.boolean() })),
  sessions: z.array(
    z.object({
      id: z.string(),
      sessionId: z.string(),
      sessionDate: z.string(),
      category: counsellingCategorySchema,
      status: z.string(),
      mode: z.enum(["IN_PERSON", "OTHER"]).optional(),
      participants: z.string().nullable().optional(),
      consentRecordedBeforeStart: z.boolean().optional(),
      topics: z.array(z.string()),
      topicsFreeText: z.string().nullable().optional(),
      assessmentNotes: z.string().nullable().optional(),
      counsellingProvided: z.string().nullable(),
      recommendations: z.string().nullable().optional(),
      summaryForCouple: z.string().nullable().optional(),
      referralRequired: z.string().optional(),
      followUpRequired: z.string().optional(),
      nextAppointmentDate: z.string().nullable(),
      createdAt: z.string().optional(),
    }),
  ),
  appointments: z
    .array(
      z
        .object({
          id: z.string(),
          appointmentDate: z.string(),
          purpose: z.string().nullable(),
          location: z.string().nullable(),
          status: z.string(),
          createdAt: z.string(),
        })
        .passthrough(),
    )
    .optional(),
  referrals: z.array(
    z
      .object({
        id: z.string(),
        referralId: z.string(),
        referralDate: z.string(),
        referredTo: z.string().nullable(),
        specialistType: z.string(),
        hospitalInstitution: z.string(),
        reason: z.string(),
        priority: z.string(),
        appointmentDate: z.string().nullable(),
        status: z.string(),
        statusHistory: z.array(
          z.object({
            status: z.string(),
            changedAt: z.string(),
            note: z.string().nullable(),
          }),
        ),
      })
      .passthrough(),
  ),
  followUpVisits: z.array(
    z.object({
      id: z.string(),
      visitDate: z.string(),
      coupleAttended: z.string(),
      investigationsCompleted: z.string(),
      specialistConsultation: z.string(),
      treatmentInitiated: z.string(),
      pregnancyAchieved: z.string(),
      pregnancyOutcome: z.string().nullable(),
    }),
  ),
  followUps: z.array(
    z.object({
      id: z.string(),
      dueDate: z.string(),
      completedAt: z.string().nullable(),
      status: z.string(),
      reason: z.string().nullable().optional(),
      type: z.string().optional(),
      priority: z.string().optional(),
      instructions: z.string().nullable().optional(),
    }),
  ),
  overdueFollowUps: z.array(
    z.object({
      id: z.string(),
      dueDate: z.string(),
      status: z.string(),
    }),
  ),
});

export const counsellorSessionCreatedSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  sessionDate: z.string(),
  category: counsellingCategorySchema,
  status: z.string(),
});

export const counsellorFollowUpVisitCreatedSchema = z.object({
  id: z.string(),
  visitDate: z.string(),
  coupleAttended: z.string(),
  pregnancyAchieved: z.string(),
  pregnancyOutcome: z.string().nullable(),
});

export const counsellorDocumentSchema = z.object({
  id: z.string(),
  documentName: z.string(),
  category: z.string(),
  description: z.string().nullable(),
  partnerSex: z.enum(["FEMALE", "MALE"]).nullable(),
  originalFileName: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number().int().nonnegative(),
  status: z.string(),
  uploadedAt: z.string(),
  uploadedByUserId: z.string(),
  reviews: z.array(
    z.object({
      reviewStatus: z.string(),
      reviewNotes: z.string().nullable(),
      reviewerUserId: z.string(),
      createdAt: z.string(),
      releasedAt: z.string().nullable(),
      releasedToPartnerSex: z.enum(["FEMALE", "MALE"]).nullable(),
    }),
  ),
});

export const counsellorDocumentUploadResultSchema = z.object({
  id: z.string(),
  documentName: z.string(),
  category: z.string(),
  partnerSex: z.enum(["FEMALE", "MALE"]).nullable(),
  status: z.string(),
  uploadedAt: z.string(),
});

export const documentCategorySchema = z.enum([
  "LABORATORY",
  "ULTRASOUND",
  "SEMEN_ANALYSIS",
  "PRESCRIPTION",
  "SPECIALIST_CONSULTATION",
  "REFERRAL",
  "OTHER",
]);

export const documentPartnerScopeSchema = z.enum(["FEMALE", "MALE", "BOTH"]);

export const documentStatusSchema = z.enum([
  "UPLOADED",
  "PENDING_REVIEW",
  "REVIEWED",
  "APPROVED_FOR_RELEASE",
  "RELEASED_TO_PATIENT",
  "REJECTED",
  "ARCHIVED",
]);

export const documentStatusResultSchema = z.object({
  id: z.string(),
  status: documentStatusSchema,
  archivedAt: z.iso.datetime().nullable(),
});

export const documentUploadSchema = z.object({
  documentName: z.string().trim().min(2).max(128),
  category: documentCategorySchema,
  description: clinicalText(2000),
  partnerScope: documentPartnerScopeSchema,
});

export const documentStatusUpdateSchema = z.object({
  status: documentStatusSchema,
  notes: clinicalText(2000),
  releasedPartnerSexes: z
    .array(z.enum(["FEMALE", "MALE"]))
    .max(2)
    .default([]),
});

export const documentSharingConsentSchema = z.object({
  enabled: z.boolean(),
  language: z.enum(["en", "te"]),
});

export type ClinicalExamination = z.infer<typeof clinicalExaminationSchema>;
export type ClinicalExaminationPartner = z.infer<
  typeof clinicalExaminationPartnerSchema
>;
export type InvestigationRecord = z.infer<typeof investigationRecordSchema>;
export type InvestigationCatalogueItem = z.infer<
  typeof investigationCatalogueItemSchema
>;
export type Investigations = z.infer<typeof investigationsSchema>;
export type InvestigationReview = z.infer<typeof investigationReviewSchema>;
export type ClinicalAssessmentDetails = z.infer<
  typeof clinicalAssessmentDetailsSchema
>;
export type PreliminaryClinicalAssessment = z.infer<
  typeof preliminaryClinicalAssessmentSchema
>;
export type ClinicalClassification = z.infer<
  typeof clinicalClassificationSchema
>;
export type ManagementPlan = z.infer<typeof managementPlanSchema>;
export type ManagementPlanItem = z.infer<typeof managementPlanItemSchema>;
export type CaseSummaryDraft = z.infer<typeof caseSummarySchema>;
export type DoctorReview = z.infer<typeof doctorReviewSchema>;
export type DoctorReviewQueueItem = z.infer<typeof doctorReviewQueueItemSchema>;
export type ClinicalWorkspace = z.infer<typeof clinicalWorkspaceSchema>;
export type StaffDocument = z.infer<typeof staffDocumentSchema>;
export type DocumentStatusUpdate = z.infer<typeof documentStatusUpdateSchema>;
export type CounsellorMonitoring = z.infer<typeof counsellorMonitoringSchema>;
export type CounsellorActivity = z.infer<typeof counsellorActivitySchema>;
export type CareNotification = z.infer<typeof careNotificationSchema>;
export type DoctorReviewSaveResult = z.infer<
  typeof doctorReviewSaveResultSchema
>;
export type DocumentStatusResult = z.infer<typeof documentStatusResultSchema>;
export type CaseSheetClinicalSave = z.infer<typeof caseSheetClinicalSaveSchema>;
export type CaseSheetClinicalSection = CaseSheetClinicalSave["section"];
export type CounsellingCategory = z.infer<typeof counsellingCategorySchema>;
export type CounsellingSessionDraft = z.infer<typeof counsellingSessionSchema>;
export type CounsellingTopicCode = (typeof counsellingTopicCodes)[number];
export type FollowUpVisitDraft = Omit<
  z.infer<typeof followUpVisitSchema>,
  "contactStatus" | "progress"
> & Partial<
  Pick<z.infer<typeof followUpVisitSchema>, "contactStatus" | "progress">
>;
export type ReferralDraft = z.infer<typeof referralCreateSchema>;
export type CaseSheetHistoryResponse = z.infer<
  typeof caseSheetHistoryResponseSchema
>;
export type CaseSheetHistorySaveResult = z.infer<
  typeof caseSheetHistorySaveResultSchema
>;
export type CounsellorCareWorkflow = z.infer<
  typeof counsellorCareWorkflowSchema
>;
export type CounsellorSessionCreated = z.infer<
  typeof counsellorSessionCreatedSchema
>;
export type CounsellorFollowUpVisitCreated = z.infer<
  typeof counsellorFollowUpVisitCreatedSchema
>;
export type CounsellorCouple = z.infer<typeof counsellorCoupleSchema>;
export type CounsellorDocument = z.infer<typeof counsellorDocumentSchema>;
export type CoupleRegistrationCredentials = z.infer<
  typeof coupleRegistrationCredentialsSchema
>;
export type RegistrationDuplicateResult = z.infer<
  typeof registrationDuplicateResultSchema
>;
export type CounsellorPhcOption = z.infer<typeof counsellorPhcOptionSchema>;
export type CounsellorVillageOption = z.infer<
  typeof counsellorVillageOptionSchema
>;
export type CounsellorDocumentUploadResult = z.infer<
  typeof counsellorDocumentUploadResultSchema
>;
export type DocumentCategory = z.infer<typeof documentCategorySchema>;
export type DocumentPartnerScope = z.infer<typeof documentPartnerScopeSchema>;
export type DocumentStatus = z.infer<typeof documentStatusSchema>;

export const teamCreateSchema = z.object({
  name: z.string().trim().min(2).max(128),
  active: z.boolean().default(true),
});

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid calendar date");

const analyticsFilterFieldsSchema = z.object({
  from: isoDateSchema,
  to: isoDateSchema,
  phcId: z.string().cuid().optional(),
  villageId: z.string().cuid().optional(),
  doctorId: z.string().cuid().optional(),
  counsellorId: z.string().cuid().optional(),
  status: z
    .enum([
      "REGISTERED",
      "ASSESSMENT_PENDING",
      "ACTIVE",
      "REFERRAL_PENDING",
      "FOLLOW_UP",
      "CLOSED",
      "CANCELLED",
      "DUPLICATE",
    ])
    .optional(),
});

const validDateRange = (filter: { from: string; to: string }) =>
  filter.from <= filter.to;

export const analyticsFilterSchema = analyticsFilterFieldsSchema.refine(
  validDateRange,
  { message: "The start date must not be after the end date", path: ["to"] },
);

export const analyticsRegisterQuerySchema = analyticsFilterFieldsSchema
  .extend({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  })
  .refine(validDateRange, {
    message: "The start date must not be after the end date",
    path: ["to"],
  });

export const analyticsExportQuerySchema = analyticsFilterFieldsSchema
  .extend({
    format: z.enum(["csv", "xlsx", "pdf"]),
    language: z.enum(["en", "te"]).default("en"),
  })
  .refine(validDateRange, {
    message: "The start date must not be after the end date",
    path: ["to"],
  });

export const analyticsKpiSchema = z.object({
  code: z.enum([
    "REGISTERED",
    "PRIMARY_PERCENT",
    "SECONDARY_PERCENT",
    "MALE_EVALUATION",
    "FEMALE_EVALUATION",
    "INVESTIGATION_COMPLETION",
    "SPECIALIST_REFERRAL",
    "TREATMENT_INITIATION",
    "CONCEPTION",
    "LIVE_BIRTH",
  ]),
  numerator: z.number().int().nonnegative(),
  denominator: z.number().int().nonnegative().nullable(),
  rate: z.number().min(0).max(100).nullable(),
  provisional: z.boolean(),
});

export const analyticsDashboardSchema = z.object({
  kpis: z.array(analyticsKpiSchema),
  activity: z.object({
    registeredUsers: z.number().int().nonnegative().nullable(),
    activeDoctors: z.number().int().nonnegative().nullable(),
    activeCounsellors: z.number().int().nonnegative().nullable(),
    assignedCounsellors: z.number().int().nonnegative().nullable(),
    assignedCases: z.number().int().nonnegative().nullable(),
    counsellingSessions: z.number().int().nonnegative(),
    completedSessions: z.number().int().nonnegative(),
    pendingSessions: z.number().int().nonnegative(),
    referrals: z.number().int().nonnegative(),
    reportsUploaded: z.number().int().nonnegative(),
    pendingReportReviews: z.number().int().nonnegative(),
    followUpAppointments: z.number().int().nonnegative(),
    followUpsDue: z.number().int().nonnegative(),
    pendingInvestigations: z.number().int().nonnegative(),
    casesAwaitingReferral: z.number().int().nonnegative(),
    casesRequiringAttention: z.number().int().nonnegative(),
  }),
  registrationsByMonth: z.array(
    z.object({ month: z.string(), count: z.number().int().nonnegative() }),
  ),
  phcBreakdown: z.array(
    z.object({
      phcId: z.string(),
      label: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  visitors: z
    .object({
      total: z.number().int().nonnegative(),
      unique: z.number().int().nonnegative(),
      daily: z.array(
        z.object({
          day: z.string(),
          visits: z.number().int().nonnegative(),
          unique: z.number().int().nonnegative(),
        }),
      ),
    })
    .nullable(),
});

export const phcRegisterRowSchema = z.object({
  coupleId: z.string(),
  registrationDate: z.string(),
  phc: z.string(),
  infertilityType: z.string(),
  maleAssessmentStatus: z.string(),
  femaleAssessmentStatus: z.string(),
  investigationStatus: z.string(),
  referralStatus: z.string(),
  followUpStatus: z.string(),
});

export const analyticsRegisterPageSchema = z.object({
  rows: z.array(phcRegisterRowSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});

export const analyticsFilterOptionsSchema = z.object({
  phcs: z.array(
    z.object({ id: z.string(), code: z.string(), name: z.string() }),
  ),
  villages: z.array(
    z.object({ id: z.string(), name: z.string(), phcId: z.string() }),
  ),
  doctors: z.array(z.object({ id: z.string(), label: z.string() })),
  counsellors: z.array(z.object({ id: z.string(), label: z.string() })),
  statuses: z.array(z.string()),
});

export const announcementCreateSchema = z.object({
  titleEnglish: z.string().trim().min(2).max(160),
  titleTelugu: z.string().trim().min(2).max(160),
  bodyEnglish: z.string().trim().min(2).max(2000),
  bodyTelugu: z.string().trim().min(2).max(2000),
  published: z.boolean().default(false),
});

export const announcementUpdateSchema = announcementCreateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one announcement field to update",
  });

export const announcementResponseSchema = z.object({
  id: z.string(),
  titleEnglish: z.string(),
  titleTelugu: z.string(),
  bodyEnglish: z.string(),
  bodyTelugu: z.string(),
  published: z.boolean().optional(),
  publishedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime().optional(),
});

export type AnalyticsFilter = z.infer<typeof analyticsFilterSchema>;
export type AnalyticsExportQuery = z.infer<typeof analyticsExportQuerySchema>;
export type AnalyticsDashboard = z.infer<typeof analyticsDashboardSchema>;
export type AnalyticsFilterOptions = z.infer<
  typeof analyticsFilterOptionsSchema
>;
export type PhcRegisterRow = z.infer<typeof phcRegisterRowSchema>;
export type AnalyticsRegisterPage = z.infer<
  typeof analyticsRegisterPageSchema
>;
export type AnnouncementCreate = z.infer<typeof announcementCreateSchema>;
export type AnnouncementUpdate = z.infer<typeof announcementUpdateSchema>;
export type AnnouncementResponse = z.infer<typeof announcementResponseSchema>;

export const patientPortalResponseSchema = z.object({
  profile: z.object({
    username: z.string().nullable(),
    personId: z.string(),
    name: z.string(),
    age: z.number().nullable(),
    sex: z.enum(["FEMALE", "MALE"]),
  }),
  registration: z.object({
    coupleId: z.string(),
    status: z.string(),
    registrationDate: z.string().nullable(),
    historyStatus: z.string().nullable(),
    phc: z.object({ code: z.string(), name: z.string() }).nullable(),
  }),
  recordsSummary: z.object({
    programmeStatus: z.string(),
    caseSummarySignedAt: z.string().nullable(),
    nextFollowUpDate: z.string().nullable(),
  }),
  appointments: z.array(
    z.object({
      id: z.string(),
      appointmentDate: z.string().nullable(),
      purpose: z.string().nullable(),
      location: z.string().nullable(),
      status: z.string(),
      counsellorId: z.string().nullable(),
      upcoming: z.boolean(),
    }),
  ),
  counsellingHistory: z.array(
    z.object({
      sessionId: z.string(),
      sessionDate: z.string().nullable(),
      category: z.string(),
    }),
  ),
  referrals: z.array(
    z.object({
      referralId: z.string(),
      referralDate: z.string().nullable(),
      appointmentDate: z.string().nullable(),
      status: z.string(),
    }),
  ),
  followUps: z.array(
    z.object({
      id: z.string(),
      dueDate: z.string().nullable(),
      completed: z.boolean(),
      status: z.string(),
    }),
  ),
  reports: z.array(
    z.object({
      id: z.string(),
      documentName: z.string(),
      category: z.string(),
      uploadedAt: z.string(),
      releasedAt: z.string().nullable(),
      allowPartnerSharing: z.boolean(),
      partnerSharingEnabled: z.boolean(),
    }),
  ),
  notifications: z.array(
    z.object({
      id: z.string(),
      messageCode: z.string(),
      readAt: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
});

export type MobileSession = z.infer<typeof mobileSessionSchema>;
export type ReportDownloadResponse = z.infer<
  typeof reportDownloadResponseSchema
>;
export type AuthPrincipalResponse = z.infer<typeof authPrincipalSchema>;
export type PatientPortalResponse = z.infer<typeof patientPortalResponseSchema>;
