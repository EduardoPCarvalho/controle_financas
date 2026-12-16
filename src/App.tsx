import { useState, useEffect } from 'react'
import Home from './pages/Home'
import Transactions from './pages/Transactions'
import Investments from './pages/Investments'
import Goals from './pages/Goals'
import Reports from './pages/Reports'
import Profile from './pages/Profile'
import TxForm from './components/TxForm'
import { usePrefs, useProfile } from './db/hooks'
import { setCurrency } from './domain/money'
import type { Tx } from './domain/balance'

const tabs = [['home', '🏠', 'Início'], ['tx', '⇅', 'Movimentações'], ['add', '+', ''], ['inv', '📈', 'Investimentos'], ['me', '👤', 'Perfil']] as const
const extra: Record<string, string> = { reports: 'Relatórios', goals: 'Metas' }

export default function App() {
  const [tab, setTab] = useState('home'); const [sheet, setSheet] = useState(false)
  const [form, setForm] = useState<{ type: Tx['type']; tx?: Tx } | null>(null); const [toast, setToast] = useState('')
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200) }
  const [theme, setTheme] = useState(localStorage.getItem('theme') ?? 'dark')
  const prefs = usePrefs(); const profile = useProfile(); setCurrency(prefs.currency)
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme) }, [theme])
  const label = tabs.find(t => t[0] === tab)?.[2] ?? extra[tab] ?? ''
  return <>
    <main key={prefs.currency}>
      <h1>{tab === 'home' ? `Olá${profile.name ? ', ' + profile.name : ''} 👋` : label}</h1>
      {tab === 'home' ? <Home go={setTab} add={type => setForm({ type })} edit={t => setForm({ type: t.type, tx: t })} />
        : tab === 'tx' ? <Transactions onEdit={t => setForm({ type: t.type, tx: t })} />
        : tab === 'inv' ? <Investments /> : tab === 'goals' ? <Goals /> : tab === 'reports' ? <Reports />
        : <Profile theme={theme} setTheme={setTheme} go={setTab} />}
    </main>
    {sheet && <div className="sheet" onClick={() => setSheet(false)}><div>
      <button style={{ background: 'var(--green)' }} onClick={() => setForm({ type: 'income' })}>Adicionar receita</button>
      <button style={{ background: 'var(--red)' }} onClick={() => setForm({ type: 'expense' })}>Adicionar despesa</button></div></div>}
    {form && <TxForm {...form} onClose={() => { setForm(null); setSheet(false) }} onSaved={say} />}
    {toast && <div className="toast" role="status">{toast}</div>}
    <nav>{tabs.map(([k, i, l]) => k === 'add'
      ? <button key={k} className="add" aria-label="Adicionar" onClick={() => setSheet(true)}>+</button>
      : <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}><span>{i}</span>{l}</button>)}</nav>
  </>
}
