ALTER TABLE "ClinicalExamination"
    ADD COLUMN "focusedThyroidFindings" TEXT,
    ADD COLUMN "pcosHyperandrogenismFindings" TEXT,
    ADD COLUMN "galactorrhoea" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    ADD COLUMN "abdominalExamination" TEXT,
    ADD COLUMN "pelvicExaminationPerformed" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED',
    ADD COLUMN "pelvicExaminationConsentRecorded" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "pelvicExaminationFindings" TEXT;

ALTER TABLE "PreliminaryAssessment"
    ADD COLUMN "findingsByCause" JSONB NOT NULL DEFAULT
    '{"ovulatoryDysfunction":null,"pcos":null,"tubalFactor":null,"uterineFactor":null,"endometriosis":null,"maleFactor":null,"sexualDysfunction":null,"endocrineDisorder":null,"unexplainedInfertility":null,"combinedFactors":null}'::JSONB;

ALTER TABLE "ClinicalClassification"
    ADD COLUMN "classifications" JSONB NOT NULL DEFAULT '[]'::JSONB;

UPDATE "ClinicalClassification"
SET "classifications" = jsonb_build_array("classification")
WHERE "classification" IS NOT NULL
  AND "classifications" = '[]'::JSONB;

CREATE TABLE "ClinicalAssessmentDetails" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "investigationChecklist" JSONB NOT NULL DEFAULT '[]'::JSONB,
    "clinicalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ClinicalAssessmentDetails_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClinicalAssessmentDetails_coupleId_key"
    ON "ClinicalAssessmentDetails"("coupleId");

ALTER TABLE "ClinicalAssessmentDetails"
    ADD CONSTRAINT "ClinicalAssessmentDetails_coupleId_fkey"
    FOREIGN KEY ("coupleId") REFERENCES "Couple"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
