@echo off
chcp 65001 >nul
title GestorFiscal
cd /d "%~dp0"

echo.
echo  ========================================
echo   GestorFiscal - inicializacao
echo  ========================================
echo.

where docker >nul 2>&1
if errorlevel 1 (
  echo  Nao encontrei o Docker neste computador.
  echo.
  echo  Instale apenas o Docker Desktop, depois reinicie o PC:
  echo  https://www.docker.com/products/docker-desktop/
  echo.
  echo  Nao e preciso instalar Node, PostgreSQL, Redis nem extensoes.
  echo.
  pause
  exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
  echo  O Docker Desktop esta instalado, mas ainda nao esta em execucao.
  echo  Abra o Docker Desktop, espere o status "Running" e execute este arquivo de novo.
  echo.
  pause
  exit /b 1
)

echo  Subindo o sistema. Na primeira vez isso pode levar varios minutos.
echo.

docker compose up --build -d
if errorlevel 1 (
  echo.
  echo  Falhou o comando "docker compose". Tentando "docker-compose"...
  docker-compose up --build -d
  if errorlevel 1 (
    echo.
    echo  Nao foi possivel iniciar. Confirme que o Docker Desktop esta aberto.
    pause
    exit /b 1
  )
)

echo.
echo  Esperando o site responder em http://localhost:3000 ...
set /a tentativas=0
:waitloop
set /a tentativas+=1
if %tentativas% GTR 90 goto timeout
timeout /t 4 /nobreak >nul
curl -s -o nul http://localhost:3000/login
if errorlevel 1 goto waitloop

echo.
echo  Pronto.
echo.
echo  Abra o navegador em:  http://localhost:3000
echo  Usuario:  admin@gestorfiscal.local
echo  Senha:    Demo@123
echo.
echo  Recibos: arraste PDFs para a pasta "caixa-entrada".
echo  Para parar: execute parar.bat
echo.
pause
exit /b 0

:timeout
echo.
echo  O Docker subiu, mas o site ainda nao respondeu.
echo  Espere mais um pouco e tente http://localhost:3000
echo  Para ver o que aconteceu:  docker compose logs app
echo.
pause
exit /b 1
