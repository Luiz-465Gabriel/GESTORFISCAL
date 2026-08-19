import { findCnpj, findCompetence, type DocumentExtractor, type ExtractionOutput } from "@/lib/extractors/types";
import { normalizeCnpj } from "@/lib/cnpj";

export const genericExtractor: DocumentExtractor = {
  id: "generico",
  label: "Extrator genérico (baixa confiança)",
  extract(context): ExtractionOutput {
    const cnpj = findCnpj(context.text);
    const competence = findCompetence(context.text);
    if (!cnpj && !competence) {
      return {
        extractorId: this.id,
        matched: false,
        confidence: 0,
        fields: { documentKind: "OUTRO" },
      };
    }

    return {
      extractorId: this.id,
      matched: true,
      confidence: cnpj && competence ? 0.42 : 0.28,
      fields: {
        documentKind: "OUTRO",
        cnpj: cnpj ? normalizeCnpj(cnpj) : undefined,
        competence,
      },
    };
  },
};
