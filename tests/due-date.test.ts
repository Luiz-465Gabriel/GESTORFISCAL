import { describe, expect, it } from "vitest";
import { adjustDueDate, calculateOriginalDueDate } from "@/lib/due-date";
import { utcDate } from "@/lib/dates";

describe("cálculo de prazos", () => {
  it("aplica dia e deslocamento de mês da regra administrativa", () => {
    const due = calculateOriginalDueDate({
      competenceYear: 2026,
      competenceMonth: 1,
      competenceEnd: utcDate(2026, 1, 31),
      periodicity: "MENSAL",
      rule: { dueDayOfMonth: 15, dueMonthOffset: 1, weekendHolidayPolicy: "PRORROGAR" },
    });
    expect(due.toISOString().slice(0, 10)).toBe("2026-02-15");
  });

  it("usa mês/dia configurados para obrigação anual", () => {
    const due = calculateOriginalDueDate({
      competenceYear: 2025,
      competenceEnd: utcDate(2025, 12, 31),
      periodicity: "ANUAL",
      rule: { dueMonthOffset: 1, dueMonthOfYear: 3, dueDayOfYearMonth: 31, weekendHolidayPolicy: "PRORROGAR" },
    });
    expect(due.toISOString().slice(0, 10)).toBe("2026-03-31");
  });

  it("prorroga sábado/domingo e feriado configurado", () => {
    const saturday = utcDate(2026, 8, 15);
    const adjusted = adjustDueDate(saturday, [], "PRORROGAR");
    expect(adjusted.toISOString().slice(0, 10)).toBe("2026-08-17");

    const holiday = utcDate(2026, 8, 17);
    const afterHoliday = adjustDueDate(saturday, [{ date: holiday }], "PRORROGAR");
    expect(afterHoliday.toISOString().slice(0, 10)).toBe("2026-08-18");
  });

  it("antecipa quando a política do escritório pede antecipação", () => {
    const sunday = utcDate(2026, 8, 16);
    const adjusted = adjustDueDate(sunday, [], "ANTECIPAR");
    expect(adjusted.toISOString().slice(0, 10)).toBe("2026-08-14");
  });
});
