import { useState } from 'react'
import { db } from '../db/schema'
import { useCategories } from '../db/hooks'
export default function CategoryManager() {
  const { all } = useCategories(); const custom = all.filter(c => c.custom)
  const [type, setType] = useState<'expense' | 'income'>('expense'); const [icon, setIcon] = useState(''); const [name, setName] = useState('')
  const [del, setDel] = useState<string | null>(null); const [used, setUsed] = useState(0)
  async function ask(id: string) { setUsed(await db.transactions.where('categoryId').equals(id).count()); setDel(id) }
  async function remove(id: string, t: string) {
    const fallback = t === 'income' ? 'outros-r' : 'outros-d'
    await db.transaction('rw', db.transactions, db.categories, async () => { await db.transactions.where('categoryId').equals(id).modify({ categoryId: fallback }); await db.categories.delete(id) }); setDel(null)
  }
  async function add() { const n = name.trim(); if (!n) return; await db.categories.put({ id: 'c_' + Date.now(), name: n, icon: icon || '🏷️', type, custom: true }); setName(''); setIcon('') }
  return <div className="card" style={{ display: 'grid', gap: 10 }}>
    <b>Categorias personalizadas</b><small className="mut">As categorias padrão não podem ser alteradas.</small>
    {custom.length === 0 && <p className="mut">Você ainda não criou nenhuma.</p>}
    {custom.map(c => <div key={c.id}><div className="row" style={{ alignItems: 'center' }}>
      <input style={{ flex: '0 0 60px' }} defaultValue={c.icon} onBlur={e => db.categories.update(c.id, { icon: e.target.value || '🏷️' })} aria-label="Ícone" />
      <input defaultValue={c.name} onBlur={e => e.target.value.trim() && db.categories.update(c.id, { name: e.target.value.trim() })} aria-label="Nome da categoria" />
      <span className="mut" style={{ alignSelf: 'center' }}>{c.type === 'income' ? 'receita' : 'despesa'}</span>
      <button className="btn" style={{ width: 'auto' }} aria-label="Excluir categoria" onClick={() => ask(c.id)}>✕</button></div>
      {del === c.id && <div className="card"><p>{used ? `${used} movimentaç${used === 1 ? 'ão usa' : 'ões usam'} esta categoria e ${used === 1 ? 'passará' : 'passarão'} para "Outros".` : 'Excluir esta categoria?'}</p>
        <div className="row"><button className="btn" onClick={() => setDel(null)}>Cancelar</button><button className="btn" style={{ background: 'var(--red)', color: '#fff' }} onClick={() => remove(c.id, c.type)}>Confirmar</button></div></div>}</div>)}
    <div className="row"><input style={{ flex: '0 0 60px' }} placeholder="🏷️" value={icon} onChange={e => setIcon(e.target.value)} aria-label="Ícone" /><input placeholder="Nova categoria" value={name} onChange={e => setName(e.target.value)} aria-label="Nome da nova categoria" /></div>
    <div className="row"><select value={type} onChange={e => setType(e.target.value as 'expense' | 'income')} aria-label="Tipo"><option value="expense">Despesa</option><option value="income">Receita</option></select><button className="btn on" style={{ width: 'auto' }} onClick={add}>Criar</button></div>
  </div>
}
