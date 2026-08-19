import { accessoryReceiptExtractor } from "@/lib/extractors/accessory";
import { darfExtractor } from "@/lib/extractors/darf";
import { dctfwebExtractor } from "@/lib/extractors/dctfweb";
import { genericExtractor } from "@/lib/extractors/generic";
import { normalizeWhiteSpace, type DocumentExtractor, type ExtractionOutput, type ExtractorContext } from "@/lib/extractors/types";

const extractors: DocumentExtractor[] = [
  dctfwebExtractor,
  accessoryReceiptExtractor,
  darfExtractor,
  genericExtractor,
];

export function listExtractors(): DocumentExtractor[] {
  return extractors;
}

export function runExtractors(context: ExtractorContext): ExtractionOutput {
  const normalized: ExtractorContext = {
    ...context,
    text: normalizeWhiteSpace(context.text),
  };

  const results = extractors
    .map((extractor) => extractor.extract(normalized))
    .filter((result) => result.matched)
    .sort((a, b) => b.confidence - a.confidence);

  return (
    results[0] ?? {
      extractorId: "nenhum",
      matched: false,
      confidence: 0,
      fields: { documentKind: "OUTRO" },
    }
  );
}
