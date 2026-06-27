@echo off
title Reporte de Evaluacion ITCM - Servidor Portatil
cd /d "%~dp0"

echo ============================================
echo   Reporte de Evaluacion ITCM
echo   Servidor Portatil
echo ============================================
echo.
echo Iniciando servidor...

powershell -ExecutionPolicy Bypass -NoProfile -File "%~dp0servidor.ps1"

if %errorlevel% neq 0 (
    echo.
    echo Ocurrio un error al iniciar el servidor.
    pause
)
