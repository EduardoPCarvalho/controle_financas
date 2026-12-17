# 💰 Meu Dinheiro

Aplicativo de **controle financeiro pessoal**, feito primeiro para o celular (*mobile-first*) e instalável como PWA. Todos os dados ficam **no próprio aparelho**: não há servidor, conta online nem banco de dados na nuvem.

🔗 **Acesse o app:** [controle-financas-orcin.vercel.app](https://controle-financas-orcin.vercel.app/)

<!-- Dica: adicione aqui capturas de tela do app (pasta docs/ ou images/) para deixar o README mais atraente. -->

---

## ✨ Funcionalidades

### Início (painel)
- Saldo disponível, ganhos e gastos do mês, quanto sobrou e total investido
- Seletor de mês e ano
- Gráfico de receitas x despesas (6 ou 12 meses)
- **"Onde estou gastando?"**: gráfico e lista de categorias com ícone, valor, porcentagem e barra de progresso
- Últimas movimentações e atalhos rápidos
- Limite de gastos do mês com barra de progresso e alertas visuais (aviso a partir de 80% e alerta ao atingir o limite)

### Movimentações
- Cadastro rápido de receitas e despesas (só valor e categoria são obrigatórios)
- Edição e exclusão com confirmação
- Filtros combinados: mês, ano, período personalizado, categoria, forma de pagamento, valor, descrição e conta
- Categorias padrão com ícones e categorias personalizadas

### Dinheiro em mãos x banco (opcional)
- Separação entre cédulas em mãos e dinheiro no banco, com saldo inicial
- Saque e depósito entre as duas partes (não contam como receita nem despesa)

### Investimentos
- CDB, Tesouro Direto, LCI/LCA, ações, fundos imobiliários, fundos de investimento, poupança e outros
- Aportes, resgates e atualização manual de saldo (sem cotações inventadas)
- Lucro, rentabilidade, distribuição da carteira, evolução do patrimônio e rentabilidade por investimento

### Metas financeiras
- Valor desejado, valor guardado, prazo, porcentagem e barra de progresso
- Quanto guardar por mês para chegar ao prazo

### Relatórios
- Período por mês, ano ou intervalo personalizado
- Receitas, despesas, saldo, maior gasto e maior fonte de receita
- Comparação entre meses, evolução do saldo e gastos por categoria
- Exportação em **PDF**, **CSV** e **Excel**

### Perfil, segurança e dados
- Nome, foto opcional, moeda (real, dólar ou euro) e tema claro ou escuro
- **Senha opcional** com criptografia dos dados
- **Backup e restauração** em JSON, com opção de proteger o arquivo com senha
- Exportação de movimentações e investimentos em CSV
- Limpeza de dados com confirmação

---

## 🧮 Regras de cálculo

- Valores guardados em **centavos inteiros**, evitando erros de arredondamento.
- **Saldo disponível** = saldo inicial + receitas − despesas − aportes + resgates.
- **Economia do mês** = receitas − despesas de consumo (aportes não entram).
- **Patrimônio** = saldo disponível + valor atual dos investimentos.
- **Lucro de um investimento** = valor atual + resgatado − aplicado. **Rentabilidade** = lucro ÷ aplicado.
- Atualizar o saldo de um investimento não altera o saldo disponível, então nada é contado em duplicidade.
- Metas são apenas um acompanhamento e não alteram o saldo disponível.

---

## 🔒 Privacidade e segurança

- **Nenhuma informação financeira é enviada para servidores.** Os dados ficam no IndexedDB do navegador, em cada aparelho.
- Com a senha ativada, uma cópia dos dados é criptografada com **AES-256-GCM**, usando uma chave derivada da senha com **PBKDF2 (SHA-256, 310.000 iterações)** pela Web Crypto API. A senha não é armazenada.
- Ao bloquear, a versão legível dos dados é apagada do aparelho. O app bloqueia ao abrir e depois de 1 minuto em segundo plano.
- Backups são **validados antes de qualquer alteração**: um arquivo corrompido ou de outro programa não modifica seus dados.
- Textos que começam com `=`, `+`, `-` ou `@` são protegidos nas exportações CSV e Excel contra injeção de fórmulas.

> ⚠️ **Se você esquecer a senha, não é possível recuperar os dados.** Faça backups com frequência.

---

## 🛠️ Tecnologias

| Área | Tecnologia |
|---|---|
| Interface | React 18 + TypeScript |
| Build | Vite |
| Banco local | IndexedDB com Dexie.js |
| Gráficos | Recharts |
| PWA e offline | vite-plugin-pwa (Service Worker + manifest) |
| Criptografia | Web Crypto API (PBKDF2 + AES-GCM) |
| Exportação | jsPDF (PDF), SheetJS (Excel) e CSV nativo |
| Testes | Vitest + fake-indexeddb |

---

## 🚀 Como rodar localmente

Requisitos: [Node.js](https://nodejs.org) 20 ou superior.

```bash
# 1. instalar as dependências
npm install

# 2. iniciar em modo de desenvolvimento
npm run dev
# abre em http://localhost:5173

# 3. rodar os testes
npm test

# 4. gerar a versão de produção (pasta dist/)
npm run build
```

---

## ☁️ Publicação

O projeto é um site estático. Qualquer hospedagem com **HTTPS** serve (Vercel, Netlify, Cloudflare Pages, GitHub Pages). Na Vercel, o framework Vite é detectado sozinho:

- **Build command:** `npm run build`
- **Output directory:** `dist`

> A instalação como PWA e o uso offline exigem HTTPS, que essas hospedagens já oferecem.

---

## 📁 Estrutura do projeto

```
src/
  components/   formulários, folhas e cartões reutilizáveis
  pages/        Início, Movimentações, Investimentos, Metas, Relatórios, Perfil
  domain/       regras financeiras puras (dinheiro, saldo, filtros, metas, relatórios)
  db/           esquema do Dexie, hooks e operações no banco
  services/     criptografia, cofre com senha, backup e exportação
  utils/        datas e formatações
tests/          testes de cálculos, filtros, banco, backup e criptografia
public/icons/   ícones do PWA
```

As regras financeiras ficam em `domain/`, sem depender de tela nem de banco, para serem testadas isoladamente.

---

## ⚠️ Limitações conhecidas

- Os dados existem **apenas no aparelho e no endereço** onde o app é usado. Limpar os dados do navegador, ou o navegador apagar sites pouco usados (comum no iPhone), pode apagar tudo. Instale o app na tela inicial e faça backups.
- Mudar de endereço (por exemplo, para um domínio próprio) começa com os dados vazios: faça um backup antes e use **Restaurar backup** no novo endereço.
- Aportes e resgates de investimentos não podem ser editados individualmente. Para corrigir, registre o movimento contrário ou ajuste o saldo.
- Não há cotações em tempo real: os valores dos investimentos são atualizados manualmente.
- Se o navegador fechar de repente com a senha ativa, os dados podem ficar legíveis no aparelho até o próximo desbloqueio e bloqueio. A proteção por senha não substitui o bloqueio de tela do celular.
- Sincronização entre aparelhos não existe nesta versão. Use backup e restauração para levar os dados de um aparelho a outro.

---

## 🤝 Contribuindo

Sugestões e relatos de problemas são bem-vindos: abra uma *issue* descrevendo o que aconteceu, o aparelho e o navegador usados.

## 📄 Licença

Consulte o arquivo [LICENSE](./LICENSE).
