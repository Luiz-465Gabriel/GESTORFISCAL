import {
  AlertType,
  ClassificationStatus,
  CompanyStatus,
  DarfStatus,
  DeliveryStatus,
  DocumentKind,
} from "@prisma/client";
import { cn } from "@/lib/cn";
import {
  alertTypeLabels,
  classificationLabels,
  companyStatusLabels,
  darfStatusLabels,
  deliveryStatusLabels,
  documentKindLabels,
} from "@/lib/labels";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Clock3,
  FileWarning,
  PauseCircle,
  ShieldAlert,
  TimerOff,
  Ban,
} from "lucide-react";

const deliveryStyles: Record<DeliveryStatus, string> = {
  NAO_INICIADA: "bg-slate-100 text-slate-800",
  EM_ANDAMENTO: "bg-sky-100 text-sky-900",
  AGUARDANDO_REVISAO: "bg-amber-100 text-amber-900",
  PRONTA_PARA_TRANSMISSAO: "bg-indigo-100 text-indigo-900",
  TRANSMITIDA: "bg-emerald-100 text-emerald-900",
  TRANSMITIDA_EM_ATRASO: "bg-orange-100 text-orange-900",
  DISPENSADA: "bg-zinc-100 text-zinc-700",
  NAO_APLICAVEL: "bg-zinc-100 text-zinc-700",
};

const deliveryIcons: Record<DeliveryStatus, typeof Clock3> = {
  NAO_INICIADA: CircleDashed,
  EM_ANDAMENTO: Clock3,
  AGUARDANDO_REVISAO: FileWarning,
  PRONTA_PARA_TRANSMISSAO: ShieldAlert,
  TRANSMITIDA: CheckCircle2,
  TRANSMITIDA_EM_ATRASO: TimerOff,
  DISPENSADA: PauseCircle,
  NAO_APLICAVEL: Ban,
};

export function DeliveryBadge({ status }: { status: DeliveryStatus }) {
  const Icon = deliveryIcons[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", deliveryStyles[status])}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {deliveryStatusLabels[status]}
    </span>
  );
}

export function DarfBadge({ status }: { status: DarfStatus }) {
  const map: Record<DarfStatus, string> = {
    IDENTIFICADA: "bg-slate-100 text-slate-800",
    A_VENCER: "bg-amber-100 text-amber-900",
    VENCIDA: "bg-red-100 text-red-800",
    PAGA: "bg-emerald-100 text-emerald-900",
    CANCELADA: "bg-zinc-100 text-zinc-700",
    EXIGE_CONFERENCIA: "bg-orange-100 text-orange-900",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", map[status])}>
      {status === "VENCIDA" ? <AlertTriangle className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
      {darfStatusLabels[status]}
    </span>
  );
}

export function CompanyBadge({ status }: { status: CompanyStatus }) {
  return (
    <span className="text-sm text-ink-800">
      {companyStatusLabels[status]}
    </span>
  );
}

export function KindBadge({ kind }: { kind: DocumentKind }) {
  return <span className="text-sm">{documentKindLabels[kind]}</span>;
}

export function PendingBadge({ status }: { status: ClassificationStatus }) {
  return <span className="text-sm font-medium">{classificationLabels[status]}</span>;
}

export function AlertBadge({ type }: { type: AlertType }) {
  return <span className="text-sm">{alertTypeLabels[type]}</span>;
}
