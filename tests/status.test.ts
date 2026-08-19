import { describe, expect, it } from "vitest";
import { canTransition, transmittedStatus } from "@/lib/delivery-status";
import { utcDate } from "@/lib/dates";

describe("transições de status", () => {
  it("permite fluxo operacional e bloqueia atalhos indevidos", () => {
    expect(canTransition("NAO_INICIADA", "EM_ANDAMENTO")).toBe(true);
    expect(canTransition("EM_ANDAMENTO", "PRONTA_PARA_TRANSMISSAO")).toBe(true);
    expect(canTransition("TRANSMITIDA", "NAO_INICIADA")).toBe(false);
    expect(canTransition("DISPENSADA", "NAO_INICIADA")).toBe(true);
  });

  it("marca transmissão em atraso após o fim do prazo ajustado", () => {
    const due = utcDate(2026, 8, 15);
    expect(transmittedStatus(new Date("2026-08-15T20:00:00.000Z"), due)).toBe("TRANSMITIDA");
    expect(transmittedStatus(new Date("2026-08-16T00:00:00.000Z"), due)).toBe("TRANSMITIDA_EM_ATRASO");
  });
});
