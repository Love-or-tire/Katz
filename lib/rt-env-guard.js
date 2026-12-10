/**
 * Khóa môi trường Red Team: chỉ phát hiện công cụ kiểm thử trong PATH (không chạy chúng).
 * CERBERUS_RT=off ép khóa thủ công.
 */
import fs from 'node:fs'
import path from 'node:path'

export const RT_TOOLS = ['nmap', 'tshark', 'wireshark', 'nuclei', 'ffuf', 'burpsuite']

export function detectRedteamToolchain(options = {}) {
  const env = options.env ?? process.env
  if (String(env.CERBERUS_RT ?? '').trim().toLowerCase() === 'off') {
    return { available: false, found: [], checked: RT_TOOLS, reason: 'Red Team bị khóa thủ công (CERBERUS_RT=off).' }
  }
  const dirs = (options.pathDirs ?? String(env.PATH ?? env.Path ?? '').split(path.delimiter)).filter(Boolean)
  const exts = process.platform === 'win32'
    ? ['', ...String(env.PATHEXT ?? '.EXE;.CMD;.BAT').split(';').map(e => e.toLowerCase())]
    : ['']
  const found = []
  for (const name of RT_TOOLS) {
    outer: for (const dir of dirs) {
      for (const ext of exts) {
        const p = path.join(dir, name + ext)
        try {
          if (fs.statSync(p).isFile()) {
            fs.accessSync(p, fs.constants.X_OK)
            found.push(name)
            break outer
          }
        } catch { /* không có */ }
      }
    }
  }
  return found.length > 0
    ? { available: true, found, checked: RT_TOOLS, reason: null }
    : { available: false, found: [], checked: RT_TOOLS, reason: `Không tìm thấy công cụ kiểm thử (${RT_TOOLS.join(', ')}) trong PATH.` }
}
