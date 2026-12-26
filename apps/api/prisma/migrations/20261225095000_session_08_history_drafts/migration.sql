CREATE TYPE "TimedFertileWindow" AS ENUM ('YES', 'NO', 'NOT_AWARE', 'NOT_ASKED');

ALTER TABLE "CoupleRegistration"
  ALTER COLUMN "timedAroundFertileWindow" DROP DEFAULT,
  ALTER COLUMN "timedAroundFertileWindow" TYPE "TimedFertileWindow"
    USING ("timedAroundFertileWindow"::TEXT::"TimedFertileWindow"),
  ALTER COLUMN "timedAroundFertileWindow" SET DEFAULT 'NOT_ASKED';

ALTER TABLE "CoupleRegistration"
  ADD COLUMN "historyStatus" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED';

ALTER TABLE "LifestyleHistory"
  ADD COLUMN "status" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED';

ALTER TABLE "SexualHistory"
  ADD COLUMN "encryptedPayload" JSONB,
  ADD COLUMN "status" "SectionStatus" NOT NULL DEFAULT 'NOT_STARTED',
  ALTER COLUMN "encryptedAtRest" SET DEFAULT false;
