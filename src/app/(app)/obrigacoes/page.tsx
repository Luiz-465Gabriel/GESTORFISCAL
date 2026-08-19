import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { periodicityLabels, sphereLabels } from "@/lib/labels";
import { Card, Flash, PageHeader } from "@/components/ui";
import { saveObligation } from "./actions";

export default async function ObligationsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const items = await prisma.obligation.findMany({
    where: { officeId: session.user.officeId, deletedAt: null },
    include: { _count: { select: { rules: true, companyLinks: true } } },
    orderBy: { acronym: "asc" },
  });
  const editable = can(session.user.role, "obligations.manage");

  return (
    <div>
      <PageHeader
        title="Obrigações acessórias"
        description="Cadastro administrativo. Prazos e aplicabilidade vêm das regras configuradas, não de calendário legal embutido."
      />
      <Flash ok={params.ok} error={params.error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-paper-200 text-ink-700">
                <th className="py-2">Sigla</th>
                <th>Nome</th>
                <th>Esfera</th>
                <th>Periodicidade</th>
                <th>Regras</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-paper-100">
                  <td className="py-3">
                    <Link href={`/obrigacoes/${item.id}`} className="font-medium underline">
                      {item.acronym}
                    </Link>
                  </td>
                  <td>{item.name}</td>
                  <td>{sphereLabels[item.sphere]}</td>
                  <td>{periodicityLabels[item.periodicity]}</td>
                  <td>{item._count.rules}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        {editable ? (
          <Card>
            <h2 className="mb-3 font-medium">Nova obrigação</h2>
            <form action={saveObligation} className="space-y-3 text-sm">
              <input name="name" placeholder="Nome" required className="w-full rounded-lg border px-3 py-2" />
              <input name="acronym" placeholder="Sigla" required className="w-full rounded-lg border px-3 py-2" />
              <select name="sphere" className="w-full rounded-lg border px-3 py-2">
                <option value="FEDERAL">Federal</option>
                <option value="ESTADUAL">Estadual</option>
                <option value="MUNICIPAL">Municipal</option>
              </select>
              <select name="periodicity" className="w-full rounded-lg border px-3 py-2">
                <option value="MENSAL">Mensal</option>
                <option value="TRIMESTRAL">Trimestral</option>
                <option value="ANUAL">Anual</option>
                <option value="EVENTUAL">Eventual</option>
              </select>
              <input name="expectedReceiptType" placeholder="Tipo de recibo esperado" className="w-full rounded-lg border px-3 py-2" />
              <label className="flex items-center gap-2">
                <input type="checkbox" name="active" defaultChecked /> Ativa
              </label>
              <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Cadastrar</button>
            </form>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
