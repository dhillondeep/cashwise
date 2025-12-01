import type {
  Profile,
  Transaction,
  Category,
  Tag,
  Account,
  Budget,
  Goal,
  GoalContribution,
  Currency,
  Settings,
  AIProvider,
  AppData,
} from '../types';

const API_BASE = '/api';

// Profile ID storage
const PROFILE_ID_KEY = 'finance-tracker-profile-id';

export function getStoredProfileId(): string | null {
  return localStorage.getItem(PROFILE_ID_KEY);
}

export function setStoredProfileId(profileId: string): void {
  localStorage.setItem(PROFILE_ID_KEY, profileId);
}

export function clearStoredProfileId(): void {
  localStorage.removeItem(PROFILE_ID_KEY);
}

// API helper with profile header
async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  profileId?: string
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const pid = profileId || getStoredProfileId();
  if (pid) {
    (headers as Record<string, string>)['X-Profile-ID'] = pid;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

// ============ Profiles ============

export async function getProfiles(): Promise<Profile[]> {
  const profiles = await apiRequest<any[]>('/profiles');
  return profiles.map((p) => ({
    id: p.id,
    name: p.name,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }));
}

export async function createProfile(name: string): Promise<Profile> {
  const profile = await apiRequest<any>('/profiles', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return {
    id: profile.id,
    name: profile.name,
    createdAt: profile.created_at,
    updatedAt: profile.updated_at,
  };
}

export async function updateProfile(id: string, name: string): Promise<Profile> {
  const profile = await apiRequest<any>(`/profiles/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
  return {
    id: profile.id,
    name: profile.name,
    createdAt: profile.created_at,
    updatedAt: profile.updated_at,
  };
}

export async function deleteProfile(id: string): Promise<void> {
  await apiRequest(`/profiles/${id}`, { method: 'DELETE' });
}

export async function migrateDataToProfile(
  profileId: string,
  data: AppData
): Promise<{ success: boolean; counts: Record<string, number> }> {
  return apiRequest(`/profiles/${profileId}/migrate`, {
    method: 'POST',
    body: JSON.stringify({ data }),
  });
}

// ============ Full State ============

export async function getState(profileId?: string): Promise<AppData> {
  return apiRequest<AppData>('/state', {}, profileId);
}

// ============ Categories ============

export async function getCategories(): Promise<Category[]> {
  return apiRequest<Category[]>('/categories');
}

export async function createCategory(category: Omit<Category, 'id'> & { id?: string }): Promise<Category> {
  return apiRequest<Category>('/categories', {
    method: 'POST',
    body: JSON.stringify(category),
  });
}

export async function updateCategory(category: Category): Promise<Category> {
  return apiRequest<Category>(`/categories/${category.id}`, {
    method: 'PUT',
    body: JSON.stringify(category),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest(`/categories/${id}`, { method: 'DELETE' });
}

// ============ Tags ============

export async function getTags(): Promise<Tag[]> {
  return apiRequest<Tag[]>('/tags');
}

export async function createTag(tag: Omit<Tag, 'id'> & { id?: string }): Promise<Tag> {
  return apiRequest<Tag>('/tags', {
    method: 'POST',
    body: JSON.stringify(tag),
  });
}

export async function updateTag(tag: Tag): Promise<Tag> {
  return apiRequest<Tag>(`/tags/${tag.id}`, {
    method: 'PUT',
    body: JSON.stringify(tag),
  });
}

export async function deleteTag(id: string): Promise<void> {
  await apiRequest(`/tags/${id}`, { method: 'DELETE' });
}

// ============ Accounts ============

export async function getAccounts(): Promise<Account[]> {
  return apiRequest<Account[]>('/accounts');
}

export async function createAccount(account: Omit<Account, 'id'> & { id?: string }): Promise<Account> {
  return apiRequest<Account>('/accounts', {
    method: 'POST',
    body: JSON.stringify(account),
  });
}

export async function updateAccount(account: Account): Promise<Account> {
  return apiRequest<Account>(`/accounts/${account.id}`, {
    method: 'PUT',
    body: JSON.stringify(account),
  });
}

export async function deleteAccount(id: string): Promise<void> {
  await apiRequest(`/accounts/${id}`, { method: 'DELETE' });
}

// ============ Transactions ============

export async function getTransactions(): Promise<Transaction[]> {
  return apiRequest<Transaction[]>('/transactions');
}

export async function createTransaction(
  transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<Transaction> {
  return apiRequest<Transaction>('/transactions', {
    method: 'POST',
    body: JSON.stringify(transaction),
  });
}

export async function createTransactionsBulk(
  transactions: Array<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }>
): Promise<Transaction[]> {
  return apiRequest<Transaction[]>('/transactions/bulk', {
    method: 'POST',
    body: JSON.stringify({ transactions }),
  });
}

export async function updateTransaction(transaction: Transaction): Promise<Transaction> {
  return apiRequest<Transaction>(`/transactions/${transaction.id}`, {
    method: 'PUT',
    body: JSON.stringify(transaction),
  });
}

export async function deleteTransaction(id: string): Promise<void> {
  await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
}

// ============ Budgets ============

export async function getBudgets(): Promise<Budget[]> {
  return apiRequest<Budget[]>('/budgets');
}

export async function createBudget(budget: Omit<Budget, 'id'> & { id?: string }): Promise<Budget> {
  return apiRequest<Budget>('/budgets', {
    method: 'POST',
    body: JSON.stringify(budget),
  });
}

export async function updateBudget(budget: Budget): Promise<Budget> {
  return apiRequest<Budget>(`/budgets/${budget.id}`, {
    method: 'PUT',
    body: JSON.stringify(budget),
  });
}

export async function deleteBudget(id: string): Promise<void> {
  await apiRequest(`/budgets/${id}`, { method: 'DELETE' });
}

// ============ Goals ============

export async function getGoals(): Promise<Goal[]> {
  return apiRequest<Goal[]>('/goals');
}

export async function createGoal(goal: Omit<Goal, 'id' | 'createdAt'> & { id?: string }): Promise<Goal> {
  return apiRequest<Goal>('/goals', {
    method: 'POST',
    body: JSON.stringify(goal),
  });
}

export async function updateGoal(goal: Goal): Promise<Goal> {
  return apiRequest<Goal>(`/goals/${goal.id}`, {
    method: 'PUT',
    body: JSON.stringify(goal),
  });
}

export async function deleteGoal(id: string): Promise<void> {
  await apiRequest(`/goals/${id}`, { method: 'DELETE' });
}

// ============ Goal Contributions ============

export async function getGoalContributions(goalId: string): Promise<GoalContribution[]> {
  return apiRequest<GoalContribution[]>(`/goals/${goalId}/contributions`);
}

export async function createGoalContribution(
  goalId: string,
  contribution: Omit<GoalContribution, 'id' | 'goalId' | 'createdAt'> & { id?: string }
): Promise<{ contribution: GoalContribution; goal: Goal }> {
  return apiRequest<{ contribution: GoalContribution; goal: Goal }>(`/goals/${goalId}/contributions`, {
    method: 'POST',
    body: JSON.stringify(contribution),
  });
}

export async function deleteGoalContribution(id: string): Promise<{ success: boolean; goal: Goal }> {
  return apiRequest<{ success: boolean; goal: Goal }>(`/goal-contributions/${id}`, { 
    method: 'DELETE' 
  });
}

// ============ Settings ============

export async function getSettings(): Promise<Settings> {
  return apiRequest<Settings>('/settings');
}

export async function updateSettings(settings: Partial<Settings>): Promise<Settings> {
  return apiRequest<Settings>('/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

// ============ AI Providers ============

export async function getAIProviders(): Promise<AIProvider[]> {
  return apiRequest<AIProvider[]>('/ai-providers');
}

export async function createAIProvider(
  provider: Omit<AIProvider, 'id' | 'createdAt'> & { id?: string }
): Promise<AIProvider> {
  return apiRequest<AIProvider>('/ai-providers', {
    method: 'POST',
    body: JSON.stringify(provider),
  });
}

export async function updateAIProvider(provider: AIProvider): Promise<AIProvider> {
  return apiRequest<AIProvider>(`/ai-providers/${provider.id}`, {
    method: 'PUT',
    body: JSON.stringify(provider),
  });
}

export async function deleteAIProvider(id: string): Promise<void> {
  await apiRequest(`/ai-providers/${id}`, { method: 'DELETE' });
}

// ============ Currencies ============

export async function getCurrencies(): Promise<Currency[]> {
  return apiRequest<Currency[]>('/currencies');
}

export async function createCurrency(
  currency: Omit<Currency, 'id'> & { id?: string }
): Promise<Currency> {
  return apiRequest<Currency>('/currencies', {
    method: 'POST',
    body: JSON.stringify(currency),
  });
}

export async function updateCurrency(currency: Currency): Promise<Currency> {
  return apiRequest<Currency>(`/currencies/${currency.id}`, {
    method: 'PUT',
    body: JSON.stringify(currency),
  });
}

export async function deleteCurrency(id: string): Promise<void> {
  await apiRequest(`/currencies/${id}`, { method: 'DELETE' });
}
