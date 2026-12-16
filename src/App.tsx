import { useState, useEffect } from 'react'
import Home from './pages/Home'
import Transactions from './pages/Transactions'
import TxForm from './components/TxForm'
import SplitSettings from './components/SplitSettings'
import type { Tx } from './domain/balance'

const tabs = [['home', '🏠', 'Início'], ['tx', '⇅', 'Movimentações'], ['add', '+', ''], ['inv', '📈', 'Investimentos'], ['me', '👤', 'Perfil']] as const

export default function App() {
  const [tab, setTab] = useState('home'); const [sheet, setSheet] = useState(false)
  const [form, setForm] = useState<{ type: Tx['type']; tx?: Tx } | null>(null); const [toast, setToast] = useState('')
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200) }
  const [theme, setTheme] = useState(localStorage.getItem('theme') ?? 'dark')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme) }, [theme])
  const label = tabs.find(t => t[0] === tab)?.[2] ?? ({ reports: 'Relatórios', goals: 'Metas' } as Record<string, string>)[tab] ?? ''
  return <>
    <main>
      <h1>{tab === 'home' ? 'Olá 👋' : label}</h1>
      {tab === 'home' ? <Home go={setTab} add={type => setForm({ type })} edit={t => setForm({ type: t.type, tx: t })} /> : tab === 'tx' ? <Transactions onEdit={t => setForm({ type: t.type, tx: t })} /> : tab === 'me'
        ? <><div className="card"><button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>Tema: {theme === 'dark' ? 'escuro' : 'claro'}</button></div><SplitSettings /></>
        : <div className="card mut">Esta tela chega nas próximas etapas.</div>}
    </main>
    {sheet && <div className="sheet" onClick={() => setSheet(false)}><div>
      <button style={{ background: 'var(--green)' }} onClick={() => setForm({ type: 'income' })}>Adicionar receita</button>
      <button style={{ background: 'var(--red)' }} onClick={() => setForm({ type: 'expense' })}>Adicionar despesa</button></div></div>}
    {form && <TxForm {...form} onClose={() => setForm(null)} onSaved={say} />}
    {toast && <div className="toast" role="status">{toast}</div>}
    <nav>{tabs.map(([k, i, l]) => k === 'add'
      ? <button key={k} className="add" aria-label="Adicionar" onClick={() => setSheet(true)}>+</button>
      : <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}><span>{i}</span>{l}</button>)}</nav>
  </>
}
