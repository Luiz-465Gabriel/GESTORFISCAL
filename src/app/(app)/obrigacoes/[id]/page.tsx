import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { periodicityLabels, sphereLabels, taxRegimeLabels } from "@/lib/labels";
import { Card, Flash, PageHeader } from "@/components/ui";
import { linkCompany, saveObligation, saveRule } from "../actions";
import { formatBrDate } from "@/lib/dates";

export default async function ObligationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const query = await searchParams;
  const item = await prisma.obligation.findFirst({
    where: { id, officeId: session.user.officeId, deletedAt: null },
    include: { rules: { where: { deletedAt: null } }, companyLinks: { include: { company: true } } },
  });
  if (!item) notFound();
  const companies = await prisma.company.findMany({
    where: { officeId: session.user.officeId, deletedAt: null, status: "ATIVA" },
    orderBy: { legalName: "asc" },
  });
  const editable = can(session.user.role, "obligations.manage");

  return (
    <div>
      <PageHeader title={item.acronym} description={`${item.name} · ${sphereLabels[item.sphere]} · ${periodicityLabels[item.periodicity]}`} />
      <Flash ok={query.ok} />
      {editable ? (
        <Card className="mb-6">
          <form action={saveObligation} className="grid gap-3 md:grid-cols-2 text-sm">
            <input type="hidden" name="id" value={item.id} />
            <label>Nome<input name="name" defaultValue={item.name} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Sigla<input name="acronym" defaultValue={item.acronym} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Tipo de recibo esperado<input name="expectedReceiptType" defaultValue={item.expectedReceiptType} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label className="flex items-center gap-2 self-end"><input type="checkbox" name="active" defaultChecked={item.active} /> Ativa</label>
            <input type="hidden" name="sphere" value={item.sphere} />
            <input type="hidden" name="periodicity" value={item.periodicity} />
            <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Salvar</button>
          </form>
        </Card>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-medium">Regras de vencimento</h2>
          <p className="mb-3 text-xs text-ink-700">Estas datas são configuração do escritório, não um calendário legal do sistema.</p>
          <ul className="space-y-2 text-sm">
            {item.rules.map((rule) => (
              <li key={rule.id} className="rounded-lg bg-paper-50 p-3">
                Dia {rule.dueDayOfMonth ?? "—"} / mês +{rule.dueMonthOffset}
                {rule.dueMonthOfYear ? ` · anual ${rule.dueDayOfYearMonth}/${rule.dueMonthOfYear}` : ""} · regimes{" "}
                {rule.applicableRegimes.map((regime) => taxRegimeLabels[regime]).join(", ")} · válida de {formatBrDate(rule.validFrom)}
              </li>
            ))}
          </ul>
          {editable ? (
            <form action={saveRule} className="mt-4 space-y-2 text-sm">
              <input type="hidden" name="obligationId" value={item.id} />
              <input name="dueDayOfMonth" placeholder="Dia do vencimento" className="w-full rounded-lg border px-3 py-2" />
              <input name="dueMonthOffset" placeholder="Deslocamento de meses" defaultValue="1" className="w-full rounded-lg border px-3 py-2" />
              <input name="validFrom" placeholder="Vigência inicial dd/mm/aaaa" defaultValue="01/01/2020" className="w-full rounded-lg border px-3 py-2" />
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(taxRegimeLabels).map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2">
                    <input type="checkbox" name="applicableRegimes" value={value} defaultChecked={value !== "MEI"} /> {label}
                  </label>
                ))}
              </div>
              <select name="weekendHolidayPolicy" className="w-full rounded-lg border px-3 py-2">
                <option value="">Usar política do escritório</option>
                <option value="PRORROGAR">Prorrogar</option>
                <option value="ANTECIPAR">Antecipar</option>
              </select>
              <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Adicionar regra</button>
            </form>
          ) : null}
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Empresas obrigadas</h2>
          <ul className="space-y-1 text-sm">
            {item.companyLinks.filter((link) => !link.deletedAt).map((link) => (
              <li key={link.id}>{link.company.legalName}</li>
            ))}
          </ul>
          {editable ? (
            <form action={linkCompany} className="mt-4 flex gap-2">
              <input type="hidden" name="obligationId" value={item.id} />
              <select name="companyId" className="flex-1 rounded-lg border px-3 py-2 text-sm">
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.legalName}
                  </option>
                ))}
              </select>
              <button className="rounded-lg bg-ink-900 px-3 py-2 text-sm text-white">Vincular</button>
            </form>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
