import { prisma } from "@/lib/db";
import { requireAction } from "@/lib/session";
import { roleLabels } from "@/lib/permissions";
import { Card, Flash, PageHeader } from "@/components/ui";
import { disableUser, saveUser } from "./actions";
import { formatBrDateTime } from "@/lib/dates";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const session = await requireAction("users.manage");
  const params = await searchParams;
  const users = await prisma.user.findMany({
    where: { officeId: session.user.officeId, deletedAt: null },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader title="Usuários e permissões" description="Perfis: Administrador, Gestor, Analista e Consulta." />
      <Flash ok={params.ok} error={params.error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-ink-700">
                <th className="py-2">Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Último acesso</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-paper-100">
                  <td className="py-3">{user.name}</td>
                  <td>{user.email}</td>
                  <td>{roleLabels[user.role]}</td>
                  <td>{formatBrDateTime(user.lastLoginAt)}</td>
                  <td>
                    <form action={disableUser}>
                      <input type="hidden" name="id" value={user.id} />
                      <button className="text-xs text-red-800 underline">Desativar</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Novo usuário</h2>
          <form action={saveUser} className="space-y-3 text-sm">
            <input name="name" placeholder="Nome" required className="w-full rounded-lg border px-3 py-2" />
            <input name="email" type="email" placeholder="E-mail" required className="w-full rounded-lg border px-3 py-2" />
            <input name="password" type="password" placeholder="Senha inicial" required className="w-full rounded-lg border px-3 py-2" />
            <select name="role" className="w-full rounded-lg border px-3 py-2">
              {Object.entries(roleLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked /> Ativo</label>
            <button className="rounded-lg bg-ink-900 px-4 py-2 text-white">Cadastrar</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
