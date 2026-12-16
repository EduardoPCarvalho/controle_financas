import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '../src/db/schema'
import { encryptWithPassword, decryptWithPassword } from '../src/services/crypto'
import { buildBackup, packBackup, parseBackupFile, validateBackup, restoreBackup, NeedPassword } from '../src/services/backup'
import { enableProtection, lockWithoutReload, unlock, isUnlocked, isProtected, disableProtection } from '../src/services/security'
const clear = () => Promise.all(db.tables.map(t => t.clear()))
const tx = (amount: number) => ({ type: 'expense' as const, amount, date: '2026-12-01', categoryId: 'lazer', description: 'Cinema' })

describe('criptografia', () => {
  it('cifra e decifra com a senha certa; senha errada falha', async () => {
    const p = await encryptWithPassword('segredo123', { a: 1 }); expect(JSON.stringify(p)).not.toContain('"a"')
    expect(await decryptWithPassword('segredo123', p)).toEqual({ a: 1 }); await expect(decryptWithPassword('errada', p)).rejects.toThrow('Senha incorreta')
  })
})
describe('backup e restauração', () => {
  beforeEach(clear)
  it('backup protegido exige a senha e devolve os mesmos dados', async () => {
    await db.transactions.add(tx(1500)); const file = await packBackup('minhasenha')
    await expect(parseBackupFile(file)).rejects.toBeInstanceOf(NeedPassword); await expect(parseBackupFile(file, 'outra')).rejects.toThrow('Senha incorreta')
    const b = await parseBackupFile(file, 'minhasenha'); expect((b.tables.transactions as { amount: number }[])[0].amount).toBe(1500)
  })
  it('rejeita arquivos estranhos, corrompidos ou de versão futura, sem alterar nada', async () => {
    await db.transactions.add(tx(100))
    expect(() => validateBackup({ foo: 1 })).toThrow('não é um backup'); expect(() => validateBackup({ app: 'meu-dinheiro', version: 99, tables: {} })).toThrow('Versão')
    expect(() => validateBackup({ app: 'meu-dinheiro', version: 1, tables: { transactions: [{ ...tx(1), amount: 1.5 }] } })).toThrow('corrompido')
    await expect(parseBackupFile('não é json')).rejects.toThrow('não é um backup'); expect(await db.transactions.count()).toBe(1)
  })
  it('substituir apaga o que existe e restaura o backup', async () => {
    await db.transactions.add(tx(100)); const b = await buildBackup(); await db.transactions.add(tx(200)); await restoreBackup(b, 'replace')
    expect((await db.transactions.toArray()).map(t => t.amount)).toEqual([100])
  })
  it('mesclar soma os dados e religa investimentos aos seus aportes', async () => {
    const id = await db.investments.add({ name: 'CDB', institution: 'X', type: 'CDB', startDate: '2026-12-01', currentValue: 1000 })
    await db.investmentMoves.add({ investmentId: id, kind: 'aporte', amount: 1000, date: '2026-12-01' }); await db.transactions.add(tx(100))
    const b = await buildBackup(); await restoreBackup(b, 'merge')
    expect(await db.transactions.count()).toBe(2); const invs = await db.investments.toArray(); expect(invs).toHaveLength(2)
    const moves = await db.investmentMoves.toArray(); expect(moves.map(m => m.investmentId).sort()).toEqual(invs.map(i => i.id).sort())
  })
})
describe('senha e cofre', () => {
  it('bloquear apaga os dados legíveis; só a senha certa os traz de volta', async () => {
    await clear(); await db.transactions.add(tx(777)); await enableProtection('segredo123'); expect(isProtected() && isUnlocked()).toBe(true)
    await lockWithoutReload(); expect(isUnlocked()).toBe(false); await db.open(); expect(await db.transactions.count()).toBe(0)
    await expect(unlock('errada12')).rejects.toThrow('Senha incorreta'); expect(await db.transactions.count()).toBe(0)
    await unlock('segredo123'); expect(isUnlocked()).toBe(true); expect((await db.transactions.toArray())[0].amount).toBe(777)
    await expect(disableProtection('errada12')).rejects.toThrow(); await disableProtection('segredo123'); expect(isProtected()).toBe(false)
  })
})
