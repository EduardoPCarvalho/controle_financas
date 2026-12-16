import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts'
import { db } from '../db/schema'
import { useCategories } from '../db/hooks'
import { applyFilters } from '../domain/filters'
import { categoryTotals, monthlyBreakdown, periodSummary, monthDelta } from '../domain/reports'
import { formatBRL } from '../domain/money'
import { thisMonth, shiftPeriod, periodLabel, shortMonth, dayLabel } from '../utils/date'
import { exportReport, type ReportData } from '../services/export'

const money = (v: unknown) => formatBRL(Math.round(Number(v) * 100))
const tip = { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--txt)' }
const ax = { fill: 'var(--mut)', fontSize: 11 }
const mlabel = (m: string) => shortMonth(m) + '/' + m.slice(2, 4)

export default function Reports() {
  const txs = useLiveQuery(() => db.transactions.toArray(), []); const { find } = useCategories()
  const [mode, setMode] = useState<'month' | 'year' | 'custom'>('month'); const [month, setMonth] = useState(thisMonth()); const [year, setYear] = useState(thisMonth().slice(0, 4))
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [view, setView] = useState<'cmp' | 'evo'>('cmp'); const [msg, setMsg] = useState('')
  if (!txs) return <p className="mut">Carregando…</p>
  const range = mode === 'month' ? { from: month + '-01', to: month + '-31' } : mode === 'year' ? { from: year + '-01-01', to: year + '-12-31' } : { from: from || undefined, to: to || undefined }
  const list = applyFilters(txs, { type: 'all', period: '', ...range })
  const label = mode === 'month' ? periodLabel(month) : mode === 'year' ? year : from || to ? `${from ? dayLabel(from) : 'início'} a ${to ? dayLabel(to) : 'hoje'}` : 'Todo o período'
  const name = (id: string) => find(id)?.name ?? 'Outros'
  const sum = periodSummary(list); const monthly = monthlyBreakdown(list); const exp = categoryTotals(list, 'expense')
  const data: ReportData = { label, txs: list, catName: name, summary: sum, monthly, expCats: exp }
  async function run(k: 'pdf' | 'csv' | 'xlsx') { try { await exportReport(k, data); setMsg('Arquivo gerado ✓') } catch { setMsg('Não foi possível gerar o arquivo.') } }

  return <>
    <div className="seg">{([['month', 'Mês'], ['year', 'Ano'], ['custom', 'Período']] as const).map(([k, l]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{l}</button>)}</div>
    {mode === 'month' && <div className="row" style={{ alignItems: 'center', marginTop: 12 }}><button className="btn sm" onClick={() => setMonth(shiftPeriod(month, -1))} aria-label="Mês anterior">‹</button><input type="month" className="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} aria-label="Mês" /><button className="btn sm" onClick={() => setMonth(shiftPeriod(month, 1))} aria-label="Próximo mês">›</button></div>}
    {mode === 'year' && <div className="row" style={{ alignItems: 'center', marginTop: 12 }}><button className="btn sm" onClick={() => setYear(shiftPeriod(year, -1))} aria-label="Ano anterior">‹</button><b className="month" style={{ alignSelf: 'center' }}>{year}</b><button className="btn sm" onClick={() => setYear(shiftPeriod(year, 1))} aria-label="Próximo ano">›</button></div>}
    {mode === 'custom' && <div className="row" style={{ marginTop: 12 }}><input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="De" /><input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="Até" /></div>}

    {list.length === 0 ? <div className="card"><b>Sem movimentações neste período</b><p className="mut">Escolha outro período ou registre receitas e despesas.</p></div> : <>
      <div className="row"><div className="card"><p className="mut">Receitas</p><b className="pos">{formatBRL(sum.income)}</b></div><div className="card"><p className="mut">Despesas</p><b className="neg">{formatBRL(sum.expense)}</b></div></div>
      <div className="card"><p className="mut">Saldo do período (economia)</p><b className={'big ' + (sum.savings >= 0 ? 'pos' : 'neg')}>{formatBRL(sum.savings)}</b>
        {sum.topExpense && <p className="mut" style={{ marginTop: 8 }}>Maior gasto: <b style={{ color: 'var(--txt)' }}>{name(sum.topExpense.categoryId)}</b> ({formatBRL(sum.topExpense.amount)})</p>}
        {sum.topIncome && <p className="mut">Maior fonte de receita: <b style={{ color: 'var(--txt)' }}>{name(sum.topIncome.categoryId)}</b> ({formatBRL(sum.topIncome.amount)})</p>}
        <p className="mut">{list.length} movimentaç{list.length === 1 ? 'ão' : 'ões'} no período</p></div>

      <div className="card"><div className="seg" style={{ marginTop: 0 }}><button className={view === 'cmp' ? 'on' : ''} onClick={() => setView('cmp')}>Comparação</button><button className={view === 'evo' ? 'on' : ''} onClick={() => setView('evo')}>Evolução</button></div>
        <div style={{ height: 200, marginTop: 12 }}><ResponsiveContainer width="100%" height="100%">
          {view === 'cmp' ? <BarChart data={monthly.map(m => ({ name: mlabel(m.month), Receitas: m.income / 100, Despesas: m.expense / 100 }))} margin={{ left: -14, right: 4 }}><XAxis dataKey="name" tickLine={false} axisLine={false} tick={ax} /><YAxis tickLine={false} axisLine={false} width={50} tick={ax} /><Tooltip cursor={{ fill: 'transparent' }} formatter={money} contentStyle={tip} /><Bar dataKey="Receitas" fill="#22c55e" radius={[6, 6, 0, 0]} /><Bar dataKey="Despesas" fill="#ef4444" radius={[6, 6, 0, 0]} /></BarChart>
            : <LineChart data={monthly.map(m => ({ name: mlabel(m.month), 'Saldo acumulado': m.cumulative / 100 }))} margin={{ left: -10, right: 8 }}><XAxis dataKey="name" tickLine={false} axisLine={false} tick={ax} /><YAxis tickLine={false} axisLine={false} width={54} tick={ax} /><Tooltip formatter={money} contentStyle={tip} /><Line type="monotone" dataKey="Saldo acumulado" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} /></LineChart>}
        </ResponsiveContainer></div></div>

      <div className="card"><b>Mês a mês</b>{monthly.map((m, i) => { const d = i > 0 ? monthDelta(monthly[i - 1].expense, m.expense) : null; return <div key={m.month} style={{ marginTop: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><b>{periodLabel(m.month)}</b><b className={m.balance >= 0 ? 'pos' : 'neg'}>{formatBRL(m.balance)}</b></div>
        <small className="mut">Receitas {formatBRL(m.income)} · Despesas {formatBRL(m.expense)}{d != null ? ` (${d > 0 ? '↑' : d < 0 ? '↓' : '='} ${Math.abs(d)}% vs mês anterior)` : ''}</small></div> })}</div>

      <div className="card"><b>Gastos por categoria</b>{exp.length === 0 && <p className="mut">Sem despesas no período.</p>}{exp.map(c => <div key={c.categoryId} style={{ marginTop: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><span>{find(c.categoryId)?.icon ?? '📦'} {name(c.categoryId)} <span className="mut">· {c.pct}%</span></span><b>{formatBRL(c.amount)}</b></div><div className="bar"><i style={{ width: c.pct + '%', background: 'var(--blue)' }} /></div></div>)}</div>

      <div className="card"><b>Exportar relatório</b><p className="mut">Inclui todas as movimentações do período.</p>
        <div className="tiles" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}><button className="tile" onClick={() => run('pdf')}><span>📄</span>PDF</button><button className="tile" onClick={() => run('csv')}><span>🧾</span>CSV</button><button className="tile" onClick={() => run('xlsx')}><span>📗</span>Excel</button></div>
        {msg && <p className="mut" role="status" style={{ marginTop: 8 }}>{msg}</p>}</div></>}
  </>
}
