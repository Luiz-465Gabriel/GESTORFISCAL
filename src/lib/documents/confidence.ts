export function shouldAutoClassify(input: {
  confidence: number;
  minConfidence: number;
  kind: string;
  companyId?: string | null;
  obligationId?: string | null;
  deliveryId?: string | null;
  divergence?: boolean;
}): boolean {
  return (
    input.kind === "RECIBO" &&
    input.confidence >= input.minConfidence &&
    Boolean(input.companyId && input.obligationId && input.deliveryId) &&
    !input.divergence
  );
}

export function shouldAutoCreateDarf(input: {
  confidence: number;
  minConfidence: number;
  kind: string;
  revenueCode?: string | null;
  dueDate?: string | null;
  totalOrPrincipal?: boolean;
  divergence?: boolean;
}): boolean {
  return (
    input.kind === "DARF" &&
    input.confidence >= input.minConfidence &&
    Boolean(input.revenueCode && input.dueDate && input.totalOrPrincipal) &&
    !input.divergence
  );
}
