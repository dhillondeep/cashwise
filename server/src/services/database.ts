import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Database path configuration
const DEFAULT_DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = process.env.DATABASE_PATH || path.join(DEFAULT_DB_DIR, 'finances.db');

// Ensure data directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema immediately
db.exec(`
    -- Profiles table
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Settings table (per profile)
    CREATE TABLE IF NOT EXISTS settings (
      profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      currency TEXT DEFAULT 'USD',
      currency_symbol TEXT DEFAULT '$',
      date_format TEXT DEFAULT 'MM/DD/YYYY',
      theme TEXT DEFAULT 'light',
      analytics_provider_id TEXT
    );

    -- AI Providers table (per profile)
    CREATE TABLE IF NOT EXISTS ai_providers (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      model_id TEXT NOT NULL,
      api_key TEXT NOT NULL,
      base_url TEXT,
      is_default INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    -- Categories table (per profile)
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      color TEXT NOT NULL,
      is_default INTEGER DEFAULT 0
    );

    -- Tags table (per profile)
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- Accounts table (per profile)
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      is_default INTEGER DEFAULT 0
    );

    -- Transactions table (per profile)
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      description TEXT,
      payment_method TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Transaction tags junction table
    CREATE TABLE IF NOT EXISTS transaction_tags (
      transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (transaction_id, tag_id)
    );

    -- Budgets table (per profile)
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      category_ids TEXT,
      tags TEXT,
      exclude_tags TEXT,
      accounts TEXT,
      amount REAL NOT NULL,
      period TEXT NOT NULL,
      start_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      alert_threshold INTEGER DEFAULT 80,
      rollover INTEGER DEFAULT 0
    );

    -- Goals table (per profile)
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL DEFAULT 0,
      deadline TEXT,
      is_completed INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      recurring_amount REAL,
      recurring_frequency TEXT,
      last_recurring_date TEXT
    );

    -- Goal contributions table (per goal)
    CREATE TABLE IF NOT EXISTS goal_contributions (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      type TEXT NOT NULL,
      transaction_id TEXT,
      note TEXT,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal ON goal_contributions(goal_id);

    -- Currencies table (per profile)
    CREATE TABLE IF NOT EXISTS currencies (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL,
      is_default INTEGER DEFAULT 0
    );

    -- Create indexes for common queries
    CREATE INDEX IF NOT EXISTS idx_transactions_profile ON transactions(profile_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_categories_profile ON categories(profile_id);
    CREATE INDEX IF NOT EXISTS idx_tags_profile ON tags(profile_id);
    CREATE INDEX IF NOT EXISTS idx_accounts_profile ON accounts(profile_id);
    CREATE INDEX IF NOT EXISTS idx_budgets_profile ON budgets(profile_id);
    CREATE INDEX IF NOT EXISTS idx_goals_profile ON goals(profile_id);
    CREATE INDEX IF NOT EXISTS idx_ai_providers_profile ON ai_providers(profile_id);
    CREATE INDEX IF NOT EXISTS idx_currencies_profile ON currencies(profile_id);
  `);

// Migration: Add new budget columns if they don't exist (for existing databases)
const budgetColumns = db.prepare(`PRAGMA table_info(budgets)`).all() as { name: string }[];
const existingCols = new Set(budgetColumns.map((c) => c.name));

if (!existingCols.has('category_ids')) {
  db.exec(`ALTER TABLE budgets ADD COLUMN category_ids TEXT`);
}
if (!existingCols.has('tags')) {
  db.exec(`ALTER TABLE budgets ADD COLUMN tags TEXT`);
}
if (!existingCols.has('exclude_tags')) {
  db.exec(`ALTER TABLE budgets ADD COLUMN exclude_tags TEXT`);
}
if (!existingCols.has('accounts')) {
  db.exec(`ALTER TABLE budgets ADD COLUMN accounts TEXT`);
}
if (!existingCols.has('alert_threshold')) {
  db.exec(`ALTER TABLE budgets ADD COLUMN alert_threshold INTEGER DEFAULT 80`);
}
if (!existingCols.has('rollover')) {
  db.exec(`ALTER TABLE budgets ADD COLUMN rollover INTEGER DEFAULT 0`);
}

// Migration: Add new goal columns if they don't exist (for existing databases)
const goalColumns = db.prepare(`PRAGMA table_info(goals)`).all() as { name: string }[];
const existingGoalCols = new Set(goalColumns.map((c) => c.name));

if (!existingGoalCols.has('recurring_amount')) {
  db.exec(`ALTER TABLE goals ADD COLUMN recurring_amount REAL`);
}
if (!existingGoalCols.has('recurring_frequency')) {
  db.exec(`ALTER TABLE goals ADD COLUMN recurring_frequency TEXT`);
}
if (!existingGoalCols.has('last_recurring_date')) {
  db.exec(`ALTER TABLE goals ADD COLUMN last_recurring_date TEXT`);
}

// Migration: Create goal_contributions table if not exists
db.exec(`
  CREATE TABLE IF NOT EXISTS goal_contributions (
    id TEXT PRIMARY KEY,
    goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    type TEXT NOT NULL,
    transaction_id TEXT,
    note TEXT,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal ON goal_contributions(goal_id);
`);

console.log(`Database initialized at: ${DB_PATH}`);

// Kept for backwards compatibility - now a no-op since initialization happens at module load
export function initializeDatabase(): void {
  // Schema already initialized above
}

// Type definitions for database rows
export interface ProfileRow {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface SettingsRow {
  profile_id: string;
  currency: string;
  currency_symbol: string;
  date_format: string;
  theme: string;
  analytics_provider_id: string | null;
}

export interface CategoryRow {
  id: string;
  profile_id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
  is_default: number;
}

export interface TagRow {
  id: string;
  profile_id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface AccountRow {
  id: string;
  profile_id: string;
  name: string;
  type: string;
  is_default: number;
}

export interface TransactionRow {
  id: string;
  profile_id: string;
  date: string;
  amount: number;
  type: 'income' | 'expense';
  category_id: string | null;
  account_id: string | null;
  description: string | null;
  payment_method: string | null;
  created_at: string;
  updated_at: string;
}

export interface BudgetRow {
  id: string;
  profile_id: string;
  name: string;
  category_id: string | null;
  category_ids: string | null;
  tags: string | null;
  exclude_tags: string | null;
  accounts: string | null;
  amount: number;
  period: string;
  start_date: string;
  is_active: number;
  alert_threshold: number | null;
  rollover: number | null;
}

export interface GoalRow {
  id: string;
  profile_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  is_completed: number;
  created_at: string;
  recurring_amount: number | null;
  recurring_frequency: string | null;
  last_recurring_date: string | null;
}

export interface GoalContributionRow {
  id: string;
  goal_id: string;
  amount: number;
  type: string;
  transaction_id: string | null;
  note: string | null;
  date: string;
  created_at: string;
}

export interface AIProviderRow {
  id: string;
  profile_id: string;
  name: string;
  provider: string;
  model_id: string;
  api_key: string;
  base_url: string | null;
  is_default: number;
  created_at: string;
}

export interface CurrencyRow {
  id: string;
  profile_id: string;
  code: string;
  symbol: string;
  name: string;
  is_default: number;
}

// Profile queries
export const profileQueries = {
  getAll: db.prepare<[], ProfileRow>('SELECT * FROM profiles ORDER BY name'),
  getById: db.prepare<[string], ProfileRow>('SELECT * FROM profiles WHERE id = ?'),
  insert: db.prepare<[string, string, string, string]>(
    'INSERT INTO profiles (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)'
  ),
  update: db.prepare<[string, string, string]>(
    'UPDATE profiles SET name = ?, updated_at = ? WHERE id = ?'
  ),
  delete: db.prepare<[string]>('DELETE FROM profiles WHERE id = ?'),
};

// Settings queries
export const settingsQueries = {
  get: db.prepare<[string], SettingsRow>('SELECT * FROM settings WHERE profile_id = ?'),
  upsert: db.prepare<[string, string, string, string, string, string | null]>(`
    INSERT INTO settings (profile_id, currency, currency_symbol, date_format, theme, analytics_provider_id)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(profile_id) DO UPDATE SET
      currency = excluded.currency,
      currency_symbol = excluded.currency_symbol,
      date_format = excluded.date_format,
      theme = excluded.theme,
      analytics_provider_id = excluded.analytics_provider_id
  `),
};

// Category queries
export const categoryQueries = {
  getByProfile: db.prepare<[string], CategoryRow>(
    'SELECT * FROM categories WHERE profile_id = ? ORDER BY name'
  ),
  getById: db.prepare<[string], CategoryRow>('SELECT * FROM categories WHERE id = ?'),
  insert: db.prepare<[string, string, string, string, string, number]>(
    'INSERT INTO categories (id, profile_id, name, type, color, is_default) VALUES (?, ?, ?, ?, ?, ?)'
  ),
  update: db.prepare<[string, string, string, number, string]>(
    'UPDATE categories SET name = ?, type = ?, color = ?, is_default = ? WHERE id = ?'
  ),
  delete: db.prepare<[string]>('DELETE FROM categories WHERE id = ?'),
};

// Tag queries
export const tagQueries = {
  getByProfile: db.prepare<[string], TagRow>(
    'SELECT * FROM tags WHERE profile_id = ? ORDER BY name'
  ),
  getById: db.prepare<[string], TagRow>('SELECT * FROM tags WHERE id = ?'),
  insert: db.prepare<[string, string, string, string, string]>(
    'INSERT INTO tags (id, profile_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)'
  ),
  update: db.prepare<[string, string, string]>(
    'UPDATE tags SET name = ?, color = ? WHERE id = ?'
  ),
  delete: db.prepare<[string]>('DELETE FROM tags WHERE id = ?'),
};

// Account queries
export const accountQueries = {
  getByProfile: db.prepare<[string], AccountRow>(
    'SELECT * FROM accounts WHERE profile_id = ? ORDER BY name'
  ),
  getById: db.prepare<[string], AccountRow>('SELECT * FROM accounts WHERE id = ?'),
  insert: db.prepare<[string, string, string, string, number]>(
    'INSERT INTO accounts (id, profile_id, name, type, is_default) VALUES (?, ?, ?, ?, ?)'
  ),
  update: db.prepare<[string, string, number, string]>(
    'UPDATE accounts SET name = ?, type = ?, is_default = ? WHERE id = ?'
  ),
  delete: db.prepare<[string]>('DELETE FROM accounts WHERE id = ?'),
};

// Transaction queries
export const transactionQueries = {
  getByProfile: db.prepare<[string], TransactionRow>(
    'SELECT * FROM transactions WHERE profile_id = ? ORDER BY date DESC'
  ),
  getById: db.prepare<[string], TransactionRow>('SELECT * FROM transactions WHERE id = ?'),
  insert: db.prepare<[string, string, string, number, string, string | null, string | null, string | null, string | null, string, string]>(
    `INSERT INTO transactions (id, profile_id, date, amount, type, category_id, account_id, description, payment_method, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  update: db.prepare<[string, number, string, string | null, string | null, string | null, string | null, string, string]>(
    `UPDATE transactions SET date = ?, amount = ?, type = ?, category_id = ?, account_id = ?, description = ?, payment_method = ?, updated_at = ?
     WHERE id = ?`
  ),
  delete: db.prepare<[string]>('DELETE FROM transactions WHERE id = ?'),
};

// Transaction tags queries
export const transactionTagQueries = {
  getByTransaction: db.prepare<[string], { tag_id: string }>(
    'SELECT tag_id FROM transaction_tags WHERE transaction_id = ?'
  ),
  insert: db.prepare<[string, string]>(
    'INSERT OR IGNORE INTO transaction_tags (transaction_id, tag_id) VALUES (?, ?)'
  ),
  deleteByTransaction: db.prepare<[string]>(
    'DELETE FROM transaction_tags WHERE transaction_id = ?'
  ),
};

// Budget queries
export const budgetQueries = {
  getByProfile: db.prepare<[string], BudgetRow>(
    'SELECT * FROM budgets WHERE profile_id = ? ORDER BY name'
  ),
  getById: db.prepare<[string], BudgetRow>('SELECT * FROM budgets WHERE id = ?'),
  insert: db.prepare<
    [string, string, string, string | null, string | null, string | null, string | null, string | null, number, string, string, number, number, number]
  >(
    `INSERT INTO budgets (id, profile_id, name, category_id, category_ids, tags, exclude_tags, accounts, amount, period, start_date, is_active, alert_threshold, rollover)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  update: db.prepare<
    [string, string | null, string | null, string | null, string | null, string | null, number, string, string, number, number, number, string]
  >(
    `UPDATE budgets SET name = ?, category_id = ?, category_ids = ?, tags = ?, exclude_tags = ?, accounts = ?, amount = ?, period = ?, start_date = ?, is_active = ?, alert_threshold = ?, rollover = ?
     WHERE id = ?`
  ),
  delete: db.prepare<[string]>('DELETE FROM budgets WHERE id = ?'),
};

// Goal queries
export const goalQueries = {
  getByProfile: db.prepare<[string], GoalRow>(
    'SELECT * FROM goals WHERE profile_id = ? ORDER BY deadline'
  ),
  getById: db.prepare<[string], GoalRow>('SELECT * FROM goals WHERE id = ?'),
  insert: db.prepare<[string, string, string, number, number, string | null, number, string, number | null, string | null, string | null]>(
    `INSERT INTO goals (id, profile_id, name, target_amount, current_amount, deadline, is_completed, created_at, recurring_amount, recurring_frequency, last_recurring_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  update: db.prepare<[string, number, number, string | null, number, number | null, string | null, string | null, string]>(
    `UPDATE goals SET name = ?, target_amount = ?, current_amount = ?, deadline = ?, is_completed = ?, recurring_amount = ?, recurring_frequency = ?, last_recurring_date = ?
     WHERE id = ?`
  ),
  delete: db.prepare<[string]>('DELETE FROM goals WHERE id = ?'),
};

// Goal contribution queries
export const goalContributionQueries = {
  getByGoal: db.prepare<[string], GoalContributionRow>(
    'SELECT * FROM goal_contributions WHERE goal_id = ? ORDER BY date DESC'
  ),
  getById: db.prepare<[string], GoalContributionRow>('SELECT * FROM goal_contributions WHERE id = ?'),
  insert: db.prepare<[string, string, number, string, string | null, string | null, string, string]>(
    `INSERT INTO goal_contributions (id, goal_id, amount, type, transaction_id, note, date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  delete: db.prepare<[string]>('DELETE FROM goal_contributions WHERE id = ?'),
  deleteByGoal: db.prepare<[string]>('DELETE FROM goal_contributions WHERE goal_id = ?'),
};

// AI Provider queries
export const aiProviderQueries = {
  getByProfile: db.prepare<[string], AIProviderRow>(
    'SELECT * FROM ai_providers WHERE profile_id = ? ORDER BY name'
  ),
  getById: db.prepare<[string], AIProviderRow>('SELECT * FROM ai_providers WHERE id = ?'),
  insert: db.prepare<[string, string, string, string, string, string, string | null, number, string]>(
    `INSERT INTO ai_providers (id, profile_id, name, provider, model_id, api_key, base_url, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  update: db.prepare<[string, string, string, string, string | null, number, string]>(
    `UPDATE ai_providers SET name = ?, provider = ?, model_id = ?, api_key = ?, base_url = ?, is_default = ?
     WHERE id = ?`
  ),
  delete: db.prepare<[string]>('DELETE FROM ai_providers WHERE id = ?'),
  clearDefault: db.prepare<[string]>(
    'UPDATE ai_providers SET is_default = 0 WHERE profile_id = ?'
  ),
};

// Currency queries
export const currencyQueries = {
  getByProfile: db.prepare<[string], CurrencyRow>(
    'SELECT * FROM currencies WHERE profile_id = ? ORDER BY code'
  ),
  getById: db.prepare<[string], CurrencyRow>('SELECT * FROM currencies WHERE id = ?'),
  insert: db.prepare<[string, string, string, string, string, number]>(
    `INSERT INTO currencies (id, profile_id, code, symbol, name, is_default)
     VALUES (?, ?, ?, ?, ?, ?)`
  ),
  update: db.prepare<[string, string, string, number, string]>(
    `UPDATE currencies SET code = ?, symbol = ?, name = ?, is_default = ?
     WHERE id = ?`
  ),
  delete: db.prepare<[string]>('DELETE FROM currencies WHERE id = ?'),
};

// Helper to run multiple operations in a transaction
export function runInTransaction<T>(fn: () => T): T {
  return db.transaction(fn)();
}
