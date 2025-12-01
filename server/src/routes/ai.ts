import { Router } from 'express';
import type { Request, Response } from 'express';
import { processPDFWithAI, generateInsights, answerFinanceQuestion, processQueryVisualization, processBulkEdit } from '../services/aiClient.js';

export const aiRouter = Router();

interface ExtractRequest {
  provider: 'openai' | 'anthropic' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  categories: string; // JSON stringified array
  tags: string; // JSON stringified array
}

// POST /api/ai/extract-transactions
aiRouter.post('/extract-transactions', async (req: Request, res: Response) => {
  try {
    const { provider, modelId, baseUrl, apiKey, categories, tags } = req.body as ExtractRequest;
    const pdfFile = req.file;

    // Validation
    if (!pdfFile) {
      res.status(400).json({ error: 'No PDF file provided' });
      return;
    }

    if (!provider || !modelId || !apiKey) {
      res.status(400).json({ error: 'Missing required fields: provider, modelId, apiKey' });
      return;
    }

    // Parse categories
    let parsedCategories: { name: string; type: 'income' | 'expense' }[] = [];
    try {
      parsedCategories = categories ? JSON.parse(categories) : [];
    } catch {
      console.warn('Failed to parse categories, using empty array');
    }

    // Parse tags
    let parsedTags: { name: string }[] = [];
    try {
      parsedTags = tags ? JSON.parse(tags) : [];
    } catch {
      console.warn('Failed to parse tags, using empty array');
    }

    // Convert PDF buffer to base64
    const pdfBase64 = pdfFile.buffer.toString('base64');

    console.log(`Processing PDF (${(pdfFile.size / 1024).toFixed(1)}KB) with ${provider}/${modelId}`);

    // Process with AI
    const transactions = await processPDFWithAI({
      pdfBase64,
      provider,
      modelId,
      baseUrl,
      apiKey,
      existingCategories: parsedCategories,
      existingTags: parsedTags,
    });

    console.log(`Extracted ${transactions.length} transactions`);

    res.json({ transactions });
  } catch (error) {
    console.error('Error processing PDF:', error);
    const message = error instanceof Error ? error.message : 'Failed to process PDF';
    res.status(500).json({ error: message });
  }
});

// Health check for the AI endpoint
aiRouter.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'ai' });
});

// POST /api/ai/insights - Generate financial insights
interface InsightsRequest {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  transactionSummary: string; // JSON stringified summary
  budgetInfo: string; // JSON stringified budget info
  currencySymbol: string;
}

aiRouter.post('/insights', async (req: Request, res: Response) => {
  try {
    const { provider, modelId, baseUrl, apiKey, transactionSummary, budgetInfo, currencySymbol } =
      req.body as InsightsRequest;

    if (!provider || !modelId || !apiKey) {
      res.status(400).json({ error: 'Missing required fields: provider, modelId, apiKey' });
      return;
    }

    console.log(`Generating insights with ${provider}/${modelId}`);

    const insights = await generateInsights({
      provider,
      modelId,
      baseUrl,
      apiKey,
      transactionSummary,
      budgetInfo,
      currencySymbol: currencySymbol || '$',
    });

    console.log(`Generated ${insights.length} insights`);

    res.json({ insights });
  } catch (error) {
    console.error('Error generating insights:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate insights';
    res.status(500).json({ error: message });
  }
});

// POST /api/ai/chat - Answer finance questions
interface ChatRequest {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  question: string;
  context: string; // JSON stringified financial context
  currencySymbol: string;
}

aiRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const { provider, modelId, baseUrl, apiKey, question, context, currencySymbol } =
      req.body as ChatRequest;

    if (!provider || !modelId || !apiKey || !question) {
      res.status(400).json({ error: 'Missing required fields: provider, modelId, apiKey, question' });
      return;
    }

    console.log(`Answering question with ${provider}/${modelId}: "${question.substring(0, 50)}..."`);

    const answer = await answerFinanceQuestion({
      provider,
      modelId,
      baseUrl,
      apiKey,
      question,
      context,
      currencySymbol: currencySymbol || '$',
    });

    res.json({ answer });
  } catch (error) {
    console.error('Error answering question:', error);
    const message = error instanceof Error ? error.message : 'Failed to answer question';
    res.status(500).json({ error: message });
  }
});

// POST /api/ai/query-visualization - Process visualization queries
interface QueryVisualizationRequest {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  query: string;
  currentFilters: {
    dateRange: { start: string; end: string; preset?: string };
    categories: string[];
    tags: string[];
    transactionType: 'income' | 'expense' | 'all';
  };
  comparison?: {
    enabled: boolean;
    mode: 'categories' | 'tags' | 'periods';
    itemA: string;
    itemB: string;
  };
  availableCategories: string[];
  availableTags: string[];
  currencySymbol: string;
}

aiRouter.post('/query-visualization', async (req: Request, res: Response) => {
  try {
    const {
      provider,
      modelId,
      baseUrl,
      apiKey,
      query,
      currentFilters,
      comparison,
      availableCategories,
      availableTags,
      currencySymbol,
    } = req.body as QueryVisualizationRequest;

    if (!provider || !modelId || !apiKey || !query) {
      res.status(400).json({ error: 'Missing required fields: provider, modelId, apiKey, query' });
      return;
    }

    console.log(`Processing visualization query with ${provider}/${modelId}: "${query.substring(0, 50)}..."`);

    const result = await processQueryVisualization({
      provider,
      modelId,
      baseUrl,
      apiKey,
      query,
      currentFilters,
      comparison,
      availableCategories: availableCategories || [],
      availableTags: availableTags || [],
      currencySymbol: currencySymbol || '$',
    });

    res.json(result);
  } catch (error) {
    console.error('Error processing visualization query:', error);
    const message = error instanceof Error ? error.message : 'Failed to process query';
    res.status(500).json({ error: message });
  }
});

// POST /api/ai/bulk-edit - Process AI bulk edit request
interface BulkEditRequest {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  query: string;
  transactions: Array<{
    id: string;
    description: string;
    amount: number;
    category: string;
    tags: string[];
    date: string;
    type: 'income' | 'expense';
  }>;
  categories: string[];
  tags: string[];
}

aiRouter.post('/bulk-edit', async (req: Request, res: Response) => {
  try {
    const {
      provider,
      modelId,
      baseUrl,
      apiKey,
      query,
      transactions,
      categories,
      tags,
    } = req.body as BulkEditRequest;

    if (!provider || !modelId || !apiKey || !query) {
      res.status(400).json({ error: 'Missing required fields: provider, modelId, apiKey, query' });
      return;
    }

    if (!transactions || !Array.isArray(transactions)) {
      res.status(400).json({ error: 'Missing or invalid transactions array' });
      return;
    }

    console.log(`Processing bulk edit with ${provider}/${modelId}: "${query.substring(0, 50)}..." (${transactions.length} transactions)`);

    const result = await processBulkEdit({
      provider,
      modelId,
      baseUrl,
      apiKey,
      query,
      transactions,
      categories: categories || [],
      tags: tags || [],
    });

    console.log(`AI identified ${result.changes.length} transactions to modify`);

    res.json(result);
  } catch (error) {
    console.error('Error processing bulk edit:', error);
    const message = error instanceof Error ? error.message : 'Failed to process bulk edit';
    res.status(500).json({ error: message });
  }
});
