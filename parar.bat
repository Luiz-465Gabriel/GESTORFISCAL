@echo off
chcp 65001 >nul
cd /d "%~dp0"
docker compose down 2>nul
docker-compose down 2>nul
echo GestorFiscal parado.
pause
