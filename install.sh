#!/bin/sh
# ============================================================
#  KATZ - cai trong 1 lan dan (macOS / Linux)
#     curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh | sh
#  Go cai dat:
#     curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh | sh -s -- --uninstall
# ============================================================
set -eu

REPO_GIT="https://github.com/Love-or-tire/Katz.git"
REPO_TAR="https://codeload.github.com/Love-or-tire/Katz/tar.gz/refs/heads/main"
NODE_URL="https://nodejs.org/en/download"
DIR="${KATZ_DIR:-$HOME/Katz}"
UNINSTALL=0

for arg in "$@"; do
  case "$arg" in
    --uninstall) UNINSTALL=1 ;;
    --dir=*) DIR="${arg#--dir=}" ;;
    *) ;;
  esac
done

say() { printf '%s\n' "$*"; }
ok() { printf '  [OK] %s\n' "$*"; }
warn() { printf '  [!] %s\n' "$*"; }
fail() { printf '  [X] %s\n' "$*"; }

say ""
say "=========================================="
say "  KATZ - bo luat + 19 tool cho moi AI"
say "=========================================="

# ---------- 1. Node.js ----------
if ! command -v node >/dev/null 2>&1; then
  fail "May chua co Node.js (bat buoc de chay Katz)."
  say ""
  say "  Lam dung 1 viec: mo link sau, tai ban LTS, cai xong chay lai lenh nay:"
  say "    $NODE_URL"
  say ""
  if [ "$(uname -s)" = "Darwin" ]; then
    say "  (macOS nhanh hon: brew install node)"
  elif command -v apt-get >/dev/null 2>&1; then
    say "  (Ubuntu/Debian nhanh hon: sudo apt-get install -y nodejs npm)"
  fi
  exit 1
fi
NODE_BIN="$(command -v node)"
NODE_VER="$("$NODE_BIN" -v | sed 's/^v//')"
NODE_MAJOR="$("$NODE_BIN" -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 18 ]; then warn "Node.js $NODE_VER hoi cu (can >= 18). Van thu tiep..."; else ok "Node.js $NODE_VER"; fi

# ---------- 2. Lay ma nguon ----------
ROOT=""
SCRIPT_DIR="$(cd "$(dirname "$0")" 2>/dev/null && pwd || true)"
if [ -n "$SCRIPT_DIR" ] && [ -f "$SCRIPT_DIR/bin/katz.js" ]; then
  ROOT="$SCRIPT_DIR"
  ok "Dung ban tai cho: $ROOT"
fi

if [ -z "$ROOT" ]; then
  if command -v git >/dev/null 2>&1; then
    if [ -d "$DIR/.git" ]; then
      say "  Cap nhat ma nguon trong $DIR ..."
      git -C "$DIR" pull --ff-only >/dev/null 2>&1 || true
    else
      say "  Tai ma nguon (git) ve $DIR ..."
      git clone --depth 1 "$REPO_GIT" "$DIR" >/dev/null 2>&1 || true
    fi
    [ -f "$DIR/bin/katz.js" ] && ROOT="$DIR"
  fi
  if [ -z "$ROOT" ]; then
    say "  Khong co git -> tai file tar.gz..."
    TMP="$(mktemp -d)"
    if command -v curl >/dev/null 2>&1; then
      curl -fsSL "$REPO_TAR" -o "$TMP/katz.tar.gz"
    elif command -v wget >/dev/null 2>&1; then
      wget -qO "$TMP/katz.tar.gz" "$REPO_TAR"
    else
      fail "Khong co curl/wget. Cai curl roi chay lai."
      exit 1
    fi
    tar -xzf "$TMP/katz.tar.gz" -C "$TMP"
    SRC="$(find "$TMP" -maxdepth 1 -type d -name 'Katz-*' | head -n 1)"
    rm -rf "$DIR"
    mkdir -p "$(dirname "$DIR")"
    mv "$SRC" "$DIR"
    rm -rf "$TMP"
    ROOT="$DIR"
  fi
fi
if [ ! -f "$ROOT/bin/katz.js" ]; then fail "Khong thay ma nguon trong $ROOT"; exit 1; fi
ok "Ma nguon: $ROOT"

# ---------- 3. Cai cho cac AI co tren may ----------
say ""
if [ "$UNINSTALL" -eq 0 ] && [ -f "$ROOT/scripts/build-claude-plugin.mjs" ]; then
  "$NODE_BIN" "$ROOT/scripts/build-claude-plugin.mjs" >/dev/null 2>&1 || true
fi
if [ "$UNINSTALL" -eq 1 ]; then
  say "  Dang GO Katz khoi cac app..."
  "$NODE_BIN" "$ROOT/bin/katz.js" install --force --uninstall || true
else
  say "  Dang cai Katz cho cac app tim thay tren may..."
  "$NODE_BIN" "$ROOT/bin/katz.js" install --force || true
fi

# ---------- 4. Plugin Claude ----------
if [ "$UNINSTALL" -eq 0 ] && [ -f "$ROOT/scripts/build-claude-plugin.mjs" ]; then
  "$NODE_BIN" "$ROOT/scripts/build-claude-plugin.mjs" >/dev/null 2>&1 || true
  DESKTOP="$HOME/Desktop"
  for name in katz.dxt katz.mcpb katz-plugin.zip; do
    if [ -f "$ROOT/dist/$name" ]; then
      cp "$ROOT/dist/$name" "$DESKTOP/$name" 2>/dev/null || true
      ok "Da chep ra Desktop: $name"
    fi
  done
  ok "Claude Desktop: Settings -> Extensions -> Install from file -> chon katz.dxt"
fi

# ---------- 5. Ket qua ----------
say ""
say "=========================================="
if [ "$UNINSTALL" -eq 0 ] && [ -f "$ROOT/scripts/build-claude-plugin.mjs" ]; then
  "$NODE_BIN" "$ROOT/scripts/build-claude-plugin.mjs" >/dev/null 2>&1 || true
fi
if [ "$UNINSTALL" -eq 1 ]; then say "  DA GO XONG"; else say "  XONG! Buoc cuoi: THOAT HAN app AI roi mo lai"; fi
say "=========================================="
say ""
say "  Kiem tra bat cu luc nao:"
say "    \"$NODE_BIN\" \"$ROOT/bin/katz.js\" doctor"
say ""
say "  Tac gia: Love-or-tire - https://github.com/Love-or-tire/Katz"
