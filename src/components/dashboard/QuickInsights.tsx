import { Link } from 'react-router-dom';
import { BarChart3, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useMemo } from 'react';
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  isWithinInterval,
} from 'date-fns';

export function QuickInsights() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  // Calculate quick insights from transaction data
  const insights = useMemo(() => {
    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const thisMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    const thisMonthTxns = state.transactions.filter(t =>
      isWithinInterval(new Date(t.date), { start: thisMonthStart, end: thisMonthEnd })
    );

    const lastMonthTxns = state.transactions.filter(t =>
      isWithinInterval(new Date(t.date), { start: lastMonthStart, end: lastMonthEnd })
    );

    const thisMonthExpenses = thisMonthTxns
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const lastMonthExpenses = lastMonthTxns
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenseChange = lastMonthExpenses > 0
      ? ((thisMonthExpenses - lastMonthExpenses) / lastMonthExpenses) * 100
      : 0;

    // Find top spending category this month
    const categoryTotals: Record<string, number> = {};
    for (const t of thisMonthTxns.filter(tx => tx.type === 'expense')) {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    }
    const topCategory = Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)[0];

    return {
      thisMonthExpenses,
      lastMonthExpenses,
      expenseChange,
      topCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : null,
      transactionCount: thisMonthTxns.length,
    };
  }, [state.transactions]);

  if (state.transactions.length === 0) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 size={20} className="text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Quick Insights</h3>
        </div>
        <Link
          to="/analytics"
          className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
        >
          View Analytics
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Month-over-month comparison */}
        <div className="bg-white/80 rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-1">vs Last Month</p>
          <div className="flex items-center gap-2">
            {insights.expenseChange > 0 ? (
              <TrendingUp size={16} className="text-red-500" />
            ) : insights.expenseChange < 0 ? (
              <TrendingDown size={16} className="text-green-500" />
            ) : null}
            <span className={`text-lg font-semibold ${
              insights.expenseChange > 0 ? 'text-red-600' :
              insights.expenseChange < 0 ? 'text-green-600' : 'text-gray-600'
            }`}>
              {insights.expenseChange > 0 ? '+' : ''}
              {insights.expenseChange.toFixed(0)}%
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">spending change</p>
        </div>

        {/* Top category */}
        {insights.topCategory && (
          <div className="bg-white/80 rounded-lg p-3">
            <p className="text-xs text-gray-500 mb-1">Top Category</p>
            <p className="text-sm font-semibold text-gray-900 truncate">
              {insights.topCategory.name}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {currencySymbol}{insights.topCategory.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
        )}

        {/* Transaction activity */}
        <div className="bg-white/80 rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-1">This Month</p>
          <p className="text-lg font-semibold text-gray-900">
            {insights.transactionCount}
          </p>
          <p className="text-xs text-gray-500 mt-1">transactions</p>
        </div>
      </div>
    </div>
  );
}
