import { Router, Request, Response, NextFunction } from 'express';
import { nanoid } from 'nanoid';
import {
  profileQueries,
  settingsQueries,
  categoryQueries,
  tagQueries,
  accountQueries,
  transactionQueries,
  transactionTagQueries,
  budgetQueries,
  goalQueries,
  goalContributionQueries,
  aiProviderQueries,
  currencyQueries,
  runInTransaction,
  type CategoryRow,
  type TagRow,
  type AccountRow,
  type TransactionRow,
  type BudgetRow,
  type GoalRow,
  type GoalContributionRow,
  type AIProviderRow,
  type CurrencyRow,
} from '../services/database.js';

export const dataRouter = Router();

// Middleware to extract and validate profile ID
function requireProfile(req: Request, res: Response, next: NextFunction) {
  const profileId = req.headers['x-profile-id'] as string;
  if (!profileId) {
    return res.status(400).json({ error: 'X-Profile-ID header is required' });
  }
  const profile = profileQueries.getById.get(profileId);
  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  (req as any).profileId = profileId;
  next();
}

dataRouter.use(requireProfile);

// ============ Full State ============

dataRouter.get('/state', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;

    // Get all data for this profile
    const categoriesRaw = categoryQueries.getByProfile.all(profileId);
    const tagsRaw = tagQueries.getByProfile.all(profileId);
    const accountsRaw = accountQueries.getByProfile.all(profileId);
    const transactionsRaw = transactionQueries.getByProfile.all(profileId);
    const budgetsRaw = budgetQueries.getByProfile.all(profileId);
    const goalsRaw = goalQueries.getByProfile.all(profileId);
    const aiProvidersRaw = aiProviderQueries.getByProfile.all(profileId);
    const currenciesRaw = currencyQueries.getByProfile.all(profileId);
    const settingsRaw = settingsQueries.get.get(profileId);

    // Build category/account/tag lookup maps
    const categoryMap = new Map(categoriesRaw.map((c) => [c.id, c.name]));
    const accountMap = new Map(accountsRaw.map((a) => [a.id, a.name]));
    const tagMap = new Map(tagsRaw.map((t) => [t.id, t.name]));

    // Transform transactions with tag names
    const transactions = transactionsRaw.map((tx) => {
      const tagIds = transactionTagQueries.getByTransaction.all(tx.id);
      const tagNames = tagIds.map((t) => tagMap.get(t.tag_id)).filter(Boolean) as string[];
      return {
        id: tx.id,
        date: tx.date,
        amount: tx.amount,
        type: tx.type,
        category: categoryMap.get(tx.category_id || '') || '',
        account: accountMap.get(tx.account_id || '') || '',
        tags: tagNames,
        description: tx.description || '',
        paymentMethod: tx.payment_method || 'other',
        createdAt: tx.created_at,
        updatedAt: tx.updated_at,
      };
    });

    // Transform other entities
    const categories = categoriesRaw.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      color: c.color,
      isDefault: c.is_default === 1,
    }));

    const tags = tagsRaw.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      createdAt: t.created_at,
    }));

    const accounts = accountsRaw.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      isDefault: a.is_default === 1,
    }));

    const budgets = budgetsRaw.map((b) => ({
      id: b.id,
      name: b.name,
      amount: b.amount,
      period: b.period,
      categoryId: b.category_id || undefined,
      categoryIds: b.category_ids ? JSON.parse(b.category_ids) : undefined,
      tags: b.tags ? JSON.parse(b.tags) : undefined,
      excludeTags: b.exclude_tags ? JSON.parse(b.exclude_tags) : undefined,
      accounts: b.accounts ? JSON.parse(b.accounts) : undefined,
      startDate: b.start_date,
      isActive: b.is_active === 1,
      alertThreshold: b.alert_threshold ?? 80,
      rollover: b.rollover === 1,
    }));

    const goals = goalsRaw.map((g) => ({
      id: g.id,
      name: g.name,
      targetAmount: g.target_amount,
      currentAmount: g.current_amount,
      deadline: g.deadline || undefined,
      isCompleted: g.is_completed === 1,
      createdAt: g.created_at,
      recurringAmount: g.recurring_amount ?? undefined,
      recurringFrequency: g.recurring_frequency ?? undefined,
      lastRecurringDate: g.last_recurring_date ?? undefined,
    }));

    // Get all goal contributions
    const goalContributions = goals.flatMap((g) => {
      const contributions = goalContributionQueries.getByGoal.all(g.id);
      return contributions.map((c) => ({
        id: c.id,
        goalId: c.goal_id,
        amount: c.amount,
        type: c.type,
        transactionId: c.transaction_id ?? undefined,
        note: c.note ?? undefined,
        date: c.date,
        createdAt: c.created_at,
      }));
    });

    const aiProviders = aiProvidersRaw.map((p) => ({
      id: p.id,
      name: p.name,
      provider: p.provider,
      modelId: p.model_id,
      apiKey: p.api_key,
      baseUrl: p.base_url || undefined,
      isDefault: p.is_default === 1,
      createdAt: p.created_at,
    }));

    const currencies = currenciesRaw.map((c) => ({
      id: c.id,
      code: c.code,
      symbol: c.symbol,
      name: c.name,
      isDefault: c.is_default === 1,
    }));

    const settings = settingsRaw
      ? {
          currency: settingsRaw.currency,
          currencySymbol: settingsRaw.currency_symbol,
          dateFormat: settingsRaw.date_format,
          theme: settingsRaw.theme,
          analyticsProviderId: settingsRaw.analytics_provider_id || undefined,
        }
      : {
          currency: 'USD',
          currencySymbol: '$',
          dateFormat: 'MM/DD/YYYY',
          theme: 'light',
        };

    res.json({
      transactions,
      categories,
      tags,
      accounts,
      budgets,
      goals,
      goalContributions,
      currencies,
      settings,
      aiProviders,
      version: 1,
      lastModified: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting state:', error);
    res.status(500).json({ error: 'Failed to get state' });
  }
});

// ============ Categories ============

dataRouter.get('/categories', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const categories = categoryQueries.getByProfile.all(profileId).map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      color: c.color,
      isDefault: c.is_default === 1,
    }));
    res.json(categories);
  } catch (error) {
    console.error('Error getting categories:', error);
    res.status(500).json({ error: 'Failed to get categories' });
  }
});

dataRouter.post('/categories', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, name, type, color, isDefault } = req.body;
    const categoryId = id || nanoid();

    categoryQueries.insert.run(categoryId, profileId, name, type, color, isDefault ? 1 : 0);

    const category = categoryQueries.getById.get(categoryId);
    res.status(201).json({
      id: category!.id,
      name: category!.name,
      type: category!.type,
      color: category!.color,
      isDefault: category!.is_default === 1,
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

dataRouter.put('/categories/:id', (req: Request, res: Response) => {
  try {
    const { name, type, color, isDefault } = req.body;
    categoryQueries.update.run(name, type, color, isDefault ? 1 : 0, req.params.id);
    const category = categoryQueries.getById.get(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({
      id: category.id,
      name: category.name,
      type: category.type,
      color: category.color,
      isDefault: category.is_default === 1,
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

dataRouter.delete('/categories/:id', (req: Request, res: Response) => {
  try {
    categoryQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// ============ Tags ============

dataRouter.get('/tags', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const tags = tagQueries.getByProfile.all(profileId).map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      createdAt: t.created_at,
    }));
    res.json(tags);
  } catch (error) {
    console.error('Error getting tags:', error);
    res.status(500).json({ error: 'Failed to get tags' });
  }
});

dataRouter.post('/tags', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, name, color, createdAt } = req.body;
    const tagId = id || nanoid();
    const now = createdAt || new Date().toISOString();

    tagQueries.insert.run(tagId, profileId, name, color, now);

    const tag = tagQueries.getById.get(tagId);
    res.status(201).json({
      id: tag!.id,
      name: tag!.name,
      color: tag!.color,
      createdAt: tag!.created_at,
    });
  } catch (error) {
    console.error('Error creating tag:', error);
    res.status(500).json({ error: 'Failed to create tag' });
  }
});

dataRouter.put('/tags/:id', (req: Request, res: Response) => {
  try {
    const { name, color } = req.body;
    tagQueries.update.run(name, color, req.params.id);
    const tag = tagQueries.getById.get(req.params.id);
    if (!tag) {
      return res.status(404).json({ error: 'Tag not found' });
    }
    res.json({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      createdAt: tag.created_at,
    });
  } catch (error) {
    console.error('Error updating tag:', error);
    res.status(500).json({ error: 'Failed to update tag' });
  }
});

dataRouter.delete('/tags/:id', (req: Request, res: Response) => {
  try {
    tagQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting tag:', error);
    res.status(500).json({ error: 'Failed to delete tag' });
  }
});

// ============ Accounts ============

dataRouter.get('/accounts', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const accounts = accountQueries.getByProfile.all(profileId).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      isDefault: a.is_default === 1,
    }));
    res.json(accounts);
  } catch (error) {
    console.error('Error getting accounts:', error);
    res.status(500).json({ error: 'Failed to get accounts' });
  }
});

dataRouter.post('/accounts', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, name, type, isDefault } = req.body;
    const accountId = id || nanoid();

    accountQueries.insert.run(accountId, profileId, name, type, isDefault ? 1 : 0);

    const account = accountQueries.getById.get(accountId);
    res.status(201).json({
      id: account!.id,
      name: account!.name,
      type: account!.type,
      isDefault: account!.is_default === 1,
    });
  } catch (error) {
    console.error('Error creating account:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

dataRouter.put('/accounts/:id', (req: Request, res: Response) => {
  try {
    const { name, type, isDefault } = req.body;
    accountQueries.update.run(name, type, isDefault ? 1 : 0, req.params.id);
    const account = accountQueries.getById.get(req.params.id);
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    res.json({
      id: account.id,
      name: account.name,
      type: account.type,
      isDefault: account.is_default === 1,
    });
  } catch (error) {
    console.error('Error updating account:', error);
    res.status(500).json({ error: 'Failed to update account' });
  }
});

dataRouter.delete('/accounts/:id', (req: Request, res: Response) => {
  try {
    accountQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// ============ Transactions ============

dataRouter.get('/transactions', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const transactionsRaw = transactionQueries.getByProfile.all(profileId);

    // Get lookup maps
    const categories = categoryQueries.getByProfile.all(profileId);
    const accounts = accountQueries.getByProfile.all(profileId);
    const tags = tagQueries.getByProfile.all(profileId);

    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
    const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
    const tagMap = new Map(tags.map((t) => [t.id, t.name]));

    const transactions = transactionsRaw.map((tx) => {
      const tagIds = transactionTagQueries.getByTransaction.all(tx.id);
      const tagNames = tagIds.map((t) => tagMap.get(t.tag_id)).filter(Boolean) as string[];
      return {
        id: tx.id,
        date: tx.date,
        amount: tx.amount,
        type: tx.type,
        category: categoryMap.get(tx.category_id || '') || '',
        account: accountMap.get(tx.account_id || '') || '',
        tags: tagNames,
        description: tx.description || '',
        paymentMethod: tx.payment_method || 'other',
        createdAt: tx.created_at,
        updatedAt: tx.updated_at,
      };
    });

    res.json(transactions);
  } catch (error) {
    console.error('Error getting transactions:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

dataRouter.post('/transactions', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, date, amount, type, category, account, tags, description, paymentMethod, createdAt, updatedAt } = req.body;
    const txId = id || nanoid();
    const now = new Date().toISOString();

    // Look up category and account IDs
    const categories = categoryQueries.getByProfile.all(profileId);
    const accounts = accountQueries.getByProfile.all(profileId);
    const tagsDb = tagQueries.getByProfile.all(profileId);

    const categoryId = categories.find((c) => c.name === category)?.id || null;
    const accountId = accounts.find((a) => a.name === account)?.id || null;

    runInTransaction(() => {
      transactionQueries.insert.run(
        txId,
        profileId,
        date,
        amount,
        type,
        categoryId,
        accountId,
        description || null,
        paymentMethod || null,
        createdAt || now,
        updatedAt || now
      );

      // Add tags
      if (tags && Array.isArray(tags)) {
        for (const tagName of tags) {
          const tagId = tagsDb.find((t) => t.name === tagName)?.id;
          if (tagId) {
            transactionTagQueries.insert.run(txId, tagId);
          }
        }
      }
    });

    res.status(201).json({
      id: txId,
      date,
      amount,
      type,
      category: category || '',
      account: account || '',
      tags: tags || [],
      description: description || '',
      paymentMethod: paymentMethod || 'other',
      createdAt: createdAt || now,
      updatedAt: updatedAt || now,
    });
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

dataRouter.post('/transactions/bulk', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { transactions } = req.body;

    if (!Array.isArray(transactions)) {
      return res.status(400).json({ error: 'transactions must be an array' });
    }

    // Look up category, account, and tag IDs
    const categories = categoryQueries.getByProfile.all(profileId);
    const accounts = accountQueries.getByProfile.all(profileId);
    const tagsDb = tagQueries.getByProfile.all(profileId);

    const now = new Date().toISOString();
    const results: any[] = [];

    runInTransaction(() => {
      for (const tx of transactions) {
        const txId = tx.id || nanoid();
        const categoryId = categories.find((c) => c.name === tx.category)?.id || null;
        const accountId = accounts.find((a) => a.name === tx.account)?.id || null;

        transactionQueries.insert.run(
          txId,
          profileId,
          tx.date,
          tx.amount,
          tx.type,
          categoryId,
          accountId,
          tx.description || null,
          tx.paymentMethod || null,
          tx.createdAt || now,
          tx.updatedAt || now
        );

        // Add tags
        if (tx.tags && Array.isArray(tx.tags)) {
          for (const tagName of tx.tags) {
            const tagId = tagsDb.find((t) => t.name === tagName)?.id;
            if (tagId) {
              transactionTagQueries.insert.run(txId, tagId);
            }
          }
        }

        results.push({ ...tx, id: txId });
      }
    });

    res.status(201).json(results);
  } catch (error) {
    console.error('Error creating transactions:', error);
    res.status(500).json({ error: 'Failed to create transactions' });
  }
});

dataRouter.put('/transactions/:id', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { date, amount, type, category, account, tags, description, paymentMethod } = req.body;
    const now = new Date().toISOString();

    // Look up category and account IDs
    const categories = categoryQueries.getByProfile.all(profileId);
    const accounts = accountQueries.getByProfile.all(profileId);
    const tagsDb = tagQueries.getByProfile.all(profileId);

    const categoryId = categories.find((c) => c.name === category)?.id || null;
    const accountId = accounts.find((a) => a.name === account)?.id || null;

    runInTransaction(() => {
      transactionQueries.update.run(
        date,
        amount,
        type,
        categoryId,
        accountId,
        description || null,
        paymentMethod || null,
        now,
        req.params.id
      );

      // Update tags
      transactionTagQueries.deleteByTransaction.run(req.params.id);
      if (tags && Array.isArray(tags)) {
        for (const tagName of tags) {
          const tagId = tagsDb.find((t) => t.name === tagName)?.id;
          if (tagId) {
            transactionTagQueries.insert.run(req.params.id, tagId);
          }
        }
      }
    });

    res.json({
      id: req.params.id,
      date,
      amount,
      type,
      category: category || '',
      account: account || '',
      tags: tags || [],
      description: description || '',
      paymentMethod: paymentMethod || 'other',
      updatedAt: now,
    });
  } catch (error) {
    console.error('Error updating transaction:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

dataRouter.delete('/transactions/:id', (req: Request, res: Response) => {
  try {
    transactionQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

// ============ Budgets ============

dataRouter.get('/budgets', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const budgets = budgetQueries.getByProfile.all(profileId).map((b) => ({
      id: b.id,
      name: b.name,
      amount: b.amount,
      period: b.period,
      categoryId: b.category_id || undefined,
      categoryIds: b.category_ids ? JSON.parse(b.category_ids) : undefined,
      tags: b.tags ? JSON.parse(b.tags) : undefined,
      excludeTags: b.exclude_tags ? JSON.parse(b.exclude_tags) : undefined,
      accounts: b.accounts ? JSON.parse(b.accounts) : undefined,
      startDate: b.start_date,
      isActive: b.is_active === 1,
      alertThreshold: b.alert_threshold ?? 80,
      rollover: b.rollover === 1,
    }));
    res.json(budgets);
  } catch (error) {
    console.error('Error getting budgets:', error);
    res.status(500).json({ error: 'Failed to get budgets' });
  }
});

dataRouter.post('/budgets', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, name, amount, period, categoryId, categoryIds, tags, excludeTags, accounts, startDate, isActive, alertThreshold, rollover } = req.body;
    const budgetId = id || nanoid();

    budgetQueries.insert.run(
      budgetId,
      profileId,
      name,
      categoryId || null,
      categoryIds ? JSON.stringify(categoryIds) : null,
      tags ? JSON.stringify(tags) : null,
      excludeTags ? JSON.stringify(excludeTags) : null,
      accounts ? JSON.stringify(accounts) : null,
      amount,
      period,
      startDate,
      isActive !== false ? 1 : 0,
      alertThreshold ?? 80,
      rollover ? 1 : 0
    );

    const budget = budgetQueries.getById.get(budgetId);
    res.status(201).json({
      id: budget!.id,
      name: budget!.name,
      amount: budget!.amount,
      period: budget!.period,
      categoryId: budget!.category_id || undefined,
      categoryIds: budget!.category_ids ? JSON.parse(budget!.category_ids) : undefined,
      tags: budget!.tags ? JSON.parse(budget!.tags) : undefined,
      excludeTags: budget!.exclude_tags ? JSON.parse(budget!.exclude_tags) : undefined,
      accounts: budget!.accounts ? JSON.parse(budget!.accounts) : undefined,
      startDate: budget!.start_date,
      isActive: budget!.is_active === 1,
      alertThreshold: budget!.alert_threshold ?? 80,
      rollover: budget!.rollover === 1,
    });
  } catch (error) {
    console.error('Error creating budget:', error);
    res.status(500).json({ error: 'Failed to create budget' });
  }
});

dataRouter.put('/budgets/:id', (req: Request, res: Response) => {
  try {
    const { name, amount, period, categoryId, categoryIds, tags, excludeTags, accounts, startDate, isActive, alertThreshold, rollover } = req.body;
    budgetQueries.update.run(
      name,
      categoryId || null,
      categoryIds ? JSON.stringify(categoryIds) : null,
      tags ? JSON.stringify(tags) : null,
      excludeTags ? JSON.stringify(excludeTags) : null,
      accounts ? JSON.stringify(accounts) : null,
      amount,
      period,
      startDate,
      isActive !== false ? 1 : 0,
      alertThreshold ?? 80,
      rollover ? 1 : 0,
      req.params.id
    );
    const budget = budgetQueries.getById.get(req.params.id);
    if (!budget) {
      return res.status(404).json({ error: 'Budget not found' });
    }
    res.json({
      id: budget.id,
      name: budget.name,
      amount: budget.amount,
      period: budget.period,
      categoryId: budget.category_id || undefined,
      categoryIds: budget.category_ids ? JSON.parse(budget.category_ids) : undefined,
      tags: budget.tags ? JSON.parse(budget.tags) : undefined,
      excludeTags: budget.exclude_tags ? JSON.parse(budget.exclude_tags) : undefined,
      accounts: budget.accounts ? JSON.parse(budget.accounts) : undefined,
      startDate: budget.start_date,
      isActive: budget.is_active === 1,
      alertThreshold: budget.alert_threshold ?? 80,
      rollover: budget.rollover === 1,
    });
  } catch (error) {
    console.error('Error updating budget:', error);
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

dataRouter.delete('/budgets/:id', (req: Request, res: Response) => {
  try {
    budgetQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting budget:', error);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
});

// ============ Goals ============

dataRouter.get('/goals', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const goals = goalQueries.getByProfile.all(profileId).map((g) => ({
      id: g.id,
      name: g.name,
      targetAmount: g.target_amount,
      currentAmount: g.current_amount,
      deadline: g.deadline || undefined,
      isCompleted: g.is_completed === 1,
      createdAt: g.created_at,
      recurringAmount: g.recurring_amount ?? undefined,
      recurringFrequency: g.recurring_frequency ?? undefined,
      lastRecurringDate: g.last_recurring_date ?? undefined,
    }));
    res.json(goals);
  } catch (error) {
    console.error('Error getting goals:', error);
    res.status(500).json({ error: 'Failed to get goals' });
  }
});

dataRouter.post('/goals', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, name, targetAmount, currentAmount, deadline, isCompleted, createdAt, recurringAmount, recurringFrequency, lastRecurringDate } = req.body;
    const goalId = id || nanoid();
    const now = createdAt || new Date().toISOString();

    goalQueries.insert.run(
      goalId,
      profileId,
      name,
      targetAmount,
      currentAmount || 0,
      deadline || null,
      isCompleted ? 1 : 0,
      now,
      recurringAmount ?? null,
      recurringFrequency ?? null,
      lastRecurringDate ?? null
    );

    const goal = goalQueries.getById.get(goalId);
    res.status(201).json({
      id: goal!.id,
      name: goal!.name,
      targetAmount: goal!.target_amount,
      currentAmount: goal!.current_amount,
      deadline: goal!.deadline || undefined,
      isCompleted: goal!.is_completed === 1,
      createdAt: goal!.created_at,
      recurringAmount: goal!.recurring_amount ?? undefined,
      recurringFrequency: goal!.recurring_frequency ?? undefined,
      lastRecurringDate: goal!.last_recurring_date ?? undefined,
    });
  } catch (error) {
    console.error('Error creating goal:', error);
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

dataRouter.put('/goals/:id', (req: Request, res: Response) => {
  try {
    const { name, targetAmount, currentAmount, deadline, isCompleted, recurringAmount, recurringFrequency, lastRecurringDate } = req.body;
    goalQueries.update.run(
      name,
      targetAmount,
      currentAmount || 0,
      deadline || null,
      isCompleted ? 1 : 0,
      recurringAmount ?? null,
      recurringFrequency ?? null,
      lastRecurringDate ?? null,
      req.params.id
    );
    const goal = goalQueries.getById.get(req.params.id);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }
    res.json({
      id: goal.id,
      name: goal.name,
      targetAmount: goal.target_amount,
      currentAmount: goal.current_amount,
      deadline: goal.deadline || undefined,
      isCompleted: goal.is_completed === 1,
      createdAt: goal.created_at,
      recurringAmount: goal.recurring_amount ?? undefined,
      recurringFrequency: goal.recurring_frequency ?? undefined,
      lastRecurringDate: goal.last_recurring_date ?? undefined,
    });
  } catch (error) {
    console.error('Error updating goal:', error);
    res.status(500).json({ error: 'Failed to update goal' });
  }
});

dataRouter.delete('/goals/:id', (req: Request, res: Response) => {
  try {
    goalQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

// ============ Goal Contributions ============

dataRouter.get('/goals/:goalId/contributions', (req: Request, res: Response) => {
  try {
    const contributions = goalContributionQueries.getByGoal.all(req.params.goalId).map((c) => ({
      id: c.id,
      goalId: c.goal_id,
      amount: c.amount,
      type: c.type,
      transactionId: c.transaction_id ?? undefined,
      note: c.note ?? undefined,
      date: c.date,
      createdAt: c.created_at,
    }));
    res.json(contributions);
  } catch (error) {
    console.error('Error getting goal contributions:', error);
    res.status(500).json({ error: 'Failed to get goal contributions' });
  }
});

dataRouter.post('/goals/:goalId/contributions', (req: Request, res: Response) => {
  try {
    const { id, amount, type, transactionId, note, date, createdAt } = req.body;
    const contributionId = id || nanoid();
    const now = createdAt || new Date().toISOString();
    const contributionDate = date || now.split('T')[0];

    // Get the goal to update currentAmount
    const goal = goalQueries.getById.get(req.params.goalId);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    runInTransaction(() => {
      // Insert contribution
      goalContributionQueries.insert.run(
        contributionId,
        req.params.goalId,
        amount,
        type || 'manual',
        transactionId ?? null,
        note ?? null,
        contributionDate,
        now
      );

      // Update goal's currentAmount
      const newAmount = goal.current_amount + amount;
      const isCompleted = newAmount >= goal.target_amount;
      goalQueries.update.run(
        goal.name,
        goal.target_amount,
        newAmount,
        goal.deadline,
        isCompleted ? 1 : 0,
        goal.recurring_amount,
        goal.recurring_frequency,
        goal.last_recurring_date,
        req.params.goalId
      );
    });

    const contribution = goalContributionQueries.getById.get(contributionId);
    const updatedGoal = goalQueries.getById.get(req.params.goalId);
    
    res.status(201).json({
      contribution: {
        id: contribution!.id,
        goalId: contribution!.goal_id,
        amount: contribution!.amount,
        type: contribution!.type,
        transactionId: contribution!.transaction_id ?? undefined,
        note: contribution!.note ?? undefined,
        date: contribution!.date,
        createdAt: contribution!.created_at,
      },
      goal: {
        id: updatedGoal!.id,
        name: updatedGoal!.name,
        targetAmount: updatedGoal!.target_amount,
        currentAmount: updatedGoal!.current_amount,
        deadline: updatedGoal!.deadline || undefined,
        isCompleted: updatedGoal!.is_completed === 1,
        createdAt: updatedGoal!.created_at,
        recurringAmount: updatedGoal!.recurring_amount ?? undefined,
        recurringFrequency: updatedGoal!.recurring_frequency ?? undefined,
        lastRecurringDate: updatedGoal!.last_recurring_date ?? undefined,
      }
    });
  } catch (error) {
    console.error('Error creating goal contribution:', error);
    res.status(500).json({ error: 'Failed to create goal contribution' });
  }
});

dataRouter.delete('/goal-contributions/:id', (req: Request, res: Response) => {
  try {
    // Get the contribution first to know how much to subtract
    const contribution = goalContributionQueries.getById.get(req.params.id);
    if (!contribution) {
      return res.status(404).json({ error: 'Contribution not found' });
    }

    const goal = goalQueries.getById.get(contribution.goal_id);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    runInTransaction(() => {
      // Delete contribution
      goalContributionQueries.delete.run(req.params.id);

      // Update goal's currentAmount (subtract the contribution amount)
      const newAmount = Math.max(0, goal.current_amount - contribution.amount);
      goalQueries.update.run(
        goal.name,
        goal.target_amount,
        newAmount,
        goal.deadline,
        newAmount >= goal.target_amount ? 1 : 0,
        goal.recurring_amount,
        goal.recurring_frequency,
        goal.last_recurring_date,
        goal.id
      );
    });

    const updatedGoal = goalQueries.getById.get(contribution.goal_id);
    res.json({
      success: true,
      goal: {
        id: updatedGoal!.id,
        name: updatedGoal!.name,
        targetAmount: updatedGoal!.target_amount,
        currentAmount: updatedGoal!.current_amount,
        deadline: updatedGoal!.deadline || undefined,
        isCompleted: updatedGoal!.is_completed === 1,
        createdAt: updatedGoal!.created_at,
        recurringAmount: updatedGoal!.recurring_amount ?? undefined,
        recurringFrequency: updatedGoal!.recurring_frequency ?? undefined,
        lastRecurringDate: updatedGoal!.last_recurring_date ?? undefined,
      }
    });
  } catch (error) {
    console.error('Error deleting goal contribution:', error);
    res.status(500).json({ error: 'Failed to delete goal contribution' });
  }
});

// ============ Settings ============

dataRouter.get('/settings', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const settings = settingsQueries.get.get(profileId);
    if (!settings) {
      return res.json({
        currency: 'USD',
        currencySymbol: '$',
        dateFormat: 'MM/DD/YYYY',
        theme: 'light',
      });
    }
    res.json({
      currency: settings.currency,
      currencySymbol: settings.currency_symbol,
      dateFormat: settings.date_format,
      theme: settings.theme,
      analyticsProviderId: settings.analytics_provider_id || undefined,
    });
  } catch (error) {
    console.error('Error getting settings:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

dataRouter.put('/settings', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { currency, currencySymbol, dateFormat, theme, analyticsProviderId } = req.body;

    // Get current settings first
    const current = settingsQueries.get.get(profileId);

    settingsQueries.upsert.run(
      profileId,
      currency ?? current?.currency ?? 'USD',
      currencySymbol ?? current?.currency_symbol ?? '$',
      dateFormat ?? current?.date_format ?? 'MM/DD/YYYY',
      theme ?? current?.theme ?? 'light',
      analyticsProviderId ?? current?.analytics_provider_id ?? null
    );

    const settings = settingsQueries.get.get(profileId);
    res.json({
      currency: settings!.currency,
      currencySymbol: settings!.currency_symbol,
      dateFormat: settings!.date_format,
      theme: settings!.theme,
      analyticsProviderId: settings!.analytics_provider_id || undefined,
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// ============ AI Providers ============

dataRouter.get('/ai-providers', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const providers = aiProviderQueries.getByProfile.all(profileId).map((p) => ({
      id: p.id,
      name: p.name,
      provider: p.provider,
      modelId: p.model_id,
      apiKey: p.api_key,
      baseUrl: p.base_url || undefined,
      isDefault: p.is_default === 1,
      createdAt: p.created_at,
    }));
    res.json(providers);
  } catch (error) {
    console.error('Error getting AI providers:', error);
    res.status(500).json({ error: 'Failed to get AI providers' });
  }
});

dataRouter.post('/ai-providers', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, name, provider, modelId, apiKey, baseUrl, isDefault, createdAt } = req.body;
    const providerId = id || nanoid();
    const now = createdAt || new Date().toISOString();

    runInTransaction(() => {
      if (isDefault) {
        aiProviderQueries.clearDefault.run(profileId);
      }
      aiProviderQueries.insert.run(
        providerId,
        profileId,
        name,
        provider,
        modelId,
        apiKey,
        baseUrl || null,
        isDefault ? 1 : 0,
        now
      );
    });

    const aiProvider = aiProviderQueries.getById.get(providerId);
    res.status(201).json({
      id: aiProvider!.id,
      name: aiProvider!.name,
      provider: aiProvider!.provider,
      modelId: aiProvider!.model_id,
      apiKey: aiProvider!.api_key,
      baseUrl: aiProvider!.base_url || undefined,
      isDefault: aiProvider!.is_default === 1,
      createdAt: aiProvider!.created_at,
    });
  } catch (error) {
    console.error('Error creating AI provider:', error);
    res.status(500).json({ error: 'Failed to create AI provider' });
  }
});

dataRouter.put('/ai-providers/:id', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { name, provider, modelId, apiKey, baseUrl, isDefault } = req.body;

    runInTransaction(() => {
      if (isDefault) {
        aiProviderQueries.clearDefault.run(profileId);
      }
      aiProviderQueries.update.run(
        name,
        provider,
        modelId,
        apiKey,
        baseUrl || null,
        isDefault ? 1 : 0,
        req.params.id
      );
    });

    const aiProvider = aiProviderQueries.getById.get(req.params.id);
    if (!aiProvider) {
      return res.status(404).json({ error: 'AI provider not found' });
    }
    res.json({
      id: aiProvider.id,
      name: aiProvider.name,
      provider: aiProvider.provider,
      modelId: aiProvider.model_id,
      apiKey: aiProvider.api_key,
      baseUrl: aiProvider.base_url || undefined,
      isDefault: aiProvider.is_default === 1,
      createdAt: aiProvider.created_at,
    });
  } catch (error) {
    console.error('Error updating AI provider:', error);
    res.status(500).json({ error: 'Failed to update AI provider' });
  }
});

dataRouter.delete('/ai-providers/:id', (req: Request, res: Response) => {
  try {
    aiProviderQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting AI provider:', error);
    res.status(500).json({ error: 'Failed to delete AI provider' });
  }
});

// ============ Currencies ============

dataRouter.get('/currencies', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const currencies = currencyQueries.getByProfile.all(profileId).map((c) => ({
      id: c.id,
      code: c.code,
      symbol: c.symbol,
      name: c.name,
      isDefault: c.is_default === 1,
    }));
    res.json(currencies);
  } catch (error) {
    console.error('Error getting currencies:', error);
    res.status(500).json({ error: 'Failed to get currencies' });
  }
});

dataRouter.post('/currencies', (req: Request, res: Response) => {
  try {
    const profileId = (req as any).profileId;
    const { id, code, symbol, name, isDefault } = req.body;
    const currencyId = id || nanoid();

    currencyQueries.insert.run(currencyId, profileId, code, symbol, name, isDefault ? 1 : 0);

    const currency = currencyQueries.getById.get(currencyId);
    res.status(201).json({
      id: currency!.id,
      code: currency!.code,
      symbol: currency!.symbol,
      name: currency!.name,
      isDefault: currency!.is_default === 1,
    });
  } catch (error) {
    console.error('Error creating currency:', error);
    res.status(500).json({ error: 'Failed to create currency' });
  }
});

dataRouter.put('/currencies/:id', (req: Request, res: Response) => {
  try {
    const { code, symbol, name, isDefault } = req.body;
    currencyQueries.update.run(code, symbol, name, isDefault ? 1 : 0, req.params.id);
    const currency = currencyQueries.getById.get(req.params.id);
    if (!currency) {
      return res.status(404).json({ error: 'Currency not found' });
    }
    res.json({
      id: currency.id,
      code: currency.code,
      symbol: currency.symbol,
      name: currency.name,
      isDefault: currency.is_default === 1,
    });
  } catch (error) {
    console.error('Error updating currency:', error);
    res.status(500).json({ error: 'Failed to update currency' });
  }
});

dataRouter.delete('/currencies/:id', (req: Request, res: Response) => {
  try {
    currencyQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting currency:', error);
    res.status(500).json({ error: 'Failed to delete currency' });
  }
});
