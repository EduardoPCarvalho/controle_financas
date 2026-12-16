import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Investment } from '../db/schema'
import { addMove, setBalance, removeInvestment } from '../db/investments'
import { investmentStats } from '../domain/investments'
import { formatBRL, parseBRL } from '../domain/money'
import { todayStr, dayLabel } from '../utils/date'

export default function InvDetail({ id, onClose, onEdit }: { id: number; onClose: () => void; onEdit: (i: Investment) => void }) {
  const inv = useLiveQuery(() => db.investments.get(id).then(r => r ?? null), [id]); const moves = useLiveQuery(() => db.investmentMoves.where('investmentId').equals(id).toArray(), [id])
  const [mode, setMode] = useState<null | 'aporte' | 'resgate' | 'saldo'>(null); const [val, setVal] = useState(''); const [date, setDate] = useState(todayStr()); const [err, setErr] = useState(''); const [del, setDel] = useState(false)
  if (!inv || !moves) return null
  const s = investmentStats(moves, inv.currentValue); const sorted = [...moves].sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0))
  async function submit() {
    const c = parseBRL(val); if (c == null) return setErr('Informe um valor válido.')
    try { if (mode === 'saldo') await setBalance(id, c); else await addMove(id, mode!, c, date); setMode(null); setVal(''); setErr('') } catch (e) { setErr((e as Error).message) }
  }
  const titles = { aporte: 'Valor do aporte', resgate: 'Valor do resgate', saldo: 'Saldo atual do investimento' }
  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2>{inv.name}</h2><p className="mut">{inv.institution || 'Sem instituição'} · {inv.type} · desde {dayLabel(inv.startDate)}</p>
    <p className="big">{formatBRL(s.current)}</p>
    <div className="row"><div className="card"><p className="mut">Aplicado</p><b>{formatBRL(s.applied)}</b></div><div className="card"><p className="mut">Resgatado</p><b>{formatBRL(s.redeemed)}</b></div></div>
    <div className="row"><div className="card"><p className="mut">Lucro</p><b className={s.profit >= 0 ? 'pos' : 'neg'}>{formatBRL(s.profit)}</b></div><div className="card"><p className="mut">Rentabilidade</p><b className={s.profit >= 0 ? 'pos' : 'neg'}>{s.returnPct.toLocaleString('pt-BR')}%</b></div></div>
    {inv.notes && <p className="mut">{inv.notes}</p>}
    <div className="seg"><button onClick={() => setMode('aporte')}>Aportar</button><button onClick={() => setMode('resgate')}>Resgatar</button><button onClick={() => { setMode('saldo'); setVal('') }}>Atualizar saldo</button></div>
    {mode && <div className="card" style={{ display: 'grid', gap: 10 }}><b>{titles[mode]}</b>
      <input autoFocus inputMode="decimal" placeholder="Ex.: 500,00" value={val} onChange={e => setVal(e.target.value)} aria-label={titles[mode]} />
      {mode !== 'saldo' && <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Data" />}
      {mode === 'saldo' && <small className="mut">Use para registrar o rendimento. Não altera seu saldo disponível.</small>}
      {err && <p className="neg" role="alert">{err}</p>}
      <div className="row"><button className="btn" onClick={() => { setMode(null); setErr('') }}>Cancelar</button><button className="btn on" onClick={submit}>Confirmar</button></div></div>}
    <b>Histórico de aportes e resgates</b>
    {sorted.map(m => <div className="row" key={m.id} style={{ alignItems: 'center' }}><span className="grow">{m.kind === 'aporte' ? '⬆️ Aporte' : '⬇️ Resgate'}<small className="mut" style={{ display: 'block' }}>{dayLabel(m.date)}{m.fromBalance === false ? ' · já investido antes' : ''}</small></span><b>{formatBRL(m.amount)}</b></div>)}
    <button className="btn" onClick={() => onEdit(inv)}>Editar dados</button>
    {del ? <><p className="neg">Isso apaga o investimento, seus aportes e resgates, e recalcula seu saldo disponível.</p><div className="row"><button className="btn" onClick={() => setDel(false)}>Cancelar</button><button className="btn" style={{ background: 'var(--red)', color: '#fff' }} onClick={async () => { await removeInvestment(id); onClose() }}>Confirmar exclusão</button></div></>
      : <button className="btn" onClick={() => setDel(true)}>Excluir investimento</button>}
    <button className="save" style={{ background: 'var(--blue)' }} onClick={onClose}>Fechar</button>
  </div></div>
}
