import { accountOf as _a, type Tx } from './balance'
import type { Cents } from './money'
void _a
export function categoryTotals(txs: Tx[], type: Tx['type']) {
  const by: Record<string, Cents> = {}; for (const t of txs) if (t.type === type) by[t.categoryId] = (by[t.categoryId] ?? 0) + t.amount
  const total = Object.values(by).reduce((a, b) => a + b, 0)
  return Object.entries(by).map(([categoryId, amount]) => ({ categoryId, amount, pct: total ? Math.round(amount * 100 / total) : 0 })).sort((a, b) => b.amount - a.amount)
}
export function monthlyBreakdown(txs: Tx[]) {
  const by: Record<string, { income: Cents; expense: Cents }> = {}
  for (const t of txs) { const m = (by[t.date.slice(0, 7)] ??= { income: 0, expense: 0 }); m[t.type] += t.amount }
  let cumulative = 0
  return Object.keys(by).sort().map(month => { const { income, expense } = by[month]; cumulative += income - expense; return { month, income, expense, balance: income - expense, cumulative } })
}
export function periodSummary(txs: Tx[]) {
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0); const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, savings: income - expense, topExpense: categoryTotals(txs, 'expense')[0], topIncome: categoryTotals(txs, 'income')[0] }
}
export const monthDelta = (prev: Cents, cur: Cents) => prev > 0 ? Math.round((cur - prev) * 100 / prev) : null
