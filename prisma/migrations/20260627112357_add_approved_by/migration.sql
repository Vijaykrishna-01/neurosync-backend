-- AlterTable
ALTER TABLE "User" ADD COLUMN     "approvedById" INTEGER;

-- CreateIndex
CREATE INDEX "User_approvedById_idx" ON "User"("approvedById");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
