import { useState } from 'react'
import { db, type Investment } from '../db/schema'
import { createInvestment } from '../db/investments'
import { parseBRL } from '../domain/money'
import { todayStr } from '../utils/date'
export const INV_TYPES = ['CDB', 'Tesouro Direto', 'LCI/LCA', 'Ações', 'Fundos imobiliários', 'Fundos de investimento', 'Poupança', 'Outros']

export default function InvForm({ inv, onClose }: { inv?: Investment; onClose: () => void }) {
  const [name, setName] = useState(inv?.name ?? ''); const [inst, setInst] = useState(inv?.institution ?? ''); const [type, setType] = useState(inv?.type ?? INV_TYPES[0])
  const [amount, setAmount] = useState(''); const [date, setDate] = useState(todayStr()); const [before, setBefore] = useState(false); const [notes, setNotes] = useState(inv?.notes ?? ''); const [err, setErr] = useState('')
  async function save() {
    if (!name.trim()) return setErr('Dê um nome ao investimento.')
    if (inv) { await db.investments.update(inv.id!, { name: name.trim(), institution: inst.trim(), type, notes: notes.trim() || undefined }); return onClose() }
    const c = parseBRL(amount); if (!c || c <= 0) return setErr('Informe o valor aplicado.')
    await createInvestment({ name: name.trim(), institution: inst.trim(), type, startDate: date, amount: c, notes: notes.trim() || undefined, fromBalance: !before }); onClose()
  }
  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2>{inv ? 'Editar investimento' : 'Novo investimento'}</h2>
    <input autoFocus placeholder="Nome (ex.: CDB 110% CDI)" value={name} onChange={e => setName(e.target.value)} aria-label="Nome" />
    <input placeholder="Instituição (ex.: Nubank)" value={inst} onChange={e => setInst(e.target.value)} aria-label="Instituição" />
    <select value={type} onChange={e => setType(e.target.value)} aria-label="Tipo">{INV_TYPES.map(t => <option key={t}>{t}</option>)}</select>
    {!inv && <>
      <div className="row"><input inputMode="decimal" placeholder="Valor aplicado" value={amount} onChange={e => setAmount(e.target.value)} aria-label="Valor aplicado" /><input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Data da aplicação" /></div>
      <label className="check"><input type="checkbox" checked={before} onChange={e => setBefore(e.target.checked)} />Já estava investido antes de eu usar o app (não descontar do saldo)</label></>}
    <input placeholder="Observações (opcional)" value={notes} onChange={e => setNotes(e.target.value)} aria-label="Observações" />
    {err && <p className="neg" role="alert">{err}</p>}
    <button className="save" style={{ background: 'var(--blue)' }} onClick={save}>Salvar</button>
  </div></div>
}
