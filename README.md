# GestorFiscal

Painel de gestão fiscal em **HTML**. Não precisa de Docker, Node, banco nem extensões.

## Como abrir

1. Baixe a pasta do projeto (branch `cursor/gestao-fiscal-mvp-3e1a`).
2. Dê dois cliques em `index.html`.
3. Entre com `admin@gestorfiscal.local` / `Demo@123`.

Se o Windows abrir em bloco de notas, clique com o botão direito no arquivo → **Abrir com** → Chrome, Edge ou Firefox.

## Como colocar no painel que você já tem

Copie estas pastas/arquivos para o seu sistema:

- `index.html`
- `css/`
- `js/`

Depois, no HTML do seu painel, inclua:

```html
<iframe src="caminho/para/index.html" style="width:100%;height:100%;border:0" title="GestorFiscal"></iframe>
```

Há um exemplo pronto em `como-incorporar.html`.

Os dados ficam salvos **neste navegador** (não vão para a nuvem). Cada computador tem a própria base, até você ligar o painel a um servidor no futuro.

## Demonstração

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Administrador | admin@gestorfiscal.local | Demo@123 |
| Gestor | gestor@gestorfiscal.local | Demo@123 |
| Analista | analista@gestorfiscal.local | Demo@123 |
| Consulta | consulta@gestorfiscal.local | Demo@123 |

Há empresas fictícias, obrigações do mês, um recibo já associado, um em conferência e DARFs a vencer, vencido e pago.

## O que este painel faz

- Empresas com validação de CNPJ
- Obrigações e regras de prazo **cadastradas** (não há calendário legal no código)
- Agenda, competências e dashboard
- Recibo/DARF por texto colado ou PDF digital
- Pendências de classificação
- Usuários, configurações, auditoria local
- Exportação CSV da agenda

## O que mudou em relação à versão anterior

A versão com Docker/PostgreSQL era pesada para este computador. Esta versão é o mesmo fluxo de telas, em HTML, para você usar agora e encaixar no painel existente.

Limitações atuais: não monitora pasta do Windows sozinha (o navegador não permite); OCR de PDF escaneado não está incluso; os dados não são compartilhados entre computadores até haver um servidor.

Guia rápido: [docs/INSTALACAO.md](docs/INSTALACAO.md)
