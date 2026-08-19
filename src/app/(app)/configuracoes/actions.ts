"use server";

import { WeekendHolidayPolicy } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { parseBrDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function saveSettings(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "settings.manage");
  const before = await prisma.office.findUniqueOrThrow({ where: { id: session.user.officeId } });
  const after = await prisma.office.update({
    where: { id: session.user.officeId },
    data: {
      name: String(formData.get("name") ?? before.name),
      timezone: String(formData.get("timezone") ?? before.timezone),
      watchedFolderPath: String(formData.get("watchedFolderPath") ?? before.watchedFolderPath),
      minConfidence: Number(formData.get("minConfidence") || before.minConfidence),
      maxUploadBytes: Number(formData.get("maxUploadBytes") || before.maxUploadBytes),
      retentionDays: Number(formData.get("retentionDays") || before.retentionDays),
      weekendHolidayPolicy: String(formData.get("weekendHolidayPolicy")) as WeekendHolidayPolicy,
    },
  });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "office.update",
    entityType: "Office",
    entityId: after.id,
    before,
    after,
  });
  revalidatePath("/configuracoes");
  redirect("/configuracoes?ok=" + encodeURIComponent("Configurações atualizadas."));
}

export async function saveHoliday(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "settings.manage");
  const date = parseBrDate(String(formData.get("date") ?? ""));
  if (!date) redirect("/configuracoes?error=" + encodeURIComponent("Data de feriado inválida."));
  const created = await prisma.holiday.create({
    data: {
      officeId: session.user.officeId,
      date,
      name: String(formData.get("name") ?? "Feriado"),
      sphere: "FEDERAL",
    },
  });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "holiday.create",
    entityType: "Holiday",
    entityId: created.id,
    after: created,
  });
  redirect("/configuracoes?ok=" + encodeURIComponent("Feriado cadastrado."));
}
