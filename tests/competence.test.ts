import { describe, expect, it } from "vitest";
import { buildMonthlyCompetence, competencesForPeriodicity } from "@/lib/competence";

describe("geração de competências", () => {
  it("cria competência mensal com início e fim corretos", () => {
    const spec = buildMonthlyCompetence(2026, 2);
    expect(spec.label).toBe("02/2026");
    expect(spec.startDate.toISOString().slice(0, 10)).toBe("2026-02-01");
    expect(spec.endDate.toISOString().slice(0, 10)).toBe("2026-02-28");
  });

  it("gera 12 competências mensais para o ano e uma anual", () => {
    expect(competencesForPeriodicity("MENSAL", 2026)).toHaveLength(12);
    expect(competencesForPeriodicity("ANUAL", 2026)).toHaveLength(1);
    expect(competencesForPeriodicity("TRIMESTRAL", 2026)).toHaveLength(4);
    expect(competencesForPeriodicity("EVENTUAL", 2026)).toHaveLength(0);
  });
});
