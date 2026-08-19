#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v docker >/dev/null 2>&1; then
  echo "Instale o Docker Desktop: https://www.docker.com/products/docker-desktop/"
  echo "Não é preciso instalar Node, PostgreSQL, Redis nem extensões."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Abra o Docker Desktop, espere ficar em execução e rode este script de novo."
  exit 1
fi

echo "Subindo o GestorFiscal (a primeira vez pode levar vários minutos)..."
docker compose up --build -d

echo "Esperando http://localhost:3000 ..."
for _ in $(seq 1 90); do
  if curl -sf -o /dev/null http://localhost:3000/login; then
    echo
    echo "Pronto: http://localhost:3000"
    echo "Usuário: admin@gestorfiscal.local"
    echo "Senha:   Demo@123"
    echo "Recibos: pasta caixa-entrada/"
    exit 0
  fi
  sleep 4
done

echo "O container subiu, mas o site ainda não respondeu. Veja: docker compose logs app"
exit 1
