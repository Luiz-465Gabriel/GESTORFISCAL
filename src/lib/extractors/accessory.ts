import { findCnpj, findCompetence, findLabeled, parseBrDateTime, type DocumentExtractor, type ExtractionOutput } from "@/lib/extractors/types";
import { normalizeCnpj } from "@/lib/cnpj";

const MODELS: Array<{ test: RegExp; acronym: string }> = [
  { test: /EFD[-\s]?REINF/i, acronym: "EFD-REINF" },
  { test: /ESOCIAL|E-SOCIAL/i, acronym: "ESOCIAL" },
  { test: /EFD[-\s]?CONTRIBUI/i, acronym: "EFD-CONTRIB" },
  { test: /EFD[-\s]?ICMS/i, acronym: "EFD-ICMS" },
  { test: /PGDAS/i, acronym: "PGDAS-D" },
  { test: /DEFIS/i, acronym: "DEFIS" },
  { test: /DESTDA/i, acronym: "DESTDA" },
  { test: /\bGIA\b/i, acronym: "GIA" },
  { test: /\bMIT\b/i, acronym: "MIT" },
];

export const accessoryReceiptExtractor: DocumentExtractor = {
  id: "recibo-acessorias-demo",
  label: "Recibos de obrigações acessórias (modelo demonstrativo)",
  extract(context): ExtractionOutput {
    const text = context.text;
    const model = MODELS.find((item) => item.test.test(text));
    const looksLikeReceipt = /RECIBO|PROTOCOLO DE ENTREGA|COMPROVANTE DE TRANSMISS/i.test(text);
    if (!model || !looksLikeReceipt) {
      return {
        extractorId: this.id,
        matched: false,
        confidence: 0,
        fields: { documentKind: "OUTRO" },
      };
    }

    const cnpj = findCnpj(text);
    const competence = findCompetence(text);
    const receiptNumber = findLabeled(text, ["n[uú]mero do recibo", "protocolo", "recibo"]);
    const transmittedAt = findLabeled(text, ["data e hora da transmiss[aã]o", "transmitid[oa] em"]);
    const legalName = findLabeled(text, ["raz[aã]o social"]);

    const score =
      0.2 + (cnpj ? 0.3 : 0) + (competence ? 0.25 : 0) + (receiptNumber ? 0.15 : 0) + (transmittedAt ? 0.1 : 0);

    return {
      extractorId: this.id,
      matched: true,
      confidence: Number(Math.min(score, 0.97).toFixed(4)),
      fields: {
        documentKind: "RECIBO",
        obligationAcronym: model.acronym,
        cnpj: cnpj ? normalizeCnpj(cnpj) : undefined,
        legalName,
        competence,
        receiptNumber,
        transmittedAt: parseBrDateTime(transmittedAt),
      },
    };
  },
};
