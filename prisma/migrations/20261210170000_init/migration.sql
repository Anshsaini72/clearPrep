-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LibraryDocumentType" AS ENUM ('DPP_PDF', 'MOCK_TEST_PDF');

-- CreateTable
CREATE TABLE "DppQuiz" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL DEFAULT 10,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DppQuiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DppQuestion" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctIndex" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "DppQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LibraryDocument" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "type" "LibraryDocumentType" NOT NULL,
    "url" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LibraryDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DppQuiz_published_createdAt_idx" ON "DppQuiz"("published", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DppQuestion_quizId_position_key" ON "DppQuestion"("quizId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryDocument_key_key" ON "LibraryDocument"("key");

-- CreateIndex
CREATE INDEX "LibraryDocument_type_createdAt_idx" ON "LibraryDocument"("type", "createdAt");

-- AddForeignKey
ALTER TABLE "DppQuestion" ADD CONSTRAINT "DppQuestion_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "DppQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
