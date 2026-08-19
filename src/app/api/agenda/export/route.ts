import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { formatBrDate } from "@/lib/dates";
import { deliveryStatusLabels } from "@/lib/labels";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.officeId) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const deliveries = await prisma.delivery.findMany({
    where: { officeId: session.user.officeId, deletedAt: null },
    include: { company: true, obligation: true, competence: true, responsible: true },
    orderBy: { adjustedDueDate: "asc" },
  });

  const format = request.nextUrl.searchParams.get("format") ?? "xlsx";
  const rows = deliveries.map((item) => ({
    Empresa: item.company.legalName,
    CNPJ: item.company.cnpj,
    Obrigacao: item.obligation.acronym,
    Competencia: item.competence.label,
    PrazoOriginal: formatBrDate(item.originalDueDate),
    PrazoAjustado: formatBrDate(item.adjustedDueDate),
    Responsavel: item.responsible?.name ?? "",
    Situacao: deliveryStatusLabels[item.status],
  }));

  if (format === "csv") {
    const header = Object.keys(rows[0] ?? { Empresa: "" }).join(";");
    const body = rows.map((row) => Object.values(row).join(";")).join("\n");
    return new NextResponse(`${header}\n${body}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=agenda-fiscal.csv",
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Agenda");
  sheet.columns = Object.keys(rows[0] ?? { Empresa: "" }).map((header) => ({ header, key: header, width: 22 }));
  sheet.addRows(rows);
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=agenda-fiscal.xlsx",
    },
  });
}
