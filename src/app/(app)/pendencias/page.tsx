import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { Card, Flash, PageHeader } from "@/components/ui";
import { reviewPending } from "./actions";

export default async function PendingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const items = await prisma.classificationPending.findMany({
    where: { document: { officeId: session.user.officeId }, status: "PENDENTE" },
    include: {
      document: { include: { extraction: true } },
      suggestedCompany: true,
      suggestedObligation: true,
    },
    orderBy: { createdAt: "desc" },
  });
  const companies = await prisma.company.findMany({ where: { officeId: session.user.officeId, deletedAt: null } });
  const obligations = await prisma.obligation.findMany({ where: { officeId: session.user.officeId, deletedAt: null } });
  const competences = await prisma.fiscalCompetence.findMany({ where: { officeId: session.user.officeId, deletedAt: null } });

  return (
    <div>
      <PageHeader
        title="Pendências de classificação"
        description="Documentos cuja identificação automática não atingiu a confiança mínima ou apresentou divergência."
      />
      <Flash ok={params.ok} error={params.error} />
      <div className="space-y-4">
        {items.map((item) => (
          <Card key={item.id}>
            <h2 className="font-medium">{item.document.originalFilename}</h2>
            <p className="text-sm text-ink-700">{item.reason}</p>
            <p className="mt-2 text-xs">
              Confiança: {item.document.extraction ? Number(item.document.extraction.confidence).toFixed(2) : "—"} · extrator{" "}
              {item.document.extraction?.extractorId}
            </p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-paper-50 p-3 text-xs">
              {item.document.extraction?.extractedText || "Sem texto extraído"}
            </pre>
            {can(session.user.role, "classification.review") ? (
              <form action={reviewPending} className="mt-4 grid gap-2 md:grid-cols-4 text-sm">
                <input type="hidden" name="id" value={item.id} />
                <select name="companyId" defaultValue={item.suggestedCompanyId ?? ""} className="rounded-lg border px-3 py-2">
                  <option value="">Empresa</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>{company.legalName}</option>
                  ))}
                </select>
                <select name="obligationId" defaultValue={item.suggestedObligationId ?? ""} className="rounded-lg border px-3 py-2">
                  <option value="">Obrigação</option>
                  {obligations.map((obligation) => (
                    <option key={obligation.id} value={obligation.id}>{obligation.acronym}</option>
                  ))}
                </select>
                <select name="competenceId" className="rounded-lg border px-3 py-2">
                  {competences.map((competence) => (
                    <option key={competence.id} value={competence.id}>{competence.label}</option>
                  ))}
                </select>
                <input name="notes" placeholder="Correção / observação" className="rounded-lg border px-3 py-2" />
                <button name="decision" value="approve" className="rounded-lg bg-ink-900 px-3 py-2 text-white">Aprovar</button>
                <button name="decision" value="reject" className="rounded-lg border px-3 py-2">Rejeitar</button>
              </form>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
