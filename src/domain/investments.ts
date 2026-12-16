import type { InvMove } from './balance'
import type { Snapshot } from '../db/schema'
const sum = (a: number[]) => a.reduce((t, x) => t + x, 0)
// Lucro = valor atual + resgatado - aplicado. Rentabilidade = lucro / aplicado (soma dos aportes).
export function investmentStats(moves: InvMove[], current: number) {
  const applied = sum(moves.filter(m => m.kind === 'aporte').map(m => m.amount)); const redeemed = sum(moves.filter(m => m.kind === 'resgate').map(m => m.amount))
  const profit = current + redeemed - applied
  return { applied, redeemed, current, profit, returnPct: applied > 0 ? Math.round(profit * 10000 / applied) / 100 : 0 }
}
export const portfolioStats = (invs: { currentValue: number }[], moves: InvMove[]) => investmentStats(moves, sum(invs.map(i => i.currentValue)))
export function byType(invs: { type: string; currentValue: number }[]) {
  const by: Record<string, number> = {}; for (const i of invs) by[i.type] = (by[i.type] ?? 0) + i.currentValue
  return Object.entries(by).filter(([, v]) => v > 0).map(([type, value]) => ({ type, value })).sort((a, b) => b.value - a.value)
}
// Evolução: a cada data com registro, soma o último saldo conhecido de cada investimento
export function portfolioHistory(snaps: Snapshot[]) {
  const sorted = [...snaps].sort((a, b) => a.date.localeCompare(b.date) || (a.id ?? 0) - (b.id ?? 0)); const last: Record<number, number> = {}; const out: { date: string; total: number }[] = []
  for (const s of sorted) { last[s.investmentId] = s.value; const total = sum(Object.values(last)); if (out.length && out[out.length - 1].date === s.date) out[out.length - 1].total = total; else out.push({ date: s.date, total }) }
  return out
}
