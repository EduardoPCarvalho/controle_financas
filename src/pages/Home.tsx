import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { db } from '../db/schema'
import { useCategories, usePrefs, useBudgets } from '../db/hooks'
import { accountBalances, availableBalance, monthSummary, accountOf, type Tx } from '../domain/balance'
import { applyFilters } from '../domain/filters'
import { monthlySeries, categoryBreakdown, budgetStatus, limitFor } from '../domain/dashboard'
import { formatBRL } from '../domain/money'
import { thisMonth, shiftPeriod, shortMonth, dayLabel, todayStr } from '../utils/date'
import TransferSheet from '../components/TransferSheet'
import BudgetSheet from '../components/BudgetSheet'

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#64748b']
const LEVEL = { ok: 'var(--blue)', warn: '#f59e0b', over: 'var(--red)' }
const money = (v: unknown) => formatBRL(Math.round(Number(v) * 100))
const tip = { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--txt)' }

export default function Home({ go, add, edit }: { go: (t: string) => void; add: (t: Tx['type']) => void; edit: (t: Tx) => void }) {
  const txs = useLiveQuery(() => db.transactions.toArray(), []); const moves = useLiveQuery(() => db.investmentMoves.toArray(), [])
  const transfers = useLiveQuery(() => db.transfers.toArray(), []); const invs = useLiveQuery(() => db.investments.toArray(), [])
  const prefs = usePrefs(); const b = useBudgets(); const { find } = useCategories(); const lb = useLiveQuery(() => db.settings.get('lastBackup').then(r => (r?.value as string) ?? null), [])
  const [month, setMonth] = useState(thisMonth()); const [n, setN] = useState(6); const [tr, setTr] = useState(false); const [bs, setBs] = useState(false)
  if (!txs || !moves || !transfers || !invs || !b.ready) return <p className="mut">Carregando…</p>

  const s = monthSummary(txs, month); const invested = invs.reduce((t, i) => t + i.currentValue, 0)
  const bd = categoryBreakdown(txs, month); const st = budgetStatus(s.expense, limitFor(b, month))
  const last = applyFilters(txs, { type: 'all', period: '' }).slice(0, 5)
  const acc = accountBalances({ cash: prefs.initCash, bank: prefs.initBank }, txs, moves, transfers)

  return <>
    <div className="row" style={{ alignItems: 'center', marginTop: 12 }}>
      <button className="btn sm" onClick={() => setMonth(shiftPeriod(month, -1))} aria-label="Mês anterior">‹</button>
      <input type="month" className="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} aria-label="Mês e ano" />
      <button className="btn sm" onClick={() => setMonth(shiftPeriod(month, 1))} aria-label="Próximo mês">›</button></div>

    <p className="mut" style={{ marginTop: 16 }}>Saldo disponível</p>
    <p className="big">{formatBRL(availableBalance(prefs.initCash + prefs.initBank, txs, moves))}</p>
    {prefs.split && <><div className="row"><div className="card"><p className="mut">💵 Em mãos</p><b>{formatBRL(acc.cash)}</b></div><div className="card"><p className="mut">🏦 No banco</p><b>{formatBRL(acc.bank)}</b></div></div>
      <button className="btn" style={{ marginTop: 12, width: '100%' }} onClick={() => setTr(true)}>Sacar ou depositar</button></>}
    {tr && <TransferSheet onClose={() => setTr(false)} />}

    {lb !== undefined && txs.length > 0 && (!lb || (Date.parse(todayStr()) - Date.parse(lb)) / 864e5 > 30) && <button className="card cardbtn" onClick={() => go('me')}><b>💾 Faça um backup</b><p className="mut">Seus dados ficam só neste aparelho. {lb ? 'Seu último backup tem mais de 30 dias.' : 'Você ainda não fez nenhum backup.'} Toque para fazer agora.</p></button>}
    <div className="tiles">{[['＋', 'Receita', () => add('income')], ['－', 'Despesa', () => add('expense')], ['📈', 'Investir', () => go('inv')], ['📊', 'Relatórios', () => go('reports')], ['🎯', 'Metas', () => go('goals')]].map(([i, l, fn]) =>
      <button key={l as string} className="tile" onClick={fn as () => void}><span>{i as string}</span>{l as string}</button>)}</div>

    <div className="row"><div className="card"><p className="mut">Ganhos</p><b className="pos">{formatBRL(s.income)}</b></div><div className="card"><p className="mut">Gastos</p><b className="neg">{formatBRL(s.expense)}</b></div></div>
    <div className="row"><div className="card"><p className="mut">Sobrou no mês</p><b className={s.savings >= 0 ? 'pos' : 'neg'}>{formatBRL(s.savings)}</b></div><div className="card"><p className="mut">Investido</p><b>{formatBRL(invested)}</b></div></div>

    <button className="card cardbtn" onClick={() => setBs(true)}>
      <b>Limite de gastos do mês</b>
      {st ? <>
        <div className="bar"><i style={{ width: Math.min(st.pct, 100) + '%', background: LEVEL[st.level] }} /></div>
        <p className="mut">Gastou {formatBRL(s.expense)} de {formatBRL(limitFor(b, month))} · {st.remaining >= 0 ? `disponível ${formatBRL(st.remaining)}` : `ultrapassou ${formatBRL(-st.remaining)}`}</p>
        {st.level !== 'ok' && <p role="alert" style={{ color: LEVEL[st.level], fontWeight: 600 }}>{st.level === 'over' ? '🚨 Limite atingido ou ultrapassado' : `⚠️ Atenção: ${st.pct}% do limite já foi usado`}</p>}
      </> : <p className="mut">Toque para definir um limite e acompanhar quanto já usou.</p>}
    </button>
    {bs && <BudgetSheet month={month} onClose={() => setBs(false)} />}

    {txs.length === 0 ? <div className="card"><b>Nada por aqui ainda</b><p className="mut">Toque em + para registrar sua primeira receita ou despesa.</p></div> : <>
      <div className="card"><div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}><b>Receitas x despesas</b>
        <div className="seg" style={{ margin: 0 }}>{[6, 12].map(k => <button key={k} className={n === k ? 'on' : ''} onClick={() => setN(k)}>{k} meses</button>)}</div></div>
        <div style={{ height: 200, marginTop: 10 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlySeries(txs, month, n).map(x => ({ name: shortMonth(x.month), Receitas: x.income / 100, Despesas: x.expense / 100 }))} margin={{ left: -14, right: 4 }}>
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'var(--mut)', fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} width={50} tick={{ fill: 'var(--mut)', fontSize: 11 }} />
          <Tooltip cursor={{ fill: 'transparent' }} formatter={money} contentStyle={tip} />
          <Bar dataKey="Receitas" fill="#22c55e" radius={[6, 6, 0, 0]} /><Bar dataKey="Despesas" fill="#ef4444" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>

      <div className="card"><b>Onde estou gastando?</b>
        {bd.length === 0 ? <p className="mut">Sem despesas neste mês.</p> : <>
          <div style={{ height: 170 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={bd.map(x => ({ name: find(x.categoryId)?.name ?? 'Outros', value: x.amount / 100 }))} dataKey="value" innerRadius={52} outerRadius={78} paddingAngle={2} stroke="none">
            {bd.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={money} contentStyle={tip} /></PieChart></ResponsiveContainer></div>
          {bd.map((x, i) => { const c = find(x.categoryId); const cs = budgetStatus(x.amount, b.categories[x.categoryId] ?? 0); return <div key={x.categoryId} style={{ marginTop: 14 }}>
            <div className="row" style={{ alignItems: 'center' }}><span className="ico">{c?.icon ?? '📦'}</span><span className="grow"><b>{c?.name ?? 'Outros'}</b><small className="mut">{x.pct}% dos gastos</small></span><b>{formatBRL(x.amount)}</b></div>
            <div className="bar"><i style={{ width: x.pct + '%', background: COLORS[i % COLORS.length] }} /></div>
            {cs && cs.level !== 'ok' && <small style={{ color: LEVEL[cs.level] }}>{cs.level === 'over' ? '🚨 Acima do limite desta categoria' : `⚠️ ${cs.pct}% do limite desta categoria`}</small>}</div> })}</>}</div>

      <div className="card"><div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}><b>Últimas movimentações</b><button className="btn" onClick={() => go('tx')}>Ver todas</button></div>
        <div className="list" style={{ padding: 0 }}>{last.map(t => { const c = find(t.categoryId); return <button key={t.id} className="item" onClick={() => edit(t)}>
          <span className="ico">{c?.icon ?? '📦'}</span><span className="grow"><b>{t.description}</b><small className="mut">{c?.name ?? 'Sem categoria'} · {dayLabel(t.date)}{prefs.split ? (accountOf(t) === 'cash' ? ' · 💵' : ' · 🏦') : ''}</small></span>
          <b className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '−'}{formatBRL(t.amount)}</b></button> })}</div></div></>}
  </>
}
