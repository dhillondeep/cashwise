import { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { SummaryCards } from './SummaryCards';
import { SpendingChart } from './SpendingChart';
import { CategoryBreakdown } from './CategoryBreakdown';
import { QuickInsights } from './QuickInsights';
import { BudgetStatusWidget } from './BudgetStatusWidget';
import { GoalTrackerWidget } from './GoalTrackerWidget';
import { SavingsRateCard } from './SavingsRateCard';
import type { Period } from '../../utils/dateUtils';

export function Dashboard() {
  const [period, setPeriod] = useState<Period>('month');
  const { state } = useFinance();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-900">Dashboard</h2>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {(['week', 'month', 'year'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                period === p
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <SummaryCards period={period} />

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpendingChart period={period} />
        <CategoryBreakdown
          transactions={state.transactions}
          categories={state.categories}
          period={period}
        />
      </div>

      {/* Budget, Goals & Savings Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <BudgetStatusWidget />
        <GoalTrackerWidget />
        <SavingsRateCard period={period} />
      </div>

      {/* Quick Insights */}
      <QuickInsights />
    </div>
  );
}
