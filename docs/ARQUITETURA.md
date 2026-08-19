# Arquitetura (versão HTML)

O GestorFiscal passou a ser um **painel estático**: HTML + CSS + JavaScript. Abre no navegador e pode ir para dentro de outro sistema por iframe.

## Por que HTML agora

A versão anterior pedia Docker, PostgreSQL e Redis. Neste computador a virtualização do Docker não ligou. O painel HTML resolve o uso imediato e a incorporação no sistema que o escritório já tem.

## Premissas que se mantêm

- Prazos e feriados são cadastro, não calendário legal no código.
- Recibo só conclui obrigação com CNPJ, competência e confiança mínima. O nome do arquivo não basta.
- DARF identificado não é pagamento.
- Exclusão lógica e auditoria local.

## Onde os dados ficam

`localStorage` do navegador. Não há servidor. Cada máquina (e cada navegador) tem a própria cópia, até existir um backend.

## Arquivos

```
GestorFiscal.html   arquivo único para abrir no navegador
index.html          mesma página (nome genérico)
css/gestorfiscal.css
js/util.js          CNPJ, datas, dinheiro
js/regras.js        prazos, permissões, competências
js/extracao.js      recibo/DARF
js/dados.js         demonstração e gravação local
js/app.js           telas
scripts/build-painel.py  junta CSS+JS no HTML único
```

## Incorporação

```html
<iframe src="GestorFiscal.html" style="width:100%;height:100%;border:0"></iframe>
```

## Riscos

- Sem servidor, dois usuários não compartilham a mesma base.
- Pasta monitorada do Windows não é possível no navegador.
- PDF.js (CDN) lê PDF digital; imagem escaneada vai para conferência se não houver texto.
