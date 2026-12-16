import { db } from './schema'
// Metas são um acompanhamento: guardar valor numa meta não altera o saldo disponível.
export const createGoal = (g: { name: string; target: number; saved: number; deadline?: string; date: string }) =>
  db.transaction('rw', db.goals, db.goalContributions, async () => {
    const id = await db.goals.add({ name: g.name, target: g.target, deadline: g.deadline, createdAt: g.date })
    if (g.saved > 0) await db.goalContributions.add({ goalId: id, amount: g.saved, date: g.date }); return id
  })
export const addContribution = (goalId: number, amount: number, date: string) => db.transaction('rw', db.goals, db.goalContributions, async () => {
  if (!amount) throw new Error('Informe um valor.')
  const saved = (await db.goalContributions.where('goalId').equals(goalId).toArray()).reduce((t, c) => t + c.amount, 0)
  if (saved + amount < 0) throw new Error('Você não pode retirar mais do que já guardou.')
  await db.goalContributions.add({ goalId, amount, date })
})
export const removeGoal = (id: number) => db.transaction('rw', db.goals, db.goalContributions, async () => { await db.goalContributions.where('goalId').equals(id).delete(); await db.goals.delete(id) })
