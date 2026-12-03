-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('bn', 'en', 'hi');

-- CreateEnum
CREATE TYPE "HoroscopePeriod" AS ENUM ('daily', 'weekly', 'monthly', 'yearly');

-- CreateEnum
CREATE TYPE "HoroscopeStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "ApiPlan" AS ENUM ('free', 'pro');

-- CreateEnum
CREATE TYPE "SubscriptionType" AS ENUM ('push', 'email');

-- CreateTable
CREATE TABLE "Sign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "element" TEXT NOT NULL,
    "ruler" TEXT NOT NULL,
    "gem" TEXT NOT NULL,
    "startMonth" INTEGER NOT NULL,
    "startDay" INTEGER NOT NULL,
    "endMonth" INTEGER NOT NULL,
    "endDay" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SignTranslation" (
    "id" TEXT NOT NULL,
    "signId" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "name" TEXT NOT NULL,
    "dates" TEXT NOT NULL,
    "traits" JSONB NOT NULL,

    CONSTRAINT "SignTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkySnapshot" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "tithi" INTEGER NOT NULL,
    "nakshatra" INTEGER NOT NULL,
    "moonSign" TEXT NOT NULL,
    "planets" JSONB NOT NULL,
    "sunrise" TEXT NOT NULL,
    "sunset" TEXT NOT NULL,
    "rahuKal" TEXT NOT NULL,
    "banglaDate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SkySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Horoscope" (
    "id" TEXT NOT NULL,
    "signId" TEXT NOT NULL,
    "period" "HoroscopePeriod" NOT NULL,
    "locale" "Locale" NOT NULL,
    "startDate" DATE NOT NULL,
    "summary" TEXT NOT NULL,
    "love" TEXT NOT NULL,
    "career" TEXT NOT NULL,
    "money" TEXT NOT NULL,
    "health" TEXT NOT NULL,
    "family" TEXT NOT NULL,
    "luckyNumber" INTEGER NOT NULL,
    "luckyColor" TEXT NOT NULL,
    "ratings" JSONB NOT NULL,
    "status" "HoroscopeStatus" NOT NULL DEFAULT 'draft',
    "model" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Horoscope_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT,
    "locale" "Locale" NOT NULL DEFAULT 'bn',
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Chart" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT,
    "dob" TIMESTAMP(3) NOT NULL,
    "tob" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "timezone" TEXT NOT NULL,
    "birthEncrypted" BYTEA,
    "chartData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "signId" TEXT,

    CONSTRAINT "Chart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "SubscriptionType" NOT NULL,
    "endpoint" TEXT,
    "email" TEXT,
    "p256dh" TEXT,
    "auth" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiKey" (
    "id" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "plan" "ApiPlan" NOT NULL DEFAULT 'free',
    "dailyLimit" INTEGER NOT NULL,
    "usage" INTEGER NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dream" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "keywords" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dream_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DreamTranslation" (
    "id" TEXT NOT NULL,
    "dreamId" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "title" TEXT NOT NULL,
    "meaning" TEXT NOT NULL,

    CONSTRAINT "DreamTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Term" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Term_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TermTranslation" (
    "id" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "name" TEXT NOT NULL,
    "definition" TEXT NOT NULL,

    CONSTRAINT "TermTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Faq" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Faq_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FaqTranslation" (
    "id" TEXT NOT NULL,
    "faqId" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,

    CONSTRAINT "FaqTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompatibilityPair" (
    "id" TEXT NOT NULL,
    "signAId" TEXT NOT NULL,
    "signBId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "love" JSONB NOT NULL,
    "friendship" JSONB NOT NULL,
    "work" JSONB NOT NULL,

    CONSTRAINT "CompatibilityPair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenerationLog" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "model" TEXT NOT NULL,
    "tokens" INTEGER NOT NULL,
    "retries" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GenerationLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sign_slug_key" ON "Sign"("slug");

-- CreateIndex
CREATE INDEX "Sign_element_idx" ON "Sign"("element");

-- CreateIndex
CREATE INDEX "SignTranslation_locale_idx" ON "SignTranslation"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "SignTranslation_signId_locale_key" ON "SignTranslation"("signId", "locale");

-- CreateIndex
CREATE INDEX "SkySnapshot_moonSign_idx" ON "SkySnapshot"("moonSign");

-- CreateIndex
CREATE UNIQUE INDEX "SkySnapshot_date_key" ON "SkySnapshot"("date");

-- CreateIndex
CREATE INDEX "Horoscope_period_startDate_idx" ON "Horoscope"("period", "startDate");

-- CreateIndex
CREATE INDEX "Horoscope_locale_status_idx" ON "Horoscope"("locale", "status");

-- CreateIndex
CREATE INDEX "Horoscope_signId_idx" ON "Horoscope"("signId");

-- CreateIndex
CREATE UNIQUE INDEX "Horoscope_signId_period_startDate_locale_key" ON "Horoscope"("signId", "period", "startDate", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Chart_userId_idx" ON "Chart"("userId");

-- CreateIndex
CREATE INDEX "Chart_signId_idx" ON "Chart"("signId");

-- CreateIndex
CREATE INDEX "Subscription_active_type_idx" ON "Subscription"("active", "type");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_userId_type_endpoint_key" ON "Subscription"("userId", "type", "endpoint");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKey_keyHash_key" ON "ApiKey"("keyHash");

-- CreateIndex
CREATE INDEX "ApiKey_ownerId_idx" ON "ApiKey"("ownerId");

-- CreateIndex
CREATE INDEX "ApiKey_active_resetAt_idx" ON "ApiKey"("active", "resetAt");

-- CreateIndex
CREATE UNIQUE INDEX "Dream_slug_key" ON "Dream"("slug");

-- CreateIndex
CREATE INDEX "Dream_category_idx" ON "Dream"("category");

-- CreateIndex
CREATE INDEX "DreamTranslation_locale_idx" ON "DreamTranslation"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "DreamTranslation_dreamId_locale_key" ON "DreamTranslation"("dreamId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "Term_slug_key" ON "Term"("slug");

-- CreateIndex
CREATE INDEX "Term_category_idx" ON "Term"("category");

-- CreateIndex
CREATE INDEX "TermTranslation_locale_idx" ON "TermTranslation"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "TermTranslation_termId_locale_key" ON "TermTranslation"("termId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "Faq_slug_key" ON "Faq"("slug");

-- CreateIndex
CREATE INDEX "Faq_sortOrder_idx" ON "Faq"("sortOrder");

-- CreateIndex
CREATE INDEX "FaqTranslation_locale_idx" ON "FaqTranslation"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "FaqTranslation_faqId_locale_key" ON "FaqTranslation"("faqId", "locale");

-- CreateIndex
CREATE INDEX "CompatibilityPair_signAId_idx" ON "CompatibilityPair"("signAId");

-- CreateIndex
CREATE INDEX "CompatibilityPair_signBId_idx" ON "CompatibilityPair"("signBId");

-- CreateIndex
CREATE UNIQUE INDEX "CompatibilityPair_signAId_signBId_key" ON "CompatibilityPair"("signAId", "signBId");

-- CreateIndex
CREATE INDEX "GenerationLog_kind_createdAt_idx" ON "GenerationLog"("kind", "createdAt");

-- CreateIndex
CREATE INDEX "GenerationLog_status_idx" ON "GenerationLog"("status");

-- CreateIndex
CREATE INDEX "GenerationLog_locale_idx" ON "GenerationLog"("locale");

-- AddForeignKey
ALTER TABLE "SignTranslation" ADD CONSTRAINT "SignTranslation_signId_fkey" FOREIGN KEY ("signId") REFERENCES "Sign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Horoscope" ADD CONSTRAINT "Horoscope_signId_fkey" FOREIGN KEY ("signId") REFERENCES "Sign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Chart" ADD CONSTRAINT "Chart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Chart" ADD CONSTRAINT "Chart_signId_fkey" FOREIGN KEY ("signId") REFERENCES "Sign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DreamTranslation" ADD CONSTRAINT "DreamTranslation_dreamId_fkey" FOREIGN KEY ("dreamId") REFERENCES "Dream"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TermTranslation" ADD CONSTRAINT "TermTranslation_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FaqTranslation" ADD CONSTRAINT "FaqTranslation_faqId_fkey" FOREIGN KEY ("faqId") REFERENCES "Faq"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompatibilityPair" ADD CONSTRAINT "CompatibilityPair_signAId_fkey" FOREIGN KEY ("signAId") REFERENCES "Sign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompatibilityPair" ADD CONSTRAINT "CompatibilityPair_signBId_fkey" FOREIGN KEY ("signBId") REFERENCES "Sign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

