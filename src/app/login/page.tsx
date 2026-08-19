import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-950 px-4">
      <div className="w-full max-w-md rounded-2xl bg-paper-50 p-8 shadow-card">
        <p className="text-sm uppercase tracking-[0.2em] text-brass-600">Escritório contábil</p>
        <h1 className="mt-2 font-display text-3xl">GestorFiscal</h1>
        <p className="mt-2 text-sm text-ink-700">
          Acesse para acompanhar obrigações, recibos e DARFs das empresas atendidas.
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
        <p className="mt-6 text-xs text-ink-700">
          Demonstração: <code>admin@gestorfiscal.local</code> / <code>Demo@123</code>
        </p>
      </div>
    </main>
  );
}
