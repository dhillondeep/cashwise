import { useState, useMemo } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import type { Budget, BudgetPeriod } from '../../types';
import { getDateRange, isDateInRange } from '../../utils/dateUtils';
import { getToday } from '../../utils/dateUtils';

export function BudgetManager() {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [showForm, setShowForm] = useState(false);

  const budgetsWithSpent = useMemo(() => {
    return state.budgets.map((budget) => {
      const period = budget.period === 'weekly' ? 'week' : budget.period === 'monthly' ? 'month' : 'year';
      const { start, end } = getDateRange(period);

      const spent = state.transactions
        .filter((t) => {
          if (t.type !== 'expense') return false;
          if (!isDateInRange(t.date, start, end)) return false;
          if (budget.categoryId) {
            const cat = state.categories.find((c) => c.id === budget.categoryId);
            return cat?.name === t.category;
          }
          return true;
        })
        .reduce((sum, t) => sum + t.amount, 0);

      return { ...budget, spent };
    });
  }, [state.budgets, state.transactions, state.categories]);

  const handleDelete = (id: string) => {
    if (confirm('Delete this budget?')) {
      dispatch({ type: 'DELETE_BUDGET', payload: id });
    }
  };

  return (
    <div className="space-y-6">
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
      >
        <Plus size={18} />
        Add Budget
      </button>

      {showForm && <BudgetForm onClose={() => setShowForm(false)} />}

      {budgetsWithSpent.length === 0 ? (
        <div className="bg-white rounded-xl p-8 border border-gray-200 text-center text-gray-500">
          No budgets set. Create one to start tracking your spending limits.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetsWithSpent.map((budget) => {
            const percentage = Math.min((budget.spent / budget.amount) * 100, 100);
            const isOver = budget.spent > budget.amount;
            const category = budget.categoryId
              ? state.categories.find((c) => c.id === budget.categoryId)
              : null;

            return (
              <div
                key={budget.id}
                className="bg-white rounded-xl p-5 border border-gray-200"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-gray-900">{budget.name}</h3>
                    <p className="text-sm text-gray-500">
                      {category?.name || 'All expenses'} &middot;{' '}
                      {budget.period.charAt(0).toUpperCase() + budget.period.slice(1)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(budget.id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="mb-2">
                  <div className="flex justify-between text-sm mb-1">
                    <span className={isOver ? 'text-red-600 font-medium' : 'text-gray-600'}>
                      {formatCurrency(budget.spent, currencySymbol)}
                    </span>
                    <span className="text-gray-500">
                      of {formatCurrency(budget.amount, currencySymbol)}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isOver ? 'bg-red-500' : percentage > 80 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                {isOver && (
                  <p className="text-sm text-red-600">
                    Over budget by {formatCurrency(budget.spent - budget.amount, currencySymbol)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BudgetForm({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useFinance();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [categoryId, setCategoryId] = useState('');

  const expenseCategories = state.categories.filter((c) => c.type === 'expense');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount) return;

    dispatch({
      type: 'ADD_BUDGET',
      payload: {
        id: nanoid(),
        name,
        amount: parseFloat(amount),
        period,
        categoryId: categoryId || undefined,
        startDate: getToday(),
        isActive: true,
      },
    });
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl p-6 border border-gray-200 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">New Budget</h3>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X size={20} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Monthly Food Budget"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Category (optional)
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All expenses</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-gray-600 hover:text-gray-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          Create Budget
        </button>
      </div>
    </form>
  );
}
