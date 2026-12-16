import { monthSummary, type Tx } from './balance'
import type { Cents } from './money'
import { shiftPeriod } from '../utils/date'

export function monthlySeries(txs: Tx[], end: string, n: number) {
  return Array.from({ length: n }, (_, i) => { const month = shiftPeriod(end, i - n + 1); const s = monthSummary(txs, month); return { month, income: s.income, expense: s.expense } })
}
export function categoryBreakdown(txs: Tx[], month: string) {
  const by: Record<string, Cents> = {}
  for (const t of txs) if (t.type === 'expense' && t.date.startsWith(month)) by[t.categoryId] = (by[t.categoryId] ?? 0) + t.amount
  const total = Object.values(by).reduce((a, b) => a + b, 0)
  return Object.entries(by).map(([categoryId, amount]) => ({ categoryId, amount, pct: total ? Math.round(amount * 100 / total) : 0 })).sort((a, b) => b.amount - a.amount)
}
export interface Budgets { monthly: Cents; months: Record<string, Cents>; categories: Record<string, Cents> }
export const limitFor = (b: Budgets, month: string) => b.months[month] ?? b.monthly
export function budgetStatus(spent: Cents, limit: Cents) {
  if (!limit || limit <= 0) return null
  return { pct: Math.floor(spent * 100 / limit), remaining: limit - spent, level: spent >= limit ? 'over' as const : spent * 100 >= limit * 80 ? 'warn' as const : 'ok' as const }
}
