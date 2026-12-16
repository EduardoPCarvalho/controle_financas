import { useBudgets, useCategories, saveBudgets } from '../db/hooks'
import { formatBRL, parseBRL } from '../domain/money'
import { periodLabel } from '../utils/date'
const fmt = (c?: number) => c ? formatBRL(c).replace(/[R$\s\u00a0]/g, '') : ''
const cents = (v: string) => { const x = parseBRL(v); return x && x > 0 ? x : 0 }

export default function BudgetSheet({ month, onClose }: { month: string; onClose: () => void }) {
  const b = useBudgets(); const { all } = useCategories()
  if (!b.ready) return null
  const setMonth = (v: string) => saveBudgets(cur => { const months = { ...cur.months }; const x = cents(v); if (x) months[month] = x; else delete months[month]; return { ...cur, months } })
  const setCat = (id: string, v: string) => saveBudgets(cur => { const categories = { ...cur.categories }; const x = cents(v); if (x) categories[id] = x; else delete categories[id]; return { ...cur, categories } })
  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2>Limites de gastos</h2>
    <label className="mut">Limite de {periodLabel(month)}</label>
    <input inputMode="decimal" placeholder="Ex.: 2000" defaultValue={fmt(b.months[month])} onBlur={e => setMonth(e.target.value)} aria-label="Limite do mês" />
    <label className="mut">Limite padrão (vale para todos os meses sem limite próprio)</label>
    <input inputMode="decimal" placeholder="Ex.: 2000" defaultValue={fmt(b.monthly)} onBlur={e => saveBudgets(cur => ({ ...cur, monthly: cents(e.target.value) }))} aria-label="Limite padrão" />
    <label className="mut">Limite por categoria (opcional, todo mês)</label>
    {all.filter(c => c.type === 'expense').map(c => <div className="row" key={c.id} style={{ alignItems: 'center' }}>
      <span className="grow">{c.icon} {c.name}</span>
      <input style={{ flex: '0 0 130px' }} inputMode="decimal" placeholder="Sem limite" defaultValue={fmt(b.categories[c.id])} onBlur={e => setCat(c.id, e.target.value)} aria-label={'Limite ' + c.name} /></div>)}
    <button className="save" style={{ background: 'var(--blue)' }} onClick={onClose}>Pronto</button>
  </div></div>
}
