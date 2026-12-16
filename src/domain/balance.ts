import type { Cents } from './money'
export interface Tx { id?: number; type: 'income' | 'expense'; amount: Cents; date: string; categoryId: string; description: string; payment?: string; notes?: string; account?: Account }
export interface InvMove { id?: number; investmentId: number; kind: 'aporte' | 'resgate'; amount: Cents; date: string; fromBalance?: boolean }
export const monthKey = (date: string) => date.slice(0, 7) // YYYY-MM
const sum = (a: { amount: Cents }[]) => a.reduce((t, x) => t + x.amount, 0)

export function monthSummary(txs: Tx[], month: string) {
  const m = txs.filter(t => monthKey(t.date) === month)
  const income = sum(m.filter(t => t.type === 'income'))
  const expense = sum(m.filter(t => t.type === 'expense'))
  return { income, expense, savings: income - expense } // aportes nunca entram aqui
}
// Saldo = inicial + receitas - despesas - aportes + resgates
export function availableBalance(initial: Cents, txs: Tx[], moves: InvMove[]) {
  return initial + sum(txs.filter(t => t.type === 'income')) - sum(txs.filter(t => t.type === 'expense'))
    - sum(moves.filter(m => m.kind === 'aporte' && m.fromBalance !== false)) + sum(moves.filter(m => m.kind === 'resgate'))
}
export const totalApplied = (moves: InvMove[]) =>
  sum(moves.filter(m => m.kind === 'aporte')) - sum(moves.filter(m => m.kind === 'resgate'))
export const netWorth = (balance: Cents, investmentsCurrent: Cents) => balance + investmentsCurrent

export type Account = 'cash' | 'bank' // cash = cédulas em mãos; bank = dinheiro em banco
export interface Transfer { id?: number; from: Account; to: Account; amount: Cents; date: string }
// Movimentações antigas, sem conta definida, seguem a forma de pagamento
export const accountOf = (t: Tx): Account => t.account ?? (t.payment === 'Dinheiro' ? 'cash' : 'bank')
// Aportes e resgates de investimentos passam sempre pelo banco. Saque/depósito só movem dinheiro entre as contas.
export function accountBalances(initial: { cash: Cents; bank: Cents }, txs: Tx[], moves: InvMove[], transfers: Transfer[]) {
  let cash = initial.cash, bank = initial.bank
  for (const t of txs) { const v = t.type === 'income' ? t.amount : -t.amount; if (accountOf(t) === 'cash') cash += v; else bank += v }
  for (const m of moves) { if (m.kind === 'aporte' && m.fromBalance === false) continue; bank += m.kind === 'aporte' ? -m.amount : m.amount }
  for (const x of transfers) { if (x.from === x.to) continue; if (x.from === 'cash') { cash -= x.amount; bank += x.amount } else { bank -= x.amount; cash += x.amount } }
  return { cash, bank }
}
