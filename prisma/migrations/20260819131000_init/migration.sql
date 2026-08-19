-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMINISTRADOR', 'GESTOR', 'ANALISTA', 'CONSULTA');

-- CreateEnum
CREATE TYPE "CompanyStatus" AS ENUM ('ATIVA', 'SUSPENSA', 'ENCERRADA');

-- CreateEnum
CREATE TYPE "TaxRegime" AS ENUM ('SIMPLES_NACIONAL', 'LUCRO_PRESUMIDO', 'LUCRO_REAL', 'MEI', 'OUTROS');

-- CreateEnum
CREATE TYPE "ObligationSphere" AS ENUM ('FEDERAL', 'ESTADUAL', 'MUNICIPAL');

-- CreateEnum
CREATE TYPE "Periodicity" AS ENUM ('MENSAL', 'TRIMESTRAL', 'ANUAL', 'EVENTUAL');

-- CreateEnum
CREATE TYPE "WeekendHolidayPolicy" AS ENUM ('ANTECIPAR', 'PRORROGAR');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('NAO_INICIADA', 'EM_ANDAMENTO', 'AGUARDANDO_REVISAO', 'PRONTA_PARA_TRANSMISSAO', 'TRANSMITIDA', 'TRANSMITIDA_EM_ATRASO', 'DISPENSADA', 'NAO_APLICAVEL');

-- CreateEnum
CREATE TYPE "DarfStatus" AS ENUM ('IDENTIFICADA', 'A_VENCER', 'VENCIDA', 'PAGA', 'CANCELADA', 'EXIGE_CONFERENCIA');

-- CreateEnum
CREATE TYPE "DocumentKind" AS ENUM ('RECIBO', 'DARF', 'COMPROVANTE_PAGAMENTO', 'OUTRO');

-- CreateEnum
CREATE TYPE "DocumentSource" AS ENUM ('UPLOAD_MANUAL', 'PASTA_MONITORADA', 'SISTEMA');

-- CreateEnum
CREATE TYPE "ClassificationStatus" AS ENUM ('PENDENTE', 'APROVADA', 'REJEITADA');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('PRAZO_PROXIMO', 'OBRIGACAO_VENCIDA', 'RECIBO_PROCESSADO', 'DOCUMENTO_NAO_RECONHECIDO', 'DIVERGENCIA', 'DARF_PROXIMO_VENCIMENTO', 'DARF_VENCIDO');

-- CreateEnum
CREATE TYPE "AuditOrigin" AS ENUM ('UI', 'SISTEMA', 'WORKER');

-- CreateTable
CREATE TABLE "Office" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "locale" TEXT NOT NULL DEFAULT 'pt-BR',
    "currency" TEXT NOT NULL DEFAULT 'BRL',
    "watchedFolderPath" TEXT NOT NULL DEFAULT './data/inbox',
    "minConfidence" DECIMAL(5,4) NOT NULL DEFAULT 0.8500,
    "maxUploadBytes" INTEGER NOT NULL DEFAULT 10485760,
    "allowedExtensions" TEXT[] DEFAULT ARRAY['pdf', 'png', 'jpg', 'jpeg']::TEXT[],
    "retentionDays" INTEGER NOT NULL DEFAULT 2555,
    "weekendHolidayPolicy" "WeekendHolidayPolicy" NOT NULL DEFAULT 'PRORROGAR',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Office_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "tradeName" TEXT,
    "cnpj" TEXT NOT NULL,
    "stateRegistration" TEXT,
    "municipalRegistration" TEXT,
    "taxRegime" "TaxRegime" NOT NULL,
    "internalResponsibleId" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "status" "CompanyStatus" NOT NULL DEFAULT 'ATIVA',
    "serviceStartDate" DATE,
    "serviceEndDate" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Obligation" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "acronym" TEXT NOT NULL,
    "sphere" "ObligationSphere" NOT NULL,
    "periodicity" "Periodicity" NOT NULL,
    "expectedReceiptType" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Obligation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ObligationRule" (
    "id" TEXT NOT NULL,
    "obligationId" TEXT NOT NULL,
    "applicableRegimes" "TaxRegime"[],
    "dueDayOfMonth" INTEGER,
    "dueMonthOffset" INTEGER NOT NULL DEFAULT 1,
    "dueMonthOfYear" INTEGER,
    "dueDayOfYearMonth" INTEGER,
    "weekendHolidayPolicy" "WeekendHolidayPolicy",
    "validFrom" DATE NOT NULL,
    "validTo" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ObligationRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyObligation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "obligationId" TEXT NOT NULL,
    "applicable" BOOLEAN NOT NULL DEFAULT true,
    "customDueDay" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CompanyObligation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Holiday" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "name" TEXT NOT NULL,
    "sphere" "ObligationSphere" NOT NULL DEFAULT 'FEDERAL',
    "stateCode" TEXT,
    "cityCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Holiday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FiscalCompetence" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL DEFAULT 0,
    "quarter" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FiscalCompetence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Delivery" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "obligationId" TEXT NOT NULL,
    "competenceId" TEXT NOT NULL,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'NAO_INICIADA',
    "originalDueDate" DATE NOT NULL,
    "adjustedDueDate" DATE NOT NULL,
    "transmittedAt" TIMESTAMP(3),
    "responsibleUserId" TEXT,
    "documentId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryStatusHistory" (
    "id" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "fromStatus" "DeliveryStatus",
    "toStatus" "DeliveryStatus" NOT NULL,
    "userId" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeliveryStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "kind" "DocumentKind" NOT NULL DEFAULT 'OUTRO',
    "source" "DocumentSource" NOT NULL,
    "processedAt" TIMESTAMP(3),
    "processingError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExtractionResult" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "extractorId" TEXT NOT NULL,
    "confidence" DECIMAL(5,4) NOT NULL,
    "extractedText" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExtractionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassificationPending" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "suggestedCompanyId" TEXT,
    "suggestedObligationId" TEXT,
    "suggestedCompetence" TEXT,
    "suggestedDeliveryId" TEXT,
    "status" "ClassificationStatus" NOT NULL DEFAULT 'PENDENTE',
    "reason" TEXT,
    "userCorrection" JSONB,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassificationPending_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Darf" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "companyId" TEXT,
    "documentId" TEXT,
    "cnpj" TEXT,
    "revenueCode" TEXT NOT NULL,
    "taxDescription" TEXT NOT NULL,
    "apurationPeriod" TEXT,
    "referenceNumber" TEXT,
    "dueDate" DATE NOT NULL,
    "principalAmount" DECIMAL(15,2) NOT NULL,
    "fineAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "interestAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(15,2) NOT NULL,
    "barcode" TEXT,
    "status" "DarfStatus" NOT NULL DEFAULT 'IDENTIFICADA',
    "origin" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Darf_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentProof" (
    "id" TEXT NOT NULL,
    "darfId" TEXT NOT NULL,
    "documentId" TEXT,
    "confirmedById" TEXT,
    "confirmedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentProof_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "userId" TEXT,
    "type" "AlertType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "officeId" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "origin" "AuditOrigin" NOT NULL DEFAULT 'UI',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Office_deletedAt_idx" ON "Office"("deletedAt");

-- CreateIndex
CREATE INDEX "User_officeId_role_idx" ON "User"("officeId", "role");

-- CreateIndex
CREATE INDEX "User_officeId_deletedAt_idx" ON "User"("officeId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_officeId_email_key" ON "User"("officeId", "email");

-- CreateIndex
CREATE INDEX "Company_officeId_status_idx" ON "Company"("officeId", "status");

-- CreateIndex
CREATE INDEX "Company_officeId_legalName_idx" ON "Company"("officeId", "legalName");

-- CreateIndex
CREATE INDEX "Company_internalResponsibleId_idx" ON "Company"("internalResponsibleId");

-- CreateIndex
CREATE UNIQUE INDEX "Company_officeId_cnpj_key" ON "Company"("officeId", "cnpj");

-- CreateIndex
CREATE INDEX "Obligation_officeId_active_idx" ON "Obligation"("officeId", "active");

-- CreateIndex
CREATE INDEX "Obligation_officeId_sphere_idx" ON "Obligation"("officeId", "sphere");

-- CreateIndex
CREATE UNIQUE INDEX "Obligation_officeId_acronym_key" ON "Obligation"("officeId", "acronym");

-- CreateIndex
CREATE INDEX "ObligationRule_obligationId_validFrom_idx" ON "ObligationRule"("obligationId", "validFrom");

-- CreateIndex
CREATE INDEX "CompanyObligation_obligationId_applicable_idx" ON "CompanyObligation"("obligationId", "applicable");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyObligation_companyId_obligationId_key" ON "CompanyObligation"("companyId", "obligationId");

-- CreateIndex
CREATE INDEX "Holiday_officeId_date_idx" ON "Holiday"("officeId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Holiday_officeId_date_name_key" ON "Holiday"("officeId", "date", "name");

-- CreateIndex
CREATE INDEX "FiscalCompetence_officeId_year_idx" ON "FiscalCompetence"("officeId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "FiscalCompetence_officeId_year_month_quarter_key" ON "FiscalCompetence"("officeId", "year", "month", "quarter");

-- CreateIndex
CREATE INDEX "Delivery_officeId_status_adjustedDueDate_idx" ON "Delivery"("officeId", "status", "adjustedDueDate");

-- CreateIndex
CREATE INDEX "Delivery_officeId_adjustedDueDate_idx" ON "Delivery"("officeId", "adjustedDueDate");

-- CreateIndex
CREATE INDEX "Delivery_responsibleUserId_idx" ON "Delivery"("responsibleUserId");

-- CreateIndex
CREATE INDEX "Delivery_documentId_idx" ON "Delivery"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "Delivery_companyId_obligationId_competenceId_key" ON "Delivery"("companyId", "obligationId", "competenceId");

-- CreateIndex
CREATE INDEX "DeliveryStatusHistory_deliveryId_createdAt_idx" ON "DeliveryStatusHistory"("deliveryId", "createdAt");

-- CreateIndex
CREATE INDEX "Document_officeId_kind_createdAt_idx" ON "Document"("officeId", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "Document_officeId_processedAt_idx" ON "Document"("officeId", "processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Document_officeId_sha256_key" ON "Document"("officeId", "sha256");

-- CreateIndex
CREATE UNIQUE INDEX "ExtractionResult_documentId_key" ON "ExtractionResult"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "ClassificationPending_documentId_key" ON "ClassificationPending"("documentId");

-- CreateIndex
CREATE INDEX "ClassificationPending_status_createdAt_idx" ON "ClassificationPending"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Darf_officeId_status_dueDate_idx" ON "Darf"("officeId", "status", "dueDate");

-- CreateIndex
CREATE INDEX "Darf_officeId_cnpj_idx" ON "Darf"("officeId", "cnpj");

-- CreateIndex
CREATE INDEX "Darf_companyId_idx" ON "Darf"("companyId");

-- CreateIndex
CREATE INDEX "PaymentProof_darfId_idx" ON "PaymentProof"("darfId");

-- CreateIndex
CREATE INDEX "Alert_officeId_readAt_createdAt_idx" ON "Alert"("officeId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "Alert_officeId_type_idx" ON "Alert"("officeId", "type");

-- CreateIndex
CREATE INDEX "AuditLog_officeId_createdAt_idx" ON "AuditLog"("officeId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_officeId_entityType_entityId_idx" ON "AuditLog"("officeId", "entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_internalResponsibleId_fkey" FOREIGN KEY ("internalResponsibleId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Obligation" ADD CONSTRAINT "Obligation_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ObligationRule" ADD CONSTRAINT "ObligationRule_obligationId_fkey" FOREIGN KEY ("obligationId") REFERENCES "Obligation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyObligation" ADD CONSTRAINT "CompanyObligation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyObligation" ADD CONSTRAINT "CompanyObligation_obligationId_fkey" FOREIGN KEY ("obligationId") REFERENCES "Obligation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Holiday" ADD CONSTRAINT "Holiday_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FiscalCompetence" ADD CONSTRAINT "FiscalCompetence_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_obligationId_fkey" FOREIGN KEY ("obligationId") REFERENCES "Obligation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_competenceId_fkey" FOREIGN KEY ("competenceId") REFERENCES "FiscalCompetence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_responsibleUserId_fkey" FOREIGN KEY ("responsibleUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryStatusHistory" ADD CONSTRAINT "DeliveryStatusHistory_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryStatusHistory" ADD CONSTRAINT "DeliveryStatusHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExtractionResult" ADD CONSTRAINT "ExtractionResult_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassificationPending" ADD CONSTRAINT "ClassificationPending_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassificationPending" ADD CONSTRAINT "ClassificationPending_suggestedCompanyId_fkey" FOREIGN KEY ("suggestedCompanyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassificationPending" ADD CONSTRAINT "ClassificationPending_suggestedObligationId_fkey" FOREIGN KEY ("suggestedObligationId") REFERENCES "Obligation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassificationPending" ADD CONSTRAINT "ClassificationPending_suggestedDeliveryId_fkey" FOREIGN KEY ("suggestedDeliveryId") REFERENCES "Delivery"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassificationPending" ADD CONSTRAINT "ClassificationPending_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Darf" ADD CONSTRAINT "Darf_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Darf" ADD CONSTRAINT "Darf_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Darf" ADD CONSTRAINT "Darf_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentProof" ADD CONSTRAINT "PaymentProof_darfId_fkey" FOREIGN KEY ("darfId") REFERENCES "Darf"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentProof" ADD CONSTRAINT "PaymentProof_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentProof" ADD CONSTRAINT "PaymentProof_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
