import { useProfile, usePrefs, saveProfile, savePrefs } from '../db/hooks'
function resize(file: File): Promise<string> {
  return new Promise((res, rej) => { const img = new Image(); const url = URL.createObjectURL(file)
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const m = Math.min(img.width, img.height)
      c.getContext('2d')!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 256, 256); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8)) }
    img.onerror = () => rej(new Error('Imagem inválida')); img.src = url })
}
export default function ProfileCard({ theme, setTheme }: { theme: string; setTheme: (t: string) => void }) {
  const p = useProfile(); const pr = usePrefs(); if (!p.ready || !pr.ready) return null
  return <div className="card" style={{ display: 'grid', gap: 12 }}>
    <div className="row" style={{ alignItems: 'center' }}>
      <span className="ico" style={{ width: 64, height: 64, borderRadius: '50%', overflow: 'hidden', fontSize: 28 }}>{p.photo ? <img src={p.photo} alt="Foto de perfil" width={64} height={64} /> : '👤'}</span>
      <label className="btn" style={{ display: 'grid', placeItems: 'center', cursor: 'pointer' }}>Foto<input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { await saveProfile({ photo: await resize(f) }) } catch { /* imagem inválida */ } }} /></label>
      {p.photo && <button className="btn" onClick={() => saveProfile({ photo: undefined })}>Remover</button>}</div>
    <input placeholder="Seu nome" defaultValue={p.name} onBlur={e => saveProfile({ name: e.target.value.trim() })} aria-label="Nome" />
    <label className="mut">Moeda</label>
    <select value={pr.currency} onChange={e => savePrefs({ currency: e.target.value })} aria-label="Moeda"><option value="BRL">Real (R$)</option><option value="USD">Dólar (US$)</option><option value="EUR">Euro (€)</option></select>
    <button className="btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>Tema: {theme === 'dark' ? 'escuro' : 'claro'} (tocar para trocar)</button>
  </div>
}
