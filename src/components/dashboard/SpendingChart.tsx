import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import {
  type Period,
  getLast6Months,
  isDateInRange,
  formatMonthYear,
} from '../../utils/dateUtils';
import {
  startOfWeek,
  endOfWeek,
  addDays,
  format,
  startOfYear,
  endOfYear,
  startOfMonth,
  endOfMonth,
  addMonths,
} from 'date-fns';

interface SpendingChartProps {
  period: Period;
}

export function SpendingChart({ period }: SpendingChartProps) {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const data = useMemo(() => {
    const now = new Date();

    if (period === 'week') {
      const weekStart = startOfWeek(now, { weekStartsOn: 0 });
      const days = [];
      for (let i = 0; i < 7; i++) {
        const day = addDays(weekStart, i);
        const dayEnd = addDays(day, 1);
        const dayTransactions = state.transactions.filter((t) =>
          isDateInRange(t.date, day, dayEnd)
        );
        const income = dayTransactions
          .filter((t) => t.type === 'income')
          .reduce((s, t) => s + t.amount, 0);
        const expenses = dayTransactions
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + t.amount, 0);
        days.push({
          name: format(day, 'EEE'),
          income,
          expenses,
        });
      }
      return days;
    }

    if (period === 'month') {
      const months = getLast6Months();
      return months.map(({ start, end }) => {
        const monthTransactions = state.transactions.filter((t) =>
          isDateInRange(t.date, start, end)
        );
        const income = monthTransactions
          .filter((t) => t.type === 'income')
          .reduce((s, t) => s + t.amount, 0);
        const expenses = monthTransactions
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + t.amount, 0);
        return {
          name: formatMonthYear(start),
          income,
          expenses,
        };
      });
    }

    // Year view - show 12 months
    const yearStart = startOfYear(now);
    const months = [];
    for (let i = 0; i < 12; i++) {
      const monthStart = addMonths(yearStart, i);
      const monthEnd = endOfMonth(monthStart);
      const monthTransactions = state.transactions.filter((t) =>
        isDateInRange(t.date, monthStart, monthEnd)
      );
      const income = monthTransactions
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0);
      const expenses = monthTransactions
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0);
      months.push({
        name: format(monthStart, 'MMM'),
        income,
        expenses,
      });
    }
    return months;
  }, [state.transactions, period]);

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <h3 className="text-lg font-medium text-gray-900 mb-4">
        Income vs Expenses
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: '#e5e7eb' }}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: '#e5e7eb' }}
              tickFormatter={(v) => `${currencySymbol}${v}`}
            />
            <Tooltip
              formatter={(value: number) => formatCurrency(value, currencySymbol)}
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
              }}
            />
            <Area
              type="monotone"
              dataKey="income"
              stackId="1"
              stroke="#22c55e"
              fill="#dcfce7"
              name="Income"
            />
            <Area
              type="monotone"
              dataKey="expenses"
              stackId="2"
              stroke="#ef4444"
              fill="#fee2e2"
              name="Expenses"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
