# Backup e restauração

O estado do sistema está no PostgreSQL e na pasta de arquivos (`STORAGE_ROOT`, padrão `./data/storage`). Recibos na inbox são copiados para o storage ao processar.

## Backup

```bash
# banco
pg_dump -Fc -d "$DATABASE_URL" -f backup-$(date +%F).dump

# ou, com Docker Compose
docker compose exec postgres pg_dump -U gestorfiscal -Fc gestorfiscal > backup.dump

# arquivos
tar -czf storage-$(date +%F).tar.gz data/storage
```

Guarde o dump e o tarball no mesmo ciclo. Sem os arquivos, os registros de documento perdem o binário original.

## Restauração

```bash
pg_restore --clean --if-exists -d "$DATABASE_URL" backup.dump
tar -xzf storage-YYYY-MM-DD.tar.gz
npx prisma migrate deploy
```

Com Compose:

```bash
docker compose exec -T postgres pg_restore --clean --if-exists -U gestorfiscal -d gestorfiscal < backup.dump
```

## Retenção

O campo `retentionDays` do escritório define a política. O MVP não apaga arquivos sozinho pela interface. Uma rotina futura pode marcar `deletedAt` em documentos mais antigos que a política, mantendo a auditoria.

## Segredos

Não inclua `.env` no backup versionado. `AUTH_SECRET` e a senha do PostgreSQL devem ser rotacionáveis; sessões JWT antigas deixam de valer se o segredo mudar.
