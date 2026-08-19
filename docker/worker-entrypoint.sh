#!/bin/sh
set -e

echo "GestorFiscal worker: aguardando dados iniciais..."
i=0
while [ "$i" -lt 90 ]; do
  if node docker/check-seed.cjs; then
    break
  fi
  i=$((i + 1))
  sleep 2
done

echo "GestorFiscal worker: monitorando a pasta de recibos..."
exec npx tsx src/workers/index.ts
