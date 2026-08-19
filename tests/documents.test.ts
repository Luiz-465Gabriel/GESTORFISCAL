import { describe, expect, it } from "vitest";
import { sha256 } from "@/lib/documents/hash";
import { DocumentValidationError, validateDocumentBuffer } from "@/lib/documents/security";

describe("detecção de arquivo duplicado e validação", () => {
  it("produz o mesmo SHA-256 para o mesmo conteúdo", () => {
    const a = sha256(Buffer.from("recibo-ficticio"));
    const b = sha256(Buffer.from("recibo-ficticio"));
    const c = sha256(Buffer.from("outro"));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toHaveLength(64);
  });

  it("rejeita extensão, tamanho e executável", () => {
    expect(() =>
      validateDocumentBuffer({
        buffer: Buffer.from("x"),
        filename: "arquivo.exe",
        maxBytes: 10,
        allowedExtensions: ["pdf"],
      }),
    ).toThrow(DocumentValidationError);

    const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.from("demo")]);
    const result = validateDocumentBuffer({
      buffer: pdf,
      filename: "recibo.pdf",
      maxBytes: 1000,
      allowedExtensions: ["pdf"],
    });
    expect(result.mimeType).toBe("application/pdf");
  });
});
