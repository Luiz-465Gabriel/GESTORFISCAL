"use server";

import { UserRole } from "@prisma/client";
import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function saveUser(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "users.manage");
  const id = String(formData.get("id") ?? "");
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const name = String(formData.get("name") ?? "").trim();
  const role = String(formData.get("role")) as UserRole;
  const password = String(formData.get("password") ?? "");
  if (!email || !name) redirect("/usuarios?error=" + encodeURIComponent("Nome e e-mail são obrigatórios."));

  if (id) {
    const before = await prisma.user.findFirstOrThrow({ where: { id, officeId: session.user.officeId } });
    const after = await prisma.user.update({
      where: { id },
      data: {
        name,
        email,
        role,
        active: formData.get("active") === "on",
        ...(password ? { passwordHash: await hash(password, 12) } : {}),
      },
    });
    await writeAudit({
      officeId: session.user.officeId,
      userId: session.user.id,
      action: "user.update",
      entityType: "User",
      entityId: id,
      before: { ...before, passwordHash: "[redacted]" },
      after: { ...after, passwordHash: "[redacted]" },
    });
  } else {
    if (!password) redirect("/usuarios?error=" + encodeURIComponent("Informe uma senha inicial."));
    const created = await prisma.user.create({
      data: {
        officeId: session.user.officeId,
        name,
        email,
        role,
        passwordHash: await hash(password, 12),
      },
    });
    await writeAudit({
      officeId: session.user.officeId,
      userId: session.user.id,
      action: "user.create",
      entityType: "User",
      entityId: created.id,
      after: { ...created, passwordHash: "[redacted]" },
    });
  }
  revalidatePath("/usuarios");
  redirect("/usuarios?ok=" + encodeURIComponent("Usuário salvo."));
}

export async function disableUser(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "users.manage");
  const id = String(formData.get("id"));
  if (id === session.user.id) redirect("/usuarios?error=" + encodeURIComponent("Não é possível desativar o próprio usuário."));
  const before = await prisma.user.findFirstOrThrow({ where: { id, officeId: session.user.officeId } });
  const after = await prisma.user.update({ where: { id }, data: { active: false, deletedAt: new Date() } });
  await writeAudit({
    officeId: session.user.officeId,
    userId: session.user.id,
    action: "user.soft_delete",
    entityType: "User",
    entityId: id,
    before: { ...before, passwordHash: "[redacted]" },
    after: { ...after, passwordHash: "[redacted]" },
  });
  revalidatePath("/usuarios");
  redirect("/usuarios?ok=" + encodeURIComponent("Usuário desativado (exclusão lógica)."));
}
