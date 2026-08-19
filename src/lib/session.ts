import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Action, can } from "@/lib/permissions";

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.id || !session.user.officeId) {
    redirect("/login");
  }
  return session;
}

export async function requireAction(action: Action) {
  const session = await requireSession();
  if (!can(session.user.role, action)) {
    redirect("/sem-permissao");
  }
  return session;
}
