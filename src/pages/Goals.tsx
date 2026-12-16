import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Goal } from '../db/schema'
import { goalProgress } from '../domain/goals'
import { formatBRL } from '../domain/money'
import { todayStr, dayLabel } from '../utils/date'
import { GoalForm, GoalDetail } from '../components/GoalSheets'

export default function Goals() {
  const goals = useLiveQuery(() => db.goals.toArray(), []); const cs = useLiveQuery(() => db.goalContributions.toArray(), [])
  const [form, setForm] = useState<{ goal?: Goal } | null>(null); const [detail, setDetail] = useState<number | null>(null)
  if (!goals || !cs) return <p className="mut">Carregando…</p>
  return <>
    <button className="save" style={{ marginTop: 14, width: '100%', padding: 16, borderRadius: 16, border: 0, background: 'var(--blue)', color: '#fff', fontSize: 17, fontWeight: 700 }} onClick={() => setForm({})}>＋ Nova meta</button>
    {goals.length === 0 && <div className="card"><b>Nenhuma meta ainda</b><p className="mut">Crie objetivos como uma reserva de emergência, uma viagem ou um notebook e acompanhe o progresso.</p></div>}
    {goals.map(g => { const saved = cs.filter(c => c.goalId === g.id).reduce((t, c) => t + c.amount, 0); const p = goalProgress({ target: g.target, saved, deadline: g.deadline }, todayStr())
      return <button key={g.id} className="card cardbtn" onClick={() => setDetail(g.id!)}>
        <div className="row" style={{ justifyContent: 'space-between' }}><b>🎯 {g.name}</b><b className={p.done ? 'pos' : ''}>{p.pct}%</b></div>
        <div className="bar"><i style={{ width: p.pct + '%', background: p.done ? 'var(--green)' : 'var(--blue)' }} /></div>
        <p className="mut">{formatBRL(saved)} de {formatBRL(g.target)}{g.deadline ? ` · prazo ${dayLabel(g.deadline)}` : ''}</p>
        {p.overdue && <small className="neg">⚠️ Prazo vencido</small>}</button> })}
    {form && <GoalForm goal={form.goal} onClose={() => setForm(null)} />}
    {detail != null && !form && <GoalDetail id={detail} onClose={() => setDetail(null)} onEdit={goal => setForm({ goal })} />}
  </>
}
