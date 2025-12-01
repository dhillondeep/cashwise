import { useMemo } from 'react';
import { PiggyBank, TrendingUp, TrendingDown } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { getDateRange, isDateInRange, type Period } from '../../utils/dateUtils';
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  isWithinInterval,
} from 'date-fns';

interface SavingsRateCardProps {
  period: Period;
}

export function SavingsRateCard({ period }: SavingsRateCardProps) {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const { savingsRate, savings, trend } = useMemo(() => {
    const { start, end } = getDateRange(period);
    const now = new Date();

    // Current period
    const currentTransactions = state.transactions.filter(t =>
      isDateInRange(t.date, start, end)
    );

    const currentIncome = currentTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const currentExpenses = currentTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const savings = currentIncome - currentExpenses;
    const savingsRate = currentIncome > 0 ? (savings / currentIncome) * 100 : 0;

    // Previous period (for comparison)
    let trend: 'up' | 'down' | 'flat' = 'flat';

    if (period === 'month') {
      const prevMonthStart = startOfMonth(subMonths(now, 1));
      const prevMonthEnd = endOfMonth(subMonths(now, 1));

      const prevTransactions = state.transactions.filter(t =>
        isWithinInterval(new Date(t.date), { start: prevMonthStart, end: prevMonthEnd })
      );

      const prevIncome = prevTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      const prevExpenses = prevTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      const prevSavings = prevIncome - prevExpenses;
      const prevSavingsRate = prevIncome > 0 ? (prevSavings / prevIncome) * 100 : 0;

      if (savingsRate > prevSavingsRate + 2) trend = 'up';
      else if (savingsRate < prevSavingsRate - 2) trend = 'down';
    }

    return { savingsRate, savings, trend };
  }, [state.transactions, period]);

  const getRateColor = () => {
    if (savingsRate >= 20) return 'text-green-600';
    if (savingsRate >= 10) return 'text-emerald-600';
    if (savingsRate >= 0) return 'text-amber-600';
    return 'text-red-600';
  };

  const getBackgroundColor = () => {
    if (savingsRate >= 20) return 'bg-green-50';
    if (savingsRate >= 10) return 'bg-emerald-50';
    if (savingsRate >= 0) return 'bg-amber-50';
    return 'bg-red-50';
  };

  const getIconColor = () => {
    if (savingsRate >= 20) return 'text-green-600 bg-green-100';
    if (savingsRate >= 10) return 'text-emerald-600 bg-emerald-100';
    if (savingsRate >= 0) return 'text-amber-600 bg-amber-100';
    return 'text-red-600 bg-red-100';
  };

  const getMessage = () => {
    if (savingsRate >= 30) return 'Excellent! You\'re crushing it!';
    if (savingsRate >= 20) return 'Great savings rate!';
    if (savingsRate >= 10) return 'Good progress, keep going!';
    if (savingsRate >= 0) return 'Room for improvement';
    return 'Spending exceeds income';
  };

  return (
    <div className={`rounded-xl p-6 border border-gray-200 ${getBackgroundColor()}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${getIconColor()}`}>
            <PiggyBank size={20} />
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">Savings Rate</h3>
            <p className="text-xs text-gray-500 capitalize">{period}</p>
          </div>
        </div>
        {period === 'month' && trend !== 'flat' && (
          <div className={`flex items-center gap-1 text-xs ${
            trend === 'up' ? 'text-green-600' : 'text-red-600'
          }`}>
            {trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            <span>vs last month</span>
          </div>
        )}
      </div>

      <div className="text-center py-4">
        <p className={`text-4xl font-bold ${getRateColor()}`}>
          {savingsRate.toFixed(0)}%
        </p>
        <p className="text-sm text-gray-600 mt-1">
          {savings >= 0 ? 'Saved ' : 'Over by '}
          <span className="font-medium">
            {currencySymbol}{Math.abs(savings).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
        </p>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200/50">
        <p className="text-sm text-gray-700 text-center">{getMessage()}</p>
        
        {/* Savings Rate Gauge */}
        <div className="mt-3 relative">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                savingsRate >= 20 ? 'bg-green-500' :
                savingsRate >= 10 ? 'bg-emerald-500' :
                savingsRate >= 0 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(Math.max(savingsRate, 0), 50)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-gray-400">
            <span>0%</span>
            <span>10%</span>
            <span>20%</span>
            <span>30%</span>
            <span>50%+</span>
          </div>
        </div>
      </div>
    </div>
  );
}

