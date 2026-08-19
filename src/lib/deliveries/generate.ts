import { Periodicity, Prisma, TaxRegime } from "@prisma/client";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { competenceWhere, competencesForPeriodicity } from "@/lib/competence";
import { calculateOriginalDueDate, adjustDueDate } from "@/lib/due-date";

export async function generateCompetences(input: {
  officeId: string;
  year: number;
  month?: number;
  userId?: string | null;
}) {
  const office = await prisma.office.findFirstOrThrow({
    where: { id: input.officeId, deletedAt: null },
    include: { holidays: { where: { deletedAt: null } } },
  });

  const companies = await prisma.company.findMany({
    where: { officeId: office.id, deletedAt: null, status: "ATIVA" },
    include: {
      obligations: {
        where: { deletedAt: null, applicable: true },
        include: {
          obligation: {
            include: { rules: { where: { deletedAt: null } } },
          },
        },
      },
    },
  });

  let created = 0;
  let skipped = 0;

  for (const company of companies) {
    for (const link of company.obligations) {
      const obligation = link.obligation;
      if (!obligation.active || obligation.deletedAt) continue;
      if (obligation.periodicity === Periodicity.EVENTUAL) continue;

      const specs = competencesForPeriodicity(obligation.periodicity, input.year, input.month);
      for (const spec of specs) {
        if (company.serviceStartDate && spec.endDate < company.serviceStartDate) {
          skipped += 1;
          continue;
        }
        if (company.serviceEndDate && spec.startDate > company.serviceEndDate) {
          skipped += 1;
          continue;
        }

        const rule = obligation.rules
          .filter((item) => item.applicableRegimes.includes(company.taxRegime as TaxRegime))
          .filter((item) => item.validFrom <= spec.endDate && (!item.validTo || item.validTo >= spec.startDate))
          .sort((a, b) => b.validFrom.getTime() - a.validFrom.getTime())[0];

        if (!rule) {
          skipped += 1;
          continue;
        }

        const competence = await prisma.fiscalCompetence.upsert({
          where: {
            officeId_year_month_quarter: {
              officeId: office.id,
              year: spec.year,
              month: spec.month ?? 0,
              quarter: spec.quarter ?? 0,
            },
          },
          update: {},
          create: {
            officeId: office.id,
            ...competenceWhere(spec),
            label: spec.label,
            startDate: spec.startDate,
            endDate: spec.endDate,
          },
        });

        const existing = await prisma.delivery.findUnique({
          where: {
            companyId_obligationId_competenceId: {
              companyId: company.id,
              obligationId: obligation.id,
              competenceId: competence.id,
            },
          },
        });
        if (existing) {
          skipped += 1;
          continue;
        }

        const originalDueDate = calculateOriginalDueDate({
          competenceYear: spec.year,
          competenceMonth: spec.month,
          competenceEnd: spec.endDate,
          periodicity: obligation.periodicity,
          rule: {
            dueDayOfMonth: link.customDueDay ?? rule.dueDayOfMonth,
            dueMonthOffset: rule.dueMonthOffset,
            dueMonthOfYear: rule.dueMonthOfYear,
            dueDayOfYearMonth: rule.dueDayOfYearMonth,
            weekendHolidayPolicy: rule.weekendHolidayPolicy ?? office.weekendHolidayPolicy,
          },
        });
        const adjustedDueDate = adjustDueDate(
          originalDueDate,
          office.holidays,
          rule.weekendHolidayPolicy ?? office.weekendHolidayPolicy,
        );

        const delivery = await prisma.delivery.create({
          data: {
            officeId: office.id,
            companyId: company.id,
            obligationId: obligation.id,
            competenceId: competence.id,
            originalDueDate,
            adjustedDueDate,
            responsibleUserId: company.internalResponsibleId,
            status: "NAO_INICIADA",
          },
        });
        await prisma.deliveryStatusHistory.create({
          data: {
            deliveryId: delivery.id,
            toStatus: "NAO_INICIADA",
            userId: input.userId,
            reason: "Geração automática da competência",
          },
        });
        created += 1;
      }
    }
  }

  await writeAudit({
    officeId: office.id,
    userId: input.userId,
    action: "competence.generate",
    entityType: "FiscalCompetence",
    entityId: office.id,
    after: { year: input.year, month: input.month ?? null, created, skipped } as Prisma.InputJsonValue,
    origin: "UI",
  });

  return { created, skipped };
}
