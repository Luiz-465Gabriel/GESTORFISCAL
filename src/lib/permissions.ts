import { UserRole } from "@prisma/client";

export type Action =
  | "users.manage"
  | "companies.manage"
  | "obligations.manage"
  | "deliveries.manage"
  | "deliveries.generate"
  | "documents.upload"
  | "classification.review"
  | "darfs.manage"
  | "settings.manage"
  | "audit.read";

const matrix: Record<UserRole, Action[]> = {
  ADMINISTRADOR: [
    "users.manage",
    "companies.manage",
    "obligations.manage",
    "deliveries.manage",
    "deliveries.generate",
    "documents.upload",
    "classification.review",
    "darfs.manage",
    "settings.manage",
    "audit.read",
  ],
  GESTOR: [
    "users.manage",
    "companies.manage",
    "obligations.manage",
    "deliveries.manage",
    "deliveries.generate",
    "documents.upload",
    "classification.review",
    "darfs.manage",
    "settings.manage",
    "audit.read",
  ],
  ANALISTA: [
    "deliveries.manage",
    "documents.upload",
    "classification.review",
    "darfs.manage",
  ],
  CONSULTA: [],
};

export function can(role: UserRole, action: Action): boolean {
  return matrix[role].includes(action);
}

export function assertCan(role: UserRole, action: Action): void {
  if (!can(role, action)) {
    throw new Error("Você não possui permissão para esta operação.");
  }
}

export const roleLabels: Record<UserRole, string> = {
  ADMINISTRADOR: "Administrador",
  GESTOR: "Gestor",
  ANALISTA: "Analista",
  CONSULTA: "Consulta",
};
