import { useState } from 'react'
import { db } from '../db/schema'
import { useCategories, usePrefs } from '../db/hooks'
import { accountOf, type Tx } from '../domain/balance'
import { PAYMENTS } from '../domain/categories'
import { parseBRL, formatBRL } from '../domain/money'
import { todayStr } from '../utils/date'

export default function TxForm({ type, tx, onClose, onSaved }: { type: Tx['type']; tx?: Tx; onClose: () => void; onSaved: (m: string) => void }) {
  const { all } = useCategories(); const cats = all.filter(c => c.type === type)
  const [amount, setAmount] = useState(tx ? formatBRL(tx.amount).replace(/[R$\s\u00a0]/g, '') : '')
  const [desc, setDesc] = useState(tx?.description ?? ''); const [cat, setCat] = useState(tx?.categoryId ?? '')
  const [date, setDate] = useState(tx?.date ?? todayStr()); const [pay, setPay] = useState(tx?.payment ?? PAYMENTS[type][0])
  const [notes, setNotes] = useState(tx?.notes ?? ''); const [err, setErr] = useState(''); const [confirmDel, setConfirmDel] = useState(false)
  const [newCat, setNewCat] = useState<{ name: string; icon: string } | null>(null)
  const prefs = usePrefs(); const [acc, setAcc] = useState<'cash' | 'bank'>(tx ? accountOf(tx) : PAYMENTS[type][0] === 'Dinheiro' ? 'cash' : 'bank')
  const color = type === 'income' ? 'var(--green)' : 'var(--red)'

  async function addCategory() {
    const name = newCat?.name.trim(); if (!name) return
    const id = 'c_' + Date.now(); await db.categories.put({ id, name, icon: newCat!.icon || '🏷️', type, custom: true })
    setCat(id); setNewCat(null)
  }
  async function save() {
    const cents = parseBRL(amount)
    if (!cents || cents <= 0) return setErr('Informe um valor maior que zero.')
    if (!cat) return setErr('Escolha uma categoria.')
    const name = all.find(c => c.id === cat)!.name
    const rec: Tx = { type, amount: cents, date, categoryId: cat, description: desc.trim() || name, payment: pay, account: acc, notes: notes.trim() || undefined }
    if (tx?.id) await db.transactions.put({ ...rec, id: tx.id }); else await db.transactions.add(rec)
    onSaved(tx ? 'Movimentação atualizada' : type === 'income' ? 'Receita adicionada' : 'Despesa adicionada'); onClose()
  }
  async function remove() { await db.transactions.delete(tx!.id!); onSaved('Movimentação excluída'); onClose() }

  return <div className="sheet" onClick={onClose}><div className="form" onClick={e => e.stopPropagation()}>
    <h2 style={{ color }}>{tx ? 'Editar' : 'Nova'} {type === 'income' ? 'receita' : 'despesa'}</h2>
    <input autoFocus inputMode="decimal" placeholder="Valor (ex.: 25,90)" value={amount} onChange={e => setAmount(e.target.value)} className="amount" aria-label="Valor" />
    <div className="chips">{cats.map(c => <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.icon} {c.name}</button>)}
      <button className="chip" onClick={() => setNewCat({ name: '', icon: '' })}>＋ Nova</button></div>
    {newCat && <div className="row"><input style={{ flex: '0 0 64px' }} placeholder="🏷️" value={newCat.icon} onChange={e => setNewCat({ ...newCat, icon: e.target.value })} aria-label="Ícone" />
      <input placeholder="Nome da categoria" value={newCat.name} onChange={e => setNewCat({ ...newCat, name: e.target.value })} aria-label="Nome da categoria" />
      <button className="btn" onClick={addCategory}>Criar</button></div>}
    <input placeholder="Descrição (opcional)" value={desc} onChange={e => setDesc(e.target.value)} aria-label="Descrição" />
    <div className="row"><input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Data" />
      <select value={pay} onChange={e => { setPay(e.target.value); setAcc(e.target.value === 'Dinheiro' ? 'cash' : 'bank') }} aria-label="Forma de pagamento">{PAYMENTS[type].map(p => <option key={p}>{p}</option>)}</select></div>
    {prefs.split && <div className="seg"><button className={acc === 'cash' ? 'on' : ''} onClick={() => setAcc('cash')}>💵 Em mãos</button><button className={acc === 'bank' ? 'on' : ''} onClick={() => setAcc('bank')}>🏦 Banco</button></div>}
    <input placeholder="Observações (opcional)" value={notes} onChange={e => setNotes(e.target.value)} aria-label="Observações" />
    {err && <p className="neg" role="alert">{err}</p>}
    <button className="save" style={{ background: color }} onClick={save}>Salvar</button>
    {tx && (confirmDel
      ? <div className="row"><button className="btn" onClick={() => setConfirmDel(false)}>Cancelar</button><button className="btn" style={{ background: 'var(--red)', color: '#fff' }} onClick={remove}>Confirmar exclusão</button></div>
      : <button className="btn" onClick={() => setConfirmDel(true)}>Excluir movimentação</button>)}
  </div></div>
}
