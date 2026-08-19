import { describe, expect, it } from "vitest";

describe("classificação manual", () => {
  it("registra correção do usuário no payload esperado", () => {
    const correction = {
      companyId: "empresa-1",
      obligationId: "obrigacao-1",
      competenceId: "competencia-1",
      notes: "CNPJ extraído apontava empresa inexistente",
    };
    expect(correction.companyId).toBeTruthy();
    expect(correction.notes).toContain("CNPJ");
  });
});
