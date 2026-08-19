export type DocumentKindGuess = "RECIBO" | "DARF" | "COMPROVANTE_PAGAMENTO" | "OUTRO";

export type ExtractionFields = {
  cnpj?: string;
  legalName?: string;
  competence?: string;
  receiptNumber?: string;
  transmittedAt?: string;
  declarationId?: string;
  obligationAcronym?: string;
  documentKind: DocumentKindGuess;
  revenueCode?: string;
  taxDescription?: string;
  apurationPeriod?: string;
  referenceNumber?: string;
  dueDate?: string;
  principalAmount?: string;
  fineAmount?: string;
  interestAmount?: string;
  totalAmount?: string;
  barcode?: string;
};

export type ExtractorContext = {
  filename: string;
  mimeType: string;
  text: string;
};

export type ExtractionOutput = {
  extractorId: string;
  matched: boolean;
  confidence: number;
  fields: ExtractionFields;
};

export interface DocumentExtractor {
  id: string;
  label: string;
  extract(context: ExtractorContext): ExtractionOutput;
}

export function normalizeWhiteSpace(value: string): string {
  return value.replace(/\u0000/g, " ").replace(/[ \t]+/g, " ").replace(/\r\n/g, "\n");
}

export function findCnpj(text: string): string | undefined {
  const match = text.replace(/\s/g, "").match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
  return match?.[0];
}

export function findCompetence(text: string): string | undefined {
  const br = text.match(/(?:compet[eê]ncia|per[ií]odo(?:\s+de\s+apura[cç][aã]o)?|apuracao)\s*[:\-]?\s*(\d{2}\/\d{4})/i);
  if (br) return br[1];
  const iso = text.match(/(?:compet[eê]ncia|per[ií]odo)\s*[:\-]?\s*(\d{4}-\d{2})/i);
  if (iso) {
    const [year, month] = iso[1].split("-");
    return `${month}/${year}`;
  }
  const loose = text.match(/\b(0[1-9]|1[0-2])\/(20\d{2})\b/);
  return loose ? `${loose[1]}/${loose[2]}` : undefined;
}

export function findLabeled(text: string, labels: string[]): string | undefined {
  const stop = "\\s+(?:CNPJ|Raz[aã]o social|Nome|Per[ií]odo|N[uú]mero|Data|Identificador|C[oó]digo|Valor|Vencimento|Multa|Juros|Descri[cç][aã]o|Tributo|Refer)";
  for (const label of labels) {
    const regex = new RegExp(`${label}\\s*[:\\-]?\\s*(.+?)(?=${stop}|$)`, "i");
    const match = text.match(regex);
    if (match) return match[1].trim();
  }
  return undefined;
}

export function findMoney(text: string, labels: string[]): string | undefined {
  const labeled = findLabeled(text, labels);
  if (!labeled) return undefined;
  const match = labeled.replace(/\s/g, "").match(/R\$?\s*[\d\.]+,\d{2}/i) ?? labeled.match(/[\d\.]+,\d{2}/);
  return match?.[0];
}

export function parseBrDateTime(value?: string): string | undefined {
  if (!value) return undefined;
  const match = value.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!match) return undefined;
  const [, day, month, year, hour = "00", minute = "00", second = "00"] = match;
  return `${year}-${month}-${day}T${hour}:${minute}:${second}-03:00`;
}
