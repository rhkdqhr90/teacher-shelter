-- CreateEnum
CREATE TYPE "MaterialType" AS ENUM ('IEP', 'WORKSHEET', 'COUNSEL', 'EVENT', 'LESSON_PLAN', 'ASSESSMENT', 'OTHER');

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "materialType" "MaterialType";

-- CreateIndex
CREATE INDEX "posts_materialType_idx" ON "posts"("materialType");
