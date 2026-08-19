import { PrismaClient, TaxRegime } from "@prisma/client";
import { hash } from "bcryptjs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildCnpj } from "../src/lib/cnpj";
import { generateCompetences } from "../src/lib/deliveries/generate";
import { ingestDocument } from "../src/lib/documents/ingest";
import { todayInTimeZone, utcDate } from "../src/lib/dates";

const prisma = new PrismaClient();

async function pdf(lines: string[]) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let y = 800;
  for (const line of lines) {
    page.drawText(line.slice(0, 110), { x: 40, y, size: 11, font });
    y -= 16;
  }
  return Buffer.from(await doc.save());
}

async function main() {
  const passwordHash = await hash("Demo@123", 12);
  await prisma.auditLog.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.paymentProof.deleteMany();
  await prisma.darf.deleteMany();
  await prisma.classificationPending.deleteMany();
  await prisma.extractionResult.deleteMany();
  await prisma.deliveryStatusHistory.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.document.deleteMany();
  await prisma.companyObligation.deleteMany();
  await prisma.obligationRule.deleteMany();
  await prisma.obligation.deleteMany();
  await prisma.fiscalCompetence.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();
  await prisma.office.deleteMany();

  const office = await prisma.office.create({
    data: {
      name: "Escritório Horizonte Contábil",
      timezone: "America/Sao_Paulo",
      watchedFolderPath: process.env.WATCH_FOLDER ?? "./data/inbox",
      minConfidence: 0.85,
      weekendHolidayPolicy: "PRORROGAR",
    },
  });

  const [admin, gestor, analista, consulta] = await Promise.all([
    prisma.user.create({ data: { officeId: office.id, name: "Ana Admin", email: "admin@gestorfiscal.local", passwordHash, role: "ADMINISTRADOR" } }),
    prisma.user.create({ data: { officeId: office.id, name: "Gabriel Gestor", email: "gestor@gestorfiscal.local", passwordHash, role: "GESTOR" } }),
    prisma.user.create({ data: { officeId: office.id, name: "Livia Analista", email: "analista@gestorfiscal.local", passwordHash, role: "ANALISTA" } }),
    prisma.user.create({ data: { officeId: office.id, name: "Carlos Consulta", email: "consulta@gestorfiscal.local", passwordHash, role: "CONSULTA" } }),
  ]);

  await prisma.holiday.createMany({
    data: [
      { officeId: office.id, date: utcDate(2026, 1, 1), name: "Confraternização Universal (configurado pelo escritório)" },
      { officeId: office.id, date: utcDate(2026, 11, 15), name: "Feriado configurado pelo escritório" },
    ],
  });

  const cnpjAurora = buildCnpj("112223330001");
  const cnpjBrisa = buildCnpj("445556660001");
  const cnpjNimbus = buildCnpj("778889990001");
  const cnpjLitoral = buildCnpj("223334440001");
  const cnpjOficina = buildCnpj("556667770001");

  const aurora = await prisma.company.create({
    data: {
      officeId: office.id,
      legalName: "Aurora Alimentos LTDA",
      tradeName: "Aurora",
      cnpj: cnpjAurora,
      taxRegime: "LUCRO_REAL",
      internalResponsibleId: analista.id,
      email: "aurora@exemplo.local",
      phone: "(11) 4000-1000",
      status: "ATIVA",
      serviceStartDate: utcDate(2024, 1, 1),
      notes: "Empresa fictícia para demonstração.",
    },
  });
  const brisa = await prisma.company.create({
    data: {
      officeId: office.id,
      legalName: "Brisa Confecções ME",
      tradeName: "Brisa",
      cnpj: cnpjBrisa,
      taxRegime: "SIMPLES_NACIONAL",
      internalResponsibleId: analista.id,
      status: "ATIVA",
      serviceStartDate: utcDate(2025, 3, 1),
    },
  });
  const nimbus = await prisma.company.create({
    data: {
      officeId: office.id,
      legalName: "Nimbus Serviços Digitais LTDA",
      tradeName: "Nimbus",
      cnpj: cnpjNimbus,
      taxRegime: "LUCRO_PRESUMIDO",
      internalResponsibleId: gestor.id,
      status: "ATIVA",
      serviceStartDate: utcDate(2023, 6, 1),
    },
  });
  const litoral = await prisma.company.create({
    data: {
      officeId: office.id,
      legalName: "Litoral Serviços Municipais LTDA",
      tradeName: "Litoral ISS",
      cnpj: cnpjLitoral,
      taxRegime: "SIMPLES_NACIONAL",
      internalResponsibleId: analista.id,
      status: "ATIVA",
      municipalRegistration: "ISS-000111",
    },
  });
  await prisma.company.create({
    data: {
      officeId: office.id,
      legalName: "Oficina Encerrada LTDA",
      cnpj: cnpjOficina,
      taxRegime: "LUCRO_PRESUMIDO",
      status: "ENCERRADA",
      serviceStartDate: utcDate(2020, 1, 1),
      serviceEndDate: utcDate(2025, 12, 31),
    },
  });

  const allRegimes: TaxRegime[] = ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"];
  const obligationDefs = [
    { name: "DCTFWeb", acronym: "DCTFWEB", sphere: "FEDERAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_DCTFWEB", day: 15, offset: 1, regimes: allRegimes },
    { name: "EFD-Reinf", acronym: "EFD-REINF", sphere: "FEDERAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_REINF", day: 15, offset: 1, regimes: ["LUCRO_PRESUMIDO", "LUCRO_REAL"] as TaxRegime[] },
    { name: "eSocial", acronym: "ESOCIAL", sphere: "FEDERAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_ESOCIAL", day: 15, offset: 1, regimes: allRegimes },
    { name: "EFD-Contribuições", acronym: "EFD-CONTRIB", sphere: "FEDERAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_EFD_CONTRIB", day: 15, offset: 1, regimes: ["LUCRO_PRESUMIDO", "LUCRO_REAL"] as TaxRegime[] },
    { name: "EFD-ICMS/IPI", acronym: "EFD-ICMS", sphere: "ESTADUAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_EFD_ICMS", day: 15, offset: 1, regimes: allRegimes },
    { name: "MIT", acronym: "MIT", sphere: "FEDERAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_MIT", day: 20, offset: 1, regimes: allRegimes },
    { name: "PGDAS-D", acronym: "PGDAS-D", sphere: "FEDERAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_PGDAS", day: 20, offset: 1, regimes: ["SIMPLES_NACIONAL"] as TaxRegime[] },
    { name: "DEFIS", acronym: "DEFIS", sphere: "FEDERAL" as const, periodicity: "ANUAL" as const, receipt: "RECIBO_DEFIS", day: 31, offset: 1, monthOfYear: 3, dayOfYearMonth: 31, regimes: ["SIMPLES_NACIONAL"] as TaxRegime[] },
    { name: "DESTDA", acronym: "DESTDA", sphere: "ESTADUAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_DESTDA", day: 20, offset: 1, regimes: ["SIMPLES_NACIONAL"] as TaxRegime[] },
    { name: "GIA", acronym: "GIA", sphere: "ESTADUAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_GIA", day: 18, offset: 1, regimes: ["LUCRO_PRESUMIDO", "LUCRO_REAL"] as TaxRegime[] },
    { name: "ISS municipal", acronym: "ISS-MUN", sphere: "MUNICIPAL" as const, periodicity: "MENSAL" as const, receipt: "RECIBO_ISS", day: 10, offset: 1, regimes: allRegimes },
  ];

  const obligations = [];
  for (const def of obligationDefs) {
    const created = await prisma.obligation.create({
      data: {
        officeId: office.id,
        name: def.name,
        acronym: def.acronym,
        sphere: def.sphere,
        periodicity: def.periodicity,
        expectedReceiptType: def.receipt,
        notes: "Regra ilustrativa cadastrada pelo escritório. Não representa prazo legal embutido no código.",
        rules: {
          create: {
            applicableRegimes: def.regimes,
            dueDayOfMonth: def.periodicity === "ANUAL" ? null : def.day,
            dueMonthOffset: def.offset,
            dueMonthOfYear: def.monthOfYear ?? null,
            dueDayOfYearMonth: def.dayOfYearMonth ?? null,
            validFrom: utcDate(2020, 1, 1),
            notes: "Configuração administrativa de demonstração.",
          },
        },
      },
    });
    obligations.push(created);
  }

  const byAcronym = Object.fromEntries(obligations.map((item) => [item.acronym, item]));
  const links = [
    [aurora.id, ["DCTFWEB", "EFD-REINF", "ESOCIAL", "EFD-CONTRIB", "EFD-ICMS", "GIA"]],
    [nimbus.id, ["DCTFWEB", "EFD-REINF", "ESOCIAL", "EFD-CONTRIB"]],
    [brisa.id, ["PGDAS-D", "DEFIS", "DESTDA", "ESOCIAL"]],
    [litoral.id, ["PGDAS-D", "ISS-MUN", "ESOCIAL"]],
  ] as const;
  for (const [companyId, acronyms] of links) {
    for (const acronym of acronyms) {
      await prisma.companyObligation.create({
        data: { companyId, obligationId: byAcronym[acronym].id, applicable: true },
      });
    }
  }

  const today = todayInTimeZone(office.timezone);
  await generateCompetences({ officeId: office.id, year: today.getUTCFullYear(), userId: admin.id });
  if (today.getUTCFullYear() !== 2026) {
    await generateCompetences({ officeId: office.id, year: 2026, userId: admin.id });
  }

  const deliveries = await prisma.delivery.findMany({ include: { company: true, obligation: true, competence: true } });
  const month = today.getUTCMonth() + 1;
  const findDelivery = (cnpj: string, acronym: string) =>
    deliveries.find((item) => item.company.cnpj === cnpj && item.obligation.acronym === acronym && item.competence.month === month);

  const auroraDctf = findDelivery(cnpjAurora, "DCTFWEB");
  const brisaPgdas = findDelivery(cnpjBrisa, "PGDAS-D");
  const nimbusReinf = findDelivery(cnpjNimbus, "EFD-REINF");
  const litoralIss = findDelivery(cnpjLitoral, "ISS-MUN");

  if (auroraDctf) {
    await prisma.delivery.update({ where: { id: auroraDctf.id }, data: { adjustedDueDate: today, originalDueDate: today } });
  }
  if (brisaPgdas) {
    await prisma.delivery.update({
      where: { id: brisaPgdas.id },
      data: { adjustedDueDate: utcDate(today.getUTCFullYear(), today.getUTCMonth() + 1, Math.max(today.getUTCDate() - 8, 1)), status: "EM_ANDAMENTO" },
    });
  }
  if (nimbusReinf) {
    await prisma.delivery.update({
      where: { id: nimbusReinf.id },
      data: { adjustedDueDate: utcDate(today.getUTCFullYear(), today.getUTCMonth() + 1, Math.min(today.getUTCDate() + 5, 28)) },
    });
  }
  if (litoralIss) {
    await prisma.delivery.update({
      where: { id: litoralIss.id },
      data: { status: "AGUARDANDO_REVISAO" },
    });
  }

  const inbox = process.env.WATCH_FOLDER ?? "./data/inbox";
  await mkdir(path.resolve(inbox, "exemplos"), { recursive: true });
  await mkdir(path.resolve(process.env.STORAGE_ROOT ?? "./data/storage"), { recursive: true });

  const autoPdf = await pdf([
    "DOCUMENTO FICTICIO PARA DEMONSTRACAO - NAO E UM FORMULARIO OFICIAL",
    "RECIBO DE ENTREGA - DCTFWEB",
    `CNPJ: ${cnpjAurora.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")}`,
    "Razao social: Aurora Alimentos LTDA",
    `Periodo de apuracao: ${String((auroraDctf?.competence.month || today.getUTCMonth() + 1)).padStart(2, "0")}/${auroraDctf?.competence.year ?? today.getUTCFullYear()}`,
    "Numero do recibo: 90.10.0.5.000001",
    "Data e hora da transmissao: 10/08/2026 14:32:10",
    "Identificador da declaracao: DCTFWEB-DEMO-0001",
  ]);
  await writeFile(path.join(inbox, "exemplos/recibo-dctfweb-aurora.pdf"), autoPdf);
  await ingestDocument({ officeId: office.id, buffer: autoPdf, filename: "recibo-dctfweb-aurora.pdf", source: "SISTEMA", userId: admin.id });

  const pendingPdf = await pdf([
    "DOCUMENTO FICTICIO PARA DEMONSTRACAO",
    "COMPROVANTE DE TRANSMISSAO",
    "CNPJ: 00.000.000/0001-91",
    "Razao social: Empresa Nao Cadastrada LTDA",
    "Periodo de apuracao: 07/2026",
    "Numero do recibo: 111.222.333",
  ]);
  await writeFile(path.join(inbox, "exemplos/recibo-indefinido.pdf"), pendingPdf);
  await ingestDocument({ officeId: office.id, buffer: pendingPdf, filename: "recibo-indefinido.pdf", source: "SISTEMA", userId: admin.id });

  const darfDue = await pdf([
    "DOCUMENTO FICTICIO - DARF",
    "DOCUMENTO DE ARRECADACAO DE RECEITAS FEDERAIS",
    `CNPJ: ${cnpjNimbus.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")}`,
    "Nome: Nimbus Serviços Digitais LTDA",
    "Codigo da receita: 2089",
    "Descricao: IRPJ estimativa (texto demonstrativo)",
    "Periodo de apuracao: 07/2026",
    "Vencimento: 31/08/2026",
    "Valor principal: R$ 1.250,40",
    "Multa: R$ 0,00",
    "Juros: R$ 0,00",
    "Valor total: R$ 1.250,40",
    "Codigo de barras: 00000.00000 00000.000000 00000.000000 0 00000000000000",
  ]);
  await ingestDocument({ officeId: office.id, buffer: darfDue, filename: "darf-nimbus-a-vencer.pdf", source: "SISTEMA", userId: admin.id });

  const darfOverdue = await pdf([
    "DOCUMENTO FICTICIO - DARF",
    "DOCUMENTO DE ARRECADACAO",
    `CNPJ: ${cnpjBrisa.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")}`,
    "Codigo da receita: 1708",
    "Descricao: DAS demonstrativo",
    "Periodo de apuracao: 06/2026",
    "Vencimento: 20/07/2026",
    "Valor principal: R$ 890,15",
    "Valor total: R$ 890,15",
  ]);
  await ingestDocument({ officeId: office.id, buffer: darfOverdue, filename: "darf-brisa-vencido.pdf", source: "SISTEMA", userId: admin.id });

  const paid = await prisma.darf.create({
    data: {
      officeId: office.id,
      companyId: aurora.id,
      cnpj: cnpjAurora,
      revenueCode: "2484",
      taxDescription: "CSLL demonstrativa",
      apurationPeriod: "05/2026",
      dueDate: utcDate(2026, 6, 30),
      principalAmount: "3200.00",
      fineAmount: "0.00",
      interestAmount: "0.00",
      totalAmount: "3200.00",
      status: "PAGA",
      origin: "confirmação manual de demonstração",
    },
  });
  await prisma.paymentProof.create({
    data: { darfId: paid.id, confirmedById: gestor.id, notes: "Comprovação manual fictícia. Sem credenciais bancárias." },
  });

  await prisma.alert.createMany({
    data: [
      { officeId: office.id, type: "PRAZO_PROXIMO", title: "Prazo próximo", message: "Há obrigações com vencimento na janela imediata.", entityType: "Office", entityId: office.id },
      { officeId: office.id, type: "DARF_VENCIDO", title: "DARF vencido", message: "Existe guia vencida sem comprovação de pagamento.", entityType: "Office", entityId: office.id },
    ],
  });

  console.log("Seed concluído.");
  console.log("Acesso: admin@gestorfiscal.local / Demo@123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
