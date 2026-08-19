# GestorFiscal

Sistema web de gestão fiscal para escritórios de contabilidade no Brasil.

**Para usar no computador do escritório, não instale Node, banco, Redis nem extensões.**  
Instale só o Docker Desktop e execute `iniciar.bat` (Windows) ou `./iniciar.sh` (Mac/Linux).

Guia completo: [docs/INSTALACAO.md](docs/INSTALACAO.md)

## Acesso de demonstração

Depois que o sistema subir, abra http://localhost:3000

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Administrador | admin@gestorfiscal.local | Demo@123 |
| Gestor | gestor@gestorfiscal.local | Demo@123 |
| Analista | analista@gestorfiscal.local | Demo@123 |
| Consulta | consulta@gestorfiscal.local | Demo@123 |

Arraste PDFs de recibo para a pasta `caixa-entrada`.

## Documentação técnica

- [Instalação](docs/INSTALACAO.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Modelo de dados](docs/MODELO-DE-DADOS.md)
- [Backup e restauração](docs/BACKUP.md)
- [Limitações](docs/LIMITACOES.md)
- [Próxima versão](docs/PROXIMA-VERSAO.md)

## Desenvolvimento (opcional)

Somente quem for alterar o código precisa de Node.js 22, PostgreSQL 16 e Redis 7.

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Em outro terminal: `npm run worker`. Testes: `npm test`.
