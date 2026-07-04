# Gera icons/icon16.png, icon48.png e icon128.png a partir da logo vetorial
# do usuário (icons/logo.svg): rasteriza uma vez em 512px com Chrome headless
# (fundo transparente) e redimensiona com System.Drawing.

Add-Type -AssemblyName System.Drawing

$root = Split-Path $PSScriptRoot -Parent
$logo = Join-Path $root "icons\logo.svg"
if (-not (Test-Path $logo)) { throw "icons/logo.svg não encontrado" }

$chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw "Chrome não encontrado" }

# SVG inline no HTML (sem subresource: nada para o headless esperar carregar)
$svg = Get-Content $logo -Raw
$tmp = Join-Path $env:TEMP "cf-icon"
New-Item -ItemType Directory -Force $tmp | Out-Null
$html = Join-Path $tmp "icon.html"
("<!doctype html><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block;width:100vw;height:100vh}</style>" + $svg) |
    Out-File $html -Encoding utf8

$big = Join-Path $tmp "icon512.png"
& $chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars `
    --default-background-color=00000000 `
    --virtual-time-budget=2000 `
    --window-size=512,512 `
    --screenshot=$big `
    "file:///$($html -replace '\\','/')" | Out-Null
if (-not (Test-Path $big) -or (Get-Item $big).Length -lt 2000) { throw "rasterização 512px falhou" }

$src = [System.Drawing.Image]::FromFile($big)
foreach ($size in 16, 48, 128) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.DrawImage($src, 0, 0, $size, $size)
    $g.Dispose()
    $bmp.Save((Join-Path $root "icons\icon$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "icon$size.png OK"
}
$src.Dispose()
