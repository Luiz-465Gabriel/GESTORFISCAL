# Como executar o GestorFiscal (sem instalar Node, banco nem extensões)

Você **não precisa** de extensões do Cursor/VS Code, nem de Node.js, PostgreSQL ou Redis neste computador.

A forma mais simples é instalar **apenas o Docker Desktop**. Ele já traz o motor que sobe o site, o banco e a fila juntos.

## 1. Instalar o Docker Desktop

1. Baixe em [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/).
2. Instale (no Windows, marque a opção de usar o WSL 2 se o instalador pedir).
3. **Reinicie o computador** se o instalador pedir.
4. Abra o **Docker Desktop** e espere o status ficar **Running** (ícone da baleia estável na bandeja).

Sem o Docker aberto, o sistema não sobe.

## 2. Usar a pasta certa do projeto

O repositório na branch `main` ainda pode estar vazio. Use a branch do sistema:

```bat
git clone -b cursor/gestao-fiscal-mvp-3e1a https://github.com/Luiz-465Gabriel/GESTORFISCAL.git
cd GESTORFISCAL
```

Se não tiver Git, no GitHub abra o pull request, clique em **Code → Download ZIP** da branch `cursor/gestao-fiscal-mvp-3e1a` e extraia a pasta.

## 3. Windows: um clique

1. Com o Docker Desktop **aberto**, dê dois cliques em `iniciar.bat`.
2. Na primeira vez aguarde alguns minutos (ele baixa imagens e monta o sistema).
3. Quando aparecer “Pronto”, abra o navegador em [http://localhost:3000](http://localhost:3000).

| Campo | Valor |
| --- | --- |
| Usuário | `admin@gestorfiscal.local` |
| Senha | `Demo@123` |

Para encerrar: `parar.bat`.

## 4. macOS ou Linux

```bash
chmod +x iniciar.sh
./iniciar.sh
```

## 5. Colocar recibos

Arraste PDFs para a pasta `caixa-entrada` que fica junto do projeto. O processamento é automático.

## O que **não** é necessário

- Extensões do Cursor, VS Code ou Chrome
- Instalar Node.js / npm
- Instalar PostgreSQL ou Redis
- Rodar `npm install` ou `npx prisma`

Esses comandos só servem para quem desenvolve o código. No computador do escritório, use o Docker.

## Se algo falhar

| Sintoma | O que fazer |
| --- | --- |
| `npm` não é reconhecido | Normal. Use `iniciar.bat`, não o `npm`. |
| `docker` não é reconhecido | Instale e abra o Docker Desktop. |
| Porta 3000 ocupada | Feche outro sistema nessa porta, ou altere `"3000:3000"` no `docker-compose.yml`. |
| Site não abre | Espere a primeira montagem; depois rode `docker compose logs app`. |
| Login recusado | Use exatamente `admin@gestorfiscal.local` e `Demo@123`. |

Comandos úteis depois que o Docker estiver rodando:

```bat
docker compose logs app
docker compose logs worker
docker compose ps
```
