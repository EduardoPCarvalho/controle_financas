const p = (n: number) => String(n).padStart(2, '0')
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }
export const thisMonth = () => todayStr().slice(0, 7)
export function shiftPeriod(period: string, n: number) {
  if (period.length === 4) return String(+period + n)
  const [y, m] = period.split('-').map(Number); const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}`
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const periodLabel = (period: string) => period.length === 4 ? period : `${MESES[+period.slice(5) - 1]} de ${period.slice(0, 4)}`
export const dayLabel = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`
export const shortMonth = (m: string) => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+m.slice(5) - 1]
