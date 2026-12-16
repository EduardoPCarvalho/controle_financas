import { describe, it, expect } from 'vitest'
import { parseBRL, formatBRL } from '../src/domain/money'
import { monthSummary, availableBalance, totalApplied, netWorth, type Tx, type InvMove } from '../src/domain/balance'
import { AppDB } from '../src/db/schema'

const tx = (type: Tx['type'], amount: number, date: string): Tx => ({ type, amount, date, categoryId: 'x', description: 'd' })
describe('dinheiro', () => {
  it('converte texto em centavos sem erro de ponto flutuante', () => {
    expect(parseBRL('R$ 1.234,56')).toBe(123456)
    expect(parseBRL('0,1')).toBe(10)
    expect(parseBRL('abc')).toBeNull()
    expect(parseBRL('19,99')! + parseBRL('0,01')!).toBe(2000)
  })
  it('formata em reais', () => expect(formatBRL(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56'))
})
describe('regras financeiras', () => {
  const txs = [tx('income', 300000, '2026-12-05'), tx('expense', 120000, '2026-12-10'), tx('expense', 5000, '2026-11-30')]
  const moves: InvMove[] = [{ investmentId: 1, kind: 'aporte', amount: 50000, date: '2026-12-11' }, { investmentId: 1, kind: 'resgate', amount: 10000, date: '2026-12-12' }]
  it('resumo mensal ignora aportes e outros meses', () => {
    expect(monthSummary(txs, '2026-12')).toEqual({ income: 300000, expense: 120000, savings: 180000 })
  })
  it('saldo desconta aportes e soma resgates uma vez só', () => {
    expect(availableBalance(0, txs, moves)).toBe(300000 - 125000 - 50000 + 10000)
  })
  it('total aplicado e patrimônio', () => {
    expect(totalApplied(moves)).toBe(40000)
    expect(netWorth(135000, 42000)).toBe(177000)
  })
})
describe('persistência', () => {
  it('salva e relê dados no IndexedDB', async () => {
    const db = new AppDB('teste')
    await db.transactions.add(tx('income', 1000, '2026-12-01'))
    expect((await db.transactions.toArray())[0].amount).toBe(1000)
  })
})

import { applyFilters } from '../src/domain/filters'
describe('filtros', () => {
  const t = (type: Tx['type'], amount: number, date: string, categoryId: string, description: string, payment = 'Pix'): Tx => ({ type, amount, date, categoryId, description, payment })
  const all = [t('expense', 5000, '2026-12-03', 'lazer', 'Cinema'), t('expense', 20000, '2026-12-20', 'alimentacao', 'Mercado', 'Crédito'), t('income', 300000, '2026-12-05', 'salario', 'Salário'), t('expense', 9000, '2026-11-10', 'lazer', 'Show')]
  it('filtra por mês e ordena do mais recente', () => {
    expect(applyFilters(all, { type: 'all', period: '2026-12' }).map(x => x.description)).toEqual(['Mercado', 'Salário', 'Cinema'])
  })
  it('filtra por ano, tipo, categoria e forma de pagamento', () => {
    expect(applyFilters(all, { type: 'expense', period: '2026', categoryId: 'lazer' })).toHaveLength(2)
    expect(applyFilters(all, { type: 'all', period: '2026-12', payment: 'Crédito' })).toHaveLength(1)
  })
  it('filtra por período personalizado, valor e texto sem acento', () => {
    expect(applyFilters(all, { type: 'all', period: '2026-12', from: '2026-11-01', to: '2026-12-04' })).toHaveLength(2)
    expect(applyFilters(all, { type: 'all', period: '2026-12', min: 10000, max: 250000 }).map(x => x.description)).toEqual(['Mercado'])
    expect(applyFilters(all, { type: 'all', period: '2026', text: 'salario' })).toHaveLength(1)
  })
})
describe('edição e exclusão', () => {
  it('edita, exclui e guarda categoria personalizada', async () => {
    const db = new AppDB('teste2'); const id = await db.transactions.add(tx('expense', 1000, '2026-12-01'))
    await db.transactions.put({ ...tx('expense', 2500, '2026-12-01'), id }); expect((await db.transactions.get(id))!.amount).toBe(2500)
    await db.transactions.delete(id); expect(await db.transactions.count()).toBe(0)
    await db.categories.put({ id: 'c_1', name: 'Pet', icon: '🐶', type: 'expense', custom: true }); expect((await db.categories.get('c_1'))!.name).toBe('Pet')
  })
})

import { accountBalances, accountOf, type Transfer } from '../src/domain/balance'
describe('dinheiro em mãos x banco', () => {
  const t = (type: Tx['type'], amount: number, payment: string, account?: 'cash' | 'bank'): Tx => ({ type, amount, date: '2026-12-01', categoryId: 'x', description: 'd', payment, account })
  const txs = [t('income', 100000, 'Pix'), t('expense', 3000, 'Dinheiro'), t('expense', 7000, 'Pix'), t('expense', 500, 'Pix', 'cash')]
  const moves: InvMove[] = [{ investmentId: 1, kind: 'aporte', amount: 20000, date: '2026-12-02' }]
  const trs: Transfer[] = [{ from: 'bank', to: 'cash', amount: 15000, date: '2026-12-03' }]
  it('sem conta definida, segue a forma de pagamento', () => { expect(accountOf(txs[1])).toBe('cash'); expect(accountOf(txs[2])).toBe('bank'); expect(accountOf(txs[3])).toBe('cash') })
  it('separa as contas e a soma bate com o saldo total', () => {
    const a = accountBalances({ cash: 1000, bank: 5000 }, txs, moves, trs)
    expect(a).toEqual({ cash: 1000 - 3000 - 500 + 15000, bank: 5000 + 100000 - 7000 - 20000 - 15000 })
    expect(a.cash + a.bank).toBe(availableBalance(6000, txs, moves))
  })
  it('filtra por conta e guarda saque no banco local', async () => {
    expect(applyFilters(txs, { type: 'all', period: '2026-12', account: 'cash' })).toHaveLength(2)
    const db = new AppDB('teste3'); await db.transfers.add(trs[0]); expect((await db.transfers.toArray())[0].amount).toBe(15000)
  })
})

import { monthlySeries, categoryBreakdown, budgetStatus, limitFor } from '../src/domain/dashboard'
describe('painel e limites', () => {
  const x = (type: Tx['type'], amount: number, date: string, categoryId: string): Tx => ({ type, amount, date, categoryId, description: 'd' })
  const txs = [x('expense', 6000, '2026-12-02', 'a'), x('expense', 2000, '2026-12-09', 'b'), x('expense', 2000, '2026-12-10', 'a'), x('income', 50000, '2026-12-05', 'sal'), x('expense', 900, '2026-11-30', 'a')]
  it('série mensal cobre os últimos meses, inclusive virada de ano', () => {
    const s = monthlySeries(txs, '2026-12', 3)
    expect(s.map(m => m.month)).toEqual(['2026-10', '2026-11', '2026-12']); expect(s[2]).toEqual({ month: '2026-12', income: 50000, expense: 10000 })
    expect(monthlySeries([], '2026-01', 2).map(m => m.month)).toEqual(['2025-12', '2026-01'])
  })
  it('gastos por categoria: ordenados, só despesas do mês, com porcentagem', () => {
    expect(categoryBreakdown(txs, '2026-12')).toEqual([{ categoryId: 'a', amount: 8000, pct: 80 }, { categoryId: 'b', amount: 2000, pct: 20 }])
  })
  it('limite: níveis, restante e limite próprio do mês', () => {
    expect(budgetStatus(120000, 200000)).toEqual({ pct: 60, remaining: 80000, level: 'ok' })
    expect(budgetStatus(160000, 200000)!.level).toBe('warn'); expect(budgetStatus(200000, 200000)!.level).toBe('over')
    expect(budgetStatus(250000, 200000)!.remaining).toBe(-50000); expect(budgetStatus(100, 0)).toBeNull()
    expect(limitFor({ monthly: 100, months: { '2026-12': 300 }, categories: {} }, '2026-12')).toBe(300); expect(limitFor({ monthly: 100, months: {}, categories: {} }, '2026-11')).toBe(100)
  })
})
