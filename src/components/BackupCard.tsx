import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { useCategories } from '../db/hooks'
import { packBackup, parseBackupFile, restoreBackup, NeedPassword, type Backup } from '../services/backup'
import { transactionsCSV, investmentsCSV, save, type ReportData } from '../services/export'
import { afterBulkChange } from '../services/security'
import { todayStr, dayLabel } from '../utils/date'

export default function BackupCard() {
  const { find } = useCategories(); const lb = useLiveQuery(() => db.settings.get('lastBackup').then(r => (r?.value as string) ?? null), [])
  const persisted = useLiveQuery(async () => (await navigator.storage?.persisted?.()) ?? false, [])
  const [usePw, setUsePw] = useState(false); const [pw, setPw] = useState(''); const [msg, setMsg] = useState('')
  const [file, setFile] = useState(''); const [needPw, setNeedPw] = useState(false); const [rpw, setRpw] = useState(''); const [pending, setPending] = useState<Backup | null>(null); const [askReplace, setAskReplace] = useState(false)
  const [word, setWord] = useState(''); const [clearing, setClearing] = useState(false)
  async function exportJSON() {
    if (usePw && pw.length < 6) return setMsg('Use pelo menos 6 caracteres na senha do arquivo.')
    try { save(await packBackup(usePw ? pw : undefined), `backup-meu-dinheiro-${todayStr()}${usePw ? '-protegido' : ''}.json`, 'application/json'); await db.settings.put({ key: 'lastBackup', value: todayStr() }); setMsg('Backup gerado ✓ Guarde o arquivo fora do aparelho (nuvem, e-mail para você, computador).') } catch { setMsg('Não foi possível gerar o backup.') }
  }
  async function csv(kind: 'tx' | 'inv') {
    try { if (kind === 'tx') save(transactionsCSV({ txs: (await db.transactions.toArray()).sort((a, b) => b.date.localeCompare(a.date)), catName: id => find(id)?.name ?? 'Outros' } as ReportData), `movimentacoes-${todayStr()}.csv`, 'text/csv;charset=utf-8')
      else save(investmentsCSV(await db.investments.toArray(), await db.investmentMoves.toArray()), `investimentos-${todayStr()}.csv`, 'text/csv;charset=utf-8'); setMsg('Arquivo gerado ✓') } catch { setMsg('Não foi possível gerar o arquivo.') }
  }
  async function tryParse(text: string, p?: string) {
    try { setPending(await parseBackupFile(text, p)); setNeedPw(false); setMsg('') } catch (e) { if (e instanceof NeedPassword) { setNeedPw(true); setMsg('Este backup é protegido. Digite a senha do arquivo.') } else setMsg((e as Error).message) }
  }
  async function doRestore(mode: 'replace' | 'merge') {
    try { await restoreBackup(pending!, mode); await afterBulkChange(); setPending(null); setAskReplace(false); setMsg('Backup restaurado ✓') } catch { setMsg('Não foi possível restaurar. Seus dados atuais não foram alterados.') }
  }
  async function clearAll() { await db.transaction('rw', db.tables, async () => { for (const t of db.tables) await t.clear() }); await afterBulkChange(); setClearing(false); setWord(''); setMsg('Todos os dados foram apagados.') }
  const n = (k: string) => (pending?.tables[k] as unknown[] | undefined)?.length ?? 0
  return <div className="card" style={{ display: 'grid', gap: 10 }}>
    <b>💾 Backup e dados</b>
    <p className="mut">Último backup: {lb ? dayLabel(lb) : 'nunca'}. Os dados ficam só neste aparelho: limpar os dados do navegador, ou o próprio navegador apagar sites pouco usados, pode apagar tudo. Faça backup com frequência.</p>
    <small className="mut">{persisted ? '✅ Armazenamento protegido contra limpeza automática.' : 'ℹ️ O navegador ainda não garantiu armazenamento permanente. Instalar o app na tela inicial ajuda.'}</small>
    <label className="check"><input type="checkbox" checked={usePw} onChange={e => setUsePw(e.target.checked)} />Proteger o arquivo de backup com senha</label>
    {usePw && <input type="password" autoComplete="new-password" placeholder="Senha do arquivo (mín. 6)" value={pw} onChange={e => setPw(e.target.value)} aria-label="Senha do arquivo" />}
    <button className="btn on" onClick={exportJSON}>Fazer backup (JSON)</button>
    <div className="row"><button className="btn" onClick={() => csv('tx')}>CSV movimentações</button><button className="btn" onClick={() => csv('inv')}>CSV investimentos</button></div>
    <label className="btn" style={{ textAlign: 'center', cursor: 'pointer' }}>Restaurar backup<input type="file" accept=".json,application/json" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const t = await f.text(); setFile(t); setPending(null); setRpw(''); await tryParse(t) }} /></label>
    {needPw && <><input type="password" placeholder="Senha do arquivo" value={rpw} onChange={e => setRpw(e.target.value)} aria-label="Senha do backup" /><button className="btn on" onClick={() => tryParse(file, rpw)}>Abrir backup</button></>}
    {pending && <div className="card" style={{ display: 'grid', gap: 8 }}><b>Backup de {dayLabel(pending.exportedAt.slice(0, 10))}</b>
      <p className="mut">{n('transactions')} movimentações · {n('investments')} investimentos · {n('goals')} metas · {n('categories')} categorias personalizadas</p>
      <button className="btn" onClick={() => doRestore('merge')}>Mesclar com os dados atuais</button><small className="mut">Soma ao que você já tem. Se algo já existir, ficará duplicado.</small>
      {askReplace ? <><p className="neg">Isso apaga os dados atuais e coloca os do backup no lugar.</p><div className="row"><button className="btn" onClick={() => setAskReplace(false)}>Cancelar</button><button className="btn" style={{ background: 'var(--red)', color: '#fff' }} onClick={() => doRestore('replace')}>Confirmar substituição</button></div></>
        : <button className="btn" onClick={() => setAskReplace(true)}>Substituir tudo pelo backup</button>}
      <button className="btn" onClick={() => { setPending(null); setAskReplace(false) }}>Cancelar</button></div>}
    {msg && <p role="status" className="mut">{msg}</p>}
    {clearing ? <div className="card"><p className="neg"><b>Isso apaga todos os seus dados deste aparelho.</b> Digite APAGAR para confirmar.</p><input value={word} onChange={e => setWord(e.target.value)} aria-label="Confirmação" style={{ margin: '10px 0' }} />
      <div className="row"><button className="btn" onClick={() => { setClearing(false); setWord('') }}>Cancelar</button><button className="btn" disabled={word !== 'APAGAR'} style={{ background: 'var(--red)', color: '#fff' }} onClick={clearAll}>Apagar tudo</button></div></div>
      : <button className="btn" onClick={() => setClearing(true)}>Apagar todos os dados</button>}
  </div>
}
