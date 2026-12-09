# ============================================================
#  KATZ - cai trong 1 lan bam (Windows)
#  Cach 1: chuot phai file nay -> "Run with PowerShell"
#  Cach 2: mo PowerShell roi dan:
#     irm https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.ps1 | iex
#  Go cai dat: them -Uninstall
# ============================================================
param(
  [string]$Dir = "",
  [switch]$Uninstall,
  [switch]$Plugin,
  [switch]$Headless,
  [switch]$Yes
)

$ErrorActionPreference = 'Stop'
$repoZip = 'https://codeload.github.com/Love-or-tire/Katz/zip/refs/heads/main'
$repoGit = 'https://github.com/Love-or-tire/Katz.git'
$nodeUrl = 'https://nodejs.org/en/download'

function Ok($text) { Write-Host "  [OK] $text" -ForegroundColor Green }
function Warn($text) { Write-Host "  [!] $text" -ForegroundColor Yellow }
function Fail($text) { Write-Host "  [X] $text" -ForegroundColor Red }

Write-Host ''
Write-Host '=========================================='
Write-Host '  KATZ - bo luat + 19 tool cho moi AI'
Write-Host '=========================================='

# ---------- 1. Node.js ----------
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Fail 'May chua co Node.js (bat buoc de chay Katz).'
  Write-Host ''
  Write-Host '  Lam dung 1 viec: mo link sau, tai ban LTS, bam Next lien tuc:'
  Write-Host "    $nodeUrl"
  Write-Host ''
  Write-Host '  Cai xong thi dong cua so nay va chay lai file nay.'
  exit 1
}
$node = $nodeCmd.Source
$nodeVersion = (& $node -v) -replace '^v', ''
$major = [int]($nodeVersion.Split('.')[0])
if ($major -lt 18) { Warn "Node.js $nodeVersion hoi cu (can >= 18). Van thu tiep..." } else { Ok "Node.js $nodeVersion" }

# ---------- 2. Lay ma nguon ----------
if ([string]::IsNullOrWhiteSpace($Dir)) { $Dir = Join-Path $env:USERPROFILE 'Katz' }
$root = ''

# Dang chay truc tiep trong thu muc repo?
$scriptDir = ''
try { $scriptDir = $PSScriptRoot } catch { $scriptDir = '' }
if ($scriptDir -and (Test-Path (Join-Path $scriptDir 'bin\katz.js'))) {
  $root = $scriptDir
  Ok "Dung ban tai cho: $root"
}

if (-not $root) {
  $git = Get-Command git -ErrorAction SilentlyContinue
  if ($git) {
    if (Test-Path (Join-Path $Dir '.git')) {
      Write-Host "  Cap nhat ma nguon trong $Dir ..."
      & $git.Source -C $Dir pull --ff-only *> $null
    } else {
      Write-Host "  Tai ma nguon (git) ve $Dir ..."
      & $git.Source clone --depth 1 $repoGit $Dir *> $null
    }
    if (Test-Path (Join-Path $Dir 'bin\katz.js')) { $root = $Dir }
  }
  if (-not $root) {
    Write-Host '  Khong co git -> tai file zip...'
    $zip = Join-Path $env:TEMP ("katz-" + [guid]::NewGuid().ToString('N') + '.zip')
    Invoke-WebRequest -Uri $repoZip -OutFile $zip -UseBasicParsing
    $tmp = Join-Path $env:TEMP ("katz-" + [guid]::NewGuid().ToString('N'))
    Expand-Archive -Path $zip -DestinationPath $tmp -Force
    $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
    if (Test-Path $Dir) { Remove-Item $Dir -Recurse -Force }
    Move-Item $inner.FullName $Dir
    Remove-Item $zip -Force -ErrorAction SilentlyContinue
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
    $root = $Dir
  }
}
if (-not (Test-Path (Join-Path $root 'bin\katz.js'))) { Fail "Khong thay ma nguon trong $root"; exit 1 }
Ok "Ma nguon: $root"

# ---------- 2b. Mo bang tich chon (GUI) ----------
$headless = $Yes -or ($env:KATZ_HEADLESS -eq '1')
$setup = Join-Path $root 'installer\Katz-Setup.ps1'
if ((-not $headless) -and (Test-Path $setup)) {
  Write-Host ''
  Write-Host '  Mo bang chon AI de cai...'
  & powershell -NoProfile -ExecutionPolicy Bypass -File $setup
  exit 0
}

# ---------- 3. Cai cho cac AI co tren may ----------
$cli = Join-Path $root 'bin\katz.js'
$cliArgs = @($cli, 'install', '--force')
if ($Uninstall) { $cliArgs += '--uninstall' }
Write-Host ''
if (-not $Uninstall) {
  $build = Join-Path $root 'scripts\build-claude-plugin.mjs'
  if (Test-Path $build) { Write-Host '  Dong goi extension (.dxt) cho Claude...'; (& $node $build) 2>&1 | Out-Null }
}
if ($Uninstall) { Write-Host '  Dang GO Katz khoi cac app...' } else { Write-Host '  Dang cai Katz cho cac app tim thay tren may...' }
(& $node @cliArgs) 2>&1 | Out-String | Write-Host

# ---------- 4. Plugin cho Claude Desktop ----------
if (-not $Uninstall) {
  try {
    $build = Join-Path $root 'scripts\build-claude-plugin.mjs'
    if (Test-Path $build) {
      (& $node $build) 2>&1 | Out-Null
      $desktop = [Environment]::GetFolderPath('Desktop')
      foreach ($name in @('katz.dxt', 'katz.mcpb', 'katz-plugin.zip')) {
        $src = Join-Path $root "dist\$name"
        if (Test-Path $src) {
          Copy-Item $src (Join-Path $desktop $name) -Force
          Ok "Da chep ra Desktop: $name"
        }
      }
    }
  } catch { Warn 'Khong tao duoc plugin Claude (khong bat buoc).' }
}

# ---------- 5. Ket qua ----------
Write-Host ''
Write-Host '=========================================='
if ($Uninstall) { Write-Host '  DA GO XONG' } else { Write-Host '  XONG! Buoc cuoi: THOAT HAN app AI roi mo lai' }
Write-Host '=========================================='
Write-Host ''
Write-Host '  Kiem tra bat cu luc nao:'
Write-Host "    node `"$cli`" doctor"
Write-Host ''
Write-Host '  Claude Desktop: Settings -> Extensions -> Install from file'
Write-Host '                  -> chon Katz-plugin.zip tren Desktop.'
Write-Host ''
Write-Host '  Tac gia: Love-or-tire - https://github.com/Love-or-tire/Katz'
