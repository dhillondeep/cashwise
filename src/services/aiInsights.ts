import type { Transaction, Category, Budget } from '../types';
import type { AIQueryRequest, AIQueryResponse } from '../types/analytics';
import { getStoredProfileId } from './api';

interface AIConfig {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
}

interface TransactionSummary {
  totalIncome: number;
  totalExpenses: number;
  net: number;
  byCategory: Record<string, { amount: number; count: number; type: 'income' | 'expense' }>;
  byTag: Record<string, { amount: number; count: number }>;
  byMonth: Record<string, { income: number; expenses: number }>;
  topMerchants: { name: string; amount: number; count: number }[];
  recentTransactions: { date: string; description: string; amount: number; type: string; category: string }[];
}

function buildTransactionSummary(transactions: Transaction[], categories: Category[]): TransactionSummary {
  const summary: TransactionSummary = {
    totalIncome: 0,
    totalExpenses: 0,
    net: 0,
    byCategory: {},
    byTag: {},
    byMonth: {},
    topMerchants: [],
    recentTransactions: [],
  };

  const merchantTotals: Record<string, { amount: number; count: number }> = {};

  for (const t of transactions) {
    // Totals
    if (t.type === 'income') {
      summary.totalIncome += t.amount;
    } else {
      summary.totalExpenses += t.amount;
    }

    // By category (category is already a string name)
    const categoryName = t.category || 'Uncategorized';
    if (!summary.byCategory[categoryName]) {
      summary.byCategory[categoryName] = { amount: 0, count: 0, type: t.type };
    }
    summary.byCategory[categoryName].amount += t.amount;
    summary.byCategory[categoryName].count += 1;

    // By tag (tags are already string names)
    for (const tagName of t.tags || []) {
      if (!summary.byTag[tagName]) {
        summary.byTag[tagName] = { amount: 0, count: 0 };
      }
      summary.byTag[tagName].amount += t.amount;
      summary.byTag[tagName].count += 1;
    }

    // By month
    const monthKey = t.date.substring(0, 7); // YYYY-MM
    if (!summary.byMonth[monthKey]) {
      summary.byMonth[monthKey] = { income: 0, expenses: 0 };
    }
    if (t.type === 'income') {
      summary.byMonth[monthKey].income += t.amount;
    } else {
      summary.byMonth[monthKey].expenses += t.amount;
    }

    // Merchants (use description as merchant name)
    const merchant = t.description;
    if (!merchantTotals[merchant]) {
      merchantTotals[merchant] = { amount: 0, count: 0 };
    }
    merchantTotals[merchant].amount += t.amount;
    merchantTotals[merchant].count += 1;
  }

  summary.net = summary.totalIncome - summary.totalExpenses;

  // Top merchants
  summary.topMerchants = Object.entries(merchantTotals)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10);

  // Recent transactions (last 20)
  summary.recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 20)
    .map(t => ({
      date: t.date,
      description: t.description,
      amount: t.amount,
      type: t.type,
      category: t.category || 'Uncategorized',
    }));

  return summary;
}

function buildBudgetInfo(budgets: Budget[], categories: Category[]): string {
  if (!budgets || budgets.length === 0) {
    return 'No budgets configured.';
  }

  const categoryMap = new Map(categories.map(c => [c.id, c]));

  const budgetLines = budgets.map(b => {
    const category = b.categoryId ? categoryMap.get(b.categoryId) : null;
    const categoryName = category?.name || b.name || 'General';
    return `- ${categoryName}: Budget $${b.amount}`;
  });

  return budgetLines.join('\n');
}

export async function fetchAIInsights(
  config: AIConfig,
  transactions: Transaction[],
  categories: Category[],
  budgets: Budget[],
  currencySymbol: string
): Promise<Insight[]> {
  const summary = buildTransactionSummary(transactions, categories);
  const budgetInfo = buildBudgetInfo(budgets, categories);

  const response = await fetch('/api/ai/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: config.provider,
      modelId: config.modelId,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      transactionSummary: JSON.stringify(summary, null, 2),
      budgetInfo,
      currencySymbol,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to generate insights' }));
    throw new Error(error.error || 'Failed to generate insights');
  }

  const data = await response.json();
  return data.insights;
}

export async function askFinanceQuestion(
  config: AIConfig,
  question: string,
  transactions: Transaction[],
  categories: Category[],
  budgets: Budget[],
  currencySymbol: string
): Promise<string> {
  const summary = buildTransactionSummary(transactions, categories);
  const budgetInfo = buildBudgetInfo(budgets, categories);

  const context = JSON.stringify({
    summary,
    budgetInfo,
    transactionCount: transactions.length,
    dateRange: transactions.length > 0 ? {
      earliest: transactions.reduce((min, t) => t.date < min ? t.date : min, transactions[0].date),
      latest: transactions.reduce((max, t) => t.date > max ? t.date : max, transactions[0].date),
    } : null,
  }, null, 2);

  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: config.provider,
      modelId: config.modelId,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      question,
      context,
      currencySymbol,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to answer question' }));
    throw new Error(error.error || 'Failed to answer question');
  }

  const data = await response.json();
  return data.answer;
}

export async function queryVisualization(
  config: AIConfig,
  request: AIQueryRequest
): Promise<AIQueryResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const profileId = getStoredProfileId();
  if (profileId) {
    headers['X-Profile-ID'] = profileId;
  }

  const response = await fetch('/api/ai/query-visualization', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      provider: config.provider,
      modelId: config.modelId,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      query: request.query,
      currentFilters: request.currentFilters,
      comparison: request.comparison,
      availableCategories: request.availableCategories,
      availableTags: request.availableTags,
      currencySymbol: request.currencySymbol,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to process query' }));
    throw new Error(error.error || 'Failed to process query');
  }

  const data = await response.json();
  return data;
}
