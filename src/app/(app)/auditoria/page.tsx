import { prisma } from "@/lib/db";
import { requireAction } from "@/lib/session";
import { formatBrDateTime } from "@/lib/dates";
import { Card, PageHeader } from "@/components/ui";

export default async function AuditPage() {
  const session = await requireAction("audit.read");
  const logs = await prisma.auditLog.findMany({
    where: { officeId: session.user.officeId },
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <PageHeader
        title="Auditoria"
        description="Registro de operações relevantes com usuário, horário (UTC internamente), origem e dados anteriores/posteriores. Senhas não são gravadas."
      />
      <Card>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-700">
              <th className="py-2">Quando</th>
              <th>Usuário</th>
              <th>Operação</th>
              <th>Entidade</th>
              <th>Origem</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-paper-100 align-top">
                <td className="py-3">{formatBrDateTime(log.createdAt)}</td>
                <td>{log.user?.name ?? "Sistema"}</td>
                <td>{log.action}</td>
                <td>
                  {log.entityType} · {log.entityId.slice(0, 8)}
                </td>
                <td>{log.origin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
