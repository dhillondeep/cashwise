import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Target, AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { calculateBudgetHealth, getDateRangeFromPreset } from '../../utils/analyticsUtils';

export function BudgetStatusWidget() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const dateRange = useMemo(() => getDateRangeFromPreset('thisMonth'), []);

  const budgetHealth = useMemo(
    () => calculateBudgetHealth(state.transactions, state.budgets, state.categories, dateRange),
    [state.transactions, state.budgets, state.categories, dateRange]
  );

  if (state.budgets.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Target size={20} className="text-purple-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Budget Status</h3>
        </div>
        <div className="text-center py-6">
          <p className="text-gray-500 text-sm mb-3">No budgets configured yet</p>
          <Link
            to="/budget"
            className="inline-flex items-center gap-1 text-sm text-purple-600 hover:text-purple-700 font-medium"
          >
            Set up budgets
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const overBudget = budgetHealth.budgetStatuses.filter(s => s.isOverBudget);
  const nearLimit = budgetHealth.budgetStatuses.filter(s => s.isNearLimit);
  const onTrack = budgetHealth.budgetStatuses.filter(s => !s.isOverBudget && !s.isNearLimit);

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${
            overBudget.length > 0 ? 'bg-red-100' :
            nearLimit.length > 0 ? 'bg-amber-100' : 'bg-green-100'
          }`}>
            {overBudget.length > 0 ? (
              <AlertTriangle size={20} className="text-red-600" />
            ) : (
              <Target size={20} className={nearLimit.length > 0 ? 'text-amber-600' : 'text-green-600'} />
            )}
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">Budget Status</h3>
            <p className="text-xs text-gray-500">This month</p>
          </div>
        </div>
        <Link
          to="/analytics"
          className="text-sm text-purple-600 hover:text-purple-700"
        >
          Details
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-2 bg-green-50 rounded-lg">
          <p className="text-lg font-semibold text-green-600">{onTrack.length}</p>
          <p className="text-xs text-green-700">On Track</p>
        </div>
        <div className="text-center p-2 bg-amber-50 rounded-lg">
          <p className="text-lg font-semibold text-amber-600">{nearLimit.length}</p>
          <p className="text-xs text-amber-700">Near Limit</p>
        </div>
        <div className="text-center p-2 bg-red-50 rounded-lg">
          <p className="text-lg font-semibold text-red-600">{overBudget.length}</p>
          <p className="text-xs text-red-700">Over</p>
        </div>
      </div>

      {/* Top Alerts */}
      <div className="space-y-2">
        {overBudget.slice(0, 2).map(status => (
          <div key={status.budget.id} className="flex items-center justify-between p-2 bg-red-50 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-red-500" />
              <span className="text-sm text-red-800">{status.categoryName}</span>
            </div>
            <span className="text-sm font-medium text-red-600">
              {status.percentUsed.toFixed(0)}%
            </span>
          </div>
        ))}
        {nearLimit.slice(0, 2 - overBudget.slice(0, 2).length).map(status => (
          <div key={status.budget.id} className="flex items-center justify-between p-2 bg-amber-50 rounded-lg">
            <div className="flex items-center gap-2">
              <Target size={14} className="text-amber-500" />
              <span className="text-sm text-amber-800">{status.categoryName}</span>
            </div>
            <span className="text-sm font-medium text-amber-600">
              {status.percentUsed.toFixed(0)}%
            </span>
          </div>
        ))}
        {overBudget.length === 0 && nearLimit.length === 0 && (
          <div className="flex items-center gap-2 p-2 bg-green-50 rounded-lg">
            <CheckCircle2 size={14} className="text-green-500" />
            <span className="text-sm text-green-800">All budgets on track!</span>
          </div>
        )}
      </div>

      {/* Total Progress */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-600">Total Spent</span>
          <span className="font-medium text-gray-900">
            {currencySymbol}{budgetHealth.totalSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            <span className="text-gray-400 font-normal">
              {' / '}{currencySymbol}{budgetHealth.totalBudgeted.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              budgetHealth.totalSpent > budgetHealth.totalBudgeted ? 'bg-red-500' :
              budgetHealth.totalSpent / budgetHealth.totalBudgeted > 0.8 ? 'bg-amber-500' : 'bg-green-500'
            }`}
            style={{ width: `${Math.min((budgetHealth.totalSpent / budgetHealth.totalBudgeted) * 100, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

