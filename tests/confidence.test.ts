import { describe, expect, it } from "vitest";
import { shouldAutoClassify, shouldAutoCreateDarf } from "@/lib/documents/confidence";

describe("regra de confiança e associação", () => {
  it("associa automaticamente só com confiança, empresa, obrigação e entrega", () => {
    expect(
      shouldAutoClassify({
        confidence: 0.9,
        minConfidence: 0.85,
        kind: "RECIBO",
        companyId: "c1",
        obligationId: "o1",
        deliveryId: "d1",
      }),
    ).toBe(true);
  });

  it("envia para conferência quando falta dado ou há divergência", () => {
    expect(
      shouldAutoClassify({
        confidence: 0.99,
        minConfidence: 0.85,
        kind: "RECIBO",
        companyId: "c1",
        obligationId: "o1",
      }),
    ).toBe(false);
    expect(
      shouldAutoClassify({
        confidence: 0.5,
        minConfidence: 0.85,
        kind: "RECIBO",
        companyId: "c1",
        obligationId: "o1",
        deliveryId: "d1",
      }),
    ).toBe(false);
    expect(
      shouldAutoClassify({
        confidence: 0.99,
        minConfidence: 0.85,
        kind: "RECIBO",
        companyId: "c1",
        obligationId: "o1",
        deliveryId: "d1",
        divergence: true,
      }),
    ).toBe(false);
  });

  it("não marca DARF como pago pela identificação da guia", () => {
    expect(
      shouldAutoCreateDarf({
        confidence: 0.9,
        minConfidence: 0.85,
        kind: "DARF",
        revenueCode: "2089",
        dueDate: "2026-08-31",
        totalOrPrincipal: true,
      }),
    ).toBe(true);
  });
});
