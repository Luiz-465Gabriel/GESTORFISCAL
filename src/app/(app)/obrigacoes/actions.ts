"use server";

import { ObligationSphere, Periodicity, TaxRegime, WeekendHolidayPolicy } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { parseBrDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function saveObligation(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "obligations.manage");
  const id = String(formData.get("id") ?? "");
  const data = {
    name: String(formData.get("name") ?? "").trim(),
    acronym: String(formData.get("acronym") ?? "").trim().toUpperCase(),
    sphere: String(formData.get("sphere")) as ObligationSphere,
    periodicity: String(formData.get("periodicity")) as Periodicity,
    expectedReceiptType: String(formData.get("expectedReceiptType") ?? "").trim(),
    active: formData.get("active") === "on",
    notes: String(formData.get("notes") ?? "").trim() || null,
  };
  if (!data.name || !data.acronym) {
    redirect("/obrigacoes?error=" + encodeURIComponent("Nome e sigla são obrigatórios."));
  }
  if (id) {
    const before = await prisma.obligation.findFirstOrThrow({ where: { id, officeId: session.user.officeId } });
    const after = await prisma.obligation.update({ where: { id }, data });
    await writeAudit({ officeId: session.user.officeId, userId: session.user.id, action: "obligation.update", entityType: "Obligation", entityId: id, before, after });
  } else {
    const created = await prisma.obligation.create({ data: { ...data, officeId: session.user.officeId } });
    await writeAudit({ officeId: session.user.officeId, userId: session.user.id, action: "obligation.create", entityType: "Obligation", entityId: created.id, after: created });
  }
  revalidatePath("/obrigacoes");
  redirect("/obrigacoes?ok=" + encodeURIComponent("Obrigação salva."));
}

export async function saveRule(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "obligations.manage");
  const obligationId = String(formData.get("obligationId"));
  const regimes = formData.getAll("applicableRegimes").map(String) as TaxRegime[];
  const created = await prisma.obligationRule.create({
    data: {
      obligationId,
      applicableRegimes: regimes,
      dueDayOfMonth: Number(formData.get("dueDayOfMonth") || 0) || null,
      dueMonthOffset: Number(formData.get("dueMonthOffset") || 1),
      dueMonthOfYear: Number(formData.get("dueMonthOfYear") || 0) || null,
      dueDayOfYearMonth: Number(formData.get("dueDayOfYearMonth") || 0) || null,
      weekendHolidayPolicy: (String(formData.get("weekendHolidayPolicy") || "") as WeekendHolidayPolicy) || null,
      validFrom: parseBrDate(String(formData.get("validFrom"))) ?? new Date("2000-01-01"),
      notes: String(formData.get("notes") ?? "").trim() || null,
    },
  });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "obligation_rule.create",
    entityType: "ObligationRule",
    entityId: created.id,
    after: created,
  });
  revalidatePath("/obrigacoes");
  redirect(`/obrigacoes/${obligationId}?ok=` + encodeURIComponent("Regra cadastrada. Prazos não são gravados no código."));
}

export async function linkCompany(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "obligations.manage");
  const obligationId = String(formData.get("obligationId"));
  const companyId = String(formData.get("companyId"));
  await prisma.companyObligation.upsert({
    where: { companyId_obligationId: { companyId, obligationId } },
    update: { applicable: true, deletedAt: null },
    create: { companyId, obligationId, applicable: true },
  });
  revalidatePath(`/obrigacoes/${obligationId}`);
  redirect(`/obrigacoes/${obligationId}?ok=` + encodeURIComponent("Empresa vinculada."));
}
