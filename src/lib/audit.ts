import { AuditOrigin, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

type AuditInput = {
  officeId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
  origin?: AuditOrigin;
};

const SENSITIVE_KEYS = new Set(["password", "passwordHash", "secret", "token", "auth"]);

export function sanitizeAuditPayload(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditPayload(item)) as Prisma.InputJsonValue;
  }
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key)) {
        output[key] = "[redacted]";
      } else {
        output[key] = sanitizeAuditPayload(item);
      }
    }
    return output as Prisma.InputJsonValue;
  }
  return value as Prisma.InputJsonValue;
}

export async function writeAudit(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      officeId: input.officeId,
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: input.before === undefined ? undefined : sanitizeAuditPayload(input.before),
      after: input.after === undefined ? undefined : sanitizeAuditPayload(input.after),
      origin: input.origin ?? "UI",
    },
  });
}
