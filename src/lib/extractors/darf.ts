import { findCnpj, findLabeled, findMoney, type DocumentExtractor, type ExtractionOutput } from "@/lib/extractors/types";
import { normalizeCnpj } from "@/lib/cnpj";

export const darfExtractor: DocumentExtractor = {
  id: "darf-demo",
  label: "DARF demonstrativo",
  extract(context): ExtractionOutput {
    const text = context.text;
    const looksLike = /DARF|DOCUMENTO DE ARRECADA[CÇ][AÃ]O/i.test(text);
    if (!looksLike) {
      return {
        extractorId: this.id,
        matched: false,
        confidence: 0,
        fields: { documentKind: "OUTRO" },
      };
    }

    const cnpj = findCnpj(text);
    const revenueCode = findLabeled(text, ["c[oó]digo da receita", "receita"])?.match(/\d{3,6}/)?.[0];
    const dueDate = findLabeled(text, ["vencimento", "data de vencimento"]);
    const principalAmount = findMoney(text, ["valor principal", "principal"]);
    const fineAmount = findMoney(text, ["multa"]);
    const interestAmount = findMoney(text, ["juros"]);
    const totalAmount = findMoney(text, ["valor total", "total a pagar", "valor do documento"]);
    const barcode = findLabeled(text, ["c[oó]digo de barras", "linha digit[aá]vel"]);
    const taxDescription = findLabeled(text, ["descri[cç][aã]o", "tributo"]);
    const apurationPeriod = findLabeled(text, ["per[ií]odo de apura[cç][aã]o", "per[ií]odo apura[cç][aã]o", "compet[eê]ncia"]);
    const referenceNumber = findLabeled(text, ["n[uú]mero de refer[eê]ncia", "refer[eê]ncia"]);
    const legalName = findLabeled(text, ["nome", "raz[aã]o social"]);

    const score =
      0.25 +
      (cnpj ? 0.2 : 0) +
      (revenueCode ? 0.2 : 0) +
      (dueDate ? 0.15 : 0) +
      (totalAmount || principalAmount ? 0.15 : 0) +
      (barcode ? 0.05 : 0);

    return {
      extractorId: this.id,
      matched: true,
      confidence: Number(Math.min(score, 0.98).toFixed(4)),
      fields: {
        documentKind: "DARF",
        cnpj: cnpj ? normalizeCnpj(cnpj) : undefined,
        legalName,
        revenueCode,
        taxDescription: taxDescription ?? "Tributo federal (configuração do documento)",
        apurationPeriod,
        referenceNumber,
        dueDate,
        principalAmount,
        fineAmount,
        interestAmount,
        totalAmount,
        barcode,
      },
    };
  },
};
