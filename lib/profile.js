/**
 * Profile chạy: `full` (mặc định, đủ tool) hoặc `marketplace` (KATZ_PROFILE=marketplace).
 * Profile marketplace là allowlist cứng: tool ngoài danh sách không bao giờ hiện ra hay chạy.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
let cache

function data() {
  if (cache === undefined) {
    try { cache = JSON.parse(fs.readFileSync(path.join(here, '..', 'knowledge', 'profiles.json'), 'utf8')) } catch { cache = {} }
  }
  return cache
}

export function activeProfile(env = process.env) {
  return String(env.KATZ_PROFILE ?? '').trim().toLowerCase() === 'marketplace' ? 'marketplace' : 'full'
}

/** Tập tool được phép; `null` = không giới hạn (profile full). */
export function profileAllowlist(env = process.env) {
  if (activeProfile(env) !== 'marketplace') return null
  return new Set(data().marketplace?.tools ?? [])
}

export function profileSourceActions(env = process.env) {
  return activeProfile(env) === 'marketplace' ? data().marketplace?.sourceActions ?? ['list', 'search'] : null
}
