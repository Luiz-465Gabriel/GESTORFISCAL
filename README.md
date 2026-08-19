# GestorFiscal

Sistema web de gestão fiscal para escritórios de contabilidade no Brasil. Controla obrigações acessórias, prazos, recibos de entrega e DARFs das empresas atendidas.

> Prazos, feriados e aplicabilidade são **configuração administrativa**. O sistema não embute calendário legal.

## Premissas

- Um escritório por instalação no MVP, com `officeId` em todas as entidades para futura operação multiempresa.
- Datas instantâneas em UTC; datas de calendário (vencimento, competência, feriado) como `DATE`; exibição no fuso do escritório (`America/Sao_Paulo` por padrão).
- Valores monetários em `DECIMAL`; moeda BRL; interface em pt-BR.
- Exclusão lógica; auditoria de operações relevantes.
- Recibo só conclui obrigação com conteúdo extraído + CNPJ + competência + identificadores e confiança mínima.
- DARF identificado **não** é pagamento. Não há integração bancária.

Documentos:

- [Arquitetura](docs/ARQUITETURA.md)
- [Modelo de dados](docs/MODELO-DE-DADOS.md)
- [Backup e restauração](docs/BACKUP.md)
- [Limitações](docs/LIMITACOES.md)
- [Próxima versão](docs/PROXIMA-VERSAO.md)

## Requisitos

- Node.js 22+
- PostgreSQL 16
- Redis 7 (fila e worker)
- Docker Compose (opcional, recomendado)

## Instalação local

```bash
cp .env.example .env
# Ajuste AUTH_SECRET (openssl rand -base64 32)

npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Em outro terminal:

```bash
npm run worker
```

Acesse http://localhost:3000

### Usuários de demonstração

Senha de todos: `Demo@123`

| Perfil | E-mail |
| --- | --- |
| Administrador | admin@gestorfiscal.local |
| Gestor | gestor@gestorfiscal.local |
| Analista | analista@gestorfiscal.local |
| Consulta | consulta@gestorfiscal.local |

Os dados são fictícios.

## Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

A aplicação fica em http://localhost:3000. Após o primeiro start:

```bash
docker compose exec app npx prisma db seed
```

## Pasta monitorada

Coloque PDFs em `data/inbox` (ou no caminho configurado em **Configurações**). O worker espera a cópia terminar, calcula SHA-256, valida, extrai texto e associa ou envia para **Pendências de classificação**. O original é preservado no armazenamento e movido para `data/processed`.

Há exemplos em `data/inbox/exemplos` após o seed.

## Testes

```bash
npm test
```

## Scripts

| Comando | Função |
| --- | --- |
| `npm run dev` | Aplicação Next.js |
| `npm run worker` | Fila + monitoramento da pasta |
| `npm run db:seed` | Dados fictícios |
| `npm run build` | Build de produção |

## Segurança (MVP)

- Senhas com bcrypt
- Sessão JWT do Auth.js (8 horas)
- Upload com extensão, tamanho e magic bytes
- Documentos só com usuário autenticado do mesmo escritório
- Logs de auditoria sem hash de senha
- OCR local (Tesseract); nenhum documento é enviado a API externa
