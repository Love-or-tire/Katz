/**
 * Một nguồn số phiên bản duy nhất: đọc `package.json` lúc chạy.
 * Tránh cảnh mỗi file hardcode một số khác nhau.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
let cached

/** @returns {string} version trong package.json (hoặc 'unknown'). */
export function version() {
  if (cached !== undefined) return cached
  try {
    cached = JSON.parse(fs.readFileSync(path.join(here, '..', 'package.json'), 'utf8')).version ?? 'unknown'
  } catch {
    cached = 'unknown'
  }
  return cached
}

export const VERSION = version()
