import { findCnpj, findCompetence, findLabeled, parseBrDateTime, type DocumentExtractor, type ExtractionOutput } from "@/lib/extractors/types";
import { normalizeCnpj } from "@/lib/cnpj";

export const dctfwebExtractor: DocumentExtractor = {
  id: "recibo-dctfweb-demo",
  label: "Recibo DCTFWeb (modelo demonstrativo)",
  extract(context): ExtractionOutput {
    const text = context.text;
    const looksLike = /DCTFWEB/i.test(text) && /RECIBO/i.test(text);
    if (!looksLike) {
      return {
        extractorId: this.id,
        matched: false,
        confidence: 0,
        fields: { documentKind: "OUTRO" },
      };
    }

    const cnpj = findCnpj(text);
    const competence = findCompetence(text);
    const receiptNumber = findLabeled(text, ["n[uú]mero do recibo", "recibo"]);
    const transmittedAt = findLabeled(text, ["data e hora da transmiss[aã]o", "transmitid[oa] em"]);
    const declarationId = findLabeled(text, ["identificador da declara[cç][aã]o", "n[uú]mero da declara[cç][aã]o"]);
    const legalName = findLabeled(text, ["raz[aã]o social"]);

    const score =
      (cnpj ? 0.35 : 0) +
      (competence ? 0.25 : 0) +
      (receiptNumber ? 0.2 : 0) +
      (transmittedAt ? 0.1 : 0) +
      (declarationId ? 0.1 : 0);

    return {
      extractorId: this.id,
      matched: true,
      confidence: Number(Math.min(score, 0.99).toFixed(4)),
      fields: {
        documentKind: "RECIBO",
        obligationAcronym: "DCTFWEB",
        cnpj: cnpj ? normalizeCnpj(cnpj) : undefined,
        legalName,
        competence,
        receiptNumber,
        transmittedAt: parseBrDateTime(transmittedAt),
        declarationId,
      },
    };
  },
};
