@echo off
setlocal
title Lorekeep
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24.2 or newer to open Lorekeep.
  pause
  exit /b 1
)
node.exe --disable-warning=ExperimentalWarning launch.mjs
if errorlevel 1 pause

