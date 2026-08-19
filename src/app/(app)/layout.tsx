import { AppShell } from "@/components/app-shell";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const office = await prisma.office.findUniqueOrThrow({ where: { id: session.user.officeId } });
  const pendingCount = await prisma.classificationPending.count({
    where: { status: "PENDENTE", document: { officeId: office.id } },
  });

  return (
    <AppShell
      userName={session.user.name ?? session.user.email ?? "Usuário"}
      role={session.user.role}
      officeName={office.name}
      pendingCount={pendingCount}
    >
      {children}
    </AppShell>
  );
}
