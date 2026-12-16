import Dexie from 'dexie'
import { db } from '../db/schema'
import { deriveKey, encryptJSON, decryptJSON, randomSalt, b64, unb64, ITER } from './crypto'
// Cofre: com senha ativa, uma cópia CIFRADA dos dados fica guardada em outro banco local.
// Ao bloquear, o banco de trabalho (legível) é apagado; ao desbloquear, é recriado a partir do cofre.
interface Row { id: string; salt: string; iter: number; iv: string; data: string; savedAt: number }
class VaultDB extends Dexie { vault!: Dexie.Table<Row, string>; constructor() { super('meu-dinheiro-cofre'); this.version(1).stores({ vault: 'id' }) } }
const vdb = new VaultDB()
const FLAG = 'cofre-ativo', CHG = 'cofre-alterado', SAVED = 'cofre-salvo'
let key: CryptoKey | null = null, salt: Uint8Array | null = null, iter = ITER, timer: ReturnType<typeof setTimeout> | undefined, queue: Promise<unknown> = Promise.resolve(), hooked = false
export const isProtected = () => localStorage.getItem(FLAG) === '1'
export const isUnlocked = () => key !== null

export function saveVault(): Promise<void> {
  const p = queue.catch(() => { }).then(async () => {
    if (!key || !salt) return; const savedAt = Date.now(); const snap: Record<string, unknown[]> = {}
    for (const t of db.tables) snap[t.name] = await t.toArray()
    await vdb.vault.put({ id: 'main', salt: b64(salt), iter, ...await encryptJSON(key, snap), savedAt }); localStorage.setItem(SAVED, String(savedAt))
  }); queue = p; return p
}
function touch() { if (!key) return; localStorage.setItem(CHG, String(Date.now())); clearTimeout(timer); timer = setTimeout(() => { void saveVault() }, 800) }
function attach() { if (hooked) return; hooked = true; for (const t of db.tables) { t.hook('creating', () => { touch() }); t.hook('updating', () => { touch() }); t.hook('deleting', () => { touch() }) } }
export const afterBulkChange = async () => { if (!key) return; localStorage.setItem(CHG, String(Date.now())); await saveVault() }

async function readVault(pw: string) {
  const row = await vdb.vault.get('main'); if (!row) throw new Error('Cofre não encontrado.')
  const s = unb64(row.salt); const k = await deriveKey(pw, s, row.iter)
  try { return { row, s, k, data: (await decryptJSON(k, row)) as Record<string, any[]> } } catch { throw new Error('Senha incorreta.') }
}
export async function enableProtection(pw: string) { salt = randomSalt(); iter = ITER; key = await deriveKey(pw, salt, iter); localStorage.setItem(FLAG, '1'); attach(); await saveVault() }
export async function unlock(pw: string) {
  const { row, s, k, data } = await readVault(pw)
  // Se o app fechou de repente com alterações ainda não salvas no cofre, os dados do banco de trabalho são os mais novos.
  const plainNewer = Number(localStorage.getItem(CHG) ?? 0) > Number(localStorage.getItem(SAVED) ?? 0)
  if (!plainNewer) await db.transaction('rw', db.tables, async () => { for (const t of db.tables) { await t.clear(); if (data[t.name]?.length) await t.bulkAdd(data[t.name]) } })
  key = k; salt = s; iter = row.iter; attach(); if (plainNewer) await saveVault()
}
export async function lockWithoutReload() { clearTimeout(timer); await saveVault(); key = null; salt = null; await db.delete() }
export async function lock() { await lockWithoutReload(); location.reload() }
export async function disableProtection(pw: string) { await readVault(pw); await vdb.vault.clear(); for (const k of [FLAG, CHG, SAVED]) localStorage.removeItem(k); key = null; salt = null }
export async function changePassword(oldPw: string, newPw: string) { await readVault(oldPw); salt = randomSalt(); iter = ITER; key = await deriveKey(newPw, salt, iter); await saveVault() }
export async function resetEverything() { await vdb.delete(); await db.delete(); for (const k of [FLAG, CHG, SAVED]) localStorage.removeItem(k); key = null; location.reload() }
let installed = false
export function installAutoLock(ms = 60000) {
  if (installed || typeof document === 'undefined') return; installed = true; let hiddenAt = 0
  document.addEventListener('visibilitychange', () => {
    if (!isProtected() || !isUnlocked()) return
    if (document.hidden) { hiddenAt = Date.now(); void saveVault() } else { const away = hiddenAt && Date.now() - hiddenAt > ms; hiddenAt = 0; if (away) void lock() }
  })
}
