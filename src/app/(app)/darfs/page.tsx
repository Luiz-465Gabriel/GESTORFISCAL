import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { formatBRL } from "@/lib/money";
import { formatBrDate } from "@/lib/dates";
import { formatCnpj } from "@/lib/cnpj";
import { darfStatusLabels } from "@/lib/labels";
import { Card, Flash, PageHeader } from "@/components/ui";
import { DarfBadge } from "@/components/badges";
import { updateDarf } from "./actions";

function formatCnpjSafeLocal(value?: string | null) {
  return value ? formatCnpj(value) : "—";
}

export default async function DarfsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ok?: string; error?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const items = await prisma.darf.findMany({
    where: {
      officeId: session.user.officeId,
      deletedAt: null,
      ...(params.status ? { status: params.status as never } : {}),
    },
    include: { company: true, paymentProofs: true },
    orderBy: { dueDate: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="DARFs"
        description="Identificar a guia significa que ela foi emitida. O sistema só registra pagamento com comprovante ou confirmação manual. Nenhum acesso a internet banking é utilizado."
      />
      <Flash ok={params.ok} error={params.error} />
      <Card>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-700">
              <th className="py-2">Empresa</th>
              <th>Receita</th>
              <th>Período</th>
              <th>Vencimento</th>
              <th>Total</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-paper-100 align-top">
                <td className="py-3">
                  {item.company?.legalName ?? "Não associada"}
                  <p className="text-xs">{formatCnpjSafeLocal(item.cnpj)}</p>
                </td>
                <td>
                  {item.revenueCode}
                  <p className="text-xs">{item.taxDescription}</p>
                </td>
                <td>{item.apurationPeriod ?? "—"}</td>
                <td>{formatBrDate(item.dueDate)}</td>
                <td className="tabular">{formatBRL(item.totalAmount)}</td>
                <td>
                  <DarfBadge status={item.status} />
                  {can(session.user.role, "darfs.manage") ? (
                    <form action={updateDarf} className="mt-2 space-y-1">
                      <input type="hidden" name="id" value={item.id} />
                      <select name="status" defaultValue={item.status} className="w-full rounded border px-2 py-1">
                        {Object.entries(darfStatusLabels).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 text-xs">
                        <input type="checkbox" name="confirmPayment" /> Confirmo o pagamento manualmente
                      </label>
                      <button className="text-xs underline">Atualizar</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
