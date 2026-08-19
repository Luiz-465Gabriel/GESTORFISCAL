import { describe, expect, it } from "vitest";
import { can } from "@/lib/permissions";
import { sanitizeAuditPayload } from "@/lib/audit";

describe("controle de permissões", () => {
  it("restringe consulta e libera administrador", () => {
    expect(can("CONSULTA", "companies.manage")).toBe(false);
    expect(can("CONSULTA", "documents.upload")).toBe(false);
    expect(can("ANALISTA", "users.manage")).toBe(false);
    expect(can("ANALISTA", "classification.review")).toBe(true);
    expect(can("ADMINISTRADOR", "settings.manage")).toBe(true);
  });
});

describe("auditoria", () => {
  it("remove segredos do payload", () => {
    const sanitized = sanitizeAuditPayload({
      email: "ana@gestorfiscal.local",
      passwordHash: "super-secreto",
      nested: { token: "abc" },
    }) as Record<string, unknown>;
    expect(sanitized.email).toBe("ana@gestorfiscal.local");
    expect(sanitized.passwordHash).toBe("[redacted]");
    expect((sanitized.nested as Record<string, unknown>).token).toBe("[redacted]");
  });
});
