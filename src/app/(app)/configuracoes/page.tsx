import { prisma } from "@/lib/db";
import { requireAction } from "@/lib/session";
import { Card, Flash, PageHeader } from "@/components/ui";
import { saveHoliday, saveSettings } from "./actions";
import { formatBrDate } from "@/lib/dates";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireAction("settings.manage");
  const params = await searchParams;
  const office = await prisma.office.findUniqueOrThrow({ where: { id: session.user.officeId } });
  const holidays = await prisma.holiday.findMany({
    where: { officeId: office.id, deletedAt: null },
    orderBy: { date: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Fuso, confiança mínima, pasta monitorada, retenção e política de feriados. Datas são gravadas em UTC e exibidas no fuso do escritório."
      />
      <Flash ok={params.ok} error={params.error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <form action={saveSettings} className="space-y-3 text-sm">
            <label>Nome do escritório<input name="name" defaultValue={office.name} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Fuso<input name="timezone" defaultValue={office.timezone} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Pasta monitorada<input name="watchedFolderPath" defaultValue={office.watchedFolderPath} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Confiança mínima (0-1)<input name="minConfidence" defaultValue={Number(office.minConfidence)} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Tamanho máximo de upload (bytes)<input name="maxUploadBytes" defaultValue={office.maxUploadBytes} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>Retenção de arquivos (dias)<input name="retentionDays" defaultValue={office.retentionDays} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label>
              Fim de semana / feriado
              <select name="weekendHolidayPolicy" defaultValue={office.weekendHolidayPolicy} className="mt-1 w-full rounded-lg border px-3 py-2">
                <option value="PRORROGAR">Prorrogar</option>
                <option value="ANTECIPAR">Antecipar</option>
              </select>
            </label>
            <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Salvar</button>
          </form>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Feriados do escritório</h2>
          <ul className="space-y-1 text-sm">
            {holidays.map((holiday) => (
              <li key={holiday.id}>
                {formatBrDate(holiday.date)} — {holiday.name}
              </li>
            ))}
          </ul>
          <form action={saveHoliday} className="mt-4 space-y-2 text-sm">
            <input name="date" placeholder="dd/mm/aaaa" className="w-full rounded-lg border px-3 py-2" />
            <input name="name" placeholder="Nome do feriado" className="w-full rounded-lg border px-3 py-2" />
            <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Adicionar</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
