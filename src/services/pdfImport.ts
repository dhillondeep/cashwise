import type { AIProvider, Category, ExtractedTransaction, Tag } from '../types';

const API_BASE = 'http://localhost:3001/api';

interface ExtractResponse {
  transactions: Omit<ExtractedTransaction, 'tempId' | 'isSelected' | 'isNewCategory'>[];
}

export async function extractTransactionsFromPDF(
  file: File,
  provider: AIProvider,
  categories: Category[],
  tags: Tag[]
): Promise<ExtractedTransaction[]> {
  const formData = new FormData();
  formData.append('pdf', file);
  formData.append('provider', provider.provider);
  formData.append('modelId', provider.modelId);
  formData.append('apiKey', provider.apiKey);
  if (provider.baseUrl) {
    formData.append('baseUrl', provider.baseUrl);
  }
  formData.append('categories', JSON.stringify(
    categories.map(c => ({ name: c.name, type: c.type }))
  ));
  formData.append('tags', JSON.stringify(
    tags.map(t => ({ name: t.name }))
  ));

  const response = await fetch(`${API_BASE}/ai/extract-transactions`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `Server error: ${response.status}`);
  }

  const data: ExtractResponse = await response.json();

  // Map response to ExtractedTransaction with client-side fields
  const categoryNames = new Set(categories.map(c => c.name.toLowerCase()));

  return data.transactions.map((t, index) => ({
    ...t,
    tempId: `temp-${Date.now()}-${index}`,
    isSelected: true,
    isNewCategory: !categoryNames.has(t.category.toLowerCase()),
  }));
}

export async function checkServerHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/ai/health`);
    return response.ok;
  } catch {
    return false;
  }
}
