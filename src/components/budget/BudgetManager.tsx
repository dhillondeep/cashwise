import { useState, useMemo } from 'react';
import { Plus, Trash2, X, Edit2, ChevronDown, ChevronUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import type { Budget, BudgetPeriod } from '../../types';
import { getDateRange, isDateInRange, getToday } from '../../utils/dateUtils';

interface BudgetWithSpent extends Budget {
  spent: number;
  percentage: number;
  isOver: boolean;
  isNearLimit: boolean;
  remaining: number;
}

export function BudgetManager() {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const budgetsWithSpent = useMemo((): BudgetWithSpent[] => {
    return state.budgets.map((budget) => {
      const period = budget.period === 'weekly' ? 'week' : budget.period === 'monthly' ? 'month' : 'year';
      const { start, end } = getDateRange(period);

      const spent = state.transactions
        .filter((t) => {
          if (t.type !== 'expense') return false;
          if (!isDateInRange(t.date, start, end)) return false;

          // Category filter (support both legacy categoryId and new categoryIds)
          const categoryIds = budget.categoryIds || (budget.categoryId ? [budget.categoryId] : []);
          if (categoryIds.length > 0) {
            const categoryNames = categoryIds.map(id => {
              const cat = state.categories.find(c => c.id === id);
              return cat?.name;
            }).filter(Boolean);
            if (!categoryNames.includes(t.category)) return false;
          }

          // Include Tags filter
          if (budget.tags && budget.tags.length > 0) {
            const hasMatchingTag = t.tags.some(tag => 
              budget.tags!.some(bt => bt.toLowerCase() === tag.toLowerCase())
            );
            if (!hasMatchingTag) return false;
          }

          // Exclude Tags filter
          if (budget.excludeTags && budget.excludeTags.length > 0) {
            const hasExcludedTag = t.tags.some(tag => 
              budget.excludeTags!.some(et => et.toLowerCase() === tag.toLowerCase())
            );
            if (hasExcludedTag) return false;
          }

          // Accounts filter
          if (budget.accounts && budget.accounts.length > 0) {
            if (!budget.accounts.includes(t.account)) return false;
          }

          return true;
        })
        .reduce((sum, t) => sum + t.amount, 0);

      const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
      const isOver = spent > budget.amount;
      const isNearLimit = !isOver && percentage >= (budget.alertThreshold || 80);
      const remaining = budget.amount - spent;

      return { ...budget, spent, percentage, isOver, isNearLimit, remaining };
    });
  }, [state.budgets, state.transactions, state.categories]);

  const handleDelete = (id: string) => {
    if (confirm('Delete this budget?')) {
      dispatch({ type: 'DELETE_BUDGET', payload: id });
    }
  };

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingBudget(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getCategoryNames = (budget: Budget) => {
    const categoryIds = budget.categoryIds || (budget.categoryId ? [budget.categoryId] : []);
    if (categoryIds.length === 0) return 'All expenses';
    
    const names = categoryIds.map(id => {
      const cat = state.categories.find(c => c.id === id);
      return cat?.name;
    }).filter(Boolean);
    
    if (names.length <= 2) return names.join(', ');
    return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
  };

  return (
    <div className="space-y-6">
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
      >
        <Plus size={18} />
        Add Budget
      </button>

      {showForm && (
        <BudgetForm 
          onClose={handleCloseForm} 
          editingBudget={editingBudget}
        />
      )}

      {budgetsWithSpent.length === 0 ? (
        <div className="bg-white rounded-xl p-8 border border-gray-200 text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Plus size={24} className="text-gray-400" />
          </div>
          <p className="text-gray-500">No budgets set. Create one to start tracking your spending limits.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {budgetsWithSpent.map((budget) => {
            const isExpanded = expandedId === budget.id;

            return (
              <div
                key={budget.id}
                className={`bg-white rounded-xl border transition-all ${
                  budget.isOver ? 'border-red-200 bg-red-50/30' :
                  budget.isNearLimit ? 'border-amber-200 bg-amber-50/30' :
                  'border-gray-200'
                }`}
              >
                {/* Main Content */}
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{budget.name}</h3>
                        {budget.isOver && (
                          <span className="flex items-center gap-1 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                            <AlertTriangle size={10} />
                            Over
                          </span>
                        )}
                        {budget.isNearLimit && (
                          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                            Near limit
                          </span>
                        )}
                        {!budget.isOver && !budget.isNearLimit && budget.percentage > 0 && (
                          <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                            <CheckCircle2 size={10} />
                            On track
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {getCategoryNames(budget)} · {budget.period.charAt(0).toUpperCase() + budget.period.slice(1)}
                        {budget.tags && budget.tags.length > 0 && (
                          <span className="ml-1">· Tags: {budget.tags.slice(0, 2).join(', ')}{budget.tags.length > 2 ? ` +${budget.tags.length - 2}` : ''}</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEdit(budget)}
                        className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        title="Edit budget"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(budget.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete budget"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button
                        onClick={() => toggleExpand(budget.id)}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Progress Section */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <div>
                        <span className={`text-2xl font-semibold ${
                          budget.isOver ? 'text-red-600' : 'text-gray-900'
                        }`}>
                          {formatCurrency(budget.spent, currencySymbol)}
                        </span>
                        <span className="text-gray-400 text-lg ml-1">
                          / {formatCurrency(budget.amount, currencySymbol)}
                        </span>
                      </div>
                      <span className={`text-sm font-medium ${
                        budget.isOver ? 'text-red-600' :
                        budget.isNearLimit ? 'text-amber-600' : 'text-gray-500'
                      }`}>
                        {budget.percentage.toFixed(0)}%
                      </span>
                    </div>
                    
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          budget.isOver ? 'bg-red-500' :
                          budget.isNearLimit ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-sm">
                      {budget.remaining >= 0 ? (
                        <span className="text-emerald-600">
                          {formatCurrency(budget.remaining, currencySymbol)} remaining
                        </span>
                      ) : (
                        <span className="text-red-600">
                          {formatCurrency(Math.abs(budget.remaining), currencySymbol)} over budget
                        </span>
                      )}
                      {budget.alertThreshold && (
                        <span className="text-gray-400">
                          Alert at {budget.alertThreshold}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-gray-100 space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">Categories</p>
                        <p className="font-medium text-gray-900">
                          {budget.categoryIds?.length || budget.categoryId 
                            ? getCategoryNames(budget)
                            : 'All expense categories'
                          }
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Period</p>
                        <p className="font-medium text-gray-900 capitalize">{budget.period}</p>
                      </div>
                      {budget.tags && budget.tags.length > 0 && (
                        <div>
                          <p className="text-gray-500">Include Tags</p>
                          <p className="font-medium text-blue-700">{budget.tags.map(t => `#${t}`).join(', ')}</p>
                        </div>
                      )}
                      {budget.excludeTags && budget.excludeTags.length > 0 && (
                        <div>
                          <p className="text-gray-500">Exclude Tags</p>
                          <p className="font-medium text-red-600">{budget.excludeTags.map(t => `#${t}`).join(', ')}</p>
                        </div>
                      )}
                      {budget.accounts && budget.accounts.length > 0 && (
                        <div>
                          <p className="text-gray-500">Accounts</p>
                          <p className="font-medium text-gray-900">{budget.accounts.join(', ')}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-gray-500">Alert Threshold</p>
                        <p className="font-medium text-gray-900">{budget.alertThreshold || 80}%</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Rollover</p>
                        <p className="font-medium text-gray-900">{budget.rollover ? 'Enabled' : 'Disabled'}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface BudgetFormProps {
  onClose: () => void;
  editingBudget?: Budget | null;
}

function BudgetForm({ onClose, editingBudget }: BudgetFormProps) {
  const { state, dispatch } = useFinance();
  const [name, setName] = useState(editingBudget?.name || '');
  const [amount, setAmount] = useState(editingBudget?.amount?.toString() || '');
  const [period, setPeriod] = useState<BudgetPeriod>(editingBudget?.period || 'monthly');
  const [categoryIds, setCategoryIds] = useState<string[]>(
    editingBudget?.categoryIds || (editingBudget?.categoryId ? [editingBudget.categoryId] : [])
  );
  const [tags, setTags] = useState<string[]>(editingBudget?.tags || []);
  const [excludeTags, setExcludeTags] = useState<string[]>(editingBudget?.excludeTags || []);
  const [accounts, setAccounts] = useState<string[]>(editingBudget?.accounts || []);
  const [alertThreshold, setAlertThreshold] = useState(editingBudget?.alertThreshold?.toString() || '80');
  const [rollover, setRollover] = useState(editingBudget?.rollover || false);
  const [showAdvanced, setShowAdvanced] = useState(
    (editingBudget?.tags && editingBudget.tags.length > 0) ||
    (editingBudget?.excludeTags && editingBudget.excludeTags.length > 0) ||
    (editingBudget?.accounts && editingBudget.accounts.length > 0) ||
    editingBudget?.rollover ||
    false
  );

  const expenseCategories = state.categories.filter((c) => c.type === 'expense');
  
  // Get unique accounts from transactions
  const uniqueAccounts = useMemo(() => {
    const accountSet = new Set<string>();
    state.transactions.forEach(t => {
      if (t.account) accountSet.add(t.account);
    });
    return Array.from(accountSet).sort();
  }, [state.transactions]);

  // Get unique tags
  const uniqueTags = useMemo(() => {
    return state.tags?.map(t => t.name) || [];
  }, [state.tags]);

  const handleCategoryToggle = (id: string) => {
    setCategoryIds(prev => 
      prev.includes(id) 
        ? prev.filter(c => c !== id)
        : [...prev, id]
    );
  };

  const handleTagToggle = (tag: string) => {
    // If adding to include tags, remove from exclude tags
    if (!tags.includes(tag)) {
      setExcludeTags(prev => prev.filter(t => t !== tag));
    }
    setTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleExcludeTagToggle = (tag: string) => {
    // If adding to exclude tags, remove from include tags
    if (!excludeTags.includes(tag)) {
      setTags(prev => prev.filter(t => t !== tag));
    }
    setExcludeTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleAccountToggle = (account: string) => {
    setAccounts(prev =>
      prev.includes(account)
        ? prev.filter(a => a !== account)
        : [...prev, account]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount) return;

    const budgetData: Budget = {
      id: editingBudget?.id || nanoid(),
      name,
      amount: parseFloat(amount),
      period,
      categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
      tags: tags.length > 0 ? tags : undefined,
      excludeTags: excludeTags.length > 0 ? excludeTags : undefined,
      accounts: accounts.length > 0 ? accounts : undefined,
      startDate: editingBudget?.startDate || getToday(),
      isActive: true,
      alertThreshold: parseInt(alertThreshold) || 80,
      rollover,
    };

    if (editingBudget) {
      dispatch({ type: 'UPDATE_BUDGET', payload: budgetData });
    } else {
      dispatch({ type: 'ADD_BUDGET', payload: budgetData });
    }
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl p-6 border border-gray-200 space-y-5"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          {editingBudget ? 'Edit Budget' : 'New Budget'}
        </h3>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X size={20} />
        </button>
      </div>

      {/* Basic Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Budget Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Monthly Food Budget"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Limit Amount
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Period
          </label>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as BudgetPeriod)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      {/* Categories */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Categories <span className="text-gray-400 font-normal">(leave empty for all expenses)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {expenseCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryToggle(cat.id)}
              className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                categoryIds.includes(cat.id)
                  ? 'bg-purple-100 border-purple-300 text-purple-700'
                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <span 
                className="inline-block w-2 h-2 rounded-full mr-1.5"
                style={{ backgroundColor: cat.color }}
              />
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Options Toggle */}
      <button
        type="button"
        onClick={() => setShowAdvanced(!showAdvanced)}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700"
      >
        {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        Advanced Options
      </button>

      {showAdvanced && (
        <div className="space-y-4 pt-2 border-t border-gray-100">
          {/* Include Tags */}
          {uniqueTags.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Include Tags <span className="text-gray-400 font-normal">(only count transactions with these tags)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {uniqueTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTagToggle(tag)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      tags.includes(tag)
                        ? 'bg-blue-100 border-blue-300 text-blue-700'
                        : excludeTags.includes(tag)
                          ? 'bg-gray-100 border-gray-200 text-gray-400 line-through'
                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                    disabled={excludeTags.includes(tag)}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Exclude Tags */}
          {uniqueTags.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exclude Tags <span className="text-gray-400 font-normal">(ignore transactions with these tags)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {uniqueTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleExcludeTagToggle(tag)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      excludeTags.includes(tag)
                        ? 'bg-red-100 border-red-300 text-red-700'
                        : tags.includes(tag)
                          ? 'bg-gray-100 border-gray-200 text-gray-400 line-through'
                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                    disabled={tags.includes(tag)}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Accounts */}
          {uniqueAccounts.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Accounts <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {uniqueAccounts.map((account) => (
                  <button
                    key={account}
                    type="button"
                    onClick={() => handleAccountToggle(account)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      accounts.includes(account)
                        ? 'bg-green-100 border-green-300 text-green-700'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {account}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Alert Threshold & Rollover */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alert Threshold
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(e.target.value)}
                  className="w-20 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <span className="text-sm text-gray-500">% of budget</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rollover Unused
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rollover}
                  onChange={(e) => setRollover(e.target.checked)}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <span className="text-sm text-gray-600">
                  Carry unused budget to next period
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
        >
          {editingBudget ? 'Save Changes' : 'Create Budget'}
        </button>
      </div>
    </form>
  );
}
