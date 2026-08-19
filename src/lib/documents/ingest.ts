import { DocumentSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { associateExtraction } from "@/lib/documents/associate";
import { sha256 } from "@/lib/documents/hash";
import { DocumentValidationError, validateDocumentBuffer } from "@/lib/documents/security";
import { extractDocumentText } from "@/lib/documents/text";
import { runExtractors } from "@/lib/extractors/registry";
import { buildStorageKey, getStorage } from "@/lib/storage";

export type IngestDocumentInput = {
  officeId: string;
  buffer: Buffer;
  filename: string;
  source: DocumentSource;
  userId?: string | null;
};

export async function ingestDocument(input: IngestDocumentInput) {
  const office = await prisma.office.findFirstOrThrow({
    where: { id: input.officeId, deletedAt: null },
  });

  const { extension, mimeType } = validateDocumentBuffer({
    buffer: input.buffer,
    filename: input.filename,
    maxBytes: office.maxUploadBytes,
    allowedExtensions: office.allowedExtensions,
  });

  const hash = sha256(input.buffer);
  const existing = await prisma.document.findUnique({
    where: { officeId_sha256: { officeId: office.id, sha256: hash } },
  });
  if (existing) {
    return { duplicate: true as const, document: existing };
  }

  const storageKey = buildStorageKey(office.id, hash, extension);
  await getStorage().put(storageKey, input.buffer);

  const document = await prisma.document.create({
    data: {
      officeId: office.id,
      storageKey,
      originalFilename: input.filename,
      mimeType,
      sizeBytes: input.buffer.length,
      sha256: hash,
      source: input.source,
    },
  });

  try {
    const { text, usedOcr } = await extractDocumentText(input.buffer, mimeType);
    const extraction = runExtractors({
      filename: input.filename,
      mimeType,
      text,
    });

    await prisma.extractionResult.create({
      data: {
        documentId: document.id,
        extractorId: extraction.extractorId,
        confidence: new Prisma.Decimal(extraction.confidence.toFixed(4)),
        extractedText: text.slice(0, 20_000),
        payload: {
          ...extraction.fields,
          usedOcr,
          filenameIgnoredForAssociation: true,
        },
        needsReview: extraction.confidence < Number(office.minConfidence) || !extraction.matched,
      },
    });

    const association = await associateExtraction({
      officeId: office.id,
      timezone: office.timezone,
      minConfidence: Number(office.minConfidence),
      documentId: document.id,
      extraction,
      userId: input.userId,
    });

    await writeAudit({
      officeId: office.id,
      userId: input.userId,
      action: "document.ingest",
      entityType: "Document",
      entityId: document.id,
      after: { filename: input.filename, sha256: hash, outcome: association.outcome },
      origin: input.source === "PASTA_MONITORADA" ? "WORKER" : "UI",
    });

    return { duplicate: false as const, document, association };
  } catch (error) {
    const message = error instanceof DocumentValidationError ? error.message : "Falha ao processar o documento.";
    await prisma.document.update({
      where: { id: document.id },
      data: { processingError: message, processedAt: new Date() },
    });
    throw error;
  }
}
