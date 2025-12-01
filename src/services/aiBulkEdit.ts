import type { Transaction, Category, Tag, AIBulkEditResponse, TransactionChange } from '../types';

const API_BASE = '/api/ai';

interface AIProviderConfig {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
}

export async function processAIBulkEdit(
  config: AIProviderConfig,
  query: string,
  transactions: Transaction[],
  categories: Category[],
  tags: Tag[]
): Promise<AIBulkEditResponse> {
  // Simplify transactions for the API
  const simplifiedTransactions = transactions.map(t => ({
    id: t.id,
    description: t.description,
    amount: t.amount,
    category: t.category,
    tags: t.tags || [],
    date: t.date,
    type: t.type,
  }));

  const response = await fetch(`${API_BASE}/bulk-edit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      provider: config.provider,
      modelId: config.modelId,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      query,
      transactions: simplifiedTransactions,
      categories: categories.map(c => c.name),
      tags: tags.map(t => t.name),
    }),
  });

  // Get response text first to handle empty or malformed responses
  const responseText = await response.text();
  
  if (!response.ok) {
    let errorMessage = 'Failed to process bulk edit';
    try {
      const errorData = JSON.parse(responseText);
      errorMessage = errorData.error || errorMessage;
    } catch {
      if (responseText) {
        errorMessage = responseText.substring(0, 200);
      }
    }
    throw new Error(errorMessage);
  }

  if (!responseText) {
    throw new Error('Empty response from server');
  }

  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    console.error('Failed to parse response:', responseText.substring(0, 500));
    throw new Error('Invalid response from server');
  }

  // Enrich the changes with full transaction data
  const enrichedChanges: TransactionChange[] = result.changes
    .map((change: any) => {
      const transaction = transactions.find(t => t.id === change.transactionId);
      if (!transaction) return null;
      
      return {
        transactionId: change.transactionId,
        transaction,
        changes: change.changes,
      };
    })
    .filter(Boolean) as TransactionChange[];

  return {
    message: result.message,
    changes: enrichedChanges,
    newTagsToCreate: result.newTagsToCreate || [],
  };
}

