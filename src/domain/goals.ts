export function goalProgress(g: { target: number; saved: number; deadline?: string }, today: string) {
  const pct = g.target > 0 ? Math.min(100, Math.floor(g.saved * 100 / g.target)) : 0
  const remaining = Math.max(0, g.target - g.saved); const done = g.saved >= g.target
  let perMonth: number | null = null, overdue = false
  if (g.deadline && !done) {
    const days = (Date.parse(g.deadline) - Date.parse(today)) / 86400000
    if (days < 0) overdue = true; else perMonth = Math.ceil(remaining / Math.max(1, Math.ceil(days / 30.4375)))
  }
  return { pct, remaining, done, perMonth, overdue }
}
