@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Spectre Sales Studio
set "NODE_OPTIONS="
set "NODE_PATH="
set "SPECTRE_APPROVED="
set "SPECTRE_CHECK="
set "sys=%SystemRoot%\System32"
echo.
echo   Spectre Sales Studio
echo   Mantenha esta janela aberta enquanto usa o estudio.
echo.
if /I not "%PROCESSOR_ARCHITECTURE%"=="AMD64" goto requirements
if not defined LOCALAPPDATA goto requirements
if not "%LOCALAPPDATA:~1,2%"==":\" goto requirements
if not exist "%sys%\WindowsPowerShell\v1.0\powershell.exe" goto requirements
if not exist "%~dp0packaging\first-run.mjs" goto missing
if not exist "%~dp0src\server.ts" goto missing
if not exist "%~dp0pnpm-lock.yaml" goto missing
set "SPECTRE_CACHE=%LOCALAPPDATA%\Spectre\codigo"
set "bin=%SPECTRE_CACHE%\node-24.24.0"
set "SPECTRE_CHECK=%bin%\node.exe"
if exist "%SPECTRE_CHECK%" goto verify
if not exist "%sys%\curl.exe" goto requirements
if not exist "%sys%\tar.exe" goto requirements
echo   Na primeira abertura, vamos baixar o Node.js 24.24.0 de nodejs.org,
echo   o pnpm 11.25.0 e os componentes do Spectre de registry.npmjs.org.
echo   A preparacao e local, sem administrador. Pode levar alguns minutos.
echo   Nenhum projeto ou chave de IA e necessario.
echo.
"%sys%\choice.exe" /C SN /N /M "  Permitir os downloads agora? [S/N] "
if not "%errorlevel%"=="1" exit /b 0
set "SPECTRE_APPROVED=1"
if not exist "%bin%\" mkdir "%bin%"
if not exist "%bin%\" goto access
set "SPECTRE_CHECK=%bin%\node-%random%-%random%.part"
if exist "%SPECTRE_CHECK%" goto access
echo   Baixando o Node.js para esta conta do Windows...
"%sys%\curl.exe" -q --fail --show-error --progress-bar --proto "=https" --connect-timeout 20 --max-time 600 --output "%SPECTRE_CHECK%" "https://nodejs.org/dist/v24.24.0/win-x64/node.exe"
if errorlevel 1 goto network
:verify
echo   Conferindo o Node.js...
"%sys%\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; if ((Get-FileHash -LiteralPath $env:SPECTRE_CHECK -Algorithm SHA256).Hash -ne '48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e') {exit 1}"
if errorlevel 1 goto integrity
if not defined SPECTRE_APPROVED goto launch
if exist "%bin%\node.exe" goto access
ren "%SPECTRE_CHECK%" "node.exe"
if errorlevel 1 goto access
:launch
"%bin%\node.exe" --no-global-search-paths "%~dp0packaging\first-run.mjs"
if errorlevel 1 goto help
exit /b 0

:requirements
echo   Use o Windows x64 com os recursos padrao da Microsoft.
goto help
:missing
echo   Use Extrair Tudo no ZIP e abra o atalho na pasta extraida.
goto help
:access
echo   Confira a permissao de gravacao, o espaco livre e se outra copia esta abrindo.
goto help
:network
echo   Nao foi possivel baixar o Node.js. Confira sua conexao e tente outra vez.
goto help
:integrity
echo   Nao foi possivel confirmar o Node.js. A abertura foi interrompida.
:help
echo   Confira docs\windows.md. Mantenha as protecoes do Windows ativas.
pause
exit /b 1
