import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCnpj } from "@/lib/cnpj";
import { companyStatusLabels, taxRegimeLabels } from "@/lib/labels";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { Card, Flash, PageHeader } from "@/components/ui";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ok?: string; error?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const q = params.q?.trim();
  const companies = await prisma.company.findMany({
    where: {
      officeId: session.user.officeId,
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { legalName: { contains: q, mode: "insensitive" } },
              { tradeName: { contains: q, mode: "insensitive" } },
              { cnpj: { contains: q.replace(/\D/g, "") } },
            ],
          }
        : {}),
    },
    include: { internalResponsible: true },
    orderBy: { legalName: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Empresas"
        description="Cadastro das empresas atendidas pelo escritório."
        actions={
          can(session.user.role, "companies.manage") ? (
            <Link href="/empresas/nova" className="rounded-lg bg-ink-900 px-4 py-2 text-sm text-white">
              Nova empresa
            </Link>
          ) : null
        }
      />
      <Flash ok={params.ok} error={params.error} />
      <form className="mb-4">
        <label htmlFor="q" className="sr-only">
          Pesquisar
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Pesquisar por razão social, fantasia ou CNPJ"
          className="w-full max-w-xl rounded-lg border border-paper-200 bg-white px-3 py-2"
        />
      </form>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-paper-200 text-ink-700">
                <th className="py-2">Empresa</th>
                <th>CNPJ</th>
                <th>Regime</th>
                <th>Responsável</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id} className="border-b border-paper-100">
                  <td className="py-3">
                    <Link href={`/empresas/${company.id}`} className="font-medium underline-offset-2 hover:underline">
                      {company.legalName}
                    </Link>
                    <p className="text-xs text-ink-700">{company.tradeName}</p>
                  </td>
                  <td className="tabular">{formatCnpj(company.cnpj)}</td>
                  <td>{taxRegimeLabels[company.taxRegime]}</td>
                  <td>{company.internalResponsible?.name ?? "—"}</td>
                  <td>{companyStatusLabels[company.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
