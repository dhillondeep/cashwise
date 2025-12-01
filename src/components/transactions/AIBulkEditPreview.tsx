import { useState, useMemo } from 'react';
import { X, Check, Tag, FolderOpen, AlertCircle } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import type { AIBulkEditResponse, TransactionChange, Transaction } from '../../types';
import { nanoid } from 'nanoid';

interface AIBulkEditPreviewProps {
  response: AIBulkEditResponse;
  onClose: () => void;
  onApply: () => void;
}

const DEFAULT_TAG_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#a855f7', '#ec4899',
];

export function AIBulkEditPreview({ response, onClose, onApply }: AIBulkEditPreviewProps) {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(response.changes.map(c => c.transactionId))
  );
  const [isApplying, setIsApplying] = useState(false);

  const selectedChanges = useMemo(() => {
    return response.changes.filter(c => selectedIds.has(c.transactionId));
  }, [response.changes, selectedIds]);

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleAll = () => {
    if (selectedIds.size === response.changes.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(response.changes.map(c => c.transactionId)));
    }
  };

  const handleApply = async () => {
    if (selectedChanges.length === 0) return;
    setIsApplying(true);

    try {
      // First, create any new tags
      if (response.newTagsToCreate && response.newTagsToCreate.length > 0) {
        const existingTagNames = new Set((state.tags || []).map(t => t.name.toLowerCase()));
        const now = new Date().toISOString();

        for (const tagName of response.newTagsToCreate) {
          if (!existingTagNames.has(tagName.toLowerCase())) {
            const hash = tagName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            dispatch({
              type: 'ADD_TAG',
              payload: {
                id: nanoid(),
                name: tagName,
                color: DEFAULT_TAG_COLORS[hash % DEFAULT_TAG_COLORS.length],
                createdAt: now,
              },
            });
            existingTagNames.add(tagName.toLowerCase());
          }
        }
      }

      // Apply changes to each selected transaction
      for (const change of selectedChanges) {
        const transaction = state.transactions.find(t => t.id === change.transactionId);
        if (!transaction) continue;

        const updates: Partial<Transaction> = {
          updatedAt: new Date().toISOString(),
        };

        // Apply category change
        if (change.changes.category) {
          updates.category = change.changes.category;
        }

        // Apply tag changes
        if (change.changes.tags) {
          let currentTags = [...(transaction.tags || [])];

          // Remove tags
          if (change.changes.tags.remove && change.changes.tags.remove.length > 0) {
            const removeSet = new Set(change.changes.tags.remove.map(t => t.toLowerCase()));
            currentTags = currentTags.filter(t => !removeSet.has(t.toLowerCase()));
          }

          // Add tags
          if (change.changes.tags.add && change.changes.tags.add.length > 0) {
            const existingSet = new Set(currentTags.map(t => t.toLowerCase()));
            for (const tag of change.changes.tags.add) {
              if (!existingSet.has(tag.toLowerCase())) {
                currentTags.push(tag);
                existingSet.add(tag.toLowerCase());
              }
            }
          }

          updates.tags = currentTags;
        }

        // Apply description change
        if (change.changes.description) {
          updates.description = change.changes.description;
        }

        // Dispatch update
        dispatch({
          type: 'UPDATE_TRANSACTION',
          payload: { ...transaction, ...updates },
        });
      }

      onApply();
    } catch (error) {
      console.error('Error applying changes:', error);
    } finally {
      setIsApplying(false);
    }
  };

  const renderChangesSummary = (change: TransactionChange) => {
    const parts: React.ReactNode[] = [];

    if (change.changes.category) {
      parts.push(
        <span key="cat" className="flex items-center gap-1 text-xs text-blue-600">
          <FolderOpen size={12} />
          → {change.changes.category}
        </span>
      );
    }

    if (change.changes.tags?.add && change.changes.tags.add.length > 0) {
      parts.push(
        <span key="add" className="flex items-center gap-1 text-xs text-green-600">
          <Tag size={12} />
          +{change.changes.tags.add.join(', ')}
        </span>
      );
    }

    if (change.changes.tags?.remove && change.changes.tags.remove.length > 0) {
      parts.push(
        <span key="remove" className="flex items-center gap-1 text-xs text-red-600">
          <Tag size={12} />
          -{change.changes.tags.remove.join(', ')}
        </span>
      );
    }

    return parts;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Review Changes</h2>
            <p className="text-sm text-gray-500 mt-0.5">{response.message}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* New tags warning */}
        {response.newTagsToCreate && response.newTagsToCreate.length > 0 && (
          <div className="mx-6 mt-4 flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertCircle size={16} className="text-amber-600 flex-shrink-0" />
            <p className="text-sm text-amber-800">
              New tags will be created: <strong>{response.newTagsToCreate.join(', ')}</strong>
            </p>
          </div>
        )}

        {/* Transaction list */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Select all header */}
          <div className="flex items-center gap-3 pb-3 border-b border-gray-200 mb-3">
            <input
              type="checkbox"
              checked={selectedIds.size === response.changes.length}
              onChange={toggleAll}
              className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
            />
            <span className="text-sm font-medium text-gray-700">
              Select all ({response.changes.length} transactions)
            </span>
          </div>

          {/* Changes list */}
          <div className="space-y-2">
            {response.changes.map((change) => (
              <label
                key={change.transactionId}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  selectedIds.has(change.transactionId)
                    ? 'bg-purple-50 border-purple-200'
                    : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(change.transactionId)}
                  onChange={() => toggleSelection(change.transactionId)}
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {change.transaction.description || 'No description'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(change.transaction.date)} · {change.transaction.category}
                        {change.transaction.tags && change.transaction.tags.length > 0 && (
                          <> · Tags: {change.transaction.tags.join(', ')}</>
                        )}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-medium ${
                        change.transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {change.transaction.type === 'income' ? '+' : '-'}
                        {formatCurrency(change.transaction.amount, currencySymbol)}
                      </p>
                    </div>
                  </div>
                  
                  {/* Changes to be applied */}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {renderChangesSummary(change)}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
          <p className="text-sm text-gray-600">
            <strong>{selectedIds.size}</strong> of {response.changes.length} transactions selected
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              disabled={selectedChanges.length === 0 || isApplying}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isApplying ? (
                'Applying...'
              ) : (
                <>
                  <Check size={16} />
                  Apply {selectedChanges.length} Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

