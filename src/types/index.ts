export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'other';
export type BudgetPeriod = 'weekly' | 'monthly' | 'yearly';
export type Theme = 'light' | 'dark' | 'system';

export interface Profile {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: string;
  tags: string[];  // Array of tag names
  description: string;
  paymentMethod: PaymentMethod;
  account: string; // Card/bank name (e.g., "Chase Sapphire", "Bank of America", "Cash")
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Currency {
  id: string;
  code: string;      // e.g., "USD", "EUR"
  symbol: string;    // e.g., "$", "€"
  name: string;      // e.g., "US Dollar", "Euro"
  isDefault: boolean;
}

export interface Account {
  id: string;
  name: string;
  type: 'credit_card' | 'debit_card' | 'bank' | 'cash' | 'other';
  isDefault: boolean;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  isDefault: boolean;
}

export interface Budget {
  id: string;
  name: string;
  amount: number;
  period: BudgetPeriod;
  categoryId?: string;           // Legacy: single category (for backwards compat)
  categoryIds?: string[];        // Multiple categories
  tags?: string[];               // Include only transactions with these tags
  excludeTags?: string[];        // Exclude transactions with these tags
  accounts?: string[];           // Filter by accounts
  startDate: string;
  isActive: boolean;
  rollover?: boolean;            // Carry unused budget to next period
  alertThreshold?: number;       // Alert when % of budget reached (e.g., 80)
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  isCompleted: boolean;
  createdAt: string;
  // Recurring contribution settings
  recurringAmount?: number;
  recurringFrequency?: 'weekly' | 'monthly';
  lastRecurringDate?: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amount: number;              // Positive = deposit, negative = withdrawal
  type: 'manual' | 'transaction' | 'recurring';
  transactionId?: string;      // If linked to a transaction
  note?: string;
  date: string;
  createdAt: string;
}

export interface Settings {
  currency: string;
  currencySymbol: string;
  dateFormat: string;
  theme: Theme;
  analyticsProviderId?: string; // Optional: Use different AI provider for analytics
  pdfImportProviderId?: string; // Optional: Use different AI provider for PDF import
}

// AI Provider configuration
export type AIProviderType = 'openai' | 'anthropic' | 'google' | 'custom';

export interface AIProvider {
  id: string;
  name: string;                    // User-friendly name (e.g., "My GPT-4o")
  provider: AIProviderType;
  modelId: string;                 // e.g., "gpt-4o", "claude-sonnet-4-20250514"
  baseUrl?: string;                // Optional custom endpoint
  apiKey: string;
  isDefault: boolean;
  createdAt: string;
}

// Extracted transaction from PDF (before saving)
export interface ExtractedTransaction {
  tempId: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: string;
  tags: string[];                  // Array of tag names
  description: string;
  confidence: number;              // 0-1 AI confidence score
  isSelected: boolean;
  isNewCategory: boolean;          // True if category doesn't exist in user's list
  newTags: string[];               // Tags that don't exist in user's list
  originalText?: string;           // Raw text from PDF for reference
}

export interface AppData {
  transactions: Transaction[];
  categories: Category[];
  tags: Tag[];
  accounts: Account[];
  budgets: Budget[];
  goals: Goal[];
  goalContributions: GoalContribution[];
  currencies: Currency[];
  settings: Settings;
  aiProviders: AIProvider[];
  version: number;
  lastModified: string;
}

export type FinanceAction =
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'ADD_TRANSACTIONS_BULK'; payload: Transaction[] }
  | { type: 'ADD_CATEGORY'; payload: Category }
  | { type: 'UPDATE_CATEGORY'; payload: Category }
  | { type: 'DELETE_CATEGORY'; payload: string }
  | { type: 'ADD_ACCOUNT'; payload: Account }
  | { type: 'UPDATE_ACCOUNT'; payload: Account }
  | { type: 'DELETE_ACCOUNT'; payload: string }
  | { type: 'ADD_BUDGET'; payload: Budget }
  | { type: 'UPDATE_BUDGET'; payload: Budget }
  | { type: 'DELETE_BUDGET'; payload: string }
  | { type: 'ADD_GOAL'; payload: Goal }
  | { type: 'UPDATE_GOAL'; payload: Goal }
  | { type: 'DELETE_GOAL'; payload: string }
  | { type: 'ADD_GOAL_CONTRIBUTION'; payload: GoalContribution }
  | { type: 'DELETE_GOAL_CONTRIBUTION'; payload: string }
  | { type: 'ADD_AI_PROVIDER'; payload: AIProvider }
  | { type: 'UPDATE_AI_PROVIDER'; payload: AIProvider }
  | { type: 'DELETE_AI_PROVIDER'; payload: string }
  | { type: 'ADD_TAG'; payload: Tag }
  | { type: 'UPDATE_TAG'; payload: Tag }
  | { type: 'DELETE_TAG'; payload: string }
  | { type: 'ADD_TAGS_BULK'; payload: Tag[] }
  | { type: 'ADD_CURRENCY'; payload: Currency }
  | { type: 'UPDATE_CURRENCY'; payload: Currency }
  | { type: 'DELETE_CURRENCY'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<Settings> }
  | { type: 'IMPORT_DATA'; payload: AppData }
  | { type: 'LOAD_DATA'; payload: AppData };

// AI Bulk Edit types
export interface AIBulkEditRequest {
  query: string;
  transactions: Transaction[];
  categories: Category[];
  tags: Tag[];
}

export interface TransactionChange {
  transactionId: string;
  transaction: Transaction;  // Original transaction for display
  changes: {
    category?: string;       // New category name
    tags?: {
      add?: string[];        // Tags to add
      remove?: string[];     // Tags to remove
    };
    description?: string;    // New description
  };
}

export interface AIBulkEditResponse {
  message: string;           // AI explanation
  changes: TransactionChange[];
  newTagsToCreate?: string[]; // Tags that don't exist yet
  error?: string;
}
