import { useMemo } from 'react';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { TrendingUp, TrendingDown, Wallet, PiggyBank } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import { calculateAvailableSavings, calculateAllocatedToGoals } from '../../utils/goalCalculations';

export function SavingsSummaryBanner() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const { income, expenses, available } = calculateAvailableSavings(
      state.transactions,
      monthStart,
      monthEnd
    );

    const allocated = calculateAllocatedToGoals(
      state.goalContributions || [],
      monthStart,
      monthEnd
    );

    const unallocated = available - allocated;

    return {
      month: format(now, 'MMMM'),
      income,
      expenses,
      available,
      allocated,
      unallocated,
    };
  }, [state.transactions, state.goalContributions]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="text-gray-400" size={20} />
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
          {stats.month} Savings Overview
        </h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Income */}
        <div className="p-3 rounded-lg bg-green-50 border border-green-100">
          <div className="flex items-center gap-2 text-green-600 text-sm mb-1">
            <TrendingUp size={14} />
            Income
          </div>
          <div className="text-xl font-bold text-gray-900">
            {formatCurrency(stats.income, currencySymbol)}
          </div>
        </div>

        {/* Expenses */}
        <div className="p-3 rounded-lg bg-red-50 border border-red-100">
          <div className="flex items-center gap-2 text-red-600 text-sm mb-1">
            <TrendingDown size={14} />
            Expenses
          </div>
          <div className="text-xl font-bold text-gray-900">
            {formatCurrency(stats.expenses, currencySymbol)}
          </div>
        </div>

        {/* Available to Save */}
        <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
          <div className="flex items-center gap-2 text-blue-600 text-sm mb-1">
            <PiggyBank size={14} />
            Available
          </div>
          <div className={`text-xl font-bold ${stats.available < 0 ? 'text-red-600' : 'text-gray-900'}`}>
            {formatCurrency(stats.available, currencySymbol)}
          </div>
        </div>

        {/* Unallocated */}
        <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Unallocated</div>
          <div className={`text-xl font-bold ${
            stats.unallocated < 0 ? 'text-yellow-600' : 'text-green-600'
          }`}>
            {formatCurrency(stats.unallocated, currencySymbol)}
          </div>
          {stats.unallocated > 0 && (
            <div className="text-xs text-gray-500 mt-1">Available to assign</div>
          )}
          {stats.unallocated < 0 && (
            <div className="text-xs text-yellow-600 mt-1">Over-allocated</div>
          )}
        </div>
      </div>

      {stats.available <= 0 && (
        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
          💡 Your expenses exceed your income this month. Consider reviewing your budget before allocating to goals.
        </div>
      )}
    </div>
  );
}
