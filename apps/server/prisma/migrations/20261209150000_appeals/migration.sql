-- CreateEnum
CREATE TYPE "AppealCategory" AS ENUM ('plumbing', 'electricity', 'elevator', 'yard', 'common', 'other');

-- CreateEnum
CREATE TYPE "AppealStatus" AS ENUM ('new', 'in_progress', 'resolved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "AppealEventType" AS ENUM ('created', 'status_changed');

-- CreateTable
CREATE TABLE "Appeal" (
    "id" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "category" "AppealCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "status" "AppealStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appeal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppealEvent" (
    "id" TEXT NOT NULL,
    "appealId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "type" "AppealEventType" NOT NULL,
    "fromStatus" "AppealStatus",
    "toStatus" "AppealStatus" NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppealEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Appeal_communityId_idx" ON "Appeal"("communityId");

-- CreateIndex
CREATE INDEX "Appeal_authorId_idx" ON "Appeal"("authorId");

-- CreateIndex
CREATE INDEX "Appeal_status_idx" ON "Appeal"("status");

-- CreateIndex
CREATE INDEX "AppealEvent_appealId_idx" ON "AppealEvent"("appealId");

-- AddForeignKey
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppealEvent" ADD CONSTRAINT "AppealEvent_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppealEvent" ADD CONSTRAINT "AppealEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
