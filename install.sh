#!/usr/bin/env bash
# Cerberus Katz — cài một lệnh cho Claude, Cursor, Antigravity, Codex/ChatGPT desktop, VS Code, Zed, Continue,
# và xuất bộ luật cho ChatGPT / Gemini / DeepSeek.
#
#   curl -fsSL https://raw.githubusercontent.com/Love-or-tire/cerberus/main/install.sh | bash
#
# Tuỳ chọn (đặt sau `bash -s --`):
#   --targets a,b     chỉ cài cho client chỉ định (xem: node ~/.cerberus/bin/katz.js targets)
#   --dry-run         chỉ in kế hoạch, không ghi file
#   --uninstall       gỡ mục cerberus khỏi mọi cấu hình
#   --ref <tag|branch> phiên bản cần cài (mặc định: main)
# Biến môi trường: CERBERUS_HOME (mặc định ~/.cerberus)
set -euo pipefail

REPO="${CERBERUS_REPO:-https://github.com/Love-or-tire/cerberus.git}"
REF="main"
HOME_DIR="${CERBERUS_HOME:-$HOME/.cerberus}"
PASS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --ref) REF="$2"; shift 2 ;;
    --targets|--dry-run|--uninstall) PASS+=("$1"); [ "$1" = "--targets" ] && { PASS+=("$2"); shift; }; shift ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "Tuỳ chọn không rõ: $1"; exit 2 ;;
  esac
done

say() { printf '\033[1m==>\033[0m %s\n' "$*"; }
die() { printf '\033[31mLỗi:\033[0m %s\n' "$*" >&2; exit 1; }

# 1. Node.js >= 18
command -v node >/dev/null 2>&1 || die "Chưa có Node.js. Cài bản LTS từ https://nodejs.org rồi chạy lại lệnh này."
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 18 ] || die "Cần Node.js 18 trở lên (đang có $(node -v))."

# 2. Tải hoặc cập nhật mã nguồn vào $HOME_DIR
if command -v git >/dev/null 2>&1; then
  if [ -d "$HOME_DIR/.git" ]; then
    say "Cập nhật $HOME_DIR (ref $REF)"
    git -C "$HOME_DIR" fetch --depth 1 origin "$REF" && git -C "$HOME_DIR" checkout -q FETCH_HEAD
  else
    say "Tải Cerberus $REF vào $HOME_DIR"
    rm -rf "$HOME_DIR"
    git clone --depth 1 --branch "$REF" "$REPO" "$HOME_DIR"
  fi
else
  command -v curl >/dev/null 2>&1 && command -v tar >/dev/null 2>&1 || die "Cần git (hoặc curl + tar)."
  say "Tải Cerberus $REF (tarball) vào $HOME_DIR"
  TMP="$(mktemp -d)"
  curl -fsSL "https://codeload.github.com/Love-or-tire/cerberus/tar.gz/refs/heads/$REF" | tar -xz -C "$TMP"
  rm -rf "$HOME_DIR" && mv "$TMP"/cerberus-* "$HOME_DIR"
fi

# 3. Cài vào các app AI (chỉ ghi mục cerberus, sao lưu file gốc trước khi ghi)
say "Cấu hình cho các app AI đã cài trên máy"
node "$HOME_DIR/bin/katz.js" install ${PASS[@]+"${PASS[@]}"}

# 4. Bộ luật dán tay cho ChatGPT / Gemini / DeepSeek (không có MCP cục bộ)
if [ "${PASS[*]:-}" != "--uninstall" ] && [[ " ${PASS[*]:-} " != *" --dry-run "* ]]; then
  PROMPTS="$HOME_DIR/prompts"; mkdir -p "$PROMPTS"
  node "$HOME_DIR/bin/katz.js" prompt --target chatgpt > "$PROMPTS/chatgpt-custom-instructions.txt"
  node "$HOME_DIR/bin/katz.js" prompt --target compact > "$PROMPTS/deepseek-system-prompt.txt"
  say "Bộ luật dán tay: $PROMPTS (chatgpt-custom-instructions.txt, deepseek-system-prompt.txt)"

  # Chép sẵn bộ luật ChatGPT vào clipboard để người dùng chỉ việc dán.
  if command -v pbcopy >/dev/null 2>&1; then pbcopy < "$PROMPTS/chatgpt-custom-instructions.txt" && COPIED=1
  elif command -v wl-copy >/dev/null 2>&1; then wl-copy < "$PROMPTS/chatgpt-custom-instructions.txt" && COPIED=1
  elif command -v xclip >/dev/null 2>&1; then xclip -selection clipboard < "$PROMPTS/chatgpt-custom-instructions.txt" && COPIED=1
  fi
  if [ "${COPIED:-0}" = 1 ]; then
    say "Đã chép bộ luật ChatGPT vào clipboard. Mở ChatGPT → avatar → Settings → Personalization → Custom instructions → dán (Cmd/Ctrl+V) → Save."
  fi
fi

say "Xong. Khởi động lại app AI để thấy công cụ Katz (server tên katz). Kiểm tra: node $HOME_DIR/bin/katz.js doctor"
