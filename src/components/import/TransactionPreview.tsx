import { useState, useMemo } from 'react';
import { Check, X, ChevronLeft, Trash2, AlertCircle } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import type { ExtractedTransaction, Transaction, Category, TransactionType, Tag } from '../../types';
import { TagInput } from '../common/TagInput';

interface TransactionPreviewProps {
  transactions: ExtractedTransaction[];
  account: string;
  onClose: () => void;
  onBack: () => void;
}

// Default colors for new categories
const DEFAULT_CATEGORY_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#a855f7', '#ec4899',
];

export function TransactionPreview({
  transactions: initialTransactions,
  account,
  onClose,
  onBack,
}: TransactionPreviewProps) {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;

  const [transactions, setTransactions] = useState<ExtractedTransaction[]>(initialTransactions);
  const [newCategories, setNewCategories] = useState<Map<string, { name: string; color: string; type: TransactionType }>>(
    new Map()
  );
  const [newTags, setNewTags] = useState<Map<string, { name: string; color: string }>>(
    new Map()
  );

  const existingTagNames = useMemo(() =>
    new Set((state.tags || []).map(t => t.name.toLowerCase())),
    [state.tags]
  );

  // Get unique new categories from transactions
  const uniqueNewCategories = useMemo(() => {
    const newCats = new Set<string>();
    transactions.forEach(t => {
      if (t.isNewCategory && t.isSelected) {
        newCats.add(t.category);
      }
    });
    return Array.from(newCats);
  }, [transactions]);

  // Get unique new tags from transactions
  const uniqueNewTags = useMemo(() => {
    const newTagsSet = new Set<string>();
    transactions.forEach(t => {
      if (t.isSelected) {
        (t.newTags || []).forEach(tagName => {
          if (!existingTagNames.has(tagName.toLowerCase())) {
            newTagsSet.add(tagName);
          }
        });
      }
    });
    return Array.from(newTagsSet);
  }, [transactions, existingTagNames]);

  // Initialize new category colors
  useMemo(() => {
    uniqueNewCategories.forEach((catName, index) => {
      if (!newCategories.has(catName)) {
        // Find first transaction with this category to infer type
        const txn = transactions.find(t => t.category === catName);
        setNewCategories(prev => new Map(prev).set(catName, {
          name: catName,
          color: DEFAULT_CATEGORY_COLORS[index % DEFAULT_CATEGORY_COLORS.length],
          type: txn?.type || 'expense',
        }));
      }
    });
  }, [uniqueNewCategories]);

  // Initialize new tag colors
  useMemo(() => {
    uniqueNewTags.forEach((tagName, index) => {
      if (!newTags.has(tagName)) {
        setNewTags(prev => new Map(prev).set(tagName, {
          name: tagName,
          color: DEFAULT_CATEGORY_COLORS[(index + 5) % DEFAULT_CATEGORY_COLORS.length],
        }));
      }
    });
  }, [uniqueNewTags]);

  const selectedCount = transactions.filter(t => t.isSelected).length;

  const toggleSelect = (tempId: string) => {
    setTransactions(prev =>
      prev.map(t =>
        t.tempId === tempId ? { ...t, isSelected: !t.isSelected } : t
      )
    );
  };

  const toggleSelectAll = () => {
    const allSelected = transactions.every(t => t.isSelected);
    setTransactions(prev =>
      prev.map(t => ({ ...t, isSelected: !allSelected }))
    );
  };

  const deleteTransaction = (tempId: string) => {
    setTransactions(prev => prev.filter(t => t.tempId !== tempId));
  };

  const updateTransaction = (tempId: string, field: keyof ExtractedTransaction, value: string | number) => {
    setTransactions(prev =>
      prev.map(t => {
        if (t.tempId !== tempId) return t;

        const updated = { ...t, [field]: value };

        // Check if category is new
        if (field === 'category') {
          const existingCat = state.categories.find(
            c => c.name.toLowerCase() === String(value).toLowerCase()
          );
          updated.isNewCategory = !existingCat;
        }

        return updated;
      })
    );
  };

  const updateNewCategoryColor = (catName: string, color: string) => {
    setNewCategories(prev => {
      const updated = new Map(prev);
      const existing = updated.get(catName);
      if (existing) {
        updated.set(catName, { ...existing, color });
      }
      return updated;
    });
  };

  const updateTransactionTags = (tempId: string, tags: string[]) => {
    setTransactions(prev =>
      prev.map(t => {
        if (t.tempId !== tempId) return t;
        // Compute new tags that don't exist
        const newTagNames = tags.filter(tag => !existingTagNames.has(tag.toLowerCase()));
        return { ...t, tags, newTags: newTagNames };
      })
    );
  };

  const updateNewTagColor = (tagName: string, color: string) => {
    setNewTags(prev => {
      const updated = new Map(prev);
      const existing = updated.get(tagName);
      if (existing) {
        updated.set(tagName, { ...existing, color });
      }
      return updated;
    });
  };

  const handleImport = () => {
    const selectedTxns = transactions.filter(t => t.isSelected);
    if (selectedTxns.length === 0) return;

    const now = new Date().toISOString();

    // First, create any new categories
    const categoriesToCreate: Category[] = [];
    uniqueNewCategories.forEach(catName => {
      const catConfig = newCategories.get(catName);
      if (catConfig) {
        // Check if any selected transaction uses this category
        const usedBySelected = selectedTxns.some(t => t.category === catName);
        if (usedBySelected) {
          categoriesToCreate.push({
            id: nanoid(),
            name: catConfig.name,
            type: catConfig.type,
            color: catConfig.color,
            isDefault: false,
          });
        }
      }
    });

    // Dispatch category creations
    categoriesToCreate.forEach(cat => {
      dispatch({ type: 'ADD_CATEGORY', payload: cat });
    });

    // Create any new tags
    const tagsToCreate: Tag[] = [];
    uniqueNewTags.forEach(tagName => {
      const tagConfig = newTags.get(tagName);
      if (tagConfig) {
        // Check if any selected transaction uses this tag
        const usedBySelected = selectedTxns.some(t => (t.tags || []).includes(tagName));
        if (usedBySelected) {
          tagsToCreate.push({
            id: nanoid(),
            name: tagConfig.name,
            color: tagConfig.color,
            createdAt: now,
          });
        }
      }
    });

    // Dispatch tag creations using bulk add
    if (tagsToCreate.length > 0) {
      dispatch({ type: 'ADD_TAGS_BULK', payload: tagsToCreate });
    }

    // Create transactions
    const newTransactions: Transaction[] = selectedTxns.map(t => ({
      id: nanoid(),
      date: t.date,
      amount: t.amount,
      type: t.type,
      category: t.category,
      description: t.description,
      paymentMethod: 'card' as const,
      account,
      tags: t.tags || [],
      createdAt: now,
      updatedAt: now,
    }));

    // Bulk add transactions
    dispatch({ type: 'ADD_TRANSACTIONS_BULK', payload: newTransactions });

    onClose();
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-700';
    if (confidence >= 0.5) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-1 text-gray-400 hover:text-gray-600"
            >
              <ChevronLeft size={20} />
            </button>
            <div>
              <h2 className="text-lg font-semibold">Review Extracted Transactions</h2>
              <p className="text-sm text-gray-500">
                {selectedCount} of {transactions.length} selected
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* New Categories Section */}
        {uniqueNewCategories.length > 0 && (
          <div className="p-4 bg-blue-50 border-b border-blue-100">
            <div className="flex items-start gap-2">
              <AlertCircle size={18} className="text-blue-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-800">
                  New categories will be created:
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {uniqueNewCategories.map(catName => {
                    const config = newCategories.get(catName);
                    return (
                      <div
                        key={catName}
                        className="flex items-center gap-2 bg-white rounded-lg px-3 py-1.5 border border-blue-200"
                      >
                        <input
                          type="color"
                          value={config?.color || '#6b7280'}
                          onChange={(e) => updateNewCategoryColor(catName, e.target.value)}
                          className="w-5 h-5 rounded cursor-pointer border-0"
                        />
                        <span className="text-sm">{catName}</span>
                        <span className="text-xs text-gray-500">
                          ({config?.type})
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* New Tags Section */}
        {uniqueNewTags.length > 0 && (
          <div className="p-4 bg-green-50 border-b border-green-100">
            <div className="flex items-start gap-2">
              <AlertCircle size={18} className="text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">
                  New tags will be created:
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {uniqueNewTags.map(tagName => {
                    const config = newTags.get(tagName);
                    return (
                      <div
                        key={tagName}
                        className="flex items-center gap-2 bg-white rounded-lg px-3 py-1.5 border border-green-200"
                      >
                        <input
                          type="color"
                          value={config?.color || '#6b7280'}
                          onChange={(e) => updateNewTagColor(tagName, e.target.value)}
                          className="w-5 h-5 rounded cursor-pointer border-0"
                        />
                        <span className="text-sm">{tagName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Transaction Table */}
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="pb-2 pr-2 w-8">
                  <input
                    type="checkbox"
                    checked={transactions.every(t => t.isSelected)}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase">Tags</th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase text-right">Amount</th>
                <th className="pb-2 px-2 text-xs font-medium text-gray-500 uppercase text-center">Conf.</th>
                <th className="pb-2 pl-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.map((t) => (
                <tr
                  key={t.tempId}
                  className={`${t.isSelected ? 'bg-white' : 'bg-gray-50 opacity-60'}`}
                >
                  <td className="py-2 pr-2">
                    <input
                      type="checkbox"
                      checked={t.isSelected}
                      onChange={() => toggleSelect(t.tempId)}
                      className="rounded border-gray-300"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="date"
                      value={t.date}
                      onChange={(e) => updateTransaction(t.tempId, 'date', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-200 rounded text-sm"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={t.description}
                      onChange={(e) => updateTransaction(t.tempId, 'description', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-200 rounded text-sm"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <div className="relative">
                      <input
                        type="text"
                        value={t.category}
                        onChange={(e) => updateTransaction(t.tempId, 'category', e.target.value)}
                        list={`categories-${t.tempId}`}
                        className={`w-full px-2 py-1 border rounded text-sm ${
                          t.isNewCategory ? 'border-blue-300 bg-blue-50' : 'border-gray-200'
                        }`}
                      />
                      <datalist id={`categories-${t.tempId}`}>
                        {state.categories
                          .filter(c => c.type === t.type)
                          .map(c => (
                            <option key={c.id} value={c.name} />
                          ))}
                      </datalist>
                      {t.isNewCategory && (
                        <span className="absolute -top-1 -right-1 px-1 text-[10px] font-medium bg-blue-500 text-white rounded">
                          NEW
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={t.type}
                      onChange={(e) => updateTransaction(t.tempId, 'type', e.target.value)}
                      className="px-2 py-1 border border-gray-200 rounded text-sm"
                    >
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </td>
                  <td className="py-2 px-2 min-w-[140px]">
                    <TagInput
                      value={t.tags || []}
                      onChange={(tags) => updateTransactionTags(t.tempId, tags)}
                      compact
                      placeholder="Tags..."
                    />
                  </td>
                  <td className="py-2 px-2 text-right">
                    <input
                      type="number"
                      step="0.01"
                      value={t.amount}
                      onChange={(e) => updateTransaction(t.tempId, 'amount', parseFloat(e.target.value) || 0)}
                      className="w-24 px-2 py-1 border border-gray-200 rounded text-sm text-right"
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-xs font-medium ${getConfidenceColor(t.confidence)}`}
                    >
                      {Math.round(t.confidence * 100)}%
                    </span>
                  </td>
                  <td className="py-2 pl-2">
                    <button
                      onClick={() => deleteTransaction(t.tempId)}
                      className="p-1 text-gray-400 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {transactions.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p>No transactions to import</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            Total: <span className="font-medium">{selectedCount}</span> transactions
            {selectedCount > 0 && (
              <>
                {' • '}
                <span className="text-green-600">
                  +{formatCurrency(
                    transactions.filter(t => t.isSelected && t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
                    currencySymbol
                  )}
                </span>
                {' / '}
                <span className="text-red-600">
                  -{formatCurrency(
                    transactions.filter(t => t.isSelected && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
                    currencySymbol
                  )}
                </span>
              </>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onBack}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Back
            </button>
            <button
              onClick={handleImport}
              disabled={selectedCount === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check size={16} />
              Import {selectedCount} Transaction{selectedCount !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
