ALTER TABLE "CaseSummary"
  ADD COLUMN IF NOT EXISTS "referralPriority" "ReferralPriority",
  ADD COLUMN IF NOT EXISTS "treatmentRequiredDecision" "YesNoUnknown" NOT NULL DEFAULT 'NOT_ASKED';
