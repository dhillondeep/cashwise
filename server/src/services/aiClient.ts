import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';

interface Category {
  name: string;
  type: 'income' | 'expense';
}

interface Tag {
  name: string;
}

interface ExtractedTransaction {
  date: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  description: string;
  confidence: number;
  tags: string[];
  newTags: string[];
}

interface ProcessOptions {
  pdfBase64: string;
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  existingCategories: Category[];
  existingTags: Tag[];
}

function buildPrompt(categories: Category[], tags: Tag[]): string {
  const expenseCategories = categories
    .filter(c => c.type === 'expense')
    .map(c => c.name)
    .join(', ');

  const incomeCategories = categories
    .filter(c => c.type === 'income')
    .map(c => c.name)
    .join(', ');

  const existingTagNames = tags.map(t => t.name).join(', ');

  return `You are a financial transaction extractor. Analyze this bank/credit card statement PDF and extract ALL transactions.

EXISTING CATEGORIES:
- Expense categories: ${expenseCategories || 'None defined'}
- Income categories: ${incomeCategories || 'None defined'}

EXISTING TAGS:
${existingTagNames || 'None defined'}

Tags are used to add extra context to transactions beyond categories. Examples: "Amazon", "Subscription", "Coffee", "Work Expense", "Recurring", etc.

For each transaction found, extract:
1. date: Format as YYYY-MM-DD. Use the statement year if only month/day shown.
2. amount: The absolute numeric value (no currency symbols). Always positive.
3. type: "expense" for debits/purchases/withdrawals, "income" for credits/deposits/refunds
4. category: Match to an existing category above if possible. If no good match, suggest a sensible new category name.
5. description: The merchant name or transaction description (cleaned up, no account numbers)
6. confidence: 0.0 to 1.0 indicating how confident you are in this extraction
7. tags: Array of tag names that apply to this transaction. Use existing tags when applicable, or suggest new descriptive tags based on the merchant/description (e.g., "Amazon" for Amazon purchases, "Coffee" for coffee shops, "Subscription" for recurring services)
8. newTags: Array of any NEW tag names you're suggesting that don't exist in the existing tags list

IMPORTANT:
- Extract EVERY transaction visible in the statement
- Do NOT include balance summaries, fees descriptions without amounts, or headers
- For credit cards: purchases are "expense", payments/refunds are "income"
- For bank accounts: withdrawals/debits are "expense", deposits/credits are "income"
- Always include "tags" and "newTags" arrays (can be empty arrays [] if no tags apply)

Return ONLY a valid JSON array with no other text:
[
  {"date": "2024-01-15", "amount": 42.50, "type": "expense", "category": "Food & Dining", "description": "STARBUCKS #12345", "confidence": 0.95, "tags": ["Coffee"], "newTags": ["Coffee"]},
  {"date": "2024-01-16", "amount": 29.99, "type": "expense", "category": "Shopping", "description": "AMAZON PRIME", "confidence": 0.92, "tags": ["Amazon", "Subscription"], "newTags": []},
  ...
]`;
}

export async function processPDFWithAI(options: ProcessOptions): Promise<ExtractedTransaction[]> {
  const { pdfBase64, provider, modelId, baseUrl, apiKey, existingCategories, existingTags } = options;
  const prompt = buildPrompt(existingCategories, existingTags || []);

  try {
    let result: string;

    switch (provider) {
      case 'openai':
      case 'custom':
        result = await processWithOpenAI(pdfBase64, modelId, apiKey, baseUrl, prompt);
        break;
      case 'anthropic':
        result = await processWithAnthropic(pdfBase64, modelId, apiKey, prompt);
        break;
      case 'google':
        result = await processWithGemini(pdfBase64, modelId, apiKey, prompt);
        break;
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Parse the JSON response
    const jsonMatch = result.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error('No JSON array found in response:', result);
      throw new Error('AI response did not contain valid JSON');
    }

    const transactions = JSON.parse(jsonMatch[0]) as ExtractedTransaction[];

    // Validate and clean up
    return transactions.map(t => ({
      date: t.date || new Date().toISOString().split('T')[0],
      amount: Math.abs(Number(t.amount) || 0),
      type: t.type === 'income' ? 'income' : 'expense',
      category: t.category || 'Other',
      description: String(t.description || '').trim(),
      confidence: Math.min(1, Math.max(0, Number(t.confidence) || 0.5)),
      tags: Array.isArray(t.tags) ? t.tags.map(tag => String(tag).trim()).filter(Boolean) : [],
      newTags: Array.isArray(t.newTags) ? t.newTags.map(tag => String(tag).trim()).filter(Boolean) : [],
    }));
  } catch (error) {
    console.error('AI processing error:', error);
    throw error;
  }
}

async function processWithOpenAI(
  pdfBase64: string,
  modelId: string,
  apiKey: string,
  baseUrl: string | undefined,
  prompt: string
): Promise<string> {
  const client = new OpenAI({
    apiKey,
    baseURL: baseUrl || undefined,
  });

  // OpenAI supports PDF files directly via file uploads or as base64
  // Using the vision endpoint with the PDF as a file
  const response = await client.chat.completions.create({
    model: modelId,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          {
            type: 'file',
            file: {
              filename: 'statement.pdf',
              file_data: `data:application/pdf;base64,${pdfBase64}`,
            },
          } as any, // OpenAI SDK types may not be up to date
        ],
      },
    ],
    max_tokens: 16000,
  });

  return response.choices[0]?.message?.content || '[]';
}

async function processWithAnthropic(
  pdfBase64: string,
  modelId: string,
  apiKey: string,
  prompt: string
): Promise<string> {
  const client = new Anthropic({ apiKey });

  // Anthropic supports PDF files directly
  const response = await client.messages.create({
    model: modelId,
    max_tokens: 16000,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'document',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: pdfBase64,
            },
          },
          { type: 'text', text: prompt },
        ],
      },
    ],
  });

  const textBlock = response.content.find(block => block.type === 'text');
  return textBlock && 'text' in textBlock ? textBlock.text : '[]';
}

async function processWithGemini(
  pdfBase64: string,
  modelId: string,
  apiKey: string,
  prompt: string
): Promise<string> {
  const genAI = new GoogleGenAI({ apiKey });

  // Gemini supports PDF files directly as inline data
  const response = await genAI.models.generateContent({
    model: modelId,
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: pdfBase64,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    ],
    config: {
      maxOutputTokens: 16000,
    },
  });

  return response.text || '[]';
}

// ============ AI Insights Functions ============

interface InsightOptions {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  transactionSummary: string;
  budgetInfo: string;
  currencySymbol: string;
}

interface Insight {
  id: string;
  type: 'pattern' | 'anomaly' | 'recommendation' | 'achievement';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'positive';
  category?: string;
  amount?: number;
  percentChange?: number;
}

function buildInsightsPrompt(transactionSummary: string, budgetInfo: string, currencySymbol: string): string {
  return `You are a personal finance analyst AI. Analyze this financial data and provide actionable insights.

FINANCIAL DATA:
${transactionSummary}

BUDGET INFORMATION:
${budgetInfo}

Currency symbol: ${currencySymbol}

Analyze the data and generate insights in these categories:
1. PATTERNS: Recurring spending patterns, seasonal trends, frequent merchants
2. ANOMALIES: Unusual spending spikes, unexpected transactions, deviations from normal
3. RECOMMENDATIONS: Budget adjustments, savings opportunities, spending optimizations
4. ACHIEVEMENTS: Positive trends, goals met, improvements over time

For each insight, provide:
- type: "pattern" | "anomaly" | "recommendation" | "achievement"
- title: A short, clear title (max 60 chars)
- description: Detailed explanation with specific numbers when relevant (2-3 sentences)
- severity: "info" (neutral), "warning" (needs attention), or "positive" (good news)
- category: The spending category this relates to (if applicable)
- amount: A relevant dollar amount (if applicable)
- percentChange: A percentage change (if applicable)

Generate 4-8 insights, prioritizing the most impactful findings.

Return ONLY a valid JSON array:
[
  {"type": "pattern", "title": "Weekly Coffee Habit", "description": "You spend an average of ${currencySymbol}45 per week on coffee shops, totaling ${currencySymbol}180/month. Consider brewing at home to save.", "severity": "info", "category": "Food & Dining", "amount": 180},
  {"type": "anomaly", "title": "Unusual Shopping Spike", "description": "Your shopping expenses jumped 150% this month compared to your 3-month average.", "severity": "warning", "category": "Shopping", "percentChange": 150},
  ...
]`;
}

export async function generateInsights(options: InsightOptions): Promise<Insight[]> {
  const { provider, modelId, baseUrl, apiKey, transactionSummary, budgetInfo, currencySymbol } = options;
  const prompt = buildInsightsPrompt(transactionSummary, budgetInfo, currencySymbol);

  try {
    let result: string;

    switch (provider) {
      case 'openai':
      case 'custom':
        result = await callOpenAIText(modelId, apiKey, baseUrl, prompt);
        break;
      case 'anthropic':
        result = await callAnthropicText(modelId, apiKey, prompt);
        break;
      case 'google':
        result = await callGeminiText(modelId, apiKey, prompt);
        break;
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Parse the JSON response - strip markdown code blocks if present
    let cleanedResult = result
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    // Try to find JSON array
    let jsonMatch = cleanedResult.match(/\[[\s\S]*\]/);

    // If no complete array found, try to fix truncated JSON
    if (!jsonMatch) {
      // Check if it starts with [ but got truncated
      const arrayStart = cleanedResult.indexOf('[');
      if (arrayStart !== -1) {
        let jsonStr = cleanedResult.substring(arrayStart);
        // Try to close unclosed objects and the array
        // Count open braces/brackets
        let braceCount = 0;
        let bracketCount = 0;
        for (const char of jsonStr) {
          if (char === '{') braceCount++;
          if (char === '}') braceCount--;
          if (char === '[') bracketCount++;
          if (char === ']') bracketCount--;
        }
        // Close unclosed structures
        while (braceCount > 0) {
          jsonStr += '}';
          braceCount--;
        }
        while (bracketCount > 0) {
          jsonStr += ']';
          bracketCount--;
        }
        jsonMatch = [jsonStr];
      }
    }

    if (!jsonMatch) {
      console.error('No JSON array found in insights response:', result);
      throw new Error('AI response did not contain valid JSON');
    }

    let insights: Insight[];
    try {
      insights = JSON.parse(jsonMatch[0]) as Insight[];
    } catch (parseError) {
      // Try to salvage partial JSON by finding complete objects
      const partialMatch = jsonMatch[0].match(/\{[^{}]*"type"[^{}]*\}/g);
      if (partialMatch && partialMatch.length > 0) {
        insights = partialMatch.map(obj => {
          try { return JSON.parse(obj); } catch { return null; }
        }).filter(Boolean) as Insight[];
      } else {
        console.error('Failed to parse insights JSON:', parseError);
        throw new Error('AI response did not contain valid JSON');
      }
    }

    // Validate and add IDs
    return insights.map((insight, index) => ({
      id: `insight-${Date.now()}-${index}`,
      type: ['pattern', 'anomaly', 'recommendation', 'achievement'].includes(insight.type)
        ? insight.type
        : 'pattern',
      title: String(insight.title || 'Insight').slice(0, 60),
      description: String(insight.description || ''),
      severity: ['info', 'warning', 'positive'].includes(insight.severity)
        ? insight.severity
        : 'info',
      category: insight.category,
      amount: insight.amount ? Number(insight.amount) : undefined,
      percentChange: insight.percentChange ? Number(insight.percentChange) : undefined,
    }));
  } catch (error) {
    console.error('AI insights error:', error);
    throw error;
  }
}

// ============ AI Chat Functions ============

interface ChatOptions {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  question: string;
  context: string;
  currencySymbol: string;
}

function buildChatPrompt(question: string, context: string, currencySymbol: string): string {
  return `You are a helpful personal finance assistant. Answer the user's question based on their financial data.

FINANCIAL CONTEXT:
${context}

Currency symbol: ${currencySymbol}

USER QUESTION: ${question}

Guidelines:
- Be specific and use actual numbers from the data when possible
- Format currency amounts with the provided symbol
- Keep responses concise but complete (2-4 sentences typically)
- If the data doesn't contain enough information to answer, say so clearly
- For calculations, show your work briefly
- Be encouraging but honest about spending habits

Respond naturally as if having a conversation about their finances.`;
}

export async function answerFinanceQuestion(options: ChatOptions): Promise<string> {
  const { provider, modelId, baseUrl, apiKey, question, context, currencySymbol } = options;
  const prompt = buildChatPrompt(question, context, currencySymbol);

  try {
    let result: string;

    switch (provider) {
      case 'openai':
      case 'custom':
        result = await callOpenAIText(modelId, apiKey, baseUrl, prompt);
        break;
      case 'anthropic':
        result = await callAnthropicText(modelId, apiKey, prompt);
        break;
      case 'google':
        result = await callGeminiText(modelId, apiKey, prompt);
        break;
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    return result.trim();
  } catch (error) {
    console.error('AI chat error:', error);
    throw error;
  }
}

// ============ Text-only AI Calls (no PDF) ============

async function callOpenAIText(
  modelId: string,
  apiKey: string,
  baseUrl: string | undefined,
  prompt: string,
  maxTokens: number = 4000
): Promise<string> {
  const client = new OpenAI({
    apiKey,
    baseURL: baseUrl || undefined,
  });

  const response = await client.chat.completions.create({
    model: modelId,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: maxTokens,
  });

  return response.choices[0]?.message?.content || '';
}

async function callAnthropicText(
  modelId: string,
  apiKey: string,
  prompt: string,
  maxTokens: number = 4000
): Promise<string> {
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model: modelId,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });

  const textBlock = response.content.find(block => block.type === 'text');
  return textBlock && 'text' in textBlock ? textBlock.text : '';
}

async function callGeminiText(
  modelId: string,
  apiKey: string,
  prompt: string,
  maxTokens: number = 4000
): Promise<string> {
  const genAI = new GoogleGenAI({ apiKey });

  const response = await genAI.models.generateContent({
    model: modelId,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { maxOutputTokens: maxTokens },
  });

  return response.text || '';
}

// ============ AI Query Visualization Functions ============

interface QueryVisualizationOptions {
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

interface QueryVisualizationResponse {
  message: string;
  filters?: {
    dateRange?: { start: string; end: string; preset?: string };
    categories?: string[];
    tags?: string[];
    transactionType?: 'income' | 'expense' | 'all';
    comparison?: {
      enabled: boolean;
      mode: 'categories' | 'tags' | 'periods';
      itemA: string;
      itemB: string;
    };
  };
}

function buildQueryVisualizationPrompt(options: QueryVisualizationOptions): string {
  const { query, currentFilters, comparison, availableCategories, availableTags, currencySymbol } = options;

  return `You are a helpful financial analytics assistant. The user wants to visualize their financial data.

AVAILABLE FILTERS:
- Date range presets: "last7days", "last30days", "thisMonth", "lastMonth", "thisQuarter", "lastQuarter", "ytd", "lastYear", "custom"
- Categories: ${availableCategories.join(', ') || 'None available'}
- Tags: ${availableTags.join(', ') || 'None available'}
- Transaction types: "income", "expense", "all"

COMPARISON MODE:
You can enable comparison mode to compare:
- Categories vs categories (mode: "categories")
- Tags vs tags (mode: "tags")

CURRENT FILTERS:
${JSON.stringify(currentFilters, null, 2)}

CURRENT COMPARISON:
${JSON.stringify(comparison, null, 2)}

Currency: ${currencySymbol}

USER REQUEST: "${query}"

Your task:
1. Understand what the user wants to visualize
2. If the request is clear, respond with appropriate filter changes
3. If the request is unclear or ambiguous, ask a clarifying question

IMPORTANT RULES:
- Only use categories and tags that exist in the AVAILABLE list above
- CRITICAL: If the user mentions something like "coffee", "groceries", "restaurants", etc. - first check if it exists as a TAG. If not, check if there's a related CATEGORY (e.g., "Food & Dining" for coffee/food items). Do NOT filter by tags that don't exist in the available list!
- If the user mentions a category/tag that doesn't exist, tell them in your message that it's not available and suggest alternatives. In this case, use broader filters or leave tags/categories empty
- For date ranges, use preset values when possible (e.g., "this month" -> "thisMonth")
- If comparing, always specify itemA and itemB
- If the user's request is NOT a comparison request, you MUST disable comparison by setting "comparison": { "enabled": false, "mode": "categories", "itemA": "", "itemB": "" }
- When filtering by a category like "food" or "Food & Dining", set categories to that specific category
- Be conversational and helpful
- ALWAYS include ALL filter fields in your response to ensure the visualization state is complete

Respond with JSON in this format:
{
  "message": "Your conversational response to the user explaining what you're doing or asking for clarification",
  "filters": {
    "dateRange": { "preset": "thisMonth" }, // or { "start": "2024-01-01", "end": "2024-01-31", "preset": "custom" }
    "categories": ["Food & Dining"], // array of category names to filter by, empty [] for all categories
    "tags": [], // array of tag names to filter by, empty [] for all tags
    "transactionType": "expense", // "income", "expense", or "all"
    "comparison": {
      "enabled": false, // set to false unless user explicitly wants to compare
      "mode": "categories", // "categories", "tags", or "periods"
      "itemA": "",
      "itemB": ""
    }
  }
}

If you're asking a clarifying question, set "filters" to null or omit it.

Return ONLY valid JSON, no other text.`;
}

export async function processQueryVisualization(options: QueryVisualizationOptions): Promise<QueryVisualizationResponse> {
  const { provider, modelId, baseUrl, apiKey } = options;
  const prompt = buildQueryVisualizationPrompt(options);

  try {
    let result: string;

    switch (provider) {
      case 'openai':
      case 'custom':
        result = await callOpenAIText(modelId, apiKey, baseUrl, prompt);
        break;
      case 'anthropic':
        result = await callAnthropicText(modelId, apiKey, prompt);
        break;
      case 'google':
        result = await callGeminiText(modelId, apiKey, prompt);
        break;
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Parse JSON response - strip markdown code blocks if present
    let cleanedResult = result
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    // Try to find JSON object
    const jsonMatch = cleanedResult.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON object found in response:', result);
      return {
        message: "I'm having trouble understanding that request. Could you please rephrase it?",
      };
    }

    const parsed = JSON.parse(jsonMatch[0]) as QueryVisualizationResponse;

    return {
      message: String(parsed.message || "I've updated the filters for you."),
      filters: parsed.filters || undefined,
    };
  } catch (error) {
    console.error('AI query visualization error:', error);
    throw error;
  }
}

// ============ AI Bulk Edit Functions ============

interface SimplifiedTransaction {
  id: string;
  description: string;
  amount: number;
  category: string;
  tags: string[];
  date: string;
  type: 'income' | 'expense';
}

interface BulkEditOptions {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  query: string;
  transactions: SimplifiedTransaction[];
  categories: string[];
  tags: string[];
}

interface BulkEditChange {
  transactionId: string;
  changes: {
    category?: string;
    tags?: {
      add?: string[];
      remove?: string[];
    };
    description?: string;
  };
}

interface BulkEditResponse {
  message: string;
  changes: BulkEditChange[];
  newTagsToCreate?: string[];
}

function buildBulkEditPrompt(options: BulkEditOptions): string {
  const { query, transactions, categories, tags } = options;

  // Limit transactions to avoid token limits - but keep it high
  const limitedTransactions = transactions.slice(0, 500);

  // Create a compact representation to save tokens
  const compactTransactions = limitedTransactions.map(t => ({
    id: t.id,
    desc: t.description,
    amt: t.amount,
    cat: t.category,
    tags: t.tags,
  }));

  return `You are a transaction bulk-editing assistant. Your job is to find ALL transactions that match the user's criteria and apply the requested changes.

TRANSACTIONS (${limitedTransactions.length} total):
${JSON.stringify(compactTransactions)}

AVAILABLE CATEGORIES: ${categories.join(', ') || 'None'}
EXISTING TAGS: ${tags.join(', ') || 'None'}

USER REQUEST: "${query}"

INSTRUCTIONS:
1. Find ALL transactions that match the user's criteria - do not miss any!
2. Matching is CASE-INSENSITIVE (e.g., "amazon", "Amazon", "AMAZON" all match)
3. Use partial/substring matching (e.g., "amazon" matches "AMAZON.COM", "Amazon Prime", "AMZN MKTP")
4. Apply the requested changes to EVERY matching transaction

MATCHING EXAMPLES:
- "Amazon" matches: "AMAZON.COM", "Amazon Prime", "AMZN MKTP US", "Amazon Web Services"
- "Starbucks" matches: "STARBUCKS", "Starbucks #12345", "STARBUCKS STORE"
- "DoorDash" matches: "DOORDASH", "DOORDASH*CHIPOTLE", "DD DOORDASH"

RESPOND WITH JSON ONLY (no markdown):
{
  "message": "Adding tag 'X' to N transactions matching 'Y'",
  "changes": [
    {"transactionId": "id-here", "changes": {"tags": {"add": ["TagName"]}}}
  ],
  "newTagsToCreate": ["TagName"]
}

RULES:
- Include EVERY matching transaction in the changes array
- transactionId must exactly match an "id" from the transactions list
- newTagsToCreate: only tags that don't exist in EXISTING TAGS
- For tags: use "add" to add, "remove" to remove
- For category changes: include "category": "NewCategoryName"
- If no matches found, return empty changes with explanatory message`;
}

export async function processBulkEdit(options: BulkEditOptions): Promise<BulkEditResponse> {
  const { provider, modelId, baseUrl, apiKey } = options;
  const prompt = buildBulkEditPrompt(options);
  
  // Use higher token limit for bulk edits to handle many transactions
  const maxTokens = 8000;

  try {
    let result: string;

    switch (provider) {
      case 'openai':
      case 'custom':
        result = await callOpenAIText(modelId, apiKey, baseUrl, prompt, maxTokens);
        break;
      case 'anthropic':
        result = await callAnthropicText(modelId, apiKey, prompt, maxTokens);
        break;
      case 'google':
        result = await callGeminiText(modelId, apiKey, prompt, maxTokens);
        break;
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Parse JSON response - strip markdown code blocks if present
    let cleanedResult = result
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    // Try to find JSON object
    const jsonMatch = cleanedResult.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON object found in bulk edit response:', result);
      return {
        message: "I couldn't understand that request. Please try rephrasing it.",
        changes: [],
      };
    }

    const parsed = JSON.parse(jsonMatch[0]) as BulkEditResponse;

    // Validate the response
    return {
      message: String(parsed.message || 'Changes identified'),
      changes: Array.isArray(parsed.changes) ? parsed.changes.map(change => ({
        transactionId: String(change.transactionId),
        changes: {
          category: change.changes?.category,
          tags: change.changes?.tags ? {
            add: Array.isArray(change.changes.tags.add) ? change.changes.tags.add.map(String) : undefined,
            remove: Array.isArray(change.changes.tags.remove) ? change.changes.tags.remove.map(String) : undefined,
          } : undefined,
          description: change.changes?.description,
        },
      })) : [],
      newTagsToCreate: Array.isArray(parsed.newTagsToCreate)
        ? parsed.newTagsToCreate.map(String)
        : [],
    };
  } catch (error) {
    console.error('AI bulk edit error:', error);
    throw error;
  }
}
