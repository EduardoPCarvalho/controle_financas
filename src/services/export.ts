import type { Tx } from '../domain/balance'
import { accountOf } from '../domain/balance'
import type { Cents } from '../domain/money'
import { formatBRL } from '../domain/money'
import { dayLabel } from '../utils/date'

export interface ReportData {
  label: string; txs: Tx[]; catName: (id: string) => string
  summary: { income: Cents; expense: Cents; savings: Cents; topExpense?: { categoryId: string; amount: Cents }; topIncome?: { categoryId: string; amount: Cents } }
  monthly: { month: string; income: Cents; expense: Cents; balance: Cents }[]; expCats: { categoryId: string; amount: Cents; pct: number }[]
}
export const brNum = (c: Cents) => (c / 100).toFixed(2).replace('.', ',')
const safe = (s: string) => /^[=+\-@\t\r]/.test(s) ? "'" + s : s // evita fórmulas maliciosas ao abrir no Excel
const q = (s: string) => /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
const acc = (t: Tx) => accountOf(t) === 'cash' ? 'Em mãos' : 'Banco'
const rows = (d: ReportData) => d.txs.map(t => [dayLabel(t.date), t.type === 'income' ? 'Receita' : 'Despesa', safe(t.description), d.catName(t.categoryId), t.payment ?? '', acc(t), brNum(t.amount), safe(t.notes ?? '')])
export function transactionsCSV(d: ReportData) {
  return '\ufeff' + [['Data', 'Tipo', 'Descrição', 'Categoria', 'Forma de pagamento', 'Conta', 'Valor', 'Observações'], ...rows(d)].map(r => r.map(q).join(';')).join('\r\n')
}
export function save(data: BlobPart, name: string, type: string) {
  const a = document.createElement('a'); const url = URL.createObjectURL(new Blob([data], { type })); a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500)
}
const ml = (m: string) => m.slice(5) + '/' + m.slice(0, 4)

async function excel(d: ReportData) {
  const XLSX = await import('xlsx'); const wb = XLSX.utils.book_new(); const n = (c: Cents) => c / 100; const add = (name: string, aoa: unknown[][]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), name)
  add('Resumo', [['Período', d.label], ['Receitas', n(d.summary.income)], ['Despesas', n(d.summary.expense)], ['Saldo do período', n(d.summary.savings)], ['Maior gasto', d.summary.topExpense ? d.catName(d.summary.topExpense.categoryId) : '-'], ['Maior fonte de receita', d.summary.topIncome ? d.catName(d.summary.topIncome.categoryId) : '-']])
  add('Por mês', [['Mês', 'Receitas', 'Despesas', 'Saldo'], ...d.monthly.map(m => [ml(m.month), n(m.income), n(m.expense), n(m.balance)])])
  add('Gastos por categoria', [['Categoria', 'Valor', '%'], ...d.expCats.map(c => [d.catName(c.categoryId), n(c.amount), c.pct])])
  add('Movimentações', [['Data', 'Tipo', 'Descrição', 'Categoria', 'Forma de pagamento', 'Conta', 'Valor', 'Observações'], ...d.txs.map(t => [dayLabel(t.date), t.type === 'income' ? 'Receita' : 'Despesa', safe(t.description), d.catName(t.categoryId), t.payment ?? '', acc(t), n(t.amount), safe(t.notes ?? '')])])
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
}
async function pdf(d: ReportData) {
  const { jsPDF } = await import('jspdf'); const doc = new jsPDF(); let y = 18
  const s = (x: string) => x.replace(/[\u00a0\u202f]/g, ' ').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '')
  const m = (c: Cents) => s(formatBRL(c))
  const line = (l: string, r = '', bold = false) => { if (y > 280) { doc.addPage(); y = 18 } doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.text(s(l), 14, y); if (r) doc.text(s(r), 196, y, { align: 'right' }); y += 6.5 }
  doc.setFontSize(18); line('Relatorio financeiro', '', true); doc.setFontSize(11); line('Periodo: ' + d.label); y += 3
  line('Receitas', m(d.summary.income)); line('Despesas', m(d.summary.expense)); line('Saldo do periodo', m(d.summary.savings), true)
  if (d.summary.topExpense) line('Maior gasto: ' + d.catName(d.summary.topExpense.categoryId), m(d.summary.topExpense.amount))
  if (d.summary.topIncome) line('Maior fonte de receita: ' + d.catName(d.summary.topIncome.categoryId), m(d.summary.topIncome.amount))
  y += 4; line('Por mes', '', true); d.monthly.forEach(x => line(`${ml(x.month)}   receitas ${m(x.income)}   despesas ${m(x.expense)}`, m(x.balance)))
  y += 4; line('Gastos por categoria', '', true); d.expCats.forEach(c => line(`${d.catName(c.categoryId)} (${c.pct}%)`, m(c.amount)))
  y += 4; line('Movimentacoes', '', true); d.txs.forEach(t => line(`${dayLabel(t.date)}  ${t.description.slice(0, 34)}  [${d.catName(t.categoryId)}]`, (t.type === 'income' ? '+' : '-') + m(t.amount)))
  return doc.output('arraybuffer')
}
export async function exportReport(kind: 'pdf' | 'csv' | 'xlsx', d: ReportData) {
  const name = 'relatorio-' + d.label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()
  if (kind === 'csv') save(transactionsCSV(d), name + '.csv', 'text/csv;charset=utf-8')
  else if (kind === 'xlsx') save(await excel(d), name + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  else save(await pdf(d), name + '.pdf', 'application/pdf')
}

import { investmentStats } from '../domain/investments'
import type { Investment } from '../db/schema'
import type { InvMove } from '../domain/balance'
export function investmentsCSV(invs: Investment[], moves: InvMove[]) {
  const head = ['Nome', 'Instituição', 'Tipo', 'Data da aplicação', 'Valor atual', 'Aplicado', 'Resgatado', 'Lucro', 'Rentabilidade (%)', 'Observações']
  const body = invs.map(i => { const s = investmentStats(moves.filter(m => m.investmentId === i.id), i.currentValue)
    return [safe(i.name), safe(i.institution), i.type, dayLabel(i.startDate), brNum(s.current), brNum(s.applied), brNum(s.redeemed), brNum(s.profit), String(s.returnPct).replace('.', ','), safe(i.notes ?? '')] })
  return '\ufeff' + [head, ...body].map(r => r.map(q).join(';')).join('\r\n')
}
