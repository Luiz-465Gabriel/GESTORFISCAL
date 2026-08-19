import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const DEFAULT_TZ = "America/Sao_Paulo";

export function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

export function toUtcDateOnly(value: Date): Date {
  return utcDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
}

export function parseBrDate(value: string): Date | null {
  const match = value.trim().match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = utcDate(year, month, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

export function formatBrDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "dd/MM/yyyy", { locale: ptBR });
}

export function formatBrDateTime(value: Date | string | null | undefined, timeZone = DEFAULT_TZ): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return formatInTimeZone(date, timeZone, "dd/MM/yyyy HH:mm", { locale: ptBR });
}

export function todayInTimeZone(timeZone = DEFAULT_TZ): Date {
  const iso = formatInTimeZone(new Date(), timeZone, "yyyy-MM-dd");
  const [year, month, day] = iso.split("-").map(Number);
  return utcDate(year, month, day);
}

export function daysBetween(a: Date, b: Date): number {
  const ms = toUtcDateOnly(b).getTime() - toUtcDateOnly(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function addUtcDays(date: Date, amount: number): Date {
  const next = toUtcDateOnly(date);
  next.setUTCDate(next.getUTCDate() + amount);
  return next;
}

export function addUtcMonths(date: Date, amount: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + amount;
  const day = date.getUTCDate();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

export function clampUtcDate(year: number, month: number, day: number): Date {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return utcDate(year, month, Math.min(day, lastDay));
}

export function isWeekendUtc(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

export function competenceLabel(year: number, month?: number | null, quarter?: number | null): string {
  if (quarter) return `${quarter}º trim/${year}`;
  if (month) return `${String(month).padStart(2, "0")}/${year}`;
  return String(year);
}

export function parseCompetence(value: string): { year: number; month?: number } | null {
  const compact = value.trim();
  const br = /^(\d{2})\/(\d{4})$/.exec(compact);
  if (br) return { month: Number(br[1]), year: Number(br[2]) };
  const iso = /^(\d{4})-(\d{2})$/.exec(compact);
  if (iso) return { year: Number(iso[1]), month: Number(iso[2]) };
  const yearOnly = /^(\d{4})$/.exec(compact);
  if (yearOnly) return { year: Number(yearOnly[1]) };
  return null;
}

export function officeNow(timeZone = DEFAULT_TZ): Date {
  return fromZonedTime(formatInTimeZone(new Date(), timeZone, "yyyy-MM-dd HH:mm:ss"), timeZone);
}
