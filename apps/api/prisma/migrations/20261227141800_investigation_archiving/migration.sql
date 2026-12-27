ALTER TABLE "Investigation"
ADD COLUMN "archivedAt" TIMESTAMP(3);

CREATE INDEX "Investigation_coupleId_archivedAt_createdAt_idx"
ON "Investigation"("coupleId", "archivedAt", "createdAt");
