@echo off
setlocal
title Spectre Sales Studio
cd /d "%~dp0"
set "NODE_OPTIONS="
set "NODE_PATH="
"%~dp0node.exe" src\server.ts --open
if errorlevel 1 (
  echo O Spectre nao conseguiu abrir. Confira o guia de instalacao local.
  pause
)
