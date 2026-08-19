#!/bin/sh
set -e

echo "GestorFiscal: aplicando migrações do banco..."
npx prisma migrate deploy

echo "GestorFiscal: conferindo dados de demonstração..."
if ! node docker/check-seed.cjs; then
  echo "GestorFiscal: carregando empresas e recibos fictícios (primeira execução)..."
  npx tsx prisma/seed.ts
fi

echo "GestorFiscal: iniciando o site em http://localhost:3000"
exec node server.js
