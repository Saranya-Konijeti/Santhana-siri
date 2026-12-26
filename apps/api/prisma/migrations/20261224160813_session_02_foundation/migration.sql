-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'DOCTOR', 'COUNSELLOR', 'COUPLE');

-- CreateEnum
CREATE TYPE "YesNoUnknown" AS ENUM ('YES', 'NO', 'NOT_ASKED');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('FEMALE', 'MALE', 'OTHER', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "InfertilityType" AS ENUM ('PRIMARY', 'SECONDARY', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "CoupleStatus" AS ENUM ('REGISTERED', 'ASSESSMENT_PENDING', 'ACTIVE', 'REFERRAL_PENDING', 'FOLLOW_UP', 'CLOSED', 'CANCELLED', 'DUPLICATE');

-- CreateEnum
CREATE TYPE "CompletionStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETE', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "SectionStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETE', 'LOCKED');

-- CreateEnum
CREATE TYPE "SessionCategory" AS ENUM ('PRE_CONCEPTION', 'INFERTILITY', 'ASSISTED_REPRODUCTION', 'PSYCHOLOGICAL', 'ALTERNATIVE_PARENT_HOOD', 'FOLLOW_UP');

-- CreateEnum
CREATE TYPE "SessionMode" AS ENUM ('IN_PERSON', 'OTHER');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'MISSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReferralPriority" AS ENUM ('GREEN', 'AMBER', 'RED');

-- CreateEnum
CREATE TYPE "ReferralStatus" AS ENUM ('CREATED', 'SENT', 'APPOINTMENT_BOOKED', 'ATTENDED', 'OUTCOME_RECORDED', 'NOT_ATTENDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SpecialistType" AS ENUM ('GYNAECOLOGIST', 'INFERTILITY_REPRODUCTIVE_MEDICINE', 'ANDROLOGIST_UROLOGIST', 'MENTAL_HEALTH_PROFESSIONAL', 'OTHER');

-- CreateEnum
CREATE TYPE "InvestigationStatus" AS ENUM ('ADVISED', 'SAMPLE_GIVEN', 'RESULT_RECEIVED', 'REVIEWED', 'NOT_DONE');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('PENDING', 'COMPLETED', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "AssessmentStatus" AS ENUM ('NOT_ASSESSED', 'SUSPECTED', 'NOT_SUSPECTED');

-- CreateEnum
CREATE TYPE "PregnancyOutcomeType" AS ENUM ('ONGOING', 'LIVE_BIRTH', 'MISCARRIAGE', 'ECTOPIC', 'STILLBIRTH', 'MTP', 'LOST_TO_FOLLOW_UP');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('UPLOADED', 'SUBMITTED', 'REVIEWED', 'RELEASED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ClinicalClassificationType" AS ENUM ('PRIMARY', 'SECONDARY', 'FEMALE_FACTOR', 'MALE_FACTOR', 'COMBINED', 'UNEXPLAINED', 'RECURRENT_PREGNANCY_LOSS', 'INFERTILITY_WITH_SEXUAL_DYSFUNCTION');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "personId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivationToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivationToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Person" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sex" "Sex" NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "age" INTEGER,
    "contactNumber" TEXT,
    "occupation" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "Person_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PHC" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "PHC_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Village" (
    "id" TEXT NOT NULL,
    "phcId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Village_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Couple" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "status" "CoupleStatus" NOT NULL DEFAULT 'REGISTERED',
    "phcId" TEXT NOT NULL,
    "villageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "Couple_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartnerProfile" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "sex" "Sex" NOT NULL,
    "isPrimaryContact" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoupleRegistration" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "registrationDate" TIMESTAMP(3) NOT NULL,
    "address" TEXT NOT NULL,
    "contactNumber" TEXT NOT NULL,
    "socioeconomicStatus" TEXT,
    "dateOfMarriage" TIMESTAMP(3),
    "durationOfMarriageMonths" INTEGER,
    "durationOfCohabitationMonths" INTEGER,
    "consanguineousMarriage" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "referredBy" TEXT,
    "previousFacilityConsulted" TEXT,
    "presentingPrimaryReason" TEXT,
    "unableToConceive" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "recurrentPregnancyLoss" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "irregularMenstruation" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "previousInfertilityTreatment" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "otherReason" TEXT,
    "infertilityType" "InfertilityType" NOT NULL DEFAULT 'UNKNOWN',
    "infertilityDuration" TEXT,
    "regularUnprotectedIntercourse" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "intercourseFrequency" TEXT,
    "timedAroundFertileWindow" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "previousFertilityConsultation" TEXT,
    "previousInvestigations" TEXT,
    "previousTreatment" TEXT,
    "previousInfertilityDiagnosis" TEXT,
    "duplicateReason" TEXT,
    "femaleName" TEXT NOT NULL,
    "femaleAge" INTEGER NOT NULL,
    "maleName" TEXT NOT NULL,
    "maleAge" INTEGER NOT NULL,
    "femaleOccupation" TEXT,
    "maleOccupation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoupleRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DoctorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "designation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DoctorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CounsellorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "designation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CounsellorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CounsellingTeam" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CounsellingTeam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CounsellingTeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "counsellorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CounsellingTeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DoctorAssignment" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "phcId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DoctorAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoupleAssignment" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "counsellorId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reassignedAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CoupleAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FemaleMedicalHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "ageAtMenarche" INTEGER,
    "cycleRegularity" TEXT,
    "cycleIntervalDays" INTEGER,
    "bleedingDurationDays" INTEGER,
    "menstrualFlow" TEXT,
    "dysmenorrhoea" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "intermenstrualBleeding" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "amenorrhoea" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "lastMenstrualPeriod" TIMESTAMP(3),
    "pcosFeatures" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "hirsutismOrAcne" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "galactorrhoea" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "hotFlushes" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "thyroidDisorder" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "previousPid" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "tuberculosisHistory" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "endometriosis" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "pelvicPain" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "stiHistory" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "abdominalPelvicSurgery" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "chemotherapyRadiotherapy" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "ectopicPregnancy" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "miscarriage" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "mtp" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "stillbirth" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "caesareanSection" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "uterineOvarianSurgery" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "pregnancyComplications" TEXT,
    "otherRelevantHistory" TEXT,
    "status" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FemaleMedicalHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenstrualHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "cycleRegularity" TEXT,
    "cycleIntervalDays" INTEGER,
    "bleedingDurationDays" INTEGER,
    "menstrualFlow" TEXT,
    "dysmenorrhoea" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "intermenstrualBleeding" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "amenorrhoea" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "lastMenstrualPeriod" TIMESTAMP(3),
    "status" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenstrualHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ObstetricHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "recordLabel" TEXT NOT NULL,
    "year" INTEGER,
    "outcome" TEXT,
    "modeOfDelivery" TEXT,
    "additionalDetails" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ObstetricHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaleMedicalHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "previousPaternity" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "undescendedTestis" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "mumpsOrchitis" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "testicularInjurySurgery" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "genitalInfectionSti" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "varicoceleDiagnosed" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "erectileDysfunction" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "ejaculatoryProblems" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "reducedLibido" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "genitalUrinarySurgery" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "diabetesMellitus" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "hypertension" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "tuberculosis" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "chemotherapyRadiotherapy" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "testosteroneAnabolicSteroidUse" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "regularMedication" TEXT,
    "occupationalHeatExposure" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "pubertalHistory" TEXT,
    "herniaRepair" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "feverPastThreeMonths" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "recreationalDrugs" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "otherRelevantHistory" TEXT,
    "status" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaleMedicalHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LifestyleHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "partnerSex" "Sex" NOT NULL,
    "smokingTobacco" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "alcohol" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "obesityStatus" TEXT,
    "physicalInactivity" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "occupationalChemicalExposure" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "chronicStressSleepDisturbance" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "familyInfertility" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "familyPrematureMenopause" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "geneticCongenitalDisorders" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "psychosocialHistory" TEXT,
    "emotionalConcerns" TEXT,
    "socialConcerns" TEXT,
    "culturalConcerns" TEXT,
    "financialConcerns" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LifestyleHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SexualHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "consentRecorded" BOOLEAN NOT NULL DEFAULT false,
    "intercourseFrequency" TEXT,
    "painDuringIntercourse" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "erectileOrEjaculatoryDifficulties" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "vaginalDryness" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "sexualDysfunctionAffectingConception" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "pastContraceptiveUse" TEXT,
    "traumaOrSafetyConcern" TEXT,
    "encryptedAtRest" BOOLEAN NOT NULL DEFAULT true,
    "femalePrivateNotes" TEXT,
    "malePrivateNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SexualHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClinicalExamination" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "partnerSex" "Sex" NOT NULL,
    "heightCm" DOUBLE PRECISION,
    "weightKg" DOUBLE PRECISION,
    "bmi" DOUBLE PRECISION,
    "waistCircumferenceCm" DOUBLE PRECISION,
    "bloodPressure" TEXT,
    "pulseBpm" INTEGER,
    "pallor" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "thyroidEnlargement" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "signsOfAndrogenExcess" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "secondarySexualCharacteristics" TEXT,
    "testicularSize" TEXT,
    "testicularConsistency" TEXT,
    "testicularPosition" TEXT,
    "varicocele" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "epididymis" TEXT,
    "bothVasaDeferentiaPresent" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "otherGenitalFindings" TEXT,
    "otherSignificantFindings" TEXT,
    "status" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicalExamination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreliminaryAssessment" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "ovulatoryDysfunction" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "pcos" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "tubalFactor" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "uterineFactor" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "endometriosis" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "maleFactor" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "sexualDysfunction" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "endocrineDisorder" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "unexplainedInfertility" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "combinedFactors" "AssessmentStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "findings" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreliminaryAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClinicalClassification" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "classification" "ClinicalClassificationType",
    "confirmedByDoctorId" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicalClassification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManagementPlanItem" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "followUpDate" TIMESTAMP(3),
    "treatmentRequiredDecision" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ManagementPlanItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaseSummary" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "provisionalDiagnosis" TEXT,
    "identifiedRiskFactors" TEXT,
    "managementAdvised" TEXT,
    "referralRecommendation" TEXT,
    "nextFollowUpDate" TIMESTAMP(3),
    "medicalOfficerName" TEXT,
    "signedByUserId" TEXT,
    "signedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CaseSummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaseSheetVersion" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "section" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "changedByUserId" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changeSummary" TEXT,
    "signedLocked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CaseSheetVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvestigationCatalogue" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "nameEnglish" TEXT NOT NULL,
    "nameTelugu" TEXT NOT NULL,
    "partnerSex" "Sex" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "staffNoteEnglish" TEXT,
    "staffNoteTelugu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvestigationCatalogue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Investigation" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "catalogueId" TEXT,
    "partnerSex" "Sex" NOT NULL,
    "testName" TEXT NOT NULL,
    "indicated" BOOLEAN NOT NULL DEFAULT true,
    "testDate" TIMESTAMP(3),
    "indication" TEXT,
    "status" "InvestigationStatus" NOT NULL DEFAULT 'ADVISED',
    "doctorReview" TEXT,
    "notes" TEXT,
    "reportId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Investigation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvestigationResult" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "result" TEXT,
    "units" TEXT,
    "referenceInformation" TEXT,
    "volumeMl" DOUBLE PRECISION,
    "ph" DOUBLE PRECISION,
    "spermConcentrationMillionPerMl" DOUBLE PRECISION,
    "totalSpermMillion" DOUBLE PRECISION,
    "motilityPercent" DOUBLE PRECISION,
    "morphologyPercent" DOUBLE PRECISION,
    "vitalityPercent" DOUBLE PRECISION,
    "laboratoryName" TEXT,
    "laboratoryDetails" TEXT,
    "reviewedByUserId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvestigationResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CounsellingSession" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "counsellorId" TEXT NOT NULL,
    "sessionDate" TIMESTAMP(3) NOT NULL,
    "category" "SessionCategory" NOT NULL,
    "mode" "SessionMode" NOT NULL,
    "participants" TEXT,
    "consentRecordedBeforeStart" BOOLEAN NOT NULL DEFAULT false,
    "topics" JSONB,
    "topicsFreeText" TEXT,
    "assessmentNotes" TEXT,
    "counsellingProvided" TEXT,
    "recommendations" TEXT,
    "summaryForCouple" TEXT,
    "referralRequired" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "followUpRequired" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "nextAppointmentDate" TIMESTAMP(3),
    "status" "SessionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CounsellingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "referralId" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "referralDate" TIMESTAMP(3) NOT NULL,
    "referredByUserId" TEXT NOT NULL,
    "referredTo" TEXT,
    "specialistType" "SpecialistType" NOT NULL,
    "hospitalInstitution" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "priority" "ReferralPriority" NOT NULL,
    "investigationsAttached" JSONB,
    "appointmentDate" TIMESTAMP(3),
    "status" "ReferralStatus" NOT NULL DEFAULT 'CREATED',
    "outcome" TEXT,
    "followUpNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferralStatusHistory" (
    "id" TEXT NOT NULL,
    "referralId" TEXT NOT NULL,
    "status" "ReferralStatus" NOT NULL,
    "changedByUserId" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,

    CONSTRAINT "ReferralStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicalReport" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'UPLOADED',
    "uploadedByUserId" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "MedicalReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReportReview" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "reviewerUserId" TEXT NOT NULL,
    "reviewStatus" "DocumentStatus" NOT NULL,
    "reviewNotes" TEXT,
    "releasedAt" TIMESTAMP(3),
    "releasedToPartnerSex" "Sex",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReportReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Appointment" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "appointmentDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "purpose" TEXT,
    "location" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FollowUp" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FollowUp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FollowUpVisit" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "coupleAttended" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "investigationsCompleted" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "specialistConsultation" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "treatmentInitiated" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "treatmentInitiationDate" TIMESTAMP(3),
    "treatmentTypeText" TEXT,
    "treatmentFacility" TEXT,
    "pregnancyAchieved" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "pregnancyAchievedDate" TIMESTAMP(3),
    "pregnancyConfirmation" TEXT,
    "pregnancyOutcome" "PregnancyOutcomeType",
    "furtherReferralRequired" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FollowUpVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TreatmentRecord" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "initiatedDate" TIMESTAMP(3) NOT NULL,
    "treatmentTypeText" TEXT NOT NULL,
    "facility" TEXT,
    "initiatedByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TreatmentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PregnancyOutcome" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "outcome" "PregnancyOutcomeType" NOT NULL,
    "outcomeDate" TIMESTAMP(3),
    "achievedDate" TIMESTAMP(3),
    "confirmationMethod" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PregnancyOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "personId" TEXT,
    "purpose" TEXT NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "givenByUserId" TEXT NOT NULL,
    "givenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "coupleId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitorAnalytics" (
    "id" TEXT NOT NULL,
    "day" TIMESTAMP(3) NOT NULL,
    "pagePathHash" TEXT NOT NULL,
    "visitCount" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisitorAnalytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "titleCode" TEXT NOT NULL,
    "bodyCode" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "titleEnglish" TEXT NOT NULL,
    "titleTelugu" TEXT NOT NULL,
    "bodyEnglish" TEXT NOT NULL,
    "bodyTelugu" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "approvedByUserId" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgrammeKPISnapshot" (
    "id" TEXT NOT NULL,
    "periodType" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "kpiCode" TEXT NOT NULL,
    "numerator" INTEGER,
    "denominator" INTEGER,
    "valuePercent" DOUBLE PRECISION,
    "provisional" BOOLEAN NOT NULL DEFAULT true,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgrammeKPISnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_personId_key" ON "User"("personId");

-- CreateIndex
CREATE INDEX "User_role_active_idx" ON "User"("role", "active");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshSession_tokenHash_key" ON "RefreshSession"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshSession_userId_revokedAt_idx" ON "RefreshSession"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "RefreshSession_familyId_idx" ON "RefreshSession"("familyId");

-- CreateIndex
CREATE UNIQUE INDEX "ActivationToken_tokenHash_key" ON "ActivationToken"("tokenHash");

-- CreateIndex
CREATE INDEX "ActivationToken_userId_usedAt_idx" ON "ActivationToken"("userId", "usedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Person_personId_key" ON "Person"("personId");

-- CreateIndex
CREATE INDEX "Person_contactNumber_idx" ON "Person"("contactNumber");

-- CreateIndex
CREATE INDEX "Person_name_age_idx" ON "Person"("name", "age");

-- CreateIndex
CREATE UNIQUE INDEX "PHC_code_key" ON "PHC"("code");

-- CreateIndex
CREATE INDEX "Village_name_idx" ON "Village"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Village_phcId_name_key" ON "Village"("phcId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Couple_coupleId_key" ON "Couple"("coupleId");

-- CreateIndex
CREATE INDEX "Couple_phcId_status_idx" ON "Couple"("phcId", "status");

-- CreateIndex
CREATE INDEX "Couple_villageId_status_idx" ON "Couple"("villageId", "status");

-- CreateIndex
CREATE INDEX "Couple_createdAt_idx" ON "Couple"("createdAt");

-- CreateIndex
CREATE INDEX "PartnerProfile_personId_idx" ON "PartnerProfile"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerProfile_coupleId_sex_key" ON "PartnerProfile"("coupleId", "sex");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerProfile_coupleId_personId_key" ON "PartnerProfile"("coupleId", "personId");

-- CreateIndex
CREATE UNIQUE INDEX "CoupleRegistration_coupleId_key" ON "CoupleRegistration"("coupleId");

-- CreateIndex
CREATE INDEX "CoupleRegistration_registrationDate_idx" ON "CoupleRegistration"("registrationDate");

-- CreateIndex
CREATE INDEX "CoupleRegistration_contactNumber_idx" ON "CoupleRegistration"("contactNumber");

-- CreateIndex
CREATE INDEX "CoupleRegistration_femaleName_femaleAge_idx" ON "CoupleRegistration"("femaleName", "femaleAge");

-- CreateIndex
CREATE INDEX "CoupleRegistration_maleName_maleAge_idx" ON "CoupleRegistration"("maleName", "maleAge");

-- CreateIndex
CREATE UNIQUE INDEX "DoctorProfile_userId_key" ON "DoctorProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CounsellorProfile_userId_key" ON "CounsellorProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CounsellingTeam_name_key" ON "CounsellingTeam"("name");

-- CreateIndex
CREATE UNIQUE INDEX "CounsellingTeamMember_teamId_counsellorId_key" ON "CounsellingTeamMember"("teamId", "counsellorId");

-- CreateIndex
CREATE INDEX "DoctorAssignment_phcId_active_idx" ON "DoctorAssignment"("phcId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "DoctorAssignment_doctorId_phcId_key" ON "DoctorAssignment"("doctorId", "phcId");

-- CreateIndex
CREATE INDEX "CoupleAssignment_counsellorId_active_idx" ON "CoupleAssignment"("counsellorId", "active");

-- CreateIndex
CREATE INDEX "CoupleAssignment_coupleId_active_idx" ON "CoupleAssignment"("coupleId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "FemaleMedicalHistory_coupleId_key" ON "FemaleMedicalHistory"("coupleId");

-- CreateIndex
CREATE UNIQUE INDEX "MenstrualHistory_coupleId_key" ON "MenstrualHistory"("coupleId");

-- CreateIndex
CREATE INDEX "ObstetricHistory_coupleId_idx" ON "ObstetricHistory"("coupleId");

-- CreateIndex
CREATE UNIQUE INDEX "MaleMedicalHistory_coupleId_key" ON "MaleMedicalHistory"("coupleId");

-- CreateIndex
CREATE INDEX "LifestyleHistory_coupleId_idx" ON "LifestyleHistory"("coupleId");

-- CreateIndex
CREATE UNIQUE INDEX "LifestyleHistory_coupleId_partnerSex_key" ON "LifestyleHistory"("coupleId", "partnerSex");

-- CreateIndex
CREATE UNIQUE INDEX "SexualHistory_coupleId_key" ON "SexualHistory"("coupleId");

-- CreateIndex
CREATE INDEX "ClinicalExamination_coupleId_idx" ON "ClinicalExamination"("coupleId");

-- CreateIndex
CREATE UNIQUE INDEX "ClinicalExamination_coupleId_partnerSex_key" ON "ClinicalExamination"("coupleId", "partnerSex");

-- CreateIndex
CREATE UNIQUE INDEX "PreliminaryAssessment_coupleId_key" ON "PreliminaryAssessment"("coupleId");

-- CreateIndex
CREATE UNIQUE INDEX "ClinicalClassification_coupleId_key" ON "ClinicalClassification"("coupleId");

-- CreateIndex
CREATE INDEX "ManagementPlanItem_coupleId_status_idx" ON "ManagementPlanItem"("coupleId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ManagementPlanItem_coupleId_code_key" ON "ManagementPlanItem"("coupleId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "CaseSummary_coupleId_key" ON "CaseSummary"("coupleId");

-- CreateIndex
CREATE INDEX "CaseSheetVersion_coupleId_changedAt_idx" ON "CaseSheetVersion"("coupleId", "changedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CaseSheetVersion_coupleId_section_versionNumber_key" ON "CaseSheetVersion"("coupleId", "section", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "InvestigationCatalogue_code_key" ON "InvestigationCatalogue"("code");

-- CreateIndex
CREATE INDEX "Investigation_coupleId_status_idx" ON "Investigation"("coupleId", "status");

-- CreateIndex
CREATE INDEX "Investigation_catalogueId_status_idx" ON "Investigation"("catalogueId", "status");

-- CreateIndex
CREATE INDEX "Investigation_testDate_idx" ON "Investigation"("testDate");

-- CreateIndex
CREATE UNIQUE INDEX "InvestigationResult_investigationId_key" ON "InvestigationResult"("investigationId");

-- CreateIndex
CREATE UNIQUE INDEX "CounsellingSession_sessionId_key" ON "CounsellingSession"("sessionId");

-- CreateIndex
CREATE INDEX "CounsellingSession_coupleId_sessionDate_idx" ON "CounsellingSession"("coupleId", "sessionDate");

-- CreateIndex
CREATE INDEX "CounsellingSession_counsellorId_sessionDate_idx" ON "CounsellingSession"("counsellorId", "sessionDate");

-- CreateIndex
CREATE INDEX "CounsellingSession_status_idx" ON "CounsellingSession"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_referralId_key" ON "Referral"("referralId");

-- CreateIndex
CREATE INDEX "Referral_coupleId_status_idx" ON "Referral"("coupleId", "status");

-- CreateIndex
CREATE INDEX "Referral_referralDate_idx" ON "Referral"("referralDate");

-- CreateIndex
CREATE INDEX "Referral_priority_idx" ON "Referral"("priority");

-- CreateIndex
CREATE INDEX "ReferralStatusHistory_referralId_changedAt_idx" ON "ReferralStatusHistory"("referralId", "changedAt");

-- CreateIndex
CREATE INDEX "MedicalReport_coupleId_status_idx" ON "MedicalReport"("coupleId", "status");

-- CreateIndex
CREATE INDEX "MedicalReport_uploadedByUserId_idx" ON "MedicalReport"("uploadedByUserId");

-- CreateIndex
CREATE INDEX "ReportReview_reportId_createdAt_idx" ON "ReportReview"("reportId", "createdAt");

-- CreateIndex
CREATE INDEX "Appointment_coupleId_appointmentDate_idx" ON "Appointment"("coupleId", "appointmentDate");

-- CreateIndex
CREATE INDEX "Appointment_appointmentDate_status_idx" ON "Appointment"("appointmentDate", "status");

-- CreateIndex
CREATE INDEX "FollowUp_coupleId_dueDate_idx" ON "FollowUp"("coupleId", "dueDate");

-- CreateIndex
CREATE INDEX "FollowUp_dueDate_status_idx" ON "FollowUp"("dueDate", "status");

-- CreateIndex
CREATE INDEX "FollowUpVisit_coupleId_visitDate_idx" ON "FollowUpVisit"("coupleId", "visitDate");

-- CreateIndex
CREATE INDEX "TreatmentRecord_coupleId_initiatedDate_idx" ON "TreatmentRecord"("coupleId", "initiatedDate");

-- CreateIndex
CREATE INDEX "PregnancyOutcome_coupleId_outcomeDate_idx" ON "PregnancyOutcome"("coupleId", "outcomeDate");

-- CreateIndex
CREATE INDEX "ConsentRecord_coupleId_purpose_idx" ON "ConsentRecord"("coupleId", "purpose");

-- CreateIndex
CREATE INDEX "ConsentRecord_givenByUserId_givenAt_idx" ON "ConsentRecord"("givenByUserId", "givenAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_coupleId_createdAt_idx" ON "AuditLog"("coupleId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "VisitorAnalytics_day_idx" ON "VisitorAnalytics"("day");

-- CreateIndex
CREATE UNIQUE INDEX "VisitorAnalytics_day_pagePathHash_key" ON "VisitorAnalytics"("day", "pagePathHash");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE INDEX "Announcement_published_publishedAt_idx" ON "Announcement"("published", "publishedAt");

-- CreateIndex
CREATE INDEX "ProgrammeKPISnapshot_periodStart_periodEnd_idx" ON "ProgrammeKPISnapshot"("periodStart", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "ProgrammeKPISnapshot_periodType_periodStart_kpiCode_key" ON "ProgrammeKPISnapshot"("periodType", "periodStart", "kpiCode");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshSession" ADD CONSTRAINT "RefreshSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivationToken" ADD CONSTRAINT "ActivationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Village" ADD CONSTRAINT "Village_phcId_fkey" FOREIGN KEY ("phcId") REFERENCES "PHC"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Couple" ADD CONSTRAINT "Couple_phcId_fkey" FOREIGN KEY ("phcId") REFERENCES "PHC"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Couple" ADD CONSTRAINT "Couple_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "Village"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerProfile" ADD CONSTRAINT "PartnerProfile_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerProfile" ADD CONSTRAINT "PartnerProfile_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoupleRegistration" ADD CONSTRAINT "CoupleRegistration_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorProfile" ADD CONSTRAINT "DoctorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellorProfile" ADD CONSTRAINT "CounsellorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellingTeamMember" ADD CONSTRAINT "CounsellingTeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "CounsellingTeam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellingTeamMember" ADD CONSTRAINT "CounsellingTeamMember_counsellorId_fkey" FOREIGN KEY ("counsellorId") REFERENCES "CounsellorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorAssignment" ADD CONSTRAINT "DoctorAssignment_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "DoctorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorAssignment" ADD CONSTRAINT "DoctorAssignment_phcId_fkey" FOREIGN KEY ("phcId") REFERENCES "PHC"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoupleAssignment" ADD CONSTRAINT "CoupleAssignment_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoupleAssignment" ADD CONSTRAINT "CoupleAssignment_counsellorId_fkey" FOREIGN KEY ("counsellorId") REFERENCES "CounsellorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FemaleMedicalHistory" ADD CONSTRAINT "FemaleMedicalHistory_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenstrualHistory" ADD CONSTRAINT "MenstrualHistory_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ObstetricHistory" ADD CONSTRAINT "ObstetricHistory_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaleMedicalHistory" ADD CONSTRAINT "MaleMedicalHistory_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LifestyleHistory" ADD CONSTRAINT "LifestyleHistory_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SexualHistory" ADD CONSTRAINT "SexualHistory_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicalExamination" ADD CONSTRAINT "ClinicalExamination_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreliminaryAssessment" ADD CONSTRAINT "PreliminaryAssessment_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicalClassification" ADD CONSTRAINT "ClinicalClassification_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManagementPlanItem" ADD CONSTRAINT "ManagementPlanItem_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseSummary" ADD CONSTRAINT "CaseSummary_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseSheetVersion" ADD CONSTRAINT "CaseSheetVersion_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_catalogueId_fkey" FOREIGN KEY ("catalogueId") REFERENCES "InvestigationCatalogue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "MedicalReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvestigationResult" ADD CONSTRAINT "InvestigationResult_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "Investigation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellingSession" ADD CONSTRAINT "CounsellingSession_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellingSession" ADD CONSTRAINT "CounsellingSession_counsellorId_fkey" FOREIGN KEY ("counsellorId") REFERENCES "CounsellorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralStatusHistory" ADD CONSTRAINT "ReferralStatusHistory_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "Referral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalReport" ADD CONSTRAINT "MedicalReport_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportReview" ADD CONSTRAINT "ReportReview_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "MedicalReport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpVisit" ADD CONSTRAINT "FollowUpVisit_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreatmentRecord" ADD CONSTRAINT "TreatmentRecord_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PregnancyOutcome" ADD CONSTRAINT "PregnancyOutcome_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Database sequences and check-character ID generators
CREATE SEQUENCE IF NOT EXISTS "couple_id_seq" START WITH 123;
CREATE SEQUENCE IF NOT EXISTS "person_id_seq" START WITH 123;

CREATE OR REPLACE FUNCTION public.sl_check_char(input_text TEXT)
RETURNS CHAR(1)
LANGUAGE SQL
IMMUTABLE
AS $$
  SELECT SUBSTRING(
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    FROM ((COALESCE(SUM(ASCII(ch)), 0) % 36) + 1)::INTEGER
    FOR 1
  )
  FROM REGEXP_SPLIT_TO_TABLE(REGEXP_REPLACE(input_text, '[^0-9A-Z]', '', 'g'), '') AS ch;
$$;

CREATE OR REPLACE FUNCTION public.generate_couple_id(year_value INTEGER)
RETURNS TEXT
LANGUAGE SQL
VOLATILE
AS $$
  SELECT 'SL-WG-' || year_value::TEXT || '-' ||
         LPAD(nextval('couple_id_seq')::TEXT, 6, '0') || '-' ||
         public.sl_check_char(
           'SLWG' || year_value::TEXT ||
           LPAD(currval('couple_id_seq')::TEXT, 6, '0')
         );
$$;

CREATE OR REPLACE FUNCTION public.generate_person_id(year_value INTEGER)
RETURNS TEXT
LANGUAGE SQL
VOLATILE
AS $$
  SELECT 'SLP-WG-' || year_value::TEXT || '-' ||
         LPAD(nextval('person_id_seq')::TEXT, 6, '0') || '-' ||
         public.sl_check_char(
           'SLPWG' || year_value::TEXT ||
           LPAD(currval('person_id_seq')::TEXT, 6, '0')
         );
$$;
