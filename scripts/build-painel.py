#!/usr/bin/env python3
"""Gera index.html e GestorFiscal.html com CSS e JS embutidos."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
JS_ORDER = ["util.js", "regras.js", "extracao.js", "dados.js", "app.js"]


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


TEMPLATE = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GestorFiscal — arquivo único</title>
  <style>
{css}
  </style>
</head>
<body style="margin:0;min-height:100vh;background:#f4f4f5;color:#111;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
  <!-- GESTORFISCAL-MINIMAL-20260819 fundo cinza claro, cartão branco, sem dourado -->
  <section id="login" class="login" style="min-height:100vh;display:grid;place-items:center;background:#f4f4f5;padding:24px">
    <div class="login-card" style="width:min(400px,100%);max-width:400px;background:#fff;border:1px solid #ececec;border-radius:12px;padding:36px 32px">
      <p class="eyebrow" style="color:#737373;letter-spacing:.14em;text-transform:uppercase;font-size:11px;margin:0;font-weight:500">Escritório contábil</p>
      <h1 style="margin:6px 0 0;font-family:inherit;color:#111;font-size:24px;font-weight:600;letter-spacing:-0.03em">GestorFiscal</h1>
      <p class="muted" style="color:#737373;font-size:13px;line-height:1.5">Painel de obrigações acessórias, recibos e DARFs. Abre no navegador, sem instalar nada.</p>
      <form id="formLogin" style="margin-top:24px">
        <label style="display:block;margin-bottom:12px;font-size:13px"><span style="display:block;margin-bottom:6px;color:#3f3f46;font-size:12px">E-mail</span><input id="email" type="email" autocomplete="username" required style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #e5e5e5;border-radius:6px;font:inherit;background:#fff"></label>
        <label style="display:block;margin-bottom:12px;font-size:13px"><span style="display:block;margin-bottom:6px;color:#3f3f46;font-size:12px">Senha</span><input id="password" type="password" autocomplete="current-password" required style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #e5e5e5;border-radius:6px;font:inherit;background:#fff"></label>
        <p id="loginError" class="flash err hidden" hidden></p>
        <button class="btn" type="submit" style="width:100%;max-width:100%;box-sizing:border-box;border:0;border-radius:6px;padding:10px 14px;background:#111;color:#fff;cursor:pointer;font:inherit;font-weight:500">Entrar</button>
      </form>
      <p class="muted" style="margin-top:16px;color:#737373;font-size:12px">Demonstração: admin@gestorfiscal.local / Demo@123</p>
      <p style="margin:12px 0 0;color:#a3a3a3;font-size:11px">Arquivo único · visual minimalista · 19/08/2026</p>
    </div>
  </section>

  <section id="app" class="app hidden" hidden style="display:none">
    <aside class="side">
      <div class="brand">
        <div class="logo">GF</div>
        <div>
          <strong>GestorFiscal</strong>
          <div class="muted" id="officeName"></div>
        </div>
      </div>
      <nav id="sideNav"></nav>
    </aside>
    <div class="main">
      <header class="top">
        <span class="muted">Alertas internos do escritório</span>
        <div class="actions">
          <div style="text-align:right">
            <div id="userName"></div>
            <div class="muted" id="userRole"></div>
          </div>
          <button class="btn sec" id="btnSair" type="button">Sair</button>
        </div>
      </header>
      <div class="content" id="content"></div>
    </div>
  </section>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script>
    if (window.pdfjsLib) {{
      pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }}
{js}
  </script>
</body>
</html>
"""


def main() -> None:
    css = read("css/gestorfiscal.css").rstrip()
    js = "\n".join(read(f"js/{name}").rstrip() for name in JS_ORDER)
    html = TEMPLATE.format(css=css, js=js)
    for name in ("index.html", "GestorFiscal.html"):
        (ROOT / name).write_text(html, encoding="utf-8")
        print(f"wrote {name} ({len(html)} bytes)")


if __name__ == "__main__":
    main()
