-- CreateTable
CREATE TABLE "CardAiInsight" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cardId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "effort" INTEGER NOT NULL,
    "cost" INTEGER NOT NULL,
    "potential" INTEGER NOT NULL,
    "suggestedStepsJson" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'GEMINI',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CardAiInsight_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FocusSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cardId" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'FOCUS',
    "plannedMinutes" INTEGER NOT NULL DEFAULT 30,
    "completedMinutes" INTEGER NOT NULL DEFAULT 30,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "notes" TEXT NOT NULL DEFAULT '',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FocusSession_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CardAiInsight_cardId_key" ON "CardAiInsight"("cardId");

-- CreateIndex
CREATE INDEX "FocusSession_startedAt_idx" ON "FocusSession"("startedAt");

-- CreateIndex
CREATE INDEX "FocusSession_cardId_idx" ON "FocusSession"("cardId");
