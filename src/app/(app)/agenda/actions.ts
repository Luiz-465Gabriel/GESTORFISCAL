"use server";

import { DeliveryStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { parseBrDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { canTransition } from "@/lib/delivery-status";
import { generateCompetences } from "@/lib/deliveries/generate";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function generateAction(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "deliveries.generate");
  const year = Number(formData.get("year"));
  const month = Number(formData.get("month") || 0) || undefined;
  const result = await generateCompetences({
    officeId: session.user.officeId,
    year,
    month,
    userId: session.user.id,
  });
  redirect(`/competencias?ok=` + encodeURIComponent(`Geração concluída: ${result.created} criadas, ${result.skipped} ignoradas.`));
}

export async function updateDelivery(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "deliveries.manage");
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as DeliveryStatus;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const adjusted = parseBrDate(String(formData.get("adjustedDueDate") ?? ""));
  const delivery = await prisma.delivery.findFirstOrThrow({ where: { id, officeId: session.user.officeId } });
  if (!canTransition(delivery.status, status)) {
    redirect("/agenda?error=" + encodeURIComponent("Transição de situação não permitida."));
  }
  const after = await prisma.delivery.update({
    where: { id },
    data: {
      status,
      notes,
      adjustedDueDate: adjusted ?? delivery.adjustedDueDate,
      responsibleUserId: String(formData.get("responsibleUserId") || "") || delivery.responsibleUserId,
    },
  });
  await prisma.deliveryStatusHistory.create({
    data: {
      deliveryId: id,
      fromStatus: delivery.status,
      toStatus: status,
      userId: session.user.id,
      reason: notes ?? "Atualização manual",
    },
  });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "delivery.update",
    entityType: "Delivery",
    entityId: id,
    before: delivery,
    after,
  });
  revalidatePath("/agenda");
  redirect("/agenda?ok=" + encodeURIComponent("Entrega atualizada. O prazo original foi preservado."));
}
