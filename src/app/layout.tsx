import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GestorFiscal",
  description: "Gestão de obrigações acessórias e DARFs para escritórios de contabilidade",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
