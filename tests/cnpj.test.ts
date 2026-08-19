import { describe, expect, it } from "vitest";
import { buildCnpj, formatCnpj, isValidCnpj, normalizeCnpj } from "@/lib/cnpj";

describe("validação de CNPJ", () => {
  it("aceita CNPJ com dígitos verificadores corretos", () => {
    const cnpj = buildCnpj("112223330001");
    expect(isValidCnpj(cnpj)).toBe(true);
    expect(isValidCnpj(formatCnpj(cnpj))).toBe(true);
  });

  it("rejeita tamanho inválido, repetição e dígito errado", () => {
    expect(isValidCnpj("123")).toBe(false);
    expect(isValidCnpj("00000000000000")).toBe(false);
    expect(isValidCnpj("11222333000100")).toBe(false);
  });

  it("normaliza para apenas dígitos", () => {
    expect(normalizeCnpj("11.222.333/0001-81")).toBe("11222333000181");
  });
});
