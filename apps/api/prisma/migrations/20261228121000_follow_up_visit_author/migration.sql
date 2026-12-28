ALTER TABLE "Appointment"
ADD COLUMN "createdByUserId" TEXT;

CREATE INDEX "Appointment_createdByUserId_idx"
ON "Appointment"("createdByUserId");

ALTER TABLE "Appointment"
ADD CONSTRAINT "Appointment_createdByUserId_fkey"
FOREIGN KEY ("createdByUserId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "FollowUpVisit"
ADD COLUMN "createdByUserId" TEXT;

CREATE INDEX "FollowUpVisit_createdByUserId_idx"
ON "FollowUpVisit"("createdByUserId");

ALTER TABLE "FollowUpVisit"
ADD CONSTRAINT "FollowUpVisit_createdByUserId_fkey"
FOREIGN KEY ("createdByUserId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
