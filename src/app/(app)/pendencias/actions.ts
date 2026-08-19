"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { transmittedStatus } from "@/lib/delivery-status";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function reviewPending(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "classification.review");
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision"));
  const pending = await prisma.classificationPending.findFirstOrThrow({
    where: { id, document: { officeId: session.user.officeId } },
    include: { document: { include: { extraction: true } } },
  });

  if (decision === "reject") {
    const after = await prisma.classificationPending.update({
      where: { id },
      data: {
        status: "REJEITADA",
        reviewedAt: new Date(),
        reviewedById: session.user.id,
        userCorrection: { decision: "reject", notes: String(formData.get("notes") ?? "") },
      },
    });
    await writeAudit({
      officeId: session.user.officeId,
      userId: session.user.id,
      action: "classification.reject",
      entityType: "ClassificationPending",
      entityId: id,
      before: pending,
      after,
    });
    revalidatePath("/pendencias");
    redirect("/pendencias?ok=" + encodeURIComponent("Pendência rejeitada."));
  }

  const companyId = String(formData.get("companyId"));
  const obligationId = String(formData.get("obligationId"));
  const competenceId = String(formData.get("competenceId"));
  const delivery = await prisma.delivery.findFirst({
    where: { companyId, obligationId, competenceId, officeId: session.user.officeId, deletedAt: null },
  });
  if (!delivery) {
    redirect("/pendencias?error=" + encodeURIComponent("Não foi encontrada entrega para a combinação informada."));
  }

  const transmittedAt = new Date();
  const status = transmittedStatus(transmittedAt, delivery.adjustedDueDate);
  await prisma.delivery.update({
    where: { id: delivery.id },
    data: { status, transmittedAt, documentId: pending.documentId },
  });
  await prisma.deliveryStatusHistory.create({
    data: {
      deliveryId: delivery.id,
      fromStatus: delivery.status,
      toStatus: status,
      userId: session.user.id,
      reason: "Classificação manual",
    },
  });
  const after = await prisma.classificationPending.update({
    where: { id },
    data: {
      status: "APROVADA",
      reviewedAt: new Date(),
      reviewedById: session.user.id,
      suggestedCompanyId: companyId,
      suggestedObligationId: obligationId,
      suggestedDeliveryId: delivery.id,
      userCorrection: {
        companyId,
        obligationId,
        competenceId,
        notes: String(formData.get("notes") ?? ""),
      },
    },
  });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "classification.approve",
    entityType: "ClassificationPending",
    entityId: id,
    before: pending,
    after,
  });
  revalidatePath("/pendencias");
  redirect("/pendencias?ok=" + encodeURIComponent("Associação aprovada e obrigação atualizada."));
}
