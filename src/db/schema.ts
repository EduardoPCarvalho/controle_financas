import Dexie, { type Table } from 'dexie'
import type { Tx, InvMove, Transfer } from '../domain/balance'
import type { Category } from '../domain/categories'
export interface Investment { id?: number; name: string; institution: string; type: string; startDate: string; currentValue: number; notes?: string }
export interface Setting { key: string; value: unknown }
export class AppDB extends Dexie {
  transactions!: Table<Tx, number>
  investments!: Table<Investment, number>
  investmentMoves!: Table<InvMove, number>
  settings!: Table<Setting, string>
  transfers!: Table<Transfer, number>
  categories!: Table<Category, string>
  constructor(name = 'meu-dinheiro') {
    super(name)
    this.version(1).stores({
      transactions: '++id, type, date, categoryId',
      investments: '++id, type',
      investmentMoves: '++id, investmentId, date',
      settings: 'key',
    })
    this.version(2).stores({ categories: 'id, type' })
    this.version(3).stores({ transfers: '++id, date' })
  }
}
export const db = new AppDB()
