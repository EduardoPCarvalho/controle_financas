import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts'
import { db, type Investment } from '../db/schema'
import { usePrefs } from '../db/hooks'
import { availableBalance } from '../domain/balance'
import { portfolioStats, investmentStats, byType, portfolioHistory } from '../domain/investments'
import { formatBRL } from '../domain/money'
import InvForm from '../components/InvForm'
import InvDetail from '../components/InvDetail'

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#64748b']
const money = (v: unknown) => formatBRL(Math.round(Number(v) * 100))
const tip = { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--txt)' }
const ax = { fill: 'var(--mut)', fontSize: 11 }

export default function Investments() {
  const invs = useLiveQuery(() => db.investments.toArray(), []); const moves = useLiveQuery(() => db.investmentMoves.toArray(), [])
  const snaps = useLiveQuery(() => db.investmentSnapshots.toArray(), []); const txs = useLiveQuery(() => db.transactions.toArray(), []); const prefs = usePrefs()
  const [form, setForm] = useState<{ inv?: Investment } | null>(null); const [detail, setDetail] = useState<number | null>(null); const [view, setView] = useState<'dist' | 'evo' | 'rent'>('dist')
  if (!invs || !moves || !snaps || !txs) return <p className="mut">Carregando…</p>
  const ps = portfolioStats(invs, moves); const hist = portfolioHistory(snaps); const types = byType(invs)
  const rent = invs.map(i => ({ name: i.name, pct: investmentStats(moves.filter(m => m.investmentId === i.id), i.currentValue).returnPct }))
  const wealth = availableBalance(prefs.initCash + prefs.initBank, txs, moves) + ps.current
  const col = ps.profit >= 0 ? 'pos' : 'neg'
  return <>
    <p className="mut" style={{ marginTop: 12 }}>Patrimônio investido</p><p className="big">{formatBRL(ps.current)}</p>
    <div className="row"><div className="card"><p className="mut">Total aplicado</p><b>{formatBRL(ps.applied)}</b></div><div className="card"><p className="mut">Lucro / prejuízo</p><b className={col}>{formatBRL(ps.profit)}</b></div></div>
    <div className="row"><div className="card"><p className="mut">Rentabilidade</p><b className={col}>{ps.returnPct.toLocaleString('pt-BR')}%</b></div><div className="card"><p className="mut">Patrimônio total</p><b>{formatBRL(wealth)}</b></div></div>
    <button className="save" style={{ marginTop: 14, width: '100%', padding: 16, borderRadius: 16, border: 0, background: 'var(--blue)', color: '#fff', fontSize: 17, fontWeight: 700 }} onClick={() => setForm({})}>＋ Novo investimento</button>

    {invs.length === 0 ? <div className="card"><b>Nenhum investimento ainda</b><p className="mut">Cadastre seu primeiro investimento para acompanhar a carteira, os aportes e a rentabilidade. Os valores são atualizados por você, sem cotações em tempo real.</p></div> : <>
      <div className="card"><div className="seg" style={{ marginTop: 0 }}>{([['dist', 'Distribuição'], ['evo', 'Evolução'], ['rent', 'Rentabilidade']] as const).map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div>
        <div style={{ height: 210, marginTop: 12 }}><ResponsiveContainer width="100%" height="100%">
          {view === 'dist' ? <PieChart><Pie data={types.map(t => ({ name: t.type, value: t.value / 100 }))} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">{types.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={money} contentStyle={tip} /></PieChart>
            : view === 'evo' ? <LineChart data={hist.map(h => ({ name: h.date.slice(8) + '/' + h.date.slice(5, 7), Patrimônio: h.total / 100 }))} margin={{ left: -10, right: 8 }}><XAxis dataKey="name" tickLine={false} axisLine={false} tick={ax} /><YAxis tickLine={false} axisLine={false} width={54} tick={ax} /><Tooltip formatter={money} contentStyle={tip} /><Line type="monotone" dataKey="Patrimônio" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} /></LineChart>
            : <BarChart data={rent} margin={{ left: -14, right: 4 }}><XAxis dataKey="name" tickLine={false} axisLine={false} tick={ax} /><YAxis tickLine={false} axisLine={false} width={46} tick={ax} unit="%" /><Tooltip cursor={{ fill: 'transparent' }} formatter={(v: unknown) => `${v}%`} contentStyle={tip} /><Bar dataKey="pct" radius={[6, 6, 0, 0]}>{rent.map((r, i) => <Cell key={i} fill={r.pct >= 0 ? '#22c55e' : '#ef4444'} />)}</Bar></BarChart>}
        </ResponsiveContainer></div>
        {view === 'dist' && types.map((t, i) => <div className="row" key={t.type} style={{ alignItems: 'center', marginTop: 8 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: COLORS[i % COLORS.length] }} /><span className="grow">{t.type}</span><b>{formatBRL(t.value)}</b><span className="mut">{Math.round(t.value * 100 / ps.current)}%</span></div>)}
        {view === 'evo' && hist.length < 2 && <p className="mut">A evolução aparece conforme você atualiza o saldo dos investimentos em datas diferentes.</p>}</div>

      <div className="card list" style={{ padding: '6px 10px' }}>{invs.map(i => { const st = investmentStats(moves.filter(m => m.investmentId === i.id), i.currentValue); return <button key={i.id} className="item" onClick={() => setDetail(i.id!)}>
        <span className="ico">📈</span><span className="grow"><b>{i.name}</b><small className="mut">{i.institution || 'Sem instituição'} · {i.type}</small></span>
        <span style={{ textAlign: 'right' }}><b style={{ display: 'block' }}>{formatBRL(i.currentValue)}</b><small className={st.profit >= 0 ? 'pos' : 'neg'}>{st.returnPct.toLocaleString('pt-BR')}%</small></span></button> })}</div></>}

    {form && <InvForm inv={form.inv} onClose={() => setForm(null)} />}
    {detail != null && !form && <InvDetail id={detail} onClose={() => setDetail(null)} onEdit={inv => setForm({ inv })} />}
  </>
}
