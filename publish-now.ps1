# publish-now.ps1 — chạy khi đã có token npm (1 lần duy nhất)
#   $env:NPM_TOKEN = 'npm_...'   (Access Tokens → Classic → publish)
#   .\publish-now.ps1
param([string]$Token = $env:NPM_TOKEN)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not $Token) { Write-Host 'Thiếu token: $env:NPM_TOKEN = "npm_..." rồi chạy lại' -ForegroundColor Yellow; exit 1 }
$npm = 'C:\Program Files\nodejs\npm.cmd'
$node = 'C:\Program Files\nodejs\node.exe'
Write-Host '== 1/4 ghi token (chỉ máy này)'
& $npm config set //registry.npmjs.org/:_authToken=$Token
Write-Host '== 2/4 publish npm'
& $npm publish --access public
Write-Host '== 3/4 publish MCP Registry'
& 'C:\AI\_tools\mcp-publisher.exe' publish
Write-Host '== 4/4 kiểm chứng'
$v = (& $npm view dsh-katz version 2>&1 | Select-Object -First 1)
Write-Host "npm version: $v"
try {
  $r = Invoke-RestMethod 'https://registry.modelcontextprotocol.io/v0/servers?search=katz' -TimeoutSec 20
  Write-Host ('registry servers: ' + ($r.servers | Measure-Object).Count)
  $r.servers | Select-Object -First 3 | ForEach-Object { Write-Host ('  - ' + $_.server.name + ' v' + $_.server.version) }
} catch { Write-Host "registry check lỗi: $($_.Exception.Message)" }
Write-Host 'XONG. Từ giờ: npm i dsh-katz  /  app đọc registry gõ "katz".' -ForegroundColor Green