import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { formatBrDate, todayInTimeZone, utcDate } from "@/lib/dates";
import { deliveryStatusLabels } from "@/lib/labels";
import { Card, Flash, PageHeader } from "@/components/ui";
import { DeliveryBadge } from "@/components/badges";
import { updateDelivery } from "./actions";
import { isOpenStatus } from "@/lib/delivery-status";

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{
    visao?: string;
    filtro?: string;
    empresa?: string;
    q?: string;
    ok?: string;
    error?: string;
    competencia?: string;
    responsavel?: string;
    obrigacao?: string;
  }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const office = await prisma.office.findUniqueOrThrow({ where: { id: session.user.officeId } });
  const today = todayInTimeZone(office.timezone);
  const visao = params.visao ?? "lista";

  const deliveries = await prisma.delivery.findMany({
    where: {
      officeId: office.id,
      deletedAt: null,
      ...(params.empresa ? { companyId: params.empresa } : {}),
      ...(params.responsavel ? { responsibleUserId: params.responsavel } : {}),
      ...(params.obrigacao ? { obligationId: params.obrigacao } : {}),
      ...(params.competencia ? { competenceId: params.competencia } : {}),
      ...(params.q
        ? {
            OR: [
              { company: { legalName: { contains: params.q, mode: "insensitive" } } },
              { obligation: { acronym: { contains: params.q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: { company: true, obligation: true, competence: true, responsible: true },
    orderBy: { adjustedDueDate: "asc" },
  });

  const filtered = deliveries.filter((item) => {
    if (params.filtro === "hoje") return item.adjustedDueDate.getTime() === today.getTime() && isOpenStatus(item.status);
    if (params.filtro === "vencidas") return item.adjustedDueDate < today && isOpenStatus(item.status);
    if (params.filtro === "transmitidas") return item.status === "TRANSMITIDA" || item.status === "TRANSMITIDA_EM_ATRASO";
    return true;
  });

  const companies = await prisma.company.findMany({ where: { officeId: office.id, deletedAt: null }, orderBy: { legalName: "asc" } });
  const obligations = await prisma.obligation.findMany({ where: { officeId: office.id, deletedAt: null }, orderBy: { acronym: "asc" } });
  const users = await prisma.user.findMany({ where: { officeId: office.id, deletedAt: null }, orderBy: { name: "asc" } });
  const competences = await prisma.fiscalCompetence.findMany({
    where: { officeId: office.id, deletedAt: null },
    orderBy: [{ year: "desc" }, { month: "desc" }],
    take: 24,
  });

  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;
  const calendarDays = buildCalendar(year, month);

  return (
    <div>
      <PageHeader
        title="Agenda fiscal"
        description="Lista, calendário e recortes por empresa, competência, responsável e obrigação."
        actions={
          <a href={`/api/agenda/export?${new URLSearchParams(params as Record<string, string>).toString()}`} className="rounded-lg border px-4 py-2 text-sm">
            Exportar Excel/CSV
          </a>
        }
      />
      <Flash ok={params.ok} error={params.error} />
      <form className="mb-4 grid gap-2 md:grid-cols-6 text-sm">
        <select name="visao" defaultValue={visao} className="rounded-lg border px-3 py-2">
          <option value="lista">Lista</option>
          <option value="calendario">Calendário</option>
          <option value="empresa">Por empresa</option>
          <option value="competencia">Por competência</option>
          <option value="responsavel">Por responsável</option>
          <option value="obrigacao">Por obrigação</option>
        </select>
        <input name="q" defaultValue={params.q} placeholder="Pesquisar" className="rounded-lg border px-3 py-2" />
        <select name="empresa" defaultValue={params.empresa ?? ""} className="rounded-lg border px-3 py-2">
          <option value="">Todas as empresas</option>
          {companies.map((item) => (
            <option key={item.id} value={item.id}>{item.legalName}</option>
          ))}
        </select>
        <select name="obrigacao" defaultValue={params.obrigacao ?? ""} className="rounded-lg border px-3 py-2">
          <option value="">Todas as obrigações</option>
          {obligations.map((item) => (
            <option key={item.id} value={item.id}>{item.acronym}</option>
          ))}
        </select>
        <select name="responsavel" defaultValue={params.responsavel ?? ""} className="rounded-lg border px-3 py-2">
          <option value="">Todos os responsáveis</option>
          {users.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        <select name="competencia" defaultValue={params.competencia ?? ""} className="rounded-lg border px-3 py-2">
          <option value="">Todas as competências</option>
          {competences.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
        <button className="rounded-lg bg-ink-900 text-white">Filtrar</button>
      </form>

      {visao === "calendario" ? (
        <Card>
          <h2 className="mb-3 font-medium">Calendário {String(month).padStart(2, "0")}/{year}</h2>
          <div className="grid grid-cols-7 gap-2 text-xs">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
              <div key={day} className="font-medium text-ink-700">{day}</div>
            ))}
            {calendarDays.map((day, index) => {
              const items = day
                ? filtered.filter((item) => item.adjustedDueDate.getTime() === utcDate(year, month, day).getTime())
                : [];
              return (
                <div key={index} className="min-h-24 rounded-lg bg-paper-50 p-2">
                  <p className="font-medium">{day ?? ""}</p>
                  {items.slice(0, 3).map((item) => (
                    <p key={item.id} className="truncate">{item.obligation.acronym}</p>
                  ))}
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-ink-700">
                <th className="py-2">Empresa</th>
                <th>Obrigação</th>
                <th>Competência</th>
                <th>Prazo original</th>
                <th>Prazo ajustado</th>
                <th>Responsável</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-b border-paper-100 align-top">
                  <td className="py-3">{item.company.legalName}</td>
                  <td>{item.obligation.acronym}</td>
                  <td>{item.competence.label}</td>
                  <td>{formatBrDate(item.originalDueDate)}</td>
                  <td>{formatBrDate(item.adjustedDueDate)}</td>
                  <td>{item.responsible?.name ?? "—"}</td>
                  <td>
                    <DeliveryBadge status={item.status} />
                    {can(session.user.role, "deliveries.manage") ? (
                      <form action={updateDelivery} className="mt-2 space-y-1">
                        <input type="hidden" name="id" value={item.id} />
                        <select name="status" defaultValue={item.status} className="w-full rounded border px-2 py-1">
                          {Object.entries(deliveryStatusLabels).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                        <input name="adjustedDueDate" defaultValue={formatBrDate(item.adjustedDueDate)} className="w-full rounded border px-2 py-1" />
                        <input name="notes" placeholder="Motivo do ajuste" className="w-full rounded border px-2 py-1" />
                        <button className="text-xs underline">Atualizar</button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <p className="mt-3 text-xs text-ink-700">
        Visualizações: {visao}. Use os filtros para recortar por empresa, competência, responsável ou tipo.
      </p>
    </div>
  );
}

function buildCalendar(year: number, month: number) {
  const first = utcDate(year, month, 1);
  const offset = (first.getUTCDay() + 6) % 7;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<number | null> = Array(offset).fill(null);
  for (let day = 1; day <= last; day += 1) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}
