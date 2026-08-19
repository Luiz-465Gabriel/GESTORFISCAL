"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/(app)/logout";
import {
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  Files,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { UserRole } from "@prisma/client";
import { roleLabels } from "@/lib/permissions";

const nav = [
  { href: "/", label: "Painel", icon: LayoutDashboard },
  { href: "/empresas", label: "Empresas", icon: Building2 },
  { href: "/obrigacoes", label: "Obrigações", icon: ClipboardList },
  { href: "/agenda", label: "Agenda fiscal", icon: CalendarDays },
  { href: "/competencias", label: "Competências", icon: FileSpreadsheet },
  { href: "/recibos", label: "Recibos", icon: Files },
  { href: "/pendencias", label: "Pendências", icon: ScanSearch },
  { href: "/darfs", label: "DARFs", icon: Wallet },
  { href: "/usuarios", label: "Usuários", icon: Users },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
  { href: "/auditoria", label: "Auditoria", icon: Shield },
];

export function AppShell({
  children,
  userName,
  role,
  officeName,
  pendingCount,
}: {
  children: React.ReactNode;
  userName: string;
  role: UserRole;
  officeName: string;
  pendingCount: number;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-ink-950 text-paper-50">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brass-500 font-display text-lg text-ink-950">
            GF
          </div>
          <div>
            <p className="font-display text-lg leading-tight">GestorFiscal</p>
            <p className="text-xs text-white/70">{officeName}</p>
          </div>
        </div>
        <nav className="space-y-1 p-3" aria-label="Principal">
          {nav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm transition",
                  active ? "bg-white/10 text-white" : "text-white/75 hover:bg-white/5 hover:text-white",
                )}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" aria-hidden />
                  {item.label}
                </span>
                {item.href === "/pendencias" && pendingCount > 0 ? (
                  <span className="rounded-full bg-brass-500 px-2 py-0.5 text-[11px] font-semibold text-ink-950">
                    {pendingCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between border-b border-paper-200 bg-white px-4 py-3 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-ink-700">
            <Bell className="h-4 w-4" aria-hidden />
            Alertas internos do escritório
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{userName}</p>
              <p className="text-xs text-ink-700">{roleLabels[role]}</p>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md border border-paper-200 px-3 py-1.5 text-sm hover:bg-paper-100"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </form>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
