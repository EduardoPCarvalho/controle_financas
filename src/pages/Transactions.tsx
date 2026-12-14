import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { useCategories, usePrefs } from '../db/hooks'
import { applyFilters, type Filters } from '../domain/filters'
import { formatBRL, parseBRL } from '../domain/money'
import { PAYMENTS } from '../domain/categories'
import { accountOf, type Tx } from '../domain/balance'
import { thisMonth, shiftPeriod, periodLabel, dayLabel } from '../utils/date'

export default function Transactions({ onEdit }: { onEdit: (t: Tx) => void }) {
  const txs = useLiveQuery(() => db.transactions.toArray(), []); const { all, find } = useCategories(); const prefs = usePrefs()
  const [f, setF] = useState<Filters>({ type: 'all', period: thisMonth() }); const [open, setOpen] = useState(false)
  const [min, setMin] = useState(''); const [max, setMax] = useState('')
  if (!txs) return <p className="mut">Carregando…</p>
  const list = applyFilters(txs, f); const custom = !!(f.from || f.to)
  const inc = list.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const exp = list.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const days = list.reduce<Record<string, Tx[]>>((m, t) => ((m[t.date] ||= []).push(t), m), {})
  const set = (p: Partial<Filters>) => setF({ ...f, ...p })
  const active = !!(f.account || f.categoryId || f.payment || f.from || f.to || f.min != null || f.max != null)
  const pays = [...new Set([...PAYMENTS.expense, ...PAYMENTS.income])]

  return <>
    <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
      <button className="btn sm" disabled={custom} onClick={() => set({ period: shiftPeriod(f.period, -1) })} aria-label="Período anterior">‹</button>
      <b>{custom ? 'Período personalizado' : periodLabel(f.period)}</b>
      <button className="btn sm" disabled={custom} onClick={() => set({ period: shiftPeriod(f.period, 1) })} aria-label="Próximo período">›</button></div>
    <div className="seg">{([['all', 'Todas'], ['income', 'Receitas'], ['expense', 'Despesas']] as const).map(([k, l]) =>
      <button key={k} className={f.type === k ? 'on' : ''} onClick={() => set({ type: k })}>{l}</button>)}</div>
    <div className="row" style={{ marginTop: 12 }}>
      <input placeholder="Buscar descrição" value={f.text ?? ''} onChange={e => set({ text: e.target.value })} aria-label="Buscar" />
      <button className={'btn' + (active ? ' on' : '')} onClick={() => setOpen(true)}>Filtros</button></div>
    <div className="row"><div className="card"><p className="mut">Recebido</p><b className="pos">{formatBRL(inc)}</b></div>
      <div className="card"><p className="mut">Gasto</p><b className="neg">{formatBRL(exp)}</b></div></div>
    {list.length === 0 && <div className="card"><b>Nenhuma movimentação</b><p className="mut">{txs.length ? 'Nada encontrado com esses filtros.' : 'Toque em + para registrar a primeira.'}</p></div>}
    {Object.entries(days).map(([d, items]) => <div key={d}><p className="mut day">{dayLabel(d)}</p>
      <div className="card list">{items.map(t => { const c = find(t.categoryId); return <button key={t.id} className="item" onClick={() => onEdit(t)}>
        <span className="ico">{c?.icon ?? '📦'}</span><span className="grow"><b>{t.description}</b><small className="mut">{c?.name ?? 'Sem categoria'}{t.payment ? ' · ' + t.payment : ''}{prefs.split ? (accountOf(t) === 'cash' ? ' · 💵' : ' · 🏦') : ''}</small></span>
        <b className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '−'}{formatBRL(t.amount)}</b></button> })}</div></div>)}

    {open && <div className="sheet" onClick={() => setOpen(false)}><div className="form" onClick={e => e.stopPropagation()}>
      <h2>Filtros</h2>
      <div className="seg"><button className={f.period.length === 7 ? 'on' : ''} onClick={() => set({ period: f.period.slice(0, 4) + '-' + thisMonth().slice(5) })}>Mês</button>
        <button className={f.period.length === 4 ? 'on' : ''} onClick={() => set({ period: f.period.slice(0, 4) })}>Ano</button></div>
      <div className="row"><input type="date" value={f.from ?? ''} onChange={e => set({ from: e.target.value || undefined })} aria-label="De" />
        <input type="date" value={f.to ?? ''} onChange={e => set({ to: e.target.value || undefined })} aria-label="Até" /></div>
      <select value={f.categoryId ?? ''} onChange={e => set({ categoryId: e.target.value || undefined })} aria-label="Categoria"><option value="">Todas as categorias</option>
        {all.filter(c => f.type === 'all' || c.type === f.type).map(c => <option key={c.id} value={c.id}>{c.icon} {c.name} ({c.type === 'income' ? 'receita' : 'despesa'})</option>)}</select>
      {prefs.split && <select value={f.account ?? ''} onChange={e => set({ account: (e.target.value || undefined) as Filters['account'] })} aria-label="Onde está o dinheiro"><option value="">Em mãos e no banco</option><option value="cash">💵 Em mãos</option><option value="bank">🏦 Banco</option></select>}
      <select value={f.payment ?? ''} onChange={e => set({ payment: e.target.value || undefined })} aria-label="Forma de pagamento"><option value="">Todas as formas</option>{pays.map(p => <option key={p}>{p}</option>)}</select>
      <div className="row"><input inputMode="decimal" placeholder="Valor mín." value={min} onChange={e => { setMin(e.target.value); set({ min: parseBRL(e.target.value) ?? undefined }) }} aria-label="Valor mínimo" />
        <input inputMode="decimal" placeholder="Valor máx." value={max} onChange={e => { setMax(e.target.value); set({ max: parseBRL(e.target.value) ?? undefined }) }} aria-label="Valor máximo" /></div>
      <button className="btn" onClick={() => { setMin(''); setMax(''); setF({ type: f.type, period: f.period }) }}>Limpar filtros</button>
      <button className="save" style={{ background: 'var(--blue)' }} onClick={() => setOpen(false)}>Ver {list.length} resultado{list.length === 1 ? '' : 's'}</button>
    </div></div>}
  </>
}
