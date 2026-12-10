# Cerberus Katz — cài một lệnh cho Windows.
#   irm https://raw.githubusercontent.com/Love-or-tire/cerberus/main/install.ps1 | iex
# Tuỳ chọn: & ([scriptblock]::Create((irm <url>))) -Targets claude-desktop,cursor  |  -DryRun  |  -Uninstall
param([string]$Targets = '', [switch]$DryRun, [switch]$Uninstall, [string]$Ref = 'main')
$ErrorActionPreference = 'Stop'
$Repo = 'https://github.com/Love-or-tire/cerberus.git'
$Home2 = if ($env:CERBERUS_HOME) { $env:CERBERUS_HOME } else { Join-Path $env:USERPROFILE '.cerberus' }

function Say($m) { Write-Host "==> $m" -ForegroundColor Cyan }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Chưa có Node.js 18+. Cài từ https://nodejs.org rồi chạy lại.' }
$major = [int](node -p 'process.versions.node.split(".")[0]')
if ($major -lt 18) { throw "Cần Node.js 18+ (đang có $(node -v))." }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Cần git: https://git-scm.com' }

if (Test-Path (Join-Path $Home2 '.git')) {
  Say "Cập nhật $Home2 (ref $Ref)"
  git -C $Home2 fetch --depth 1 origin $Ref; git -C $Home2 checkout -q FETCH_HEAD
} else {
  Say "Tải Cerberus $Ref vào $Home2"
  if (Test-Path $Home2) { Remove-Item -Recurse -Force $Home2 }
  git clone --depth 1 --branch $Ref $Repo $Home2
}

$args2 = @()
if ($Targets) { $args2 += '--targets'; $args2 += $Targets }
if ($DryRun) { $args2 += '--dry-run' }
if ($Uninstall) { $args2 += '--uninstall' }
Say 'Cấu hình cho các app AI đã cài trên máy'
node (Join-Path $Home2 'bin/katz.js') install @args2

if (-not $DryRun -and -not $Uninstall) {
  $p = Join-Path $Home2 'prompts'; New-Item -ItemType Directory -Force -Path $p | Out-Null
  node (Join-Path $Home2 'bin/katz.js') prompt --target chatgpt | Out-File -Encoding utf8 (Join-Path $p 'chatgpt-custom-instructions.txt')
  node (Join-Path $Home2 'bin/katz.js') prompt --target compact | Out-File -Encoding utf8 (Join-Path $p 'deepseek-system-prompt.txt')
  Say "Bộ luật dán tay: $p"
  Get-Content -Raw -Encoding utf8 (Join-Path $p 'chatgpt-custom-instructions.txt') | Set-Clipboard
  Say 'Đã chép bộ luật ChatGPT vào clipboard. ChatGPT → avatar → Settings → Personalization → Custom instructions → dán (Ctrl+V) → Save.'
}
Say 'Xong. Khởi động lại app AI để thấy công cụ Katz (server tên katz).'
