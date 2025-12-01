import { Router } from 'express';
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
  aiProviderQueries,
  runInTransaction,
} from '../services/database.js';

export const profilesRouter = Router();

// Get all profiles
profilesRouter.get('/', (req, res) => {
  try {
    const profiles = profileQueries.getAll.all();
    res.json(profiles);
  } catch (error) {
    console.error('Error getting profiles:', error);
    res.status(500).json({ error: 'Failed to get profiles' });
  }
});

// Get a specific profile
profilesRouter.get('/:id', (req, res) => {
  try {
    const profile = profileQueries.getById.get(req.params.id);
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.json(profile);
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Create a new profile
profilesRouter.post('/', (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const id = nanoid();
    const now = new Date().toISOString();

    runInTransaction(() => {
      profileQueries.insert.run(id, name, now, now);
      // Create default settings for the profile
      settingsQueries.upsert.run(id, 'USD', '$', 'MM/DD/YYYY', 'light', null);
    });

    const profile = profileQueries.getById.get(id);
    res.status(201).json(profile);
  } catch (error) {
    console.error('Error creating profile:', error);
    res.status(500).json({ error: 'Failed to create profile' });
  }
});

// Update a profile
profilesRouter.put('/:id', (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const existing = profileQueries.getById.get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const now = new Date().toISOString();
    profileQueries.update.run(name, now, req.params.id);

    const profile = profileQueries.getById.get(req.params.id);
    res.json(profile);
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Delete a profile (cascades to all related data)
profilesRouter.delete('/:id', (req, res) => {
  try {
    const existing = profileQueries.getById.get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    profileQueries.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting profile:', error);
    res.status(500).json({ error: 'Failed to delete profile' });
  }
});

// Migrate localStorage data to a profile
profilesRouter.post('/:id/migrate', (req, res) => {
  try {
    const profileId = req.params.id;
    const { data } = req.body;

    if (!data) {
      return res.status(400).json({ error: 'Data is required' });
    }

    const existing = profileQueries.getById.get(profileId);
    if (!existing) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const counts = {
      categories: 0,
      tags: 0,
      accounts: 0,
      transactions: 0,
      budgets: 0,
      goals: 0,
      aiProviders: 0,
    };

    runInTransaction(() => {
      // Migrate categories
      if (data.categories && Array.isArray(data.categories)) {
        for (const cat of data.categories) {
          categoryQueries.insert.run(
            cat.id,
            profileId,
            cat.name,
            cat.type,
            cat.color,
            cat.isDefault ? 1 : 0
          );
          counts.categories++;
        }
      }

      // Migrate tags
      if (data.tags && Array.isArray(data.tags)) {
        for (const tag of data.tags) {
          tagQueries.insert.run(
            tag.id,
            profileId,
            tag.name,
            tag.color,
            tag.createdAt || new Date().toISOString()
          );
          counts.tags++;
        }
      }

      // Migrate accounts
      if (data.accounts && Array.isArray(data.accounts)) {
        for (const acc of data.accounts) {
          accountQueries.insert.run(
            acc.id,
            profileId,
            acc.name,
            acc.type,
            acc.isDefault ? 1 : 0
          );
          counts.accounts++;
        }
      }

      // Build lookup maps for category and account names to IDs
      const categoryMap = new Map<string, string>();
      const categories = categoryQueries.getByProfile.all(profileId);
      for (const cat of categories) {
        categoryMap.set(cat.name, cat.id);
      }

      const accountMap = new Map<string, string>();
      const accounts = accountQueries.getByProfile.all(profileId);
      for (const acc of accounts) {
        accountMap.set(acc.name, acc.id);
      }

      // Build tag name to ID map
      const tagMap = new Map<string, string>();
      const tags = tagQueries.getByProfile.all(profileId);
      for (const tag of tags) {
        tagMap.set(tag.name, tag.id);
      }

      // Migrate transactions
      if (data.transactions && Array.isArray(data.transactions)) {
        for (const tx of data.transactions) {
          const categoryId = categoryMap.get(tx.category) || null;
          const accountId = accountMap.get(tx.account) || null;

          transactionQueries.insert.run(
            tx.id,
            profileId,
            tx.date,
            tx.amount,
            tx.type,
            categoryId,
            accountId,
            tx.description || null,
            tx.paymentMethod || null,
            tx.createdAt || new Date().toISOString(),
            tx.updatedAt || new Date().toISOString()
          );

          // Migrate transaction tags
          if (tx.tags && Array.isArray(tx.tags)) {
            for (const tagName of tx.tags) {
              const tagId = tagMap.get(tagName);
              if (tagId) {
                transactionTagQueries.insert.run(tx.id, tagId);
              }
            }
          }

          counts.transactions++;
        }
      }

      // Migrate budgets
      if (data.budgets && Array.isArray(data.budgets)) {
        for (const budget of data.budgets) {
          const categoryId = budget.categoryId
            ? categoryMap.get(
                categories.find((c) => c.id === budget.categoryId)?.name || ''
              ) || budget.categoryId
            : null;

          budgetQueries.insert.run(
            budget.id,
            profileId,
            budget.name,
            categoryId,
            budget.amount,
            budget.period,
            budget.startDate,
            budget.isActive ? 1 : 0
          );
          counts.budgets++;
        }
      }

      // Migrate goals
      if (data.goals && Array.isArray(data.goals)) {
        for (const goal of data.goals) {
          goalQueries.insert.run(
            goal.id,
            profileId,
            goal.name,
            goal.targetAmount,
            goal.currentAmount || 0,
            goal.deadline || null,
            goal.isCompleted ? 1 : 0,
            goal.createdAt || new Date().toISOString()
          );
          counts.goals++;
        }
      }

      // Migrate AI providers
      if (data.aiProviders && Array.isArray(data.aiProviders)) {
        for (const provider of data.aiProviders) {
          aiProviderQueries.insert.run(
            provider.id,
            profileId,
            provider.name,
            provider.provider,
            provider.modelId,
            provider.apiKey,
            provider.baseUrl || null,
            provider.isDefault ? 1 : 0,
            provider.createdAt || new Date().toISOString()
          );
          counts.aiProviders++;
        }
      }

      // Migrate settings
      if (data.settings) {
        settingsQueries.upsert.run(
          profileId,
          data.settings.currency || 'USD',
          data.settings.currencySymbol || '$',
          data.settings.dateFormat || 'MM/DD/YYYY',
          data.settings.theme || 'light',
          data.settings.analyticsProviderId || null
        );
      }
    });

    res.json({ success: true, counts });
  } catch (error) {
    console.error('Error migrating data:', error);
    res.status(500).json({ error: 'Failed to migrate data' });
  }
});
