import { describe, expect, it } from "vitest";
import { runExtractors } from "@/lib/extractors/registry";
import { buildCnpj, formatCnpj } from "@/lib/cnpj";

const cnpj = formatCnpj(buildCnpj("112223330001"));

describe("extração de recibos e DARF", () => {
  it("extrai DCTFWeb fictícia com CNPJ, competência e recibo", () => {
    const text = `
      DOCUMENTO FICTICIO
      RECIBO DE ENTREGA - DCTFWEB
      CNPJ: ${cnpj}
      Razao social: Aurora Alimentos LTDA
      Periodo de apuracao: 07/2026
      Numero do recibo: 90.10.0.5.000001
      Data e hora da transmissao: 10/08/2026 14:32:10
      Identificador da declaracao: DCTFWEB-DEMO-0001
    `;
    const result = runExtractors({ filename: "qualquer.pdf", mimeType: "application/pdf", text });
    expect(result.extractorId).toBe("recibo-dctfweb-demo");
    expect(result.fields.obligationAcronym).toBe("DCTFWEB");
    expect(result.fields.cnpj).toBe(buildCnpj("112223330001"));
    expect(result.fields.competence).toBe("07/2026");
    expect(result.fields.receiptNumber).toContain("90.10.0.5.000001");
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it("não conclui obrigação só pelo nome do arquivo", () => {
    const result = runExtractors({
      filename: "DCTFWEB-AURORA-072026.pdf",
      mimeType: "application/pdf",
      text: "arquivo sem conteudo fiscal",
    });
    expect(result.fields.obligationAcronym).toBeUndefined();
    expect(result.confidence).toBeLessThan(0.5);
  });

  it("identifica DARF demonstrativo", () => {
    const text = `
      DOCUMENTO DE ARRECADACAO DE RECEITAS FEDERAIS - DARF
      CNPJ: ${cnpj}
      Codigo da receita: 2089
      Vencimento: 31/08/2026
      Valor principal: R$ 1.250,40
      Valor total: R$ 1.250,40
    `;
    const result = runExtractors({ filename: "guia.pdf", mimeType: "application/pdf", text });
    expect(result.fields.documentKind).toBe("DARF");
    expect(result.fields.revenueCode).toBe("2089");
    expect(result.fields.dueDate).toMatch(/31\/08\/2026/);
  });
});
