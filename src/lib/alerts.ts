import { prisma } from "@/lib/db";
import { addUtcDays, todayInTimeZone } from "@/lib/dates";
import { isOpenStatus } from "@/lib/delivery-status";

async function alreadyAlerted(officeId: string, type: Parameters<typeof prisma.alert.create>[0]["data"]["type"], entityId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const existing = await prisma.alert.findFirst({
    where: { officeId, type, entityId, createdAt: { gte: since } },
  });
  return Boolean(existing);
}

export async function evaluateTemporalAlerts(officeId: string, timezone: string) {
  const today = todayInTimeZone(timezone);
  const inThreeDays = addUtcDays(today, 3);

  const openDeliveries = await prisma.delivery.findMany({
    where: { officeId, deletedAt: null },
    include: { company: true, obligation: true },
  });

  for (const delivery of openDeliveries) {
    if (!isOpenStatus(delivery.status)) continue;
    if (delivery.adjustedDueDate < today) {
      if (!(await alreadyAlerted(officeId, "OBRIGACAO_VENCIDA", delivery.id))) {
        await prisma.alert.create({
          data: {
            officeId,
            type: "OBRIGACAO_VENCIDA",
            title: "Obrigação vencida",
            message: `${delivery.obligation.acronym} de ${delivery.company.legalName} venceu em ${delivery.adjustedDueDate.toISOString().slice(0, 10)}.`,
            entityType: "Delivery",
            entityId: delivery.id,
          },
        });
      }
    } else if (delivery.adjustedDueDate <= inThreeDays) {
      if (!(await alreadyAlerted(officeId, "PRAZO_PROXIMO", delivery.id))) {
        await prisma.alert.create({
          data: {
            officeId,
            type: "PRAZO_PROXIMO",
            title: "Prazo próximo",
            message: `${delivery.obligation.acronym} de ${delivery.company.legalName} vence em breve.`,
            entityType: "Delivery",
            entityId: delivery.id,
          },
        });
      }
    }
  }

  const darfs = await prisma.darf.findMany({
    where: {
      officeId,
      deletedAt: null,
      status: { in: ["IDENTIFICADA", "A_VENCER", "VENCIDA", "EXIGE_CONFERENCIA"] },
    },
  });

  for (const darf of darfs) {
    const nextStatus = darf.dueDate < today ? "VENCIDA" : "A_VENCER";
    if (darf.status !== "PAGA" && darf.status !== "CANCELADA" && darf.status !== "EXIGE_CONFERENCIA" && darf.status !== nextStatus) {
      await prisma.darf.update({ where: { id: darf.id }, data: { status: nextStatus } });
    }
    if (darf.status !== "PAGA" && darf.status !== "CANCELADA" && darf.dueDate < today) {
      if (!(await alreadyAlerted(officeId, "DARF_VENCIDO", darf.id))) {
        await prisma.alert.create({
          data: {
            officeId,
            type: "DARF_VENCIDO",
            title: "DARF vencido",
            message: `DARF ${darf.revenueCode} venceu e ainda não possui comprovação de pagamento.`,
            entityType: "Darf",
            entityId: darf.id,
          },
        });
      }
    } else if (darf.status !== "PAGA" && darf.status !== "CANCELADA" && darf.dueDate <= inThreeDays) {
      if (!(await alreadyAlerted(officeId, "DARF_PROXIMO_VENCIMENTO", darf.id))) {
        await prisma.alert.create({
          data: {
            officeId,
            type: "DARF_PROXIMO_VENCIMENTO",
            title: "DARF próximo do vencimento",
            message: `DARF ${darf.revenueCode} vence em breve. Encontrar a guia não comprova pagamento.`,
            entityType: "Darf",
            entityId: darf.id,
          },
        });
      }
    }
  }
}
