# Como usar o GestorFiscal em HTML

Não instale Docker, Node nem extensões. O sistema é uma página.

## Abrir no computador

1. Apague qualquer `index.html` antigo na pasta Downloads.
2. Baixe `GestorFiscal.html` pelo Raw da branch (não copie o texto do GitHub).
3. Dê dois cliques nesse arquivo.
4. O fundo do login deve ser azul-escuro, com cartão creme e faixa dourada. Login: `admin@gestorfiscal.local` / `Demo@123`.

## Encaixar no painel que você já tem

Copie o arquivo único `GestorFiscal.html` para o seu sistema. No HTML atual, acrescente:

```html
<iframe src="GestorFiscal.html" style="width:100%;height:90vh;border:0"></iframe>
```

Se o seu painel já usa PHP, ASP ou outro HTML, o iframe é o caminho mais simples. Os arquivos são estáticos: não precisam de `npm` nem de banco.

## Restaurar a demonstração

No menu **Configurações**, use *Restaurar dados de demonstração*.
