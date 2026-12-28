ALTER TABLE "FollowUp"
  ADD COLUMN "createdByUserId" TEXT,
  ADD COLUMN "updatedByUserId" TEXT,
  ADD COLUMN "reason" TEXT,
  ADD COLUMN "type" TEXT NOT NULL DEFAULT 'CLINICAL',
  ADD COLUMN "priority" TEXT NOT NULL DEFAULT 'ROUTINE',
  ADD COLUMN "instructions" TEXT;

CREATE INDEX "FollowUp_createdByUserId_idx" ON "FollowUp"("createdByUserId");
CREATE INDEX "FollowUp_updatedByUserId_idx" ON "FollowUp"("updatedByUserId");
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_updatedByUserId_fkey"
  FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "FollowUpVisit"
  ADD COLUMN "contactStatus" TEXT,
  ADD COLUMN "progress" TEXT,
  ADD COLUMN "clinicalRemarks" TEXT,
  ADD COLUMN "reviewedByUserId" TEXT,
  ADD COLUMN "reviewedAt" TIMESTAMP(3);
CREATE INDEX "FollowUpVisit_reviewedByUserId_idx" ON "FollowUpVisit"("reviewedByUserId");
ALTER TABLE "FollowUpVisit" ADD CONSTRAINT "FollowUpVisit_reviewedByUserId_fkey"
  FOREIGN KEY ("reviewedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
