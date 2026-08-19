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
<body style="margin:0;min-height:100vh;background:#0b1f24;color:#0b1f24;font-family:'Segoe UI',Tahoma,sans-serif">
  <!-- GESTORFISCAL-ARQUIVO-UNICO-20260819 fundo da tela de login deve ser azul-escuro -->
  <section id="login" class="login" style="min-height:100vh;display:grid;place-items:center;background:#0b1f24;padding:24px">
    <div class="login-card" style="width:min(420px,100%);max-width:420px;background:#fbf8f3;border-radius:18px;padding:32px;box-shadow:0 16px 40px rgba(0,0,0,.28);border-top:6px solid #c4a35a">
      <p class="eyebrow" style="color:#c4a35a;letter-spacing:.18em;text-transform:uppercase;font-size:12px;margin:0">Escritório contábil</p>
      <h1 style="margin:8px 0 0;font-family:Georgia,serif;color:#0b1f24;font-size:32px">GestorFiscal</h1>
      <p class="muted" style="color:#5c6b70;font-size:14px;line-height:1.45">Painel de obrigações acessórias, recibos e DARFs. Abre no navegador, sem instalar nada.</p>
      <form id="formLogin" style="margin-top:20px">
        <label style="display:block;margin-bottom:10px;font-size:13px"><span style="display:block;margin-bottom:4px;color:#1a4450">E-mail</span><input id="email" type="email" autocomplete="username" required style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #e6dfd4;border-radius:10px;font:inherit"></label>
        <label style="display:block;margin-bottom:10px;font-size:13px"><span style="display:block;margin-bottom:4px;color:#1a4450">Senha</span><input id="password" type="password" autocomplete="current-password" required style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #e6dfd4;border-radius:10px;font:inherit"></label>
        <p id="loginError" class="flash err hidden" hidden></p>
        <button class="btn" type="submit" style="width:100%;max-width:100%;box-sizing:border-box;border:0;border-radius:10px;padding:12px 14px;background:#0b1f24;color:#fff;cursor:pointer;font:inherit">Entrar</button>
      </form>
      <p class="muted" style="margin-top:16px;color:#5c6b70;font-size:13px">Demonstração: admin@gestorfiscal.local / Demo@123</p>
      <p style="margin:12px 0 0;color:#c4a35a;font-size:11px;letter-spacing:.04em">Arquivo único · 19/08/2026 · fundo azul-escuro</p>
    </div>
  </section>

  <section id="app" class="app hidden" hidden style="display:none">
    <aside class="side">
      <div class="brand">
        <div class="logo">GF</div>
        <div>
          <strong>GestorFiscal</strong>
          <div class="muted" id="officeName" style="color:rgba(255,255,255,.7)"></div>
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
