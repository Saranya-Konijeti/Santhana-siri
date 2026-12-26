-- AlterTable
ALTER TABLE "CounsellorProfile" ADD COLUMN "counsellorId" TEXT;

-- Backfill existing synthetic counsellors without replacing or deriving IDs from names.
WITH numbered AS (
  SELECT id,
         'COUNSELLOR-' || LPAD(ROW_NUMBER() OVER (ORDER BY "createdAt", id)::TEXT, 6, '0') AS generated_id
  FROM "CounsellorProfile"
)
UPDATE "CounsellorProfile" c
SET "counsellorId" = numbered.generated_id
FROM numbered
WHERE c.id = numbered.id;

ALTER TABLE "CounsellorProfile"
ALTER COLUMN "counsellorId" SET NOT NULL;

-- CreateTable
CREATE TABLE "CoupleAssignmentHistory" (
    "id" TEXT NOT NULL,
    "coupleId" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "counsellorId" TEXT NOT NULL,
    "previousCounsellorId" TEXT,
    "action" TEXT NOT NULL,
    "reason" TEXT,
    "changedByUserId" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CoupleAssignmentHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CounsellorProfile_counsellorId_key" ON "CounsellorProfile"("counsellorId");

-- CreateIndex
CREATE INDEX "CoupleAssignmentHistory_coupleId_changedAt_idx" ON "CoupleAssignmentHistory"("coupleId", "changedAt");

-- CreateIndex
CREATE INDEX "CoupleAssignmentHistory_counsellorId_changedAt_idx" ON "CoupleAssignmentHistory"("counsellorId", "changedAt");

-- AddForeignKey
ALTER TABLE "CoupleAssignmentHistory" ADD CONSTRAINT "CoupleAssignmentHistory_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "CoupleAssignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoupleAssignmentHistory" ADD CONSTRAINT "CoupleAssignmentHistory_counsellorId_fkey" FOREIGN KEY ("counsellorId") REFERENCES "CounsellorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
