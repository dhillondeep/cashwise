import { Link } from 'react-router-dom';
import { BarChart3, TrendingUp, TrendingDown, ArrowRight, AlertTriangle, Target, Zap, CheckCircle2 } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useMemo } from 'react';
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  isWithinInterval,
  differenceInDays,
} from 'date-fns';
import { detectAnomalies, calculateBudgetHealth, getDateRangeFromPreset, calculateGoalProgress, calculateSummary } from '../../utils/analyticsUtils';

export function QuickInsights() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const dateRange = useMemo(() => getDateRangeFromPreset('thisMonth'), []);

  // Calculate comprehensive insights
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

    // Top spending category this month
    const categoryTotals: Record<string, number> = {};
    for (const t of thisMonthTxns.filter(tx => tx.type === 'expense')) {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    }
    const topCategory = Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)[0];

    // Budget health
    const budgetHealth = calculateBudgetHealth(
      state.transactions,
      state.budgets,
      state.categories,
      dateRange
    );

    // Anomalies
    const anomalies = detectAnomalies(thisMonthTxns);

    // Goal progress
    const summary = calculateSummary(thisMonthTxns);
    const monthlySavings = summary.net > 0 ? summary.net : 0;
    const goalProgresses = state.goals.map(g => calculateGoalProgress(g, monthlySavings));
    const nearCompletionGoals = goalProgresses.filter(g => !g.goal.isCompleted && g.progress >= 80);
    const recentlyCompletedGoals = goalProgresses.filter(g => g.goal.isCompleted);

    // Days remaining in month
    const daysRemaining = differenceInDays(thisMonthEnd, now);

    return {
      thisMonthExpenses,
      lastMonthExpenses,
      expenseChange,
      topCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : null,
      transactionCount: thisMonthTxns.length,
      budgetHealth,
      anomalies,
      nearCompletionGoals,
      recentlyCompletedGoals,
      daysRemaining,
    };
  }, [state.transactions, state.budgets, state.categories, state.goals, dateRange]);

  if (state.transactions.length === 0) {
    return null;
  }

  const renderInsightCard = (
    icon: React.ReactNode,
    title: string,
    value: React.ReactNode,
    subtitle: string,
    bgColor: string = 'bg-white/80'
  ) => (
    <div className={`${bgColor} rounded-lg p-3`}>
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <p className="text-xs text-gray-500">{title}</p>
      </div>
      <div className="text-lg font-semibold text-gray-900">{value}</div>
      <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
    </div>
  );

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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Month-over-month comparison */}
        {renderInsightCard(
          insights.expenseChange > 0 ? (
            <TrendingUp size={14} className="text-red-500" />
          ) : insights.expenseChange < 0 ? (
            <TrendingDown size={14} className="text-green-500" />
          ) : (
            <TrendingUp size={14} className="text-gray-400" />
          ),
          'vs Last Month',
          <span className={
            insights.expenseChange > 0 ? 'text-red-600' :
            insights.expenseChange < 0 ? 'text-green-600' : 'text-gray-600'
          }>
            {insights.expenseChange > 0 ? '+' : ''}
            {insights.expenseChange.toFixed(0)}%
          </span>,
          'spending change'
        )}

        {/* Top category */}
        {insights.topCategory && renderInsightCard(
          <Zap size={14} className="text-purple-500" />,
          'Top Category',
          <span className="truncate block">{insights.topCategory.name}</span>,
          `${currencySymbol}${insights.topCategory.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
        )}

        {/* Budget alerts */}
        {insights.budgetHealth.overBudgetCount > 0 ? (
          renderInsightCard(
            <AlertTriangle size={14} className="text-red-500" />,
            'Budget Alert',
            <span className="text-red-600">
              {insights.budgetHealth.overBudgetCount} Over
            </span>,
            `${insights.daysRemaining} days left`,
            'bg-red-50'
          )
        ) : insights.budgetHealth.nearLimitCount > 0 ? (
          renderInsightCard(
            <Target size={14} className="text-amber-500" />,
            'Budget Status',
            <span className="text-amber-600">
              {insights.budgetHealth.nearLimitCount} Near Limit
            </span>,
            `${insights.daysRemaining} days left`,
            'bg-amber-50'
          )
        ) : insights.budgetHealth.totalBudgets > 0 ? (
          renderInsightCard(
            <CheckCircle2 size={14} className="text-green-500" />,
            'Budgets',
            <span className="text-green-600">All on track</span>,
            `${insights.budgetHealth.totalBudgets} active`,
            'bg-green-50'
          )
        ) : (
          renderInsightCard(
            <Target size={14} className="text-gray-400" />,
            'This Month',
            insights.transactionCount.toString(),
            'transactions'
          )
        )}

        {/* Goals or Anomalies */}
        {insights.nearCompletionGoals.length > 0 ? (
          renderInsightCard(
            <Target size={14} className="text-emerald-500" />,
            'Goal Progress',
            <span className="text-emerald-600 truncate block">
              {insights.nearCompletionGoals[0].goal.name}
            </span>,
            `${insights.nearCompletionGoals[0].progress.toFixed(0)}% complete`,
            'bg-emerald-50'
          )
        ) : insights.anomalies.length > 0 ? (
          renderInsightCard(
            <AlertTriangle size={14} className="text-orange-500" />,
            'Unusual Activity',
            `${insights.anomalies.length} detected`,
            'Review in analytics',
            'bg-orange-50'
          )
        ) : (
          renderInsightCard(
            <BarChart3 size={14} className="text-blue-500" />,
            'Days Left',
            insights.daysRemaining.toString(),
            'in this month'
          )
        )}
      </div>

      {/* Alert Banner */}
      {(insights.budgetHealth.overBudgetCount > 0 || insights.anomalies.length > 0) && (
        <div className={`mt-4 p-3 rounded-lg flex items-center justify-between ${
          insights.budgetHealth.overBudgetCount > 0 ? 'bg-red-100' : 'bg-orange-100'
        }`}>
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className={
              insights.budgetHealth.overBudgetCount > 0 ? 'text-red-600' : 'text-orange-600'
            } />
            <span className={`text-sm ${
              insights.budgetHealth.overBudgetCount > 0 ? 'text-red-800' : 'text-orange-800'
            }`}>
              {insights.budgetHealth.overBudgetCount > 0
                ? `${insights.budgetHealth.overBudgetCount} budget(s) exceeded - review your spending`
                : `${insights.anomalies.length} unusual transaction(s) detected this month`
              }
            </span>
          </div>
          <Link
            to="/analytics"
            className={`text-sm font-medium ${
              insights.budgetHealth.overBudgetCount > 0 ? 'text-red-700' : 'text-orange-700'
            }`}
          >
            Review →
          </Link>
        </div>
      )}
    </div>
  );
}
