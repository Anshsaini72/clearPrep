CREATE TABLE "MockTestAttempt" (
    "id" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MockTestAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MockTestAttempt_testId_createdAt_idx" ON "MockTestAttempt"("testId", "createdAt");
