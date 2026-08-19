import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";

export type MoneyInput = Decimal.Value | Prisma.Decimal | null | undefined;

export function money(value: MoneyInput): Prisma.Decimal {
  if (value === null || value === undefined || value === "") {
    return new Prisma.Decimal(0);
  }
  return new Prisma.Decimal(new Decimal(value.toString()).toFixed(2));
}

export function formatBRL(value: MoneyInput): string {
  const amount = new Decimal(value?.toString() ?? "0");
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(amount.toNumber());
}

export function parseBRL(value: string): Prisma.Decimal | null {
  const normalized = value.replace(/\s/g, "").replace("R$", "").replace(/\./g, "").replace(",", ".").trim();
  if (!normalized || Number.isNaN(Number(normalized))) return null;
  return money(normalized);
}
