import { prisma } from "@/lib/db";
import { addUtcDays, todayInTimeZone } from "@/lib/dates";
import { isOpenStatus } from "@/lib/delivery-status";

export async function getDashboardData(officeId: string, timezone: string) {
  const today = todayInTimeZone(timezone);
  const in3 = addUtcDays(today, 3);
  const in7 = addUtcDays(today, 7);
  const in15 = addUtcDays(today, 15);
  const in30 = addUtcDays(today, 30);

  const deliveries = await prisma.delivery.findMany({
    where: { officeId, deletedAt: null },
    include: {
      company: true,
      obligation: true,
      competence: true,
      responsible: true,
    },
    orderBy: { adjustedDueDate: "asc" },
  });

  const open = deliveries.filter((item) => isOpenStatus(item.status));
  const dueToday = open.filter((item) => item.adjustedDueDate.getTime() === today.getTime());
  const overdue = open.filter((item) => item.adjustedDueDate < today);
  const transmitted = deliveries.filter((item) => item.status === "TRANSMITIDA" || item.status === "TRANSMITIDA_EM_ATRASO");
  const onTime = transmitted.filter((item) => item.status === "TRANSMITIDA");

  const window = (until: Date) =>
    open.filter((item) => item.adjustedDueDate > today && item.adjustedDueDate <= until);

  const darfs = await prisma.darf.findMany({
    where: { officeId, deletedAt: null },
    include: { company: true },
  });

  const pendingCount = await prisma.classificationPending.count({
    where: { status: "PENDENTE", document: { officeId } },
  });

  const alerts = await prisma.alert.findMany({
    where: { officeId, readAt: null },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const byCompany = groupCount(open, (item) => item.company.legalName);
  const byResponsible = groupCount(open, (item) => item.responsible?.name ?? "Sem responsável");
  const byObligation = groupCount(open, (item) => item.obligation.acronym);
  const byCompetence = groupCount(open, (item) => item.competence.label);

  return {
    dueToday,
    due3: window(in3),
    due7: window(in7),
    due15: window(in15),
    due30: window(in30),
    overdue,
    transmitted,
    pendingCount,
    darfsDue: darfs.filter((item) => item.status === "A_VENCER" || item.status === "IDENTIFICADA"),
    darfsOverdue: darfs.filter((item) => item.status === "VENCIDA"),
    darfsReview: darfs.filter((item) => item.status === "EXIGE_CONFERENCIA"),
    onTimeRate: transmitted.length ? Math.round((onTime.length / transmitted.length) * 100) : 0,
    byCompany,
    byResponsible,
    byObligation,
    byCompetence,
    alerts,
  };
}

function groupCount<T>(items: T[], key: (item: T) => string) {
  const map = new Map<string, number>();
  for (const item of items) {
    const label = key(item);
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
}
