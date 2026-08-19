"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ingestDocument } from "@/lib/documents/ingest";
import { assertCan } from "@/lib/permissions";
import { requireSession } from "@/lib/session";

export async function uploadDocument(formData: FormData) {
  const session = await requireSession();
  assertCan(session.user.role, "documents.upload");
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    redirect("/recibos?error=" + encodeURIComponent("Selecione um arquivo."));
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const result = await ingestDocument({
      officeId: session.user.officeId,
      buffer,
      filename: file.name,
      source: "UPLOAD_MANUAL",
      userId: session.user.id,
    });
    if (result.duplicate) {
      redirect("/recibos?ok=" + encodeURIComponent("Arquivo já processado. Idempotência por SHA-256 evitou duplicidade."));
    }
    revalidatePath("/recibos");
    revalidatePath("/pendencias");
    redirect("/recibos?ok=" + encodeURIComponent("Documento enviado e processado. O nome do arquivo não foi usado para concluir a transmissão."));
  } catch (error) {
    redirect("/recibos?error=" + encodeURIComponent(error instanceof Error ? error.message : "Falha no upload."));
  }
}
