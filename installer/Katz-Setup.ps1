# Katz Setup — bộ cài có giao diện cho mọi AI desktop (Windows)
#
#   Dùng: nhấp đôi Katz-Setup.cmd  (hoặc: powershell -ExecutionPolicy Bypass -File installer\Katz-Setup.ps1)
#   Không cần giao diện: thêm -Headless để in bảng trạng thái ra console.
#
# Nguyên tắc: chỉ thêm mục "katz" vào cấu hình MCP của từng app, giữ nguyên mọi mục khác,
# mỗi lần ghi đều tạo backup *.katz-backup-<thời gian>.

param(
  [switch]$Headless,
  [ValidateSet('install', 'uninstall', 'doctor')]
  [string]$Action = 'install',
  [string[]]$Targets
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root 'bin\katz.js'

function Resolve-Node {
  if ($env:KATZ_NODE -and (Test-Path $env:KATZ_NODE)) { return $env:KATZ_NODE }
  foreach ($dir in ($env:PATH -split ';')) {
    if (-not $dir) { continue }
    $candidate = Join-Path $dir 'node.exe'
    if ((Test-Path $candidate) -and ($candidate -notmatch 'Katz-runtimes')) { return $candidate }
  }
  $fallback = (Get-Command node -ErrorAction SilentlyContinue).Source
  if ($fallback) { return $fallback }
  throw 'Không tìm thấy node.exe. Cài Node.js (>=18) rồi chạy lại.'
}

$node = Resolve-Node

function Get-Status {
  $json = & $node $cli doctor --json 2>&1 | Out-String
  return $json | ConvertFrom-Json
}

function Run-Cli {
  param([string[]]$Arguments)
  $text = & $node $cli @Arguments 2>&1 | Out-String
  return $text.Trim()
}

if ($Headless) {
  $status = Get-Status
  Write-Host ("Katz {0} · node {1}" -f $status.version, $status.node)
  foreach ($row in $status.rows) {
    $detail = if ($row.file) { $row.file } elseif ($row.note) { $row.note } else { '' }
    Write-Host ("  {0,-30} {1,-16} {2}" -f $row.name, $row.status, $detail)
  }
  if ($Targets) {
    Write-Host (Run-Cli (@('install', '--force', '--targets', ($Targets -join ',')) + ($(if ($Action -eq 'uninstall') { @('--uninstall') } else { @() }))))
  }
  exit 0
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$form = New-Object System.Windows.Forms.Form
$form.Text = 'Katz Setup — cài cho mọi AI desktop'
$form.Width = 860
$form.Height = 700
$form.StartPosition = 'CenterScreen'
$form.BackColor = [System.Drawing.Color]::FromArgb(24, 24, 32)
$form.ForeColor = [System.Drawing.Color]::White

$title$btnPanel = New-Object System.Windows.Forms.Button
$btnPanel.Text = 'Mo bang dieu khien (cong tac)'
$btnPanel.SetBounds(346, 594, 220, 30)
$btnPanel.Add_Click({
  $nodePath = (Get-Command node).Source
  Start-Process $nodePath -ArgumentList ((Join-Path $root 'bin\katz.js'), 'panel')
  Write-Log 'Da mo bang dieu khien trong trinh duyet (http://127.0.0.1:7801).'
})
$form.Controls.Add($btnPanel)
 = New-Object System.Windows.Forms.Label
$title.Text = 'Katz — bộ luật + 19 tool cho mọi AI desktop'
$title.Font = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold)
$title.ForeColor = [System.Drawing.Color]::FromArgb(240, 150, 190)
$title.SetBounds(20, 14, 800, 30)
$form.Controls.Add($title)

$sub$btnPanel = New-Object System.Windows.Forms.Button
$btnPanel.Text = 'Mo bang dieu khien (cong tac)'
$btnPanel.SetBounds(346, 594, 220, 30)
$btnPanel.Add_Click({
  $nodePath = (Get-Command node).Source
  Start-Process $nodePath -ArgumentList ((Join-Path $root 'bin\katz.js'), 'panel')
  Write-Log 'Da mo bang dieu khien trong trinh duyet (http://127.0.0.1:7801).'
})
$form.Controls.Add($btnPanel)
 = New-Object System.Windows.Forms.Label
$sub.Text = 'Tích những app bạn muốn cài, rồi bấm "Cài cho mục đã chọn". Cấu hình cũ được backup tự động.'
$sub.SetBounds(20, 46, 800, 22)
$form.Controls.Add($sub)

$list = New-Object System.Windows.Forms.CheckedListBox
$list.SetBounds(20, 76, 800, 300)
$list.BackColor = [System.Drawing.Color]::FromArgb(32, 32, 44)
$list.ForeColor = [System.Drawing.Color]::White
$list.Font = New-Object System.Drawing.Font('Consolas', 10)
$list.CheckOnClick = $true
$form.Controls.Add($list)

$log = New-Object System.Windows.Forms.TextBox
$log.SetBounds(20, 392, 800, 150)
$log.Multiline = $true
$log.ScrollBars = 'Vertical'
$log.ReadOnly = $true
$log.BackColor = [System.Drawing.Color]::FromArgb(18, 18, 26)
$log.ForeColor = [System.Drawing.Color]::FromArgb(200, 200, 210)
$log.Font = New-Object System.Drawing.Font('Consolas', 9)
$form.Controls.Add($log)

function Write-Log($text) {
  $log.AppendText(("[{0}] {1}{2}" -f (Get-Date -Format 'HH:mm:ss'), $text, "`r`n"))
}

$rows = @()
function Refresh-List {
  $list.Items.Clear()
  $script:rows = (Get-Status).rows
  foreach ($row in $script:rows) {
    $auto = $row.status -in @('installed', 'updated', 'present', 'would-install', 'would-update')
    $list.Items.Add(("{0}  ·  {1}" -f $row.name, $row.status), $auto) | Out-Null
  }
  Write-Log ("Phát hiện {0} app; {1} cài được ngay." -f $rows.Count, ($rows | Where-Object { $_.status -in @('installed', 'updated', 'present', 'would-install', 'would-update') }).Count)
}

$btnRefresh = New-Object System.Windows.Forms.Button
$btnRefresh.Text = 'Kiểm tra lại'
$btnRefresh.SetBounds(20, 552, 130, 34)
$btnRefresh.Add_Click({ Refresh-List })

$btnInstall = New-Object System.Windows.Forms.Button
$btnInstall.Text = 'Cài cho mục đã chọn'
$btnInstall.SetBounds(158, 552, 180, 34)
$btnInstall.BackColor = [System.Drawing.Color]::FromArgb(224, 120, 156)
$btnInstall.ForeColor = [System.Drawing.Color]::Black
$btnInstall.Add_Click({
  $selected = @()
  for ($i = 0; $i -lt $list.Items.Count; $i++) {
    if ($list.GetItemChecked($i)) { $selected += $script:rows[$i].id }
  }
  if ($selected.Count -eq 0) { Write-Log 'Chưa tích app nào.'; return }
  Write-Log ("Cài cho: {0}" -f ($selected -join ', '))
  Write-Log (Run-Cli (@('install', '--force', '--targets', ($selected -join ','))))
  Write-Log 'Xong. Thoát hẳn (Quit) các app vừa cài rồi mở lại để chúng nạp MCP server.'
  Refresh-List
})

$btnPrompt = New-Object System.Windows.Forms.Button
$btnPrompt.Text = 'Xuất bộ luật (app không MCP)'
$btnPrompt.SetBounds(346, 552, 220, 34)
$btnPrompt.Add_Click({
  Write-Log 'Sinh bộ luật cho ChatGPT / Gemini / Copilot…'
  Write-Log (Run-Cli @('prompt', '--out'))
  Write-Log 'Đã ghi vào thư mục export/. Dán nội dung vào Custom instructions hoặc Gems → Instructions.'
})

$btnUninstall = New-Object System.Windows.Forms.Button
$btnUninstall.Text = 'Gỡ khỏi mục đã chọn'
$btnUninstall.SetBounds(574, 552, 160, 34)
$btnUninstall.Add_Click({
  $selected = @()
  for ($i = 0; $i -lt $list.Items.Count; $i++) {
    if ($list.GetItemChecked($i)) { $selected += $script:rows[$i].id }
  }
  if ($selected.Count -eq 0) { Write-Log 'Chưa tích app nào.'; return }
  Write-Log (Run-Cli (@('install', '--uninstall', '--targets', ($selected -join ','))))
  Refresh-List
})

$btnClose = New-Object System.Windows.Forms.Button
$btnClose.Text = 'Đóng'
$btnClose.SetBounds(742, 552, 78, 34)
$btnClose.Add_Click({ $form.Close() })

foreach ($btn in @($btnRefresh, $btnInstall, $btnPrompt, $btnUninstall, $btnClose)) { $form.Controls.Add($btn) }

$foot$btnPanel = New-Object System.Windows.Forms.Button
$btnPanel.Text = 'Mo bang dieu khien (cong tac)'
$btnPanel.SetBounds(346, 594, 220, 30)
$btnPanel.Add_Click({
  $nodePath = (Get-Command node).Source
  Start-Process $nodePath -ArgumentList ((Join-Path $root 'bin\katz.js'), 'panel')
  Write-Log 'Da mo bang dieu khien trong trinh duyet (http://127.0.0.1:7801).'
})
$form.Controls.Add($btnPanel)
 = New-Object System.Windows.Forms.Label
$foot.Text = 'Tác giả: Love-or-tire (Katz) · https://github.com/Love-or-tire/Katz'
$foot.SetBounds(20, 594, 800, 20)
$foot.ForeColor = [System.Drawing.Color]::FromArgb(150, 150, 160)
$form.Controls.Add($foot)

Write-Log ("Katz Setup · node {0}" -f $node)
Refresh-List
[void]$form.ShowDialog()
