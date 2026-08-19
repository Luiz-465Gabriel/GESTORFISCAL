# Arquitetura

## Estrutura do projeto

```
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── prisma/schema.prisma          # modelo e migrações
├── prisma/seed.ts                # dados fictícios
├── docs/                         # arquitetura, backup, limitações
├── data/inbox                    # pasta monitorada
├── data/storage                  # originais preservados
├── src/app/(app)                 # telas autenticadas
├── src/app/login                 # autenticação
├── src/app/api                   # exportação e download protegido
├── src/lib/cnpj.ts               # validação
├── src/lib/due-date.ts           # prazos a partir de regras
├── src/lib/deliveries            # geração de competências
├── src/lib/extractors            # extratores plugáveis
├── src/lib/documents             # ingestão, hash, segurança
├── src/lib/storage               # adapter local (porta S3)
├── src/workers                   # fila + watcher
└── tests/                        # testes do MVP
```

## Premissas adotadas

1. O produto atende um escritório de contabilidade brasileiro, com empresas clientes, obrigações acessórias e guias de arrecadação.
2. **Nenhuma regra fiscal legal é embutida no código.** Vencimentos, feriados, regimes aplicáveis e empresas obrigadas são cadastro administrativo.
3. O MVP é single-tenant na prática (um escritório na instalação) e multi-tenant no modelo (`officeId` em todas as entidades).
4. Associação automática de recibo exige conteúdo extraído, CNPJ, competência, obrigação e confiança mínima configurável. O nome do arquivo nunca conclui uma entrega.
5. Identificar um DARF registra a existência da guia, nunca o pagamento.
6. Documentos fiscais não saem do ambiente (OCR local). Armazenamento em disco, com porta para S3.
7. Exclusão é lógica. Auditoria cobre criação, alteração, classificação e mudanças de status.
8. Interface e valores em pt-BR / BRL; instantes em UTC; calendário no fuso do escritório.

## Visão geral

```
                 ┌──────────────┐
 Navegador ─────►│  Next.js 15  │◄── Auth.js (credenciais + JWT)
                 │  App Router  │
                 └──────┬───────┘
                        │ Prisma
                 ┌──────▼───────┐     ┌─────────┐
                 │  PostgreSQL  │     │  Redis  │
                 └──────────────┘     └────▲────┘
                                           │ BullMQ
 Pasta inbox ──► Worker (chokidar) ────────┘
                       │
                       ▼
              Storage local (data/storage)
              Extratores por modelo de recibo
```

## Componentes

| Componente | Tecnologia | Função |
| --- | --- | --- |
| Web | Next.js + TypeScript + Tailwind | Telas, Server Actions, APIs autenticadas |
| Auth | Auth.js v5 | Login, sessão, papéis |
| Persistência | PostgreSQL + Prisma | Modelo relacional, migrações |
| Fila | BullMQ + Redis | Processamento assíncrono de documentos |
| Worker | `tsx src/workers/index.ts` | Monitora pasta, consome fila, avalia alertas |
| Extração | `unpdf` + Tesseract.js | Texto digital e OCR de imagens, sem API externa |
| Storage | Adapter local | Chave estável; troca futura para S3 |

## Fluxo do recibo

1. Upload manual ou evento na pasta monitorada (espera estabilidade da cópia).
2. Validação de extensão, tamanho e magic bytes.
3. SHA-256; se já existir no escritório, a operação é idempotente.
4. Arquivo original gravado no storage.
5. Extração de texto; OCR apenas em imagem.
6. Cadeia de extratores (DCTFWeb demo, acessórias, DARF, genérico).
7. Se confiança ≥ mínimo **e** empresa + obrigação + competência + entrega únicos, status vai para Transmitida ou Transmitida em atraso.
8. Caso contrário, **Pendências de classificação**.
9. Alertas internos (e-mail/WhatsApp ficam como porta, sem integração).

## Autorização

| Perfil | Alcance |
| --- | --- |
| Administrador / Gestor | Cadastros, regras, geração, usuários, configuração, auditoria |
| Analista | Entregas, upload, classificação, DARFs |
| Consulta | Somente leitura das telas permitidas pela sessão autenticada |

## Por que BullMQ e não só cron no Next.js

O monitoramento de pasta e o OCR precisam de processo de longa duração, retries e concorrência limitada. BullMQ é a fila usual em Node. A alternativa in-process quebraria se o servidor web reiniciasse no meio de um PDF.

## Riscos técnicos

| Risco | Mitigação no MVP |
| --- | --- |
| PDF digitalizado sem camada de texto | Vai para conferência humana; OCR cobre PNG/JPEG |
| Layouts reais da Receita variam | Extratores plugáveis; modelos oficiais não são copiados |
| Unique do PostgreSQL com NULL | Competência usa `month=0` / `quarter=0` em vez de null |
| Relógio e fuso | `DATE` para vencimento; UTC para instantes |
| Fila sem Redis | Compose e README exigem Redis |
| Associação falsa | Limiar de confiança + revisão obrigatória se faltar qualquer chave |
