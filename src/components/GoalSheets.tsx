import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Goal } from '../db/schema'
import { createGoal, addContribution, removeGoal } from '../db/goals'
import { goalProgress } from '../domain/goals'
import { formatBRL, parseBRL } from '../domain/money'
import { todayStr, dayLabel } from '../utils/date'

export function GoalForm({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const [name, setName] = useState(goal?.name ?? ''); const [target, setTarget] = useState(goal ? String(goal.target / 100).replace('.', ',') : ''); const [saved, setSaved] = useState(''); const [deadline, setDeadline] = useState(goal?.deadline ?? ''); const [err, setErr] = useState('')
  async function save() {
    const t = parseBRL(target); if (!name.trim()) return setErr('Dê um nome à meta.'); if (!t || t <= 0) return setErr('Informe o valor desejado.')
    if (goal) await db.goals.update(goal.id!, { name: name.trim(), target: t, deadline: deadline || undefined })
    else await createGoal({ name: name.trim(), target: t, saved: Math.max(0, parseBRL(saved) ?? 0), deadline: deadline || undefined, date: todayStr() })
    onClose()
  }
  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2>{goal ? 'Editar meta' : 'Nova meta'}</h2>
    <input autoFocus placeholder="Nome (ex.: Comprar notebook)" value={name} onChange={e => setName(e.target.value)} aria-label="Nome" />
    <input inputMode="decimal" placeholder="Valor desejado" value={target} onChange={e => setTarget(e.target.value)} aria-label="Valor desejado" />
    {!goal && <input inputMode="decimal" placeholder="Já guardei (opcional)" value={saved} onChange={e => setSaved(e.target.value)} aria-label="Já guardado" />}
    <label className="mut">Prazo desejado (opcional)</label><input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} aria-label="Prazo" />
    {err && <p className="neg" role="alert">{err}</p>}
    <button className="save" style={{ background: 'var(--blue)' }} onClick={save}>Salvar</button>
  </div></div>
}

export function GoalDetail({ id, onClose, onEdit }: { id: number; onClose: () => void; onEdit: (g: Goal) => void }) {
  const goal = useLiveQuery(() => db.goals.get(id).then(r => r ?? null), [id]); const cs = useLiveQuery(() => db.goalContributions.where('goalId').equals(id).toArray(), [id])
  const [mode, setMode] = useState<null | 1 | -1>(null); const [val, setVal] = useState(''); const [date, setDate] = useState(todayStr()); const [err, setErr] = useState(''); const [del, setDel] = useState(false)
  if (!goal || !cs) return null
  const saved = cs.reduce((t, c) => t + c.amount, 0); const p = goalProgress({ target: goal.target, saved, deadline: goal.deadline }, todayStr())
  async function submit() {
    const c = parseBRL(val); if (!c || c <= 0) return setErr('Informe um valor maior que zero.')
    try { await addContribution(id, c * mode!, date); setMode(null); setVal(''); setErr('') } catch (e) { setErr((e as Error).message) }
  }
  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2>{goal.name}</h2><p className="big">{p.pct}%</p>
    <div className="bar"><i style={{ width: p.pct + '%', background: p.done ? 'var(--green)' : 'var(--blue)' }} /></div>
    <p className="mut">{formatBRL(saved)} de {formatBRL(goal.target)}</p>
    {p.done ? <p className="pos"><b>🎉 Meta concluída!</b></p> : <p>Faltam <b>{formatBRL(p.remaining)}</b>{p.perMonth != null && <> · guarde cerca de <b>{formatBRL(p.perMonth)}</b> por mês até {dayLabel(goal.deadline!)}</>}</p>}
    {p.overdue && <p className="neg" role="alert">⚠️ O prazo ({dayLabel(goal.deadline!)}) já passou.</p>}
    <div className="seg"><button onClick={() => setMode(1)}>Adicionar valor</button><button onClick={() => setMode(-1)}>Retirar valor</button></div>
    {mode && <div className="card" style={{ display: 'grid', gap: 10 }}><b>{mode === 1 ? 'Quanto você guardou?' : 'Quanto vai retirar?'}</b>
      <input autoFocus inputMode="decimal" placeholder="Ex.: 150,00" value={val} onChange={e => setVal(e.target.value)} aria-label="Valor" /><input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Data" />
      {err && <p className="neg" role="alert">{err}</p>}<div className="row"><button className="btn" onClick={() => { setMode(null); setErr('') }}>Cancelar</button><button className="btn on" onClick={submit}>Confirmar</button></div></div>}
    <b>Histórico</b>{[...cs].sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0)).map(c => <div className="row" key={c.id} style={{ alignItems: 'center' }}><span className="grow">{c.amount > 0 ? '⬆️ Guardado' : '⬇️ Retirado'}<small className="mut" style={{ display: 'block' }}>{dayLabel(c.date)}</small></span><b className={c.amount > 0 ? 'pos' : 'neg'}>{formatBRL(Math.abs(c.amount))}</b></div>)}
    <button className="btn" onClick={() => onEdit(goal)}>Editar meta</button>
    {del ? <div className="row"><button className="btn" onClick={() => setDel(false)}>Cancelar</button><button className="btn" style={{ background: 'var(--red)', color: '#fff' }} onClick={async () => { await removeGoal(id); onClose() }}>Confirmar exclusão</button></div> : <button className="btn" onClick={() => setDel(true)}>Excluir meta</button>}
    <button className="save" style={{ background: 'var(--blue)' }} onClick={onClose}>Fechar</button>
  </div></div>
}
