import { accountOf, type Tx, type Account } from './balance'
import type { Cents } from './money'
export interface Filters { type: 'all' | 'income' | 'expense'; period: string; from?: string; to?: string; categoryId?: string; account?: Account; payment?: string; text?: string; min?: Cents; max?: Cents }
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function applyFilters(txs: Tx[], f: Filters): Tx[] {
  const custom = !!(f.from || f.to)
  return txs.filter(t =>
    (f.type === 'all' || t.type === f.type) &&
    (custom ? (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to) : t.date.startsWith(f.period)) &&
    (!f.account || accountOf(t) === f.account) && (!f.categoryId || t.categoryId === f.categoryId) &&
    (!f.payment || t.payment === f.payment) &&
    (!f.text || norm(t.description).includes(norm(f.text))) &&
    (f.min == null || t.amount >= f.min) && (f.max == null || t.amount <= f.max)
  ).sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0))
}
