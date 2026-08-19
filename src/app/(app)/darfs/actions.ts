"use server";

import { DarfStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function updateDarf(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "darfs.manage");
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as DarfStatus;
  const darf = await prisma.darf.findFirstOrThrow({ where: { id, officeId: session.user.officeId } });
  if (status === "PAGA" && !formData.get("confirmPayment")) {
    redirect("/darfs?error=" + encodeURIComponent("Marcar como paga exige confirmação manual ou comprovante. A guia identificada não comprova pagamento."));
  }
  const after = await prisma.darf.update({
    where: { id },
    data: { status, notes: String(formData.get("notes") ?? "") || darf.notes },
  });
  if (status === "PAGA") {
    await prisma.paymentProof.create({
      data: {
        darfId: id,
        confirmedById: session.user.id,
        notes: "Confirmação manual de pagamento. Nenhum dado bancário foi solicitado.",
      },
    });
  }
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "darf.update",
    entityType: "Darf",
    entityId: id,
    before: darf,
    after,
  });
  revalidatePath("/darfs");
  redirect("/darfs?ok=" + encodeURIComponent("DARF atualizado."));
}
