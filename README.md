# GestorFiscal

Painel em **um único arquivo HTML**. Sem Docker, Node, banco ou extensões.

## Como abrir (leia isto se a tela ficou branca / Times)

A captura com letra Times, botão cinza largo e o menu **GF / Sair** embaixo do login é o arquivo **antigo** da pasta Downloads. Aquele `index.html` não tem o visual dentro do arquivo.

1. Apague `C:\Users\Admin\Downloads\index.html` (e também `index (1).html`, se existir).
2. Baixe **só** este arquivo, pelo link Raw (não copie o texto da página do GitHub):

   [GestorFiscal.html (Raw)](https://raw.githubusercontent.com/Luiz-465Gabriel/GESTORFISCAL/cursor/gestao-fiscal-mvp-3e1a/GestorFiscal.html)

   No Chrome: clique com o botão direito no link → **Salvar link como…** → mantenha o nome `GestorFiscal.html`.
3. Dê dois cliques em `GestorFiscal.html`.
4. **Confira:** o fundo é cinza claro, o cartão de login é branco (sem faixa dourada, sem azul-escuro) e aparece a linha *visual minimalista*. Se ainda for Times, creme/dourado ou azul-escuro, você abriu o arquivo velho.
5. Entre com `admin@gestorfiscal.local` / `Demo@123`.

Não copie o código da página do GitHub. Use **Raw → Salvar como**.

## No painel que você já tem

Copie `GestorFiscal.html` para a pasta do seu sistema e use:

```html
<iframe src="GestorFiscal.html" style="width:100%;height:100%;border:0"></iframe>
```
