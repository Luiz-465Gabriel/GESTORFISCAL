import { prisma } from "@/lib/db";
import { requireAction } from "@/lib/session";
import { Flash, PageHeader } from "@/components/ui";
import { CompanyForm } from "../company-form";

export default async function NewCompanyPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireAction("companies.manage");
  const params = await searchParams;
  const users = await prisma.user.findMany({
    where: { officeId: session.user.officeId, deletedAt: null, active: true },
    select: { id: true, name: true },
  });
  return (
    <div>
      <PageHeader title="Nova empresa" description="O CNPJ é validado e não pode se repetir no escritório." />
      <Flash error={params.error} />
      <CompanyForm users={users} />
    </div>
  );
}
