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
