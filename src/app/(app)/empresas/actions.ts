"use server";

import { CompanyStatus, TaxRegime } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { isValidCnpj, normalizeCnpj } from "@/lib/cnpj";
import { parseBrDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function saveCompany(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "companies.manage");
  const officeId = session.user.officeId;
  const id = String(formData.get("id") ?? "");
  const cnpj = normalizeCnpj(String(formData.get("cnpj") ?? ""));
  if (!isValidCnpj(cnpj)) {
    redirect("/empresas/nova?error=" + encodeURIComponent("CNPJ inválido."));
  }
  const duplicate = await prisma.company.findFirst({
    where: { officeId, cnpj, deletedAt: null, ...(id ? { NOT: { id } } : {}) },
  });
  if (duplicate) {
    redirect((id ? `/empresas/${id}` : "/empresas/nova") + "?error=" + encodeURIComponent("Já existe empresa com este CNPJ."));
  }

  const data = {
    legalName: String(formData.get("legalName") ?? "").trim(),
    tradeName: String(formData.get("tradeName") ?? "").trim() || null,
    cnpj,
    stateRegistration: String(formData.get("stateRegistration") ?? "").trim() || null,
    municipalRegistration: String(formData.get("municipalRegistration") ?? "").trim() || null,
    taxRegime: String(formData.get("taxRegime")) as TaxRegime,
    internalResponsibleId: String(formData.get("internalResponsibleId") ?? "") || null,
    email: String(formData.get("email") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    status: String(formData.get("status")) as CompanyStatus,
    serviceStartDate: parseBrDate(String(formData.get("serviceStartDate") ?? "")) ,
    serviceEndDate: parseBrDate(String(formData.get("serviceEndDate") ?? "")),
    notes: String(formData.get("notes") ?? "").trim() || null,
  };

  if (!data.legalName) {
    redirect("/empresas/nova?error=" + encodeURIComponent("Informe a razão social."));
  }

  if (id) {
    const before = await prisma.company.findFirstOrThrow({ where: { id, officeId } });
    const after = await prisma.company.update({ where: { id }, data });
    await writeAudit({
      officeId,
      userId: session.user.id,
      action: "company.update",
      entityType: "Company",
      entityId: id,
      before,
      after,
    });
    revalidatePath("/empresas");
    redirect(`/empresas/${id}?ok=` + encodeURIComponent("Empresa atualizada."));
  }

  const created = await prisma.company.create({ data: { ...data, officeId } });
  await writeAudit({
    officeId,
    userId: session.user.id,
    action: "company.create",
    entityType: "Company",
    entityId: created.id,
    after: created,
  });
  revalidatePath("/empresas");
  redirect(`/empresas/${created.id}?ok=` + encodeURIComponent("Empresa cadastrada."));
}

export async function disableCompany(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "companies.manage");
  const id = String(formData.get("id"));
  const before = await prisma.company.findFirstOrThrow({ where: { id, officeId: session.user.officeId } });
  const after = await prisma.company.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ENCERRADA" },
  });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "company.soft_delete",
    entityType: "Company",
    entityId: id,
    before,
    after,
  });
  revalidatePath("/empresas");
  redirect("/empresas?ok=" + encodeURIComponent("Empresa desativada (exclusão lógica)."));
}
