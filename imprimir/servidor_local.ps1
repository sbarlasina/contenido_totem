param(
  [int]$Port = 8765
)

$ScriptDir = $PSScriptRoot
if (-not $ScriptDir -or -not (Test-Path $ScriptDir)) {
  $ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
}
if (-not $ScriptDir -or -not (Test-Path $ScriptDir)) {
  $ScriptDir = (Get-Location).Path
}

$jsonPath = Join-Path $ScriptDir "asesores.json"
$jsPath   = Join-Path $ScriptDir "asesores.js"
$url = "http://127.0.0.1:$Port/"

# Si ya está corriendo, salir limpiamente
try {
  $ping = Invoke-WebRequest -Uri "$($url)ping" -TimeoutSec 1 -UseBasicParsing -ErrorAction Stop
  if ($ping.StatusCode -eq 200) {
    exit 0
  }
} catch { }

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)

try {
  $listener.Start()
} catch {
  exit 1
}

while ($listener.IsListening) {
  try {
    $context = $listener.GetContext()
    $req = $context.Request
    $res = $context.Response

    # CORS Headers
    $res.AddHeader("Access-Control-Allow-Origin", "*")
    $res.AddHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    $res.AddHeader("Access-Control-Allow-Headers", "Content-Type, Accept")

    if ($req.HttpMethod -eq "OPTIONS") {
      $res.StatusCode = 200
      $res.Close()
      continue
    }

    if ($req.HttpMethod -eq "GET" -and $req.Url.AbsolutePath -eq "/ping") {
      $buf = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true,"status":"online"}')
      $res.ContentType = "application/json; charset=utf-8"
      $res.OutputStream.Write($buf, 0, $buf.Length)
      $res.Close()
      continue
    }

    if ($req.HttpMethod -eq "GET" -and ($req.Url.AbsolutePath -eq "/obtener-asesores" -or $req.Url.AbsolutePath -eq "/asesores.json")) {
      if (Test-Path $jsonPath) {
        $content = [System.IO.File]::ReadAllText($jsonPath, [System.Text.Encoding]::UTF8)
        $buf = [System.Text.Encoding]::UTF8.GetBytes($content)
        $res.ContentType = "application/json; charset=utf-8"
        $res.OutputStream.Write($buf, 0, $buf.Length)
      } else {
        $res.StatusCode = 404
      }
      $res.Close()
      continue
    }

    if ($req.HttpMethod -eq "POST" -and ($req.Url.AbsolutePath -eq "/guardar-asesores" -or $req.Url.AbsolutePath -eq "/api/asesores")) {
      $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
      $body = $reader.ReadToEnd()
      $reader.Close()

      try {
        $null = $body | ConvertFrom-Json
        [System.IO.File]::WriteAllText($jsonPath, $body, [System.Text.Encoding]::UTF8)
        
        $jsContent = "(typeof window !== 'undefined' ? window : globalThis).ASESORES_DATA = " + $body + ";" + [Environment]::NewLine
        [System.IO.File]::WriteAllText($jsPath, $jsContent, [System.Text.Encoding]::UTF8)

        $resMsg = '{"ok":true,"message":"Asesores guardados exitosamente"}'
        $buf = [System.Text.Encoding]::UTF8.GetBytes($resMsg)
        $res.ContentType = "application/json; charset=utf-8"
        $res.OutputStream.Write($buf, 0, $buf.Length)
      } catch {
        $res.StatusCode = 400
        $errBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"JSON invalido"}')
        $res.OutputStream.Write($errBytes, 0, $errBytes.Length)
      }
      $res.Close()
      continue
    }

    $res.StatusCode = 404
    $res.Close()
  } catch {
    # Continuar en caso de desconexión abrupta del cliente
  }
}
