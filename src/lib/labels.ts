import {
  AlertType,
  ClassificationStatus,
  CompanyStatus,
  DarfStatus,
  DeliveryStatus,
  DocumentKind,
  ObligationSphere,
  Periodicity,
  TaxRegime,
} from "@prisma/client";

export const taxRegimeLabels: Record<TaxRegime, string> = {
  SIMPLES_NACIONAL: "Simples Nacional",
  LUCRO_PRESUMIDO: "Lucro Presumido",
  LUCRO_REAL: "Lucro Real",
  MEI: "MEI",
  OUTROS: "Outros",
};

export const companyStatusLabels: Record<CompanyStatus, string> = {
  ATIVA: "Ativa",
  SUSPENSA: "Suspensa",
  ENCERRADA: "Encerrada",
};

export const sphereLabels: Record<ObligationSphere, string> = {
  FEDERAL: "Federal",
  ESTADUAL: "Estadual",
  MUNICIPAL: "Municipal",
};

export const periodicityLabels: Record<Periodicity, string> = {
  MENSAL: "Mensal",
  TRIMESTRAL: "Trimestral",
  ANUAL: "Anual",
  EVENTUAL: "Eventual",
};

export const deliveryStatusLabels: Record<DeliveryStatus, string> = {
  NAO_INICIADA: "Não iniciada",
  EM_ANDAMENTO: "Em andamento",
  AGUARDANDO_REVISAO: "Aguardando revisão",
  PRONTA_PARA_TRANSMISSAO: "Pronta para transmissão",
  TRANSMITIDA: "Transmitida",
  TRANSMITIDA_EM_ATRASO: "Transmitida em atraso",
  DISPENSADA: "Dispensada",
  NAO_APLICAVEL: "Não aplicável",
};

export const darfStatusLabels: Record<DarfStatus, string> = {
  IDENTIFICADA: "Identificada",
  A_VENCER: "A vencer",
  VENCIDA: "Vencida",
  PAGA: "Paga",
  CANCELADA: "Cancelada",
  EXIGE_CONFERENCIA: "Exige conferência",
};

export const documentKindLabels: Record<DocumentKind, string> = {
  RECIBO: "Recibo",
  DARF: "DARF",
  COMPROVANTE_PAGAMENTO: "Comprovante de pagamento",
  OUTRO: "Outro",
};

export const classificationLabels: Record<ClassificationStatus, string> = {
  PENDENTE: "Pendente",
  APROVADA: "Aprovada",
  REJEITADA: "Rejeitada",
};

export const alertTypeLabels: Record<AlertType, string> = {
  PRAZO_PROXIMO: "Prazo próximo",
  OBRIGACAO_VENCIDA: "Obrigação vencida",
  RECIBO_PROCESSADO: "Recibo processado",
  DOCUMENTO_NAO_RECONHECIDO: "Documento não reconhecido",
  DIVERGENCIA: "Divergência",
  DARF_PROXIMO_VENCIMENTO: "DARF próximo do vencimento",
  DARF_VENCIDO: "DARF vencido",
};
