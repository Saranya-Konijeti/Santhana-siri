-- Repair databases where the earlier authorship migration is recorded as applied
-- but Appointment.createdByUserId is absent. Existing rows remain NULL.
ALTER TABLE "Appointment"
  ADD COLUMN IF NOT EXISTS "createdByUserId" TEXT;

CREATE INDEX IF NOT EXISTS "Appointment_createdByUserId_idx"
  ON "Appointment"("createdByUserId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Appointment_createdByUserId_fkey'
  ) THEN
    ALTER TABLE "Appointment"
      ADD CONSTRAINT "Appointment_createdByUserId_fkey"
      FOREIGN KEY ("createdByUserId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
