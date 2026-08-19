import { Periodicity, WeekendHolidayPolicy } from "@prisma/client";
import { addUtcDays, clampUtcDate, isWeekendUtc, toUtcDateOnly } from "@/lib/dates";

export type DueDateRule = {
  dueDayOfMonth?: number | null;
  dueMonthOffset: number;
  dueMonthOfYear?: number | null;
  dueDayOfYearMonth?: number | null;
  weekendHolidayPolicy: WeekendHolidayPolicy;
};

export type HolidayLike = {
  date: Date;
};

export function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function calculateOriginalDueDate(input: {
  competenceYear: number;
  competenceMonth?: number | null;
  competenceEnd: Date;
  periodicity: Periodicity;
  rule: DueDateRule;
}): Date {
  const { periodicity, rule, competenceYear, competenceMonth, competenceEnd } = input;

  if (periodicity === "EVENTUAL") {
    return toUtcDateOnly(competenceEnd);
  }

  if (periodicity === "ANUAL") {
    const month = rule.dueMonthOfYear ?? 3;
    const day = rule.dueDayOfYearMonth ?? 31;
    const year = competenceYear + rule.dueMonthOffset;
    return clampUtcDate(year, month, day);
  }

  const baseMonth = competenceMonth ?? competenceEnd.getUTCMonth() + 1;
  let dueMonth = baseMonth + rule.dueMonthOffset;
  let dueYear = competenceYear;
  while (dueMonth > 12) {
    dueMonth -= 12;
    dueYear += 1;
  }
  while (dueMonth < 1) {
    dueMonth += 12;
    dueYear -= 1;
  }
  const day = rule.dueDayOfMonth ?? lastDayOfMonth(dueYear, dueMonth);
  return clampUtcDate(dueYear, dueMonth, day);
}

export function adjustDueDate(
  original: Date,
  holidays: HolidayLike[],
  policy: WeekendHolidayPolicy,
): Date {
  const holidayKeys = new Set(holidays.map((item) => toUtcDateOnly(item.date).toISOString().slice(0, 10)));
  let current = toUtcDateOnly(original);
  let guard = 0;

  const blocked = (date: Date) =>
    isWeekendUtc(date) || holidayKeys.has(date.toISOString().slice(0, 10));

  while (blocked(current) && guard < 15) {
    current = addUtcDays(current, policy === "ANTECIPAR" ? -1 : 1);
    guard += 1;
  }

  return current;
}
