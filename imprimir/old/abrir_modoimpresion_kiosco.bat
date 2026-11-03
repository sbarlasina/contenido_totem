@echo off
title Sidesys - Presentacion Corporativa

set "HTML_PATH=%~dp0index.html"
set "URL=file:///%HTML_PATH:\=/%"

:: Buscar Google Chrome
set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"

if not exist "%BROWSER%" (
    set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
)

:: Si no hay Chrome, buscar Microsoft Edge
if not exist "%BROWSER%" (
    set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
)

if not exist "%BROWSER%" (
    set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
)

:: Ejecutar navegador
if exist "%BROWSER%" (
    start "" "%BROWSER%" --kiosk --kiosk-printing "%URL%"
    exit /b
)

:: Fallback al navegador predeterminado
start "" "%HTML_PATH%"
