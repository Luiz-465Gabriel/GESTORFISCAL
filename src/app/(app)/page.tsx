import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Files, Wallet } from "lucide-react";
import { DeliveryBadge } from "@/components/badges";
import { Card, PageHeader } from "@/components/ui";
import { getDashboardData } from "@/lib/dashboard";
import { formatBrDate } from "@/lib/dates";
import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/db";

function Metric({
  href,
  label,
  value,
  hint,
  icon: Icon,
}: {
  href: string;
  label: string;
  value: number;
  hint: string;
  icon: typeof Clock3;
}) {
  return (
    <Link href={href} className="block">
      <Card className="h-full hover:ring-1 hover:ring-ink-800/10">
        <div className="flex items-start justify-between">
          <p className="text-sm text-ink-700">{label}</p>
          <Icon className="h-4 w-4 text-ink-700" aria-hidden />
        </div>
        <p className="mt-3 font-display text-4xl tabular">{value}</p>
        <p className="mt-1 text-xs text-ink-700">{hint}</p>
      </Card>
    </Link>
  );
}

export default async function DashboardPage() {
  const session = await requireSession();
  const office = await prisma.office.findUniqueOrThrow({ where: { id: session.user.officeId } });
  const data = await getDashboardData(office.id, office.timezone);

  return (
    <div>
      <PageHeader
        title="Painel"
        description="Situação das obrigações acessórias e DARFs no fuso do escritório. Cores acompanham ícones e texto."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric href="/agenda?filtro=hoje" label="Vencem hoje" value={data.dueToday.length} hint="Ação imediata" icon={Clock3} />
        <Metric href="/agenda?filtro=vencidas" label="Vencidas" value={data.overdue.length} hint="Fora do prazo" icon={AlertTriangle} />
        <Metric href="/pendencias" label="Recibos em conferência" value={data.pendingCount} hint="Revisão humana" icon={Files} />
        <Metric href="/darfs?status=VENCIDA" label="DARFs vencidos" value={data.darfsOverdue.length} hint="Pagamento não comprovado" icon={Wallet} />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-4">
        {[
          ["3 dias", data.due3.length],
          ["7 dias", data.due7.length],
          ["15 dias", data.due15.length],
          ["30 dias", data.due30.length],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <p className="text-sm text-ink-700">A vencer em {label}</p>
            <p className="mt-2 font-display text-3xl tabular">{value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <h2 className="font-medium">Entregues no prazo</h2>
          </div>
          <p className="mt-3 font-display text-4xl tabular">{data.onTimeRate}%</p>
          <p className="text-sm text-ink-700">{data.transmitted.length} obrigações já transmitidas nesta base.</p>
        </Card>
        <Card>
          <h2 className="font-medium">DARFs a vencer</h2>
          <p className="mt-3 font-display text-4xl tabular">{data.darfsDue.length}</p>
          <p className="text-sm text-ink-700">Guia emitida não comprova pagamento.</p>
        </Card>
        <Card>
          <h2 className="font-medium">DARFs em conferência</h2>
          <p className="mt-3 font-display text-4xl tabular">{data.darfsReview.length}</p>
          <p className="text-sm text-ink-700">Identificação incompleta ou divergente.</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-medium">Obrigações que exigem atenção</h2>
          <div className="space-y-2">
            {[...data.overdue, ...data.dueToday].slice(0, 8).map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-lg bg-paper-50 px-3 py-2 text-sm">
                <div>
                  <p className="font-medium">
                    {item.obligation.acronym} · {item.company.tradeName ?? item.company.legalName}
                  </p>
                  <p className="text-ink-700">
                    Competência {item.competence.label} · vencimento {formatBrDate(item.adjustedDueDate)}
                  </p>
                </div>
                <DeliveryBadge status={item.status} />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Alertas internos</h2>
          <ul className="space-y-2 text-sm">
            {data.alerts.map((alert) => (
              <li key={alert.id} className="rounded-lg bg-paper-50 px-3 py-2">
                <p className="font-medium">{alert.title}</p>
                <p className="text-ink-700">{alert.message}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-4">
        {[
          ["Por empresa", data.byCompany],
          ["Por responsável", data.byResponsible],
          ["Por obrigação", data.byObligation],
          ["Por competência", data.byCompetence],
        ].map(([title, rows]) => (
          <Card key={String(title)}>
            <h2 className="mb-3 font-medium">{title as string}</h2>
            <ul className="space-y-1 text-sm">
              {(rows as [string, number][]).map(([label, count]) => (
                <li key={label} className="flex justify-between">
                  <span className="truncate pr-2">{label}</span>
                  <span className="tabular font-medium">{count}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
