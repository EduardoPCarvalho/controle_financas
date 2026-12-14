import { useState, useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db/schema'
import { monthSummary, availableBalance } from './domain/balance'
import { formatBRL } from './domain/money'
import { thisMonth } from './utils/date'
import { usePrefs } from './db/hooks'
import { accountBalances } from './domain/balance'
import TransferSheet from './components/TransferSheet'
import SplitSettings from './components/SplitSettings'
import Transactions from './pages/Transactions'
import TxForm from './components/TxForm'
import type { Tx } from './domain/balance'

const tabs = [['home', '🏠', 'Início'], ['tx', '⇅', 'Movimentações'], ['add', '+', ''], ['inv', '📈', 'Investimentos'], ['me', '👤', 'Perfil']] as const

function Home() {
  const txs = useLiveQuery(() => db.transactions.toArray(), [])
  const moves = useLiveQuery(() => db.investmentMoves.toArray(), [])
  const transfers = useLiveQuery(() => db.transfers.toArray(), []); const prefs = usePrefs(); const [tr, setTr] = useState(false)
  if (!txs || !moves || !transfers) return <p className="mut">Carregando…</p>
  const s = monthSummary(txs, thisMonth())
  return <>
    <p className="mut">Saldo disponível</p><p className="big">{formatBRL(availableBalance(prefs.initCash + prefs.initBank, txs, moves))}</p>
    {prefs.split && (() => { const a = accountBalances({ cash: prefs.initCash, bank: prefs.initBank }, txs, moves, transfers); return <><div className="row"><div className="card"><p className="mut">💵 Em mãos</p><b>{formatBRL(a.cash)}</b></div><div className="card"><p className="mut">🏦 No banco</p><b>{formatBRL(a.bank)}</b></div></div><button className="btn" style={{ marginTop: 12, width: '100%' }} onClick={() => setTr(true)}>Sacar ou depositar</button>{tr && <TransferSheet onClose={() => setTr(false)} />}</> })()}
    <div className="row">
      <div className="card"><p className="mut">Ganhos</p><b className="pos">{formatBRL(s.income)}</b></div>
      <div className="card"><p className="mut">Gastos</p><b className="neg">{formatBRL(s.expense)}</b></div>
    </div>
    {txs.length === 0 && <div className="card"><b>Nada por aqui ainda</b><p className="mut">Toque em + para registrar sua primeira receita ou despesa.</p></div>}
  </>
}

export default function App() {
  const [tab, setTab] = useState('home'); const [sheet, setSheet] = useState(false)
  const [form, setForm] = useState<{ type: Tx['type']; tx?: Tx } | null>(null); const [toast, setToast] = useState('')
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200) }
  const [theme, setTheme] = useState(localStorage.getItem('theme') ?? 'dark')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme) }, [theme])
  const label = tabs.find(t => t[0] === tab)![2]
  return <>
    <main>
      <h1>{tab === 'home' ? 'Olá 👋' : label}</h1>
      {tab === 'home' ? <Home /> : tab === 'tx' ? <Transactions onEdit={t => setForm({ type: t.type, tx: t })} /> : tab === 'me'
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
