import type { Category, Settings, AppData, Account, AIProvider, Tag, Currency } from '../types';
import { nanoid } from 'nanoid';

export const DEFAULT_EXPENSE_CATEGORIES: Category[] = [
  { id: nanoid(), name: 'Food & Dining', type: 'expense', color: '#ef4444', isDefault: true },
  { id: nanoid(), name: 'Transportation', type: 'expense', color: '#06b6d4', isDefault: true },
  { id: nanoid(), name: 'Shopping', type: 'expense', color: '#3b82f6', isDefault: true },
  { id: nanoid(), name: 'Bills & Utilities', type: 'expense', color: '#22c55e', isDefault: true },
  { id: nanoid(), name: 'Entertainment', type: 'expense', color: '#a855f7', isDefault: true },
  { id: nanoid(), name: 'Health', type: 'expense', color: '#14b8a6', isDefault: true },
  { id: nanoid(), name: 'Other', type: 'expense', color: '#6b7280', isDefault: true },
];

export const DEFAULT_INCOME_CATEGORIES: Category[] = [
  { id: nanoid(), name: 'Salary', type: 'income', color: '#22c55e', isDefault: true },
  { id: nanoid(), name: 'Freelance', type: 'income', color: '#3b82f6', isDefault: true },
  { id: nanoid(), name: 'Investments', type: 'income', color: '#8b5cf6', isDefault: true },
  { id: nanoid(), name: 'Other Income', type: 'income', color: '#14b8a6', isDefault: true },
];

export const DEFAULT_ACCOUNTS: Account[] = [
  { id: nanoid(), name: 'Cash', type: 'cash', isDefault: true },
  { id: nanoid(), name: 'Primary Card', type: 'credit_card', isDefault: true },
  { id: nanoid(), name: 'Bank Account', type: 'bank', isDefault: true },
];

export const DEFAULT_SETTINGS: Settings = {
  currency: 'USD',
  currencySymbol: '$',
  dateFormat: 'MM/dd/yyyy',
  theme: 'light',
};

export const DEFAULT_AI_PROVIDERS: AIProvider[] = [];

export const DEFAULT_TAGS: Tag[] = [];

export const DEFAULT_CURRENCIES: Currency[] = [
  { id: nanoid(), code: 'USD', symbol: '$', name: 'US Dollar', isDefault: true },
  { id: nanoid(), code: 'EUR', symbol: '€', name: 'Euro', isDefault: false },
  { id: nanoid(), code: 'GBP', symbol: '£', name: 'British Pound', isDefault: false },
  { id: nanoid(), code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', isDefault: false },
  { id: nanoid(), code: 'INR', symbol: '₹', name: 'Indian Rupee', isDefault: false },
  { id: nanoid(), code: 'JPY', symbol: '¥', name: 'Japanese Yen', isDefault: false },
  { id: nanoid(), code: 'AUD', symbol: 'A$', name: 'Australian Dollar', isDefault: false },
  { id: nanoid(), code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', isDefault: false },
  { id: nanoid(), code: 'CNY', symbol: '¥', name: 'Chinese Yuan', isDefault: false },
  { id: nanoid(), code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', isDefault: false },
];

export const DEFAULT_APP_DATA: AppData = {
  transactions: [],
  categories: [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES],
  tags: DEFAULT_TAGS,
  accounts: DEFAULT_ACCOUNTS,
  budgets: [],
  goals: [],
  goalContributions: [],
  currencies: DEFAULT_CURRENCIES,
  settings: DEFAULT_SETTINGS,
  aiProviders: DEFAULT_AI_PROVIDERS,
  version: 1,
  lastModified: new Date().toISOString(),
};

export const STORAGE_KEY = 'finance-tracker-data';
