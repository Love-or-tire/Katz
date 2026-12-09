# push-github.ps1 — đẩy Katz lên GitHub (chọn 1 trong 3 cách)
#
# Cách 1 (nhanh nhất): có Personal Access Token (scope repo)
#   $env:GITHUB_TOKEN = 'ghp_xxx';  .\push-github.ps1
#   → script tự tạo repo Love-or-tire/dsh-katz rồi push
#
# Cách 2: dùng Git Credential Manager (đăng nhập bằng trình duyệt)
#   .\push-github.ps1 -Interactive
#   → nếu repo chưa có, mở https://github.com/new để tạo trước (tên: dsh-katz), rồi script push
#
# Cách 3: dùng SSH (đã có ~/.ssh/id_ed25519)
#   .\push-github.ps1 -Ssh
#   → in public key để dán vào GitHub → Settings → SSH and GPG keys, rồi push bằng SSH
#
# Tham số: -Repo <tên repo> (mặc định dsh-katz), -User <tài khoản> (mặc định Love-or-tire)

param(
  [switch]$Interactive,
  [switch]$Ssh,
  [string]$Repo = 'dsh-katz',
  [string]$User = 'Love-or-tire'
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Step($text) { Write-Host "== $text" -ForegroundColor Cyan }

Step "Kiểm tra commit cục bộ"
git rev-parse --verify HEAD | Out-Null
$files = (git ls-files | Measure-Object).Count
Write-Host "  $files file trong commit $(git rev-parse --short HEAD)"

$remoteHttps = "https://github.com/$User/$Repo.git"
$remoteSsh = "git@github.com:$User/$Repo.git"

if (-not (git remote get-url origin 2>$null)) { git remote add origin $remoteHttps }
else { git remote set-url origin $remoteHttps }

if ($env:GITHUB_TOKEN) {
  Step "Tạo repo bằng token (nếu đã có thì bỏ qua)"
  $headers = @{ Authorization = "Bearer $env:GITHUB_TOKEN"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'katz-push' }
  try {
    $created = Invoke-RestMethod -Uri 'https://api.github.com/user/repos' -Method Post -Headers $headers `
      -Body (@{ name = $Repo; description = 'Katz - bo luat + cong cu cho moi AI (31 tool, 50 nghe, MCP server, bo cai desktop)'; private = $false } | ConvertTo-Json) `
      -ContentType 'application/json'
    Write-Host "  đã tạo: $($created.full_name)"
  } catch {
    Write-Host "  repo có thể đã tồn tại (bỏ qua): $($_.Exception.Message)"
  }
  Step "Push bằng token"
  git -c http.extraHeader="Authorization: Bearer $env:GITHUB_TOKEN" push -u origin main
} elseif ($Ssh) {
  Step "Push bằng SSH"
  $pub = Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub" -ErrorAction SilentlyContinue
  if (-not $pub) { throw 'Không thấy ~/.ssh/id_ed25519.pub — tạo bằng: ssh-keygen -t ed25519' }
  if ($pub -notmatch ' ') { throw 'File public key rỗng hoặc sai định dạng' }
  Write-Host "`nDán khoá dưới đây vào https://github.com/settings/keys rồi chạy lại lệnh này:`n" -ForegroundColor Yellow
  Write-Host $pub -ForegroundColor Gray
  Write-Host ''
  ssh -o StrictHostKeyChecking=accept-new -T git@github.com 2>&1 | Select-Object -First 2
  git remote set-url origin $remoteSsh
  git push -u origin main
} else {
  Step "Push bằng Git Credential Manager"
  Write-Host "  Nếu repo chưa tồn tại: mở https://github.com/new → Repository name: $Repo → Create"
  Write-Host '  Cửa sổ đăng nhập GitHub sẽ hiện ra ở lần push đầu tiên.'
  git push -u origin main
  if ($LASTEXITCODE -ne 0) {
    Write-Host "`nNếu báo 'Repository not found': repo chưa có → tạo tại https://github.com/new rồi chạy lại." -ForegroundColor Yellow
    Write-Host 'Hoặc dùng token:  $env:GITHUB_TOKEN = "ghp_xxx"; .\push-github.ps1' -ForegroundColor Yellow
    Write-Host 'Hoặc dùng SSH:    .\push-github.ps1 -Ssh' -ForegroundColor Yellow
  }
}

Step "Xong"
git remote -v
git log --oneline -1
