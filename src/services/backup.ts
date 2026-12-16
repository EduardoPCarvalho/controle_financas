import { db } from '../db/schema'
import { encryptWithPassword, decryptWithPassword } from './crypto'
export const BACKUP_VERSION = 1
const SETTINGS_OK = ['prefs', 'budgets', 'profile', 'lastBackup']
export class NeedPassword extends Error { constructor() { super('Este backup está protegido por senha.') } }

export async function buildBackup() {
  const tables: Record<string, unknown[]> = {}; for (const t of db.tables) tables[t.name] = await t.toArray()
  return { app: 'meu-dinheiro', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables }
}
export type Backup = Awaited<ReturnType<typeof buildBackup>>
export async function packBackup(password?: string) {
  const b = await buildBackup(); return JSON.stringify(password ? { app: 'meu-dinheiro', encrypted: true, ...await encryptWithPassword(password, b) } : b)
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const isDate = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s), isInt = Number.isInteger
const rules: Record<string, (r: any) => boolean> = {
  transactions: r => ['income', 'expense'].includes(r.type) && isInt(r.amount) && r.amount >= 0 && isDate(r.date) && typeof r.categoryId === 'string' && typeof r.description === 'string',
  categories: r => typeof r.id === 'string' && typeof r.name === 'string' && ['income', 'expense'].includes(r.type),
  investments: r => isInt(r.id) && typeof r.name === 'string' && isInt(r.currentValue) && isDate(r.startDate),
  investmentMoves: r => isInt(r.investmentId) && ['aporte', 'resgate'].includes(r.kind) && isInt(r.amount) && isDate(r.date),
  investmentSnapshots: r => isInt(r.investmentId) && isInt(r.value) && isDate(r.date),
  transfers: r => ['cash', 'bank'].includes(r.from) && ['cash', 'bank'].includes(r.to) && isInt(r.amount) && isDate(r.date),
  goals: r => isInt(r.id) && typeof r.name === 'string' && isInt(r.target),
  goalContributions: r => isInt(r.goalId) && isInt(r.amount) && isDate(r.date),
  settings: r => typeof r.key === 'string',
}
// Valida tudo ANTES de tocar nos dados: se algo estiver errado, nada é alterado.
export function validateBackup(x: any): Backup {
  if (!x || x.app !== 'meu-dinheiro' || typeof x.tables !== 'object' || !x.tables) throw new Error('Este arquivo não é um backup do Meu Dinheiro.')
  if (!(x.version >= 1 && x.version <= BACKUP_VERSION)) throw new Error('Versão de backup não suportada. Atualize o app e tente de novo.')
  for (const [name, rule] of Object.entries(rules)) {
    const rows = x.tables[name]; if (rows === undefined) continue
    if (!Array.isArray(rows)) throw new Error(`Backup inválido: "${name}" está corrompido.`)
    const bad = rows.findIndex((r: any) => !r || typeof r !== 'object' || !rule(r)); if (bad >= 0) throw new Error(`Backup inválido: o registro ${bad + 1} de "${name}" está corrompido.`)
  }
  return x as Backup
}
export async function parseBackupFile(text: string, password?: string): Promise<Backup> {
  let x: any; try { x = JSON.parse(text) } catch { throw new Error('Este arquivo não é um backup do Meu Dinheiro.') }
  if (x?.app === 'meu-dinheiro' && x.encrypted) { if (!password) throw new NeedPassword(); x = await decryptWithPassword(password, x) }
  return validateBackup(x)
}

export async function restoreBackup(b: Backup, mode: 'replace' | 'merge') {
  const T = b.tables as Record<string, any[]>; const strip = ({ id: _id, ...r }: any) => r
  await db.transaction('rw', db.tables, async () => {
    if (mode === 'replace') {
      for (const t of db.tables) { await t.clear(); const rows = (T[t.name] ?? []).filter(r => t.name !== 'settings' || SETTINGS_OK.includes(r.key)); if (rows.length) await t.bulkAdd(rows) }
      return
    }
    if (T.transactions?.length) await db.transactions.bulkAdd(T.transactions.map(strip))
    if (T.transfers?.length) await db.transfers.bulkAdd(T.transfers.map(strip))
    for (const c of T.categories ?? []) if (!(await db.categories.get(c.id))) await db.categories.add(c)
    const inv = new Map<number, number>(); for (const i of T.investments ?? []) inv.set(i.id, await db.investments.add(strip(i)))
    for (const m of T.investmentMoves ?? []) if (inv.has(m.investmentId)) await db.investmentMoves.add({ ...strip(m), investmentId: inv.get(m.investmentId)! })
    for (const s of T.investmentSnapshots ?? []) if (inv.has(s.investmentId)) await db.investmentSnapshots.add({ ...strip(s), investmentId: inv.get(s.investmentId)! })
    const goal = new Map<number, number>(); for (const g of T.goals ?? []) goal.set(g.id, await db.goals.add(strip(g)))
    for (const c of T.goalContributions ?? []) if (goal.has(c.goalId)) await db.goalContributions.add({ ...strip(c), goalId: goal.get(c.goalId)! })
    for (const s of T.settings ?? []) if (SETTINGS_OK.includes(s.key) && !(await db.settings.get(s.key))) await db.settings.add(s)
  })
}
