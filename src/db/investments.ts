import { db } from './schema'
import { todayStr } from '../utils/date'
const T = () => [db.investments, db.investmentMoves, db.investmentSnapshots] as const
async function snap(investmentId: number, date: string, value: number) {
  const ex = await db.investmentSnapshots.where('investmentId').equals(investmentId).and(s => s.date === date).first()
  if (ex) await db.investmentSnapshots.update(ex.id!, { value }); else await db.investmentSnapshots.add({ investmentId, date, value })
}
export interface NewInvestment { name: string; institution: string; type: string; startDate: string; amount: number; notes?: string; fromBalance: boolean }
export const createInvestment = (i: NewInvestment) => db.transaction('rw', ...T(), async () => {
  const id = await db.investments.add({ name: i.name, institution: i.institution, type: i.type, startDate: i.startDate, currentValue: i.amount, notes: i.notes })
  await db.investmentMoves.add({ investmentId: id, kind: 'aporte', amount: i.amount, date: i.startDate, fromBalance: i.fromBalance }); await snap(id, i.startDate, i.amount); return id
})
export const addMove = (id: number, kind: 'aporte' | 'resgate', amount: number, date: string) => db.transaction('rw', ...T(), async () => {
  const inv = await db.investments.get(id); if (!inv) throw new Error('Investimento não encontrado')
  if (amount <= 0) throw new Error('Informe um valor maior que zero.')
  if (kind === 'resgate' && amount > inv.currentValue) throw new Error('O resgate é maior que o saldo atual do investimento.')
  const value = inv.currentValue + (kind === 'aporte' ? amount : -amount)
  await db.investmentMoves.add({ investmentId: id, kind, amount, date }); await db.investments.update(id, { currentValue: value }); await snap(id, todayStr(), value)
})
export const setBalance = (id: number, value: number) => db.transaction('rw', ...T(), async () => {
  if (value < 0) throw new Error('O saldo não pode ser negativo.'); await db.investments.update(id, { currentValue: value }); await snap(id, todayStr(), value)
})
export const removeInvestment = (id: number) => db.transaction('rw', ...T(), async () => {
  await db.investmentMoves.where('investmentId').equals(id).delete(); await db.investmentSnapshots.where('investmentId').equals(id).delete(); await db.investments.delete(id)
})
