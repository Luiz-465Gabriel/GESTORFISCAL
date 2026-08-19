import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { Card, Flash, PageHeader } from "@/components/ui";
import { generateAction } from "../agenda/actions";
import { DeliveryBadge } from "@/components/badges";
import { formatBrDate } from "@/lib/dates";

export default async function CompetencesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const competences = await prisma.fiscalCompetence.findMany({
    where: { officeId: session.user.officeId, deletedAt: null },
    include: {
      deliveries: { include: { company: true, obligation: true } },
    },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  return (
    <div>
      <PageHeader
        title="Controle por competência"
        description="Gera as entregas a partir das regras cadastradas. A operação é idempotente."
      />
      <Flash ok={params.ok} />
      {can(session.user.role, "deliveries.generate") ? (
        <Card className="mb-6">
          <form action={generateAction} className="flex flex-wrap items-end gap-3 text-sm">
            <label>Ano<input name="year" defaultValue="2026" className="mt-1 block rounded-lg border px-3 py-2" /></label>
            <label>Mês (opcional)<input name="month" placeholder="1-12" className="mt-1 block rounded-lg border px-3 py-2" /></label>
            <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Gerar competências</button>
          </form>
        </Card>
      ) : null}
      <div className="space-y-4">
        {competences.map((competence) => (
          <Card key={competence.id}>
            <h2 className="font-medium">{competence.label}</h2>
            <p className="text-xs text-ink-700">
              {formatBrDate(competence.startDate)} a {formatBrDate(competence.endDate)}
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {competence.deliveries.map((delivery) => (
                <li key={delivery.id} className="flex items-center justify-between">
                  <span>
                    {delivery.company.legalName} · {delivery.obligation.acronym}
                  </span>
                  <DeliveryBadge status={delivery.status} />
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
