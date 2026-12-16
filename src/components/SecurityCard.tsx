import { useState } from 'react'
import { isProtected, enableProtection, changePassword, disableProtection, lock } from '../services/security'
export default function SecurityCard() {
  const [prot, setProt] = useState(isProtected()); const [mode, setMode] = useState<null | 'on' | 'change' | 'off'>(null)
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [c, setC] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false)
  const reset = () => { setMode(null); setA(''); setB(''); setC(''); setErr('') }
  async function submit() {
    setErr(''); setBusy(true)
    try {
      if (mode === 'on') { if (a.length < 6) throw new Error('Use pelo menos 6 caracteres.'); if (a !== b) throw new Error('As senhas não conferem.'); await enableProtection(a); setProt(true); setOk('Proteção ativada. O app pedirá a senha ao abrir e após 1 minuto em segundo plano.') }
      else if (mode === 'change') { if (b.length < 6) throw new Error('Use pelo menos 6 caracteres.'); if (b !== c) throw new Error('As senhas não conferem.'); await changePassword(a, b); setOk('Senha alterada.') }
      else { await disableProtection(a); setProt(false); setOk('Proteção removida.') }
      reset()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const pw = (v: string, set: (s: string) => void, label: string, auto: string) => <input type="password" autoComplete={auto} placeholder={label} value={v} onChange={e => set(e.target.value)} aria-label={label} />
  return <div className="card" style={{ display: 'grid', gap: 10 }}>
    <b>🔒 Senha e proteção dos dados</b>
    <p className="mut">{prot ? 'Proteção ativa: os dados ficam criptografados no aparelho enquanto o app está bloqueado.' : 'Opcional. Com senha, seus dados ficam criptografados (AES-256) quando o app está bloqueado. A senha não é guardada em lugar nenhum.'}</p>
    {ok && <p className="pos" role="status">{ok}</p>}
    {!mode && (prot ? <><button className="btn on" onClick={() => lock()}>Bloquear agora</button><button className="btn" onClick={() => { setOk(''); setMode('change') }}>Alterar senha</button><button className="btn" onClick={() => { setOk(''); setMode('off') }}>Remover senha</button></>
      : <button className="btn" onClick={() => { setOk(''); setMode('on') }}>Criar senha</button>)}
    {mode && <>
      {mode === 'on' && <p className="neg">Se esquecer a senha, os dados não podem ser recuperados. Faça um backup antes.</p>}
      {mode === 'on' && <>{pw(a, setA, 'Nova senha (mín. 6 caracteres)', 'new-password')}{pw(b, setB, 'Repita a senha', 'new-password')}</>}
      {mode === 'change' && <>{pw(a, setA, 'Senha atual', 'current-password')}{pw(b, setB, 'Nova senha (mín. 6 caracteres)', 'new-password')}{pw(c, setC, 'Repita a nova senha', 'new-password')}</>}
      {mode === 'off' && pw(a, setA, 'Senha atual', 'current-password')}
      {err && <p className="neg" role="alert">{err}</p>}
      <div className="row"><button className="btn" onClick={reset}>Cancelar</button><button className="btn on" disabled={busy} onClick={submit}>{busy ? 'Aguarde…' : 'Confirmar'}</button></div></>}
  </div>
}
