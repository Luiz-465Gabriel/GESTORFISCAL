import { CompanyStatus, TaxRegime } from "@prisma/client";
import { disableCompany, saveCompany } from "@/app/(app)/empresas/actions";
import { Card } from "@/components/ui";
import { companyStatusLabels, taxRegimeLabels } from "@/lib/labels";
import { formatCnpj } from "@/lib/cnpj";
import { formatBrDate } from "@/lib/dates";

type CompanyFormValue = {
  id?: string;
  legalName?: string;
  tradeName?: string | null;
  cnpj?: string;
  stateRegistration?: string | null;
  municipalRegistration?: string | null;
  taxRegime?: TaxRegime;
  internalResponsibleId?: string | null;
  email?: string | null;
  phone?: string | null;
  status?: CompanyStatus;
  serviceStartDate?: Date | null;
  serviceEndDate?: Date | null;
  notes?: string | null;
};

export function CompanyForm({
  company,
  users,
  canDelete,
}: {
  company?: CompanyFormValue;
  users: { id: string; name: string }[];
  canDelete?: boolean;
}) {
  const toInputDate = (value?: Date | null) => (value ? formatBrDate(value) : "");
  return (
    <Card>
      <form action={saveCompany} className="grid gap-4 md:grid-cols-2">
        {company?.id ? <input type="hidden" name="id" value={company.id} /> : null}
        <Field label="Razão social" name="legalName" defaultValue={company?.legalName} required />
        <Field label="Nome fantasia" name="tradeName" defaultValue={company?.tradeName ?? ""} />
        <Field label="CNPJ" name="cnpj" defaultValue={company?.cnpj ? formatCnpj(company.cnpj) : ""} required />
        <Field label="Inscrição estadual" name="stateRegistration" defaultValue={company?.stateRegistration ?? ""} />
        <Field label="Inscrição municipal" name="municipalRegistration" defaultValue={company?.municipalRegistration ?? ""} />
        <Select
          label="Regime tributário"
          name="taxRegime"
          defaultValue={company?.taxRegime ?? "SIMPLES_NACIONAL"}
          options={Object.entries(taxRegimeLabels)}
        />
        <Select
          label="Responsável interno"
          name="internalResponsibleId"
          defaultValue={company?.internalResponsibleId ?? ""}
          options={[["", "Não definido"], ...users.map((user) => [user.id, user.name] as [string, string])]}
        />
        <Field label="E-mail" name="email" type="email" defaultValue={company?.email ?? ""} />
        <Field label="Telefone" name="phone" defaultValue={company?.phone ?? ""} />
        <Select
          label="Situação"
          name="status"
          defaultValue={company?.status ?? "ATIVA"}
          options={Object.entries(companyStatusLabels)}
        />
        <Field label="Início do atendimento (dd/mm/aaaa)" name="serviceStartDate" defaultValue={toInputDate(company?.serviceStartDate)} />
        <Field label="Encerramento (dd/mm/aaaa)" name="serviceEndDate" defaultValue={toInputDate(company?.serviceEndDate)} />
        <label className="md:col-span-2 text-sm">
          Observações
          <textarea name="notes" defaultValue={company?.notes ?? ""} className="mt-1 w-full rounded-lg border border-paper-200 px-3 py-2" rows={4} />
        </label>
        <div className="md:col-span-2 flex gap-3">
          <button type="submit" className="rounded-lg bg-ink-900 px-4 py-2 text-white">
            Salvar
          </button>
        </div>
      </form>
      {canDelete && company?.id ? (
        <form action={disableCompany} className="mt-4">
          <input type="hidden" name="id" value={company.id} />
          <button type="submit" className="text-sm text-red-800 underline">
            Desativar empresa (exclusão lógica)
          </button>
        </form>
      ) : null}
    </Card>
  );
}

function Field({
  label,
  name,
  defaultValue,
  required,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="text-sm">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-lg border border-paper-200 px-3 py-2"
      />
    </label>
  );
}

function Select({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue: string;
  options: [string, string][] | [string, string][];
}) {
  return (
    <label className="text-sm">
      {label}
      <select name={name} defaultValue={defaultValue} className="mt-1 w-full rounded-lg border border-paper-200 px-3 py-2">
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
