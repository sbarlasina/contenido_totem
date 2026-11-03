@echo off
setlocal
echo Creando acceso directo en el directorio actual...

set "TARGET=%~dp0abrir_impresion_directa.bat"
set "SHORTCUT=%~dp0Sidesys - Terminal Kiosco.lnk"

powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT%'); $s.TargetPath = '%TARGET%'; $s.WorkingDirectory = '%~dp0'; $s.Description = 'Sidesys Terminal de Impresion Directa'; $s.Save()"

echo.
echo Acceso directo creado en:
echo "%SHORTCUT%"
pause