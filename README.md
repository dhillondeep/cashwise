<p align="center">
  <img src="public/favicon.svg" alt="Cashwise Logo" width="80" height="80">
</p>

<h1 align="center">Cashwise</h1>

<p align="center">
  A vibe coded modern, AI-powered personal finance tracker built with React and TypeScript.<br>
  Track expenses, analyze spending patterns, import bank statements with AI, and get intelligent insights into your financial habits.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind-38B2AC?style=flat&logo=tailwind-css&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Vibe_Coded-Claude_Code-blueviolet?style=flat" alt="Vibe Coded">
</p>

## ✨ Features

### 📊 Dashboard & Analytics
- **Real-time Overview** — See your income, expenses, and net balance at a glance
- **Interactive Charts** — Click on any chart segment to drill down into transactions
- **Category Breakdown** — Understand where your money goes with pie charts and breakdowns
- **Monthly Comparisons** — Track month-over-month spending patterns with trend indicators
- **Comparison Mode** — Compare spending between two categories or tags side-by-side
- **Burn Rate Analysis** — Monitor your daily spending velocity
- **Savings Rate Tracking** — See your savings percentage and trends
- **Budget vs Actual** — Visualize how actual spending compares to budgets
- **Account Breakdown** — See spending distribution across different accounts

### 🤖 AI-Powered Features
- **Natural Language Analytics** — Ask questions like "Show me food expenses this month" or "Compare dining vs groceries"
- **AI Bulk Transaction Editor** — Edit multiple transactions with natural language commands like "Add Coffee tag to all Starbucks transactions"
- **Smart PDF Import** — Upload bank/credit card statements and let AI extract transactions automatically
- **Multi-Provider Support** — Works with OpenAI, Anthropic (Claude), and Google (Gemini)
- **Per-Feature AI Selection** — Use different AI models for analytics vs PDF import

### 💳 Transaction Management
- **Quick Add** — Fast transaction entry with smart defaults
- **Bulk Import** — Import multiple transactions from PDF statements
- **Bulk Edit** — Select multiple transactions and edit them together
- **AI-Powered Bulk Edit** — Describe changes in plain English and preview before applying
- **Custom Categories** — Create and manage your own expense/income categories
- **Tagging System** — Add multiple tags to transactions for flexible organization
- **Multiple Accounts** — Track spending across different cards and bank accounts

### 📈 Budget & Goals
- **Budget Tracking** — Set weekly, monthly, or yearly spending limits
- **Category Budgets** — Create budgets for specific categories
- **Visual Progress** — See budget utilization with color-coded progress bars
- **Overspending Alerts** — Get warned when you exceed budget limits
- **Savings Goals** — Set and track savings goals with target amounts and deadlines
- **Recurring Contributions** — Automatic goal contributions from available savings
- **Goal Progress Tracking** — Visual progress bars and projected completion dates

### 🗂️ Data Management
- **Multiple Profiles** — Keep personal and business finances separate
- **CSV Export** — Export your data for external analysis
- **Local-First** — Your data stays on your machine with SQLite storage

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/dhillondeep/cashwise.git
   cd cashwise
   ```

2. **Install frontend dependencies**
   ```bash
   npm install
   ```

3. **Install server dependencies**
   ```bash
   cd server
   npm install
   cd ..
   ```

4. **Start the development servers**

   Run both frontend and backend together:
   ```bash
   npm run dev:all
   ```

   Or run them separately in two terminals:
   ```bash
   # Terminal 1: Backend server (required for AI features and data persistence)
   cd server && npm run dev

   # Terminal 2: Frontend
   npm run dev
   ```

5. **Open your browser** at [http://localhost:5173](http://localhost:5173)

### Configure AI Providers

To use AI features (natural language analytics, bulk transaction editing, PDF import):

1. Go to **Settings** → **AI Providers**
2. Add your preferred provider:
   - **OpenAI**: Requires API key from [platform.openai.com](https://platform.openai.com)
   - **Anthropic**: Requires API key from [console.anthropic.com](https://console.anthropic.com)
   - **Google**: Requires API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - **Custom/Self-hosted**: Configure any OpenAI-compatible endpoint with a custom base URL
3. Set one provider as default, or assign specific providers for analytics and PDF import

## 🏗️ Tech Stack

### Frontend
- **React 19** — UI framework with hooks
- **TypeScript** — Type-safe development
- **Vite** — Fast build tool and dev server
- **Tailwind CSS** — Utility-first styling
- **Recharts** — Charting library
- **React Router** — Client-side routing
- **React Hook Form + Zod** — Form handling and validation
- **Lucide React** — Beautiful icons

### Backend
- **Express** — Node.js server for AI proxy
- **better-sqlite3** — Fast SQLite database
- **OpenAI/Anthropic/Google SDKs** — AI provider integrations

## 🔧 Configuration

### Customization

- **Currency**: Change in Settings → Preferences
- **Date Format**: Configurable in Settings
- **Categories**: Add/edit in Settings → Categories
- **Tags**: Manage in Settings → Tags

## 📝 Scripts

### Frontend
```bash
npm run dev       # Start dev server
npm run build     # Production build
npm run preview   # Preview production build
npm run lint      # Run ESLint
```

### Server
```bash
cd server
npm run dev       # Start with hot reload
npm run build     # Compile TypeScript
npm run start     # Run production build
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
