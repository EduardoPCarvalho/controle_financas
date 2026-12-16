import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './schema'
import { DEFAULT_CATEGORIES, type Category } from '../domain/categories'
export function useCategories() {
  const custom = useLiveQuery(() => db.categories.toArray(), []) ?? []
  const all: Category[] = [...DEFAULT_CATEGORIES, ...custom]
  return { all, find: (id: string) => all.find(c => c.id === id) }
}

export interface Prefs { split: boolean; initCash: number; initBank: number }
const DEF: Prefs = { split: false, initCash: 0, initBank: 0 }
export function usePrefs() {
  const row = useLiveQuery(() => db.settings.get('prefs').then(r => r ?? null), [])
  return { ...DEF, ...((row?.value as Partial<Prefs>) ?? {}), ready: row !== undefined }
}
export async function savePrefs(p: Partial<Prefs>) {
  const cur = ((await db.settings.get('prefs'))?.value as Partial<Prefs>) ?? {}
  await db.settings.put({ key: 'prefs', value: { ...DEF, ...cur, ...p } })
}
import type { Budgets } from '../domain/dashboard'
const DEFB: Budgets = { monthly: 0, months: {}, categories: {} }
export function useBudgets() {
  const row = useLiveQuery(() => db.settings.get('budgets').then(r => r ?? null), [])
  return { ...DEFB, ...((row?.value as Partial<Budgets> | undefined) ?? {}), ready: row !== undefined }
}
export async function saveBudgets(fn: (b: Budgets) => Budgets) {
  const cur = { ...DEFB, ...((await db.settings.get('budgets'))?.value as Partial<Budgets> | undefined) }
  await db.settings.put({ key: 'budgets', value: fn(cur) })
}
