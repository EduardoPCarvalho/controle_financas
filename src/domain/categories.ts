export interface Category { id: string; name: string; icon: string; type: 'income' | 'expense'; custom?: boolean }
const mk = (type: Category['type'], list: [string, string, string][]): Category[] => list.map(([id, name, icon]) => ({ id, name, icon, type }))
export const DEFAULT_CATEGORIES: Category[] = [
  ...mk('expense', [['alimentacao', 'Alimentação', '🍽️'], ['transporte', 'Transporte', '🚌'], ['moradia', 'Moradia', '🏠'], ['saude', 'Saúde', '💊'], ['educacao', 'Educação', '🎓'], ['lazer', 'Lazer', '🎮'], ['compras', 'Compras', '🛍️'], ['assinaturas', 'Assinaturas', '🔁'], ['contas', 'Contas e serviços', '💡'], ['viagens', 'Viagens', '✈️'], ['outros-d', 'Outros', '📦']]),
  ...mk('income', [['salario', 'Salário', '💼'], ['estagio', 'Estágio', '🧑‍💻'], ['freelance', 'Freelance', '🧾'], ['renda-extra', 'Renda extra', '✨'], ['vendas', 'Vendas', '🏷️'], ['reembolsos', 'Reembolsos', '↩️'], ['outros-r', 'Outros', '📦']]),
]
export const PAYMENTS = { expense: ['Dinheiro', 'Pix', 'Débito', 'Crédito', 'Boleto'], income: ['Pix', 'Transferência', 'Dinheiro', 'Outro'] }
