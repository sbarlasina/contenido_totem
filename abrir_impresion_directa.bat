
@echo off
setlocal
title Sidesys - Terminal de Impresion Directa

set "HTML_PATH=%~dp0index.html"
set "PROFILE_DIR=%TEMP%\sidesys_kiosk_printer_data"

:: Asegurar que exista la carpeta temporal para la sesión independiente
if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%"

:: Iniciar micro-servidor local de guardado de asesores en segundo plano (oculto)
if exist "%~dp0imprimir\servidor_local.ps1" (
    start /b "" powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File "%~dp0imprimir\servidor_local.ps1"
)

:: 1. Buscar Google Chrome (64 o 32 bits)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    echo Iniciando con Google Chrome...
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --user-data-dir="%PROFILE_DIR%" --kiosk-printing --start-fullscreen --no-first-run --disable-features=Translate --allow-file-access-from-files --app="file:///%HTML_PATH:\=/%"
    exit /b
)

if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    echo Iniciando con Google Chrome (x86)...
    start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --user-data-dir="%PROFILE_DIR%" --kiosk-printing --start-fullscreen --no-first-run --disable-features=Translate --allow-file-access-from-files --app="file:///%HTML_PATH:\=/%"
    exit /b
)

:: 2. Buscar Microsoft Edge
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    echo Iniciando con Microsoft Edge...
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%PROFILE_DIR%" --kiosk-printing --start-fullscreen --no-first-run --disable-features=Translate --allow-file-access-from-files --app="file:///%HTML_PATH:\=/%"
    exit /b
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    echo Iniciando con Microsoft Edge (x64)...
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%PROFILE_DIR%" --kiosk-printing --start-fullscreen --no-first-run --disable-features=Translate --allow-file-access-from-files --app="file:///%HTML_PATH:\=/%"
    exit /b
)

:: 3. Si no encuentra ninguno, abrir navegador predeterminado
echo Abriendo navegador estandar...
start "" "%HTML_PATH%"
