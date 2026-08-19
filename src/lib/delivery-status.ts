import { DeliveryStatus } from "@prisma/client";

const transitions: Record<DeliveryStatus, DeliveryStatus[]> = {
  NAO_INICIADA: ["EM_ANDAMENTO", "AGUARDANDO_REVISAO", "PRONTA_PARA_TRANSMISSAO", "DISPENSADA", "NAO_APLICAVEL"],
  EM_ANDAMENTO: ["AGUARDANDO_REVISAO", "PRONTA_PARA_TRANSMISSAO", "DISPENSADA", "NAO_APLICAVEL", "NAO_INICIADA"],
  AGUARDANDO_REVISAO: ["EM_ANDAMENTO", "PRONTA_PARA_TRANSMISSAO", "DISPENSADA"],
  PRONTA_PARA_TRANSMISSAO: ["EM_ANDAMENTO", "TRANSMITIDA", "TRANSMITIDA_EM_ATRASO", "DISPENSADA"],
  TRANSMITIDA: ["TRANSMITIDA_EM_ATRASO"],
  TRANSMITIDA_EM_ATRASO: ["TRANSMITIDA"],
  DISPENSADA: ["NAO_INICIADA", "NAO_APLICAVEL"],
  NAO_APLICAVEL: ["NAO_INICIADA", "DISPENSADA"],
};

export function canTransition(from: DeliveryStatus, to: DeliveryStatus): boolean {
  if (from === to) return true;
  return transitions[from].includes(to);
}

export function transmittedStatus(transmittedAt: Date, adjustedDueDate: Date): DeliveryStatus {
  const dueEnd = new Date(Date.UTC(
    adjustedDueDate.getUTCFullYear(),
    adjustedDueDate.getUTCMonth(),
    adjustedDueDate.getUTCDate(),
    23,
    59,
    59,
    999,
  ));
  return transmittedAt.getTime() <= dueEnd.getTime() ? "TRANSMITIDA" : "TRANSMITIDA_EM_ATRASO";
}

export function isOpenStatus(status: DeliveryStatus): boolean {
  return !["TRANSMITIDA", "TRANSMITIDA_EM_ATRASO", "DISPENSADA", "NAO_APLICAVEL"].includes(status);
}
