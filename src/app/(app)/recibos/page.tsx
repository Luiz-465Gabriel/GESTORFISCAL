import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { formatBrDateTime } from "@/lib/dates";
import { Card, Flash, PageHeader } from "@/components/ui";
import { KindBadge } from "@/components/badges";
import { uploadDocument } from "./actions";

export default async function ReceiptsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const documents = await prisma.document.findMany({
    where: { officeId: session.user.officeId, deletedAt: null },
    include: { extraction: true, pending: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Recibos processados"
        description="O conteúdo do documento, CNPJ, competência e identificadores guiam a associação — nunca apenas o nome do arquivo."
      />
      <Flash ok={params.ok} error={params.error} />
      {can(session.user.role, "documents.upload") ? (
        <Card className="mb-6">
          <form action={uploadDocument} className="flex flex-wrap items-end gap-3 text-sm">
            <label>
              Arquivo PDF ou imagem
              <input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg" required className="mt-1 block" />
            </label>
            <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Enviar</button>
          </form>
        </Card>
      ) : null}
      <Card>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-700">
              <th className="py-2">Arquivo</th>
              <th>Origem</th>
              <th>Tipo</th>
              <th>Confiança</th>
              <th>Processado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => (
              <tr key={doc.id} className="border-b border-paper-100">
                <td className="py-3">{doc.originalFilename}</td>
                <td>{doc.source === "PASTA_MONITORADA" ? "Pasta monitorada" : "Upload"}</td>
                <td><KindBadge kind={doc.kind} /></td>
                <td>{doc.extraction ? Number(doc.extraction.confidence).toFixed(2) : "—"}</td>
                <td>{formatBrDateTime(doc.processedAt)}</td>
                <td>
                  <a href={`/api/documents/${doc.id}/file`} className="underline">Baixar</a>
                  {doc.pending?.status === "PENDENTE" ? " · conferência" : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
