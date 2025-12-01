import { useMemo } from 'react';
import { Target, AlertTriangle, Clock, ChevronRight } from 'lucide-react';
import type { Transaction, Budget, Category } from '../../types';
import type { DateRange } from '../../types/analytics';
import { calculateBudgetHealth, type BudgetStatus } from '../../utils/analyticsUtils';

interface BudgetOverviewCardProps {
  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
  dateRange: DateRange;
  currencySymbol: string;
  onCategoryClick?: (category: string) => void;
}

export function BudgetOverviewCard({
  transactions,
  budgets,
  categories,
  dateRange,
  currencySymbol,
  onCategoryClick,
}: BudgetOverviewCardProps) {
  const budgetHealth = useMemo(
    () => calculateBudgetHealth(transactions, budgets, categories, dateRange),
    [transactions, budgets, categories, dateRange]
  );

  if (budgetHealth.totalBudgets === 0) {
    return null;
  }

  const getProgressColor = (status: BudgetStatus) => {
    if (status.isOverBudget) return 'bg-red-500';
    if (status.isNearLimit) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-50 rounded-lg">
            <Target size={18} className="text-purple-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Budget Overview</h3>
            <p className="text-xs text-gray-500">
              {budgetHealth.onTrackCount} on track · {budgetHealth.nearLimitCount} near · {budgetHealth.overBudgetCount} over
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-gray-900">
            {currencySymbol}{budgetHealth.totalSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
          <p className="text-xs text-gray-500">
            of {currencySymbol}{budgetHealth.totalBudgeted.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {budgetHealth.budgetStatuses.map((status) => (
          <div
            key={status.budget.id}
            className={`group p-4 rounded-lg border transition-all ${
              onCategoryClick ? 'cursor-pointer hover:shadow-sm' : ''
            } ${
              status.isOverBudget ? 'bg-red-50/50 border-red-100' :
              status.isNearLimit ? 'bg-amber-50/50 border-amber-100' :
              'bg-gray-50/50 border-gray-100'
            }`}
            onClick={() => onCategoryClick?.(status.categoryName)}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900">{status.categoryName}</span>
                {status.isOverBudget && (
                  <span className="flex items-center gap-1 text-[10px] text-red-700 bg-red-100 px-1.5 py-0.5 rounded">
                    <AlertTriangle size={10} />
                    Over
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-900">
                  <span className="font-semibold">{currencySymbol}{status.spent.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  <span className="text-gray-400"> / {currencySymbol}{status.budget.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </span>
                {onCategoryClick && (
                  <ChevronRight size={14} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${getProgressColor(status)}`}
                style={{ width: `${Math.min(status.percentUsed, 100)}%` }}
              />
            </div>

            <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
              <span className={status.isOverBudget ? 'text-red-600 font-medium' : ''}>
                {status.percentUsed.toFixed(0)}% used
              </span>
              <div className="flex items-center gap-3">
                {status.daysRemaining > 0 && (
                  <span className="flex items-center gap-1">
                    <Clock size={10} />
                    {status.daysRemaining}d left
                  </span>
                )}
                {status.remaining > 0 ? (
                  <span className="text-emerald-600">{currencySymbol}{status.remaining.toLocaleString(undefined, { maximumFractionDigits: 0 })} left</span>
                ) : (
                  <span className="text-red-600">{currencySymbol}{Math.abs(status.remaining).toLocaleString(undefined, { maximumFractionDigits: 0 })} over</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
