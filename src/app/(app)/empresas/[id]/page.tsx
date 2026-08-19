import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { formatCnpj } from "@/lib/cnpj";
import { taxRegimeLabels } from "@/lib/labels";
import { Card, Flash, PageHeader } from "@/components/ui";
import { DeliveryBadge } from "@/components/badges";
import { CompanyForm } from "../company-form";
import { formatBrDate } from "@/lib/dates";

export default async function CompanyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const query = await searchParams;
  const company = await prisma.company.findFirst({
    where: { id, officeId: session.user.officeId, deletedAt: null },
    include: {
      internalResponsible: true,
      obligations: { include: { obligation: true } },
      deliveries: {
        include: { obligation: true, competence: true },
        orderBy: { adjustedDueDate: "asc" },
        take: 12,
      },
    },
  });
  if (!company) notFound();
  const users = await prisma.user.findMany({
    where: { officeId: session.user.officeId, deletedAt: null },
    select: { id: true, name: true },
  });

  return (
    <div>
      <PageHeader
        title={company.legalName}
        description={`${formatCnpj(company.cnpj)} · ${taxRegimeLabels[company.taxRegime]}`}
      />
      <Flash ok={query.ok} error={query.error} />
      {can(session.user.role, "companies.manage") ? (
        <CompanyForm company={company} users={users} canDelete />
      ) : (
        <Card>
          <p>Responsável: {company.internalResponsible?.name ?? "—"}</p>
          <p>Atendimento: {formatBrDate(company.serviceStartDate)} a {formatBrDate(company.serviceEndDate)}</p>
        </Card>
      )}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-medium">Obrigações vinculadas</h2>
          <ul className="space-y-1 text-sm">
            {company.obligations.map((link) => (
              <li key={link.id}>
                {link.obligation.acronym} — {link.applicable ? "aplicável" : "não aplicável"}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Entregas recentes</h2>
          <ul className="space-y-2 text-sm">
            {company.deliveries.map((delivery) => (
              <li key={delivery.id} className="flex items-center justify-between">
                <span>
                  {delivery.obligation.acronym} · {delivery.competence.label}
                </span>
                <DeliveryBadge status={delivery.status} />
              </li>
            ))}
          </ul>
          <Link href={`/agenda?empresa=${company.id}`} className="mt-3 inline-block text-sm underline">
            Ver na agenda
          </Link>
        </Card>
      </div>
    </div>
  );
}
