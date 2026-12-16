// Dinheiro sempre em centavos inteiros: sem erros de ponto flutuante.
export type Cents = number
export function parseBRL(input: string): Cents | null {
  const s = input.replace(/[R$\s.]/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null
  const neg = s.startsWith('-'); const [i, f = ''] = s.replace('-', '').split('.')
  const c = parseInt(i, 10) * 100 + parseInt(f.padEnd(2, '0'), 10)
  return neg ? -c : c
}
let cur = 'BRL'
export const setCurrency = (c: string) => { cur = c }
export const formatBRL = (c: Cents) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: cur }).format(c / 100)
