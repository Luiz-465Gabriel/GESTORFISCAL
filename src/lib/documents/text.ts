export async function extractDocumentText(buffer: Buffer, mimeType: string): Promise<{ text: string; usedOcr: boolean }> {
  if (mimeType === "application/pdf") {
    try {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const result = await extractText(pdf, { mergePages: true });
      const text = Array.isArray(result.text) ? result.text.join("\n") : String(result.text ?? "");
      if (text.replace(/\s/g, "").length >= 40) {
        return { text, usedOcr: false };
      }
    } catch {
      // scanned or unreadable digital PDF
    }
    return { text: "", usedOcr: false };
  }

  if (mimeType.startsWith("image/")) {
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("por");
      const { data } = await worker.recognize(buffer);
      await worker.terminate();
      return { text: data.text ?? "", usedOcr: true };
    } catch {
      return { text: "", usedOcr: false };
    }
  }

  return { text: "", usedOcr: false };
}
