import { useEffect, useState } from 'react'
import App from './App'
import { isProtected, isUnlocked, unlock, installAutoLock, resetEverything } from './services/security'

export default function Gate() {
  const [locked, setLocked] = useState(isProtected() && !isUnlocked())
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [forgot, setForgot] = useState(false); const [word, setWord] = useState('')
  useEffect(() => { installAutoLock(); void navigator.storage?.persist?.() }, [])
  if (!locked) return <App />
  async function go() { setBusy(true); setErr(''); try { await unlock(pw); setLocked(false) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) } }
  return <main style={{ paddingTop: '18vh' }}>
    <h1>🔒 Meu Dinheiro</h1><p className="mut" style={{ margin: '8px 0 16px' }}>Digite sua senha para abrir.</p>
    <input type="password" autoFocus autoComplete="current-password" placeholder="Senha" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && pw && go()} aria-label="Senha" />
    {err && <p className="neg" role="alert" style={{ marginTop: 8 }}>{err}</p>}
    <button className="btn on" style={{ width: '100%', marginTop: 12 }} disabled={!pw || busy} onClick={go}>{busy ? 'Desbloqueando…' : 'Desbloquear'}</button>
    {!forgot ? <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={() => setForgot(true)}>Esqueci a senha</button>
      : <div className="card"><p className="neg"><b>Não é possível recuperar os dados sem a senha.</b></p><p className="mut">Você pode apagar tudo e começar do zero (depois, restaure um backup, se tiver). Digite APAGAR para confirmar.</p>
        <input value={word} onChange={e => setWord(e.target.value)} aria-label="Confirmação" style={{ margin: '10px 0' }} />
        <button className="btn" disabled={word !== 'APAGAR'} style={{ background: 'var(--red)', color: '#fff' }} onClick={() => resetEverything()}>Apagar tudo</button></div>}
  </main>
}
