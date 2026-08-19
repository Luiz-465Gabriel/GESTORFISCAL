import Link from "next/link";
import { PageHeader } from "@/components/ui";

export default function ForbiddenPage() {
  return (
    <div>
      <PageHeader title="Acesso restrito" description="Seu perfil não permite esta operação." />
      <Link href="/" className="text-sm text-ink-800 underline">
        Voltar ao painel
      </Link>
    </div>
  );
}
