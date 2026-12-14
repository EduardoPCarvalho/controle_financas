import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { parseBRL, formatBRL } from '../domain/money'
import { todayStr, dayLabel } from '../utils/date'

export default function TransferSheet({ onClose }: { onClose: () => void }) {
  const list = useLiveQuery(() => db.transfers.orderBy('date').reverse().limit(5).toArray(), [])
  const [dir, setDir] = useState<'withdraw' | 'deposit'>('withdraw'); const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayStr()); const [msg, setMsg] = useState(''); const [del, setDel] = useState<number | null>(null)
  async function save() {
    const c = parseBRL(amount); if (!c || c <= 0) return setMsg('Informe um valor maior que zero.')
    await db.transfers.add({ from: dir === 'withdraw' ? 'bank' : 'cash', to: dir === 'withdraw' ? 'cash' : 'bank', amount: c, date })
    setAmount(''); setMsg('Registrado ✓')
  }
  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2>Sacar ou depositar</h2>
    <p className="mut">Move dinheiro entre o banco e as cédulas em mãos. Não conta como receita nem despesa.</p>
    <div className="seg"><button className={dir === 'withdraw' ? 'on' : ''} onClick={() => setDir('withdraw')}>🏦 → 💵 Sacar</button><button className={dir === 'deposit' ? 'on' : ''} onClick={() => setDir('deposit')}>💵 → 🏦 Depositar</button></div>
    <input inputMode="decimal" placeholder="Valor (ex.: 100)" value={amount} onChange={e => setAmount(e.target.value)} className="amount" aria-label="Valor" />
    <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Data" />
    {msg && <p className="mut" role="status">{msg}</p>}
    <button className="save" style={{ background: 'var(--blue)' }} onClick={save}>Registrar</button>
    {list?.map(t => <div className="row" key={t.id} style={{ alignItems: 'center' }}>
      <span className="grow">{t.from === 'bank' ? '🏦 → 💵 Saque' : '💵 → 🏦 Depósito'} · {formatBRL(t.amount)}<small className="mut" style={{ display: 'block' }}>{dayLabel(t.date)}</small></span>
      {del === t.id ? <button className="btn" onClick={async () => { await db.transfers.delete(t.id!); setDel(null) }}>Confirmar</button> : <button className="btn" aria-label="Excluir" onClick={() => setDel(t.id!)}>✕</button>}</div>)}
    <button className="btn" onClick={onClose}>Fechar</button>
  </div></div>
}
