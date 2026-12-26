-- CreateTable
CREATE TABLE "CounsellorAssignment" (
    "id" TEXT NOT NULL,
    "counsellorId" TEXT NOT NULL,
    "phcId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CounsellorAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CounsellorAssignment_phcId_active_idx" ON "CounsellorAssignment"("phcId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "CounsellorAssignment_counsellorId_phcId_key" ON "CounsellorAssignment"("counsellorId", "phcId");

-- AddForeignKey
ALTER TABLE "CounsellorAssignment" ADD CONSTRAINT "CounsellorAssignment_counsellorId_fkey" FOREIGN KEY ("counsellorId") REFERENCES "CounsellorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellorAssignment" ADD CONSTRAINT "CounsellorAssignment_phcId_fkey" FOREIGN KEY ("phcId") REFERENCES "PHC"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
