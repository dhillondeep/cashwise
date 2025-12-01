import { TrendingUp, TrendingDown, Wallet, PiggyBank, Target, AlertTriangle } from 'lucide-react';
import type { Transaction, Budget, Goal, Category } from '../../types';
import type { DateRange } from '../../types/analytics';
import { useMemo } from 'react';
import { calculateSummary, calculateBudgetHealth, calculateSavingsRate } from '../../utils/analyticsUtils';

interface SummaryHeaderProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  categories: Category[];
  dateRange: DateRange;
  currencySymbol: string;
}

export function SummaryHeader({
  transactions,
  budgets,
  goals,
  categories,
  dateRange,
  currencySymbol,
}: SummaryHeaderProps) {
  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  
  const budgetHealth = useMemo(
    () => calculateBudgetHealth(transactions, budgets, categories, dateRange),
    [transactions, budgets, categories, dateRange]
  );

  const savingsRate = useMemo(
    () => calculateSavingsRate(summary.totalIncome, summary.totalExpenses),
    [summary.totalIncome, summary.totalExpenses]
  );

  const activeGoals = useMemo(
    () => goals.filter(g => !g.isCompleted),
    [goals]
  );

  const getBudgetStatusText = () => {
    if (budgetHealth.overBudgetCount > 0) {
      return `${budgetHealth.overBudgetCount} over budget`;
    }
    if (budgetHealth.nearLimitCount > 0) {
      return `${budgetHealth.nearLimitCount} near limit`;
    }
    if (budgetHealth.totalBudgets === 0) {
      return 'No budgets';
    }
    return 'On track';
  };

  return (
    <div className="space-y-4">
      {/* Main Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Income */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <TrendingUp size={18} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Income</p>
              <p className="text-lg font-semibold text-gray-900">
                {currencySymbol}{summary.totalIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-50 rounded-lg">
              <TrendingDown size={18} className="text-red-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Expenses</p>
              <p className="text-lg font-semibold text-gray-900">
                {currencySymbol}{summary.totalExpenses.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        </div>

        {/* Net */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${summary.net >= 0 ? 'bg-blue-50' : 'bg-amber-50'}`}>
              <Wallet size={18} className={summary.net >= 0 ? 'text-blue-600' : 'text-amber-600'} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Net</p>
              <p className={`text-lg font-semibold ${summary.net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {summary.net >= 0 ? '+' : ''}{currencySymbol}{summary.net.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        </div>

        {/* Savings Rate */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              savingsRate >= 20 ? 'bg-emerald-50' : savingsRate >= 0 ? 'bg-amber-50' : 'bg-red-50'
            }`}>
              <PiggyBank size={18} className={
                savingsRate >= 20 ? 'text-emerald-600' : savingsRate >= 0 ? 'text-amber-600' : 'text-red-600'
              } />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Savings Rate</p>
              <p className={`text-lg font-semibold ${
                savingsRate >= 20 ? 'text-emerald-600' : savingsRate >= 0 ? 'text-amber-600' : 'text-red-600'
              }`}>
                {savingsRate.toFixed(0)}%
              </p>
            </div>
          </div>
        </div>

        {/* Budget Status */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              budgetHealth.overBudgetCount > 0 ? 'bg-red-50' :
              budgetHealth.nearLimitCount > 0 ? 'bg-amber-50' : 'bg-emerald-50'
            }`}>
              {budgetHealth.overBudgetCount > 0 ? (
                <AlertTriangle size={18} className="text-red-600" />
              ) : (
                <Target size={18} className={
                  budgetHealth.nearLimitCount > 0 ? 'text-amber-600' : 'text-emerald-600'
                } />
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Budgets</p>
              <p className={`text-lg font-semibold ${
                budgetHealth.overBudgetCount > 0 ? 'text-red-600' :
                budgetHealth.nearLimitCount > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {getBudgetStatusText()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Goals - only show if there are goals */}
      {activeGoals.length > 0 && (
        <div className="flex items-center gap-3 px-1">
          <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">Goals</span>
          <div className="flex gap-2 overflow-x-auto flex-1">
            {activeGoals.slice(0, 4).map(goal => {
              const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
              return (
                <div key={goal.id} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
                  <span className="text-xs text-gray-700 font-medium whitespace-nowrap">{goal.name}</span>
                  <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-purple-500 rounded-full"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-500 tabular-nums">{progress.toFixed(0)}%</span>
                </div>
              );
            })}
            {activeGoals.length > 4 && (
              <span className="text-xs text-gray-400 self-center">+{activeGoals.length - 4} more</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
