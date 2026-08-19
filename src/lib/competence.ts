import { Periodicity, Prisma } from "@prisma/client";
import { competenceLabel, utcDate } from "@/lib/dates";

export type CompetenceSpec = {
  year: number;
  month?: number | null;
  quarter?: number | null;
  startDate: Date;
  endDate: Date;
  label: string;
};

export function buildMonthlyCompetence(year: number, month: number): CompetenceSpec {
  const startDate = utcDate(year, month, 1);
  const endDate = utcDate(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
  return {
    year,
    month,
    quarter: 0,
    startDate,
    endDate,
    label: competenceLabel(year, month),
  };
}

export function buildQuarterlyCompetence(year: number, quarter: number): CompetenceSpec {
  const startMonth = (quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;
  return {
    year,
    month: 0,
    quarter,
    startDate: utcDate(year, startMonth, 1),
    endDate: utcDate(year, endMonth, new Date(Date.UTC(year, endMonth, 0)).getUTCDate()),
    label: competenceLabel(year, null, quarter),
  };
}

export function buildAnnualCompetence(year: number): CompetenceSpec {
  return {
    year,
    month: 0,
    quarter: 0,
    startDate: utcDate(year, 1, 1),
    endDate: utcDate(year, 12, 31),
    label: competenceLabel(year),
  };
}

export function competencesForPeriodicity(
  periodicity: Periodicity,
  year: number,
  month?: number,
): CompetenceSpec[] {
  if (periodicity === "MENSAL") {
    if (month) return [buildMonthlyCompetence(year, month)];
    return Array.from({ length: 12 }, (_, index) => buildMonthlyCompetence(year, index + 1));
  }
  if (periodicity === "TRIMESTRAL") {
    if (month) {
      const quarter = Math.ceil(month / 3);
      return [buildQuarterlyCompetence(year, quarter)];
    }
    return [1, 2, 3, 4].map((quarter) => buildQuarterlyCompetence(year, quarter));
  }
  if (periodicity === "ANUAL") {
    return [buildAnnualCompetence(year)];
  }
  return [];
}

export function competenceWhere(
  spec: CompetenceSpec,
): Pick<Prisma.FiscalCompetenceUncheckedCreateInput, "year" | "month" | "quarter"> {
  return {
    year: spec.year,
    month: spec.month ?? 0,
    quarter: spec.quarter ?? 0,
  };
}
