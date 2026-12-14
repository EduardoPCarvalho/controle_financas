import { useState } from 'react'
import { usePrefs, savePrefs, type Prefs } from '../db/hooks'
import { formatBRL, parseBRL } from '../domain/money'
const fmt = (c: number) => c ? formatBRL(c).replace(/[R$\s\u00a0]/g, '') : ''

function Inner({ p }: { p: Prefs }) {
  const [cash, setCash] = useState(fmt(p.initCash)); const [bank, setBank] = useState(fmt(p.initBank))
  const save = (k: 'initCash' | 'initBank', v: string) => savePrefs({ [k]: Math.max(0, parseBRL(v) ?? 0) })
  return <div className="card" style={{ display: 'grid', gap: 10 }}>
    <b>Dinheiro em mãos e no banco</b>
    <p className="mut">Opcional. Separe as cédulas que você tem em mãos do dinheiro guardado no banco.</p>
    <button className={'btn' + (p.split ? ' on' : '')} aria-pressed={p.split} onClick={() => savePrefs({ split: !p.split })}>{p.split ? 'Separação ativada' : 'Ativar separação'}</button>
    <small className="mut">Saldo inicial: quanto você já tinha antes de começar a usar o app.</small>
    {p.split && <input inputMode="decimal" placeholder="Em mãos (cédulas)" value={cash} onChange={e => setCash(e.target.value)} onBlur={() => save('initCash', cash)} aria-label="Saldo inicial em mãos" />}
    <input inputMode="decimal" placeholder={p.split ? 'No banco' : 'Saldo inicial'} value={bank} onChange={e => setBank(e.target.value)} onBlur={() => save('initBank', bank)} aria-label={p.split ? 'Saldo inicial no banco' : 'Saldo inicial'} />
  </div>
}
export default function SplitSettings() { const p = usePrefs(); return p.ready ? <Inner p={p} /> : null }
