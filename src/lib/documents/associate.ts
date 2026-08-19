import { DarfStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { normalizeCnpj } from "@/lib/cnpj";
import { parseBrDate, parseCompetence, todayInTimeZone } from "@/lib/dates";
import { transmittedStatus } from "@/lib/delivery-status";
import { shouldAutoClassify, shouldAutoCreateDarf } from "@/lib/documents/confidence";
import { money, parseBRL } from "@/lib/money";
import type { ExtractionOutput } from "@/lib/extractors/types";

type AssociationInput = {
  officeId: string;
  timezone: string;
  minConfidence: number;
  documentId: string;
  extraction: ExtractionOutput;
  userId?: string | null;
};

export async function associateExtraction(input: AssociationInput) {
  const { officeId, documentId, extraction, minConfidence, timezone, userId } = input;
  const fields = extraction.fields;
  const cnpj = fields.cnpj ? normalizeCnpj(fields.cnpj) : undefined;

  const company = cnpj
    ? await prisma.company.findFirst({
        where: { officeId, cnpj, deletedAt: null },
      })
    : null;

  const nameDivergence = Boolean(
    company &&
      fields.legalName &&
      fields.legalName.length <= 80 &&
      !company.legalName.toLowerCase().includes(fields.legalName.slice(0, 12).toLowerCase()) &&
      !fields.legalName.toLowerCase().includes(company.legalName.slice(0, 12).toLowerCase()),
  );

  if (fields.documentKind === "DARF") {
    return associateDarf({
      officeId,
      documentId,
      extraction,
      companyId: company?.id ?? null,
      cnpj,
      minConfidence,
      timezone,
      divergence: nameDivergence,
      userId,
    });
  }

  const obligation = fields.obligationAcronym
    ? await prisma.obligation.findFirst({
        where: {
          officeId,
          deletedAt: null,
          acronym: { equals: fields.obligationAcronym, mode: "insensitive" },
        },
      })
    : null;

  const parsedCompetence = fields.competence ? parseCompetence(fields.competence) : null;
  const competence = parsedCompetence
    ? await prisma.fiscalCompetence.findFirst({
        where: {
          officeId,
          year: parsedCompetence.year,
          month: parsedCompetence.month ?? 0,
          quarter: 0,
          deletedAt: null,
        },
      })
    : null;

  const delivery =
    company && obligation && competence
      ? await prisma.delivery.findFirst({
          where: {
            officeId,
            companyId: company.id,
            obligationId: obligation.id,
            competenceId: competence.id,
            deletedAt: null,
          },
        })
      : null;

  const auto = shouldAutoClassify({
    confidence: extraction.confidence,
    minConfidence,
    kind: fields.documentKind,
    companyId: company?.id,
    obligationId: obligation?.id,
    deliveryId: delivery?.id,
    divergence: nameDivergence,
  });

  if (auto && delivery) {
    const transmittedAt = fields.transmittedAt ? new Date(fields.transmittedAt) : new Date();
    const nextStatus = transmittedStatus(transmittedAt, delivery.adjustedDueDate);
    const updated = await prisma.delivery.update({
      where: { id: delivery.id },
      data: {
        status: nextStatus,
        transmittedAt,
        documentId,
      },
    });
    await prisma.deliveryStatusHistory.create({
      data: {
        deliveryId: delivery.id,
        fromStatus: delivery.status,
        toStatus: nextStatus,
        reason: "Associação automática por recibo",
      },
    });
    await prisma.document.update({
      where: { id: documentId },
      data: { kind: "RECIBO", processedAt: new Date() },
    });
    await prisma.alert.create({
      data: {
        officeId,
        type: "RECIBO_PROCESSADO",
        title: "Recibo processado automaticamente",
        message: `A obrigação ${obligation?.acronym} foi atualizada para ${nextStatus}.`,
        entityType: "Delivery",
        entityId: delivery.id,
      },
    });
    await writeAudit({
      officeId,
      userId,
      action: "delivery.auto_transmit",
      entityType: "Delivery",
      entityId: delivery.id,
      before: { status: delivery.status },
      after: { status: updated.status, transmittedAt: updated.transmittedAt },
      origin: "WORKER",
    });
    return { outcome: "auto" as const, deliveryId: delivery.id };
  }

  const reasons: string[] = [];
  if (extraction.confidence < minConfidence) reasons.push("Confiança abaixo do mínimo configurado");
  if (!company) reasons.push("Empresa não identificada com segurança");
  if (!obligation) reasons.push("Obrigação não identificada com segurança");
  if (!competence) reasons.push("Competência não identificada");
  if (company && obligation && competence && !delivery) reasons.push("Entrega da competência não encontrada");
  if (nameDivergence) reasons.push("Divergência entre CNPJ e razão social");
  if (!reasons.length) reasons.push("Revisão humana exigida");

  await prisma.classificationPending.create({
    data: {
      documentId,
      suggestedCompanyId: company?.id,
      suggestedObligationId: obligation?.id,
      suggestedCompetence: fields.competence,
      suggestedDeliveryId: delivery?.id,
      reason: reasons.join("; "),
    },
  });
  await prisma.document.update({
    where: { id: documentId },
    data: { kind: fields.documentKind === "RECIBO" ? "RECIBO" : "OUTRO", processedAt: new Date() },
  });
  await prisma.alert.create({
    data: {
      officeId,
      type: nameDivergence ? "DIVERGENCIA" : "DOCUMENTO_NAO_RECONHECIDO",
      title: "Documento aguardando classificação",
      message: reasons[0],
      entityType: "Document",
      entityId: documentId,
    },
  });
  return { outcome: "pending" as const };
}

async function associateDarf(input: {
  officeId: string;
  documentId: string;
  extraction: ExtractionOutput;
  companyId: string | null;
  cnpj?: string;
  minConfidence: number;
  timezone: string;
  divergence: boolean;
  userId?: string | null;
}) {
  const fields = input.extraction.fields;
  const dueDate = fields.dueDate ? parseBrDate(fields.dueDate) : null;
  const total = fields.totalAmount ? parseBRL(fields.totalAmount) : fields.principalAmount ? parseBRL(fields.principalAmount) : null;
  const auto = shouldAutoCreateDarf({
    confidence: input.extraction.confidence,
    minConfidence: input.minConfidence,
    kind: "DARF",
    revenueCode: fields.revenueCode,
    dueDate: dueDate?.toISOString() ?? null,
    totalOrPrincipal: Boolean(total),
    divergence: input.divergence,
  });

  const today = todayInTimeZone(input.timezone);
  let status: DarfStatus = "EXIGE_CONFERENCIA";
  if (auto && dueDate) {
    status = dueDate < today ? "VENCIDA" : "A_VENCER";
  } else if (!auto) {
    status = "EXIGE_CONFERENCIA";
  }

  const darf = await prisma.darf.create({
    data: {
      officeId: input.officeId,
      companyId: input.companyId,
      documentId: input.documentId,
      cnpj: input.cnpj,
      revenueCode: fields.revenueCode ?? "0000",
      taxDescription: fields.taxDescription ?? "Não informado",
      apurationPeriod: fields.apurationPeriod,
      referenceNumber: fields.referenceNumber,
      dueDate: dueDate ?? today,
      principalAmount: money(fields.principalAmount ? parseBRL(fields.principalAmount) : total ?? 0),
      fineAmount: money(fields.fineAmount ? parseBRL(fields.fineAmount) : 0),
      interestAmount: money(fields.interestAmount ? parseBRL(fields.interestAmount) : 0),
      totalAmount: money(total ?? 0),
      barcode: fields.barcode,
      status,
      origin: "documento",
      notes: auto ? null : "DARF identificado, mas exige conferência humana.",
    },
  });

  await prisma.document.update({
    where: { id: input.documentId },
    data: { kind: "DARF", processedAt: new Date() },
  });

  await writeAudit({
    officeId: input.officeId,
    userId: input.userId,
    action: "darf.identified",
    entityType: "Darf",
    entityId: darf.id,
    after: { status: darf.status, revenueCode: darf.revenueCode } as Prisma.InputJsonValue,
    origin: "WORKER",
  });

  return { outcome: auto ? ("darf" as const) : ("darf_review" as const), darfId: darf.id };
}
