@echo off
setlocal
echo Creando acceso directo en el Escritorio...

set "TARGET=%~dp0abrir_impresion_directa.bat"
set "SHORTCUT=%USERPROFILE%\Desktop\Sidesys - Terminal Kiosco.lnk"

powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT%'); $s.TargetPath = '%TARGET%'; $s.WorkingDirectory = '%~dp0'; $s.Description = 'Sidesys Terminal de Impresion Directa'; $s.Save()"

echo Acceso directo creado en: "%SHORTCUT%"
pause

