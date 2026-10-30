# Lee las carpetas videos\Horizontal y videos\Vertical, valida los nombres
# (###vh.ext / ###vv.ext) para videos e imágenes, y detecta automáticamente
# todos los equipos en hardware\ que tengan sus 3 archivos requeridos:
# 1) <equipo>.txt
# 2) <equipo>.(png|jpg|jpeg|webp|gif|svg)
# 3) <equipo>_tarjeta.(jpg|jpeg|png|webp|gif|svg)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$exts = '(mp4|webm|ogg|mov|jpg|jpeg|png|webp|gif|svg)'
$imgExts = @('.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg')

function Get-Names($folder, $suffix) {
  $dir = Join-Path $root "videos\$folder"
  if (-not (Test-Path $dir)) { return @() }
  Get-ChildItem $dir -File |
  Where-Object { $_.Name -match "^\d{3}$suffix\.$exts$" } |
  Sort-Object Name |
  ForEach-Object { "'" + $_.Name + "'" }
}

$h = (Get-Names 'Horizontal' 'vh') -join ', '
$v = (Get-Names 'Vertical' 'vv') -join ', '

# Detectar automáticamente equipos completos en carpeta hardware
$hwDir = Join-Path $root "hardware"
$hwItemsJson = @()
$specsEntries = @()

if (Test-Path $hwDir) {
  $allFiles = Get-ChildItem $hwDir -File
  $txtFiles = $allFiles | Where-Object { $_.Extension -ieq '.txt' } | Sort-Object Name

  foreach ($txt in $txtFiles) {
    $base = $txt.BaseName

    # Buscar archivo de imagen del equipo (<base>.png priorizado, o .jpg / .webp / etc.)
    $deviceCandidates = @($allFiles | Where-Object {
        ($_.BaseName -ieq $base) -and ($imgExts -contains $_.Extension.ToLower())
      })
    $deviceFile = $deviceCandidates | Where-Object { $_.Extension -ieq '.png' } | Select-Object -First 1
    if (-not $deviceFile) {
      $deviceFile = $deviceCandidates | Select-Object -First 1
    }

    # Buscar archivo de tarjeta (<base>_tarjeta.jpg / .png, o <base>.jpg si el equipo ya tiene .png)
    $cardFile = $allFiles | Where-Object {
      (($_.BaseName -ieq ($base + '_tarjeta')) -or ($_.BaseName -ieq ($base + '_tajeta'))) -and ($imgExts -contains $_.Extension.ToLower())
    } | Select-Object -First 1

    if ((-not $cardFile) -and $deviceFile -and ($deviceCandidates.Count -ge 2)) {
      $cardFile = $deviceCandidates | Where-Object { $_.FullName -ne $deviceFile.FullName } | Select-Object -First 1
    }

    # Solo incluir si existen los 3 archivos requeridos
    if ($deviceFile -and $cardFile) {
      $lines = Get-Content $txt.FullName -Encoding UTF8 |
      ForEach-Object { $_.Trim() } |
      Where-Object { $_ -match '^-\s*(.+)$' } |
      ForEach-Object {
        $item = ($_ -replace '^-\s*', '').Trim()
        "'" + ($item -replace "'", "\'") + "'"
      }
      $joinedLines = $lines -join ', '
      $modelId = $base.ToUpper()
      $specsEntries += "'$modelId': [$joinedLines]"
      $hwItemsJson += "{ id: '$modelId', name: '$base', txt: 'hardware/$($txt.Name)', img: 'hardware/$($deviceFile.Name)', card: 'hardware/$($cardFile.Name)', specs: [$joinedLines] }"
    }
  }
}

$specsJson = $specsEntries -join ', '
$hwArrayJson = $hwItemsJson -join ",`r`n  "

$content = @"
window.TOTEM_VIDEOS = { horizontal: [$h], vertical: [$v] };
window.TOTEM_SPECS = { $specsJson };
window.TOTEM_HARDWARE = [
  $hwArrayJson
];
"@

Set-Content -Path (Join-Path $root 'videos\manifest.js') -Value $content -Encoding UTF8
Write-Host $content
