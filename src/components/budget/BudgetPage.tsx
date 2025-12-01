import { useState } from 'react';
import { BudgetManager } from './BudgetManager';
import { GoalTracker } from './GoalTracker';

export function BudgetPage() {
  const [tab, setTab] = useState<'budgets' | 'goals'>('budgets');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-900">Budget & Goals</h2>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setTab('budgets')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
              tab === 'budgets'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Budgets
          </button>
          <button
            onClick={() => setTab('goals')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
              tab === 'goals'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Savings Goals
          </button>
        </div>
      </div>

      {tab === 'budgets' ? <BudgetManager /> : <GoalTracker />}
    </div>
  );
}
