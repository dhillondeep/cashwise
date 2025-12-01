import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { Transaction, Category } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { getDateRange, isDateInRange, type Period } from '../../utils/dateUtils';
import { useFinance } from '../../context/FinanceContext';

interface CategoryBreakdownProps {
  transactions: Transaction[];
  categories: Category[];
  period: Period;
}

export function CategoryBreakdown({
  transactions,
  categories,
  period,
}: CategoryBreakdownProps) {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const data = useMemo(() => {
    const { start, end } = getDateRange(period);

    const filtered = transactions.filter(
      (t) => t.type === 'expense' && isDateInRange(t.date, start, end)
    );

    const byCategory = filtered.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(byCategory)
      .map(([name, value]) => {
        const category = categories.find((c) => c.name === name);
        return {
          name,
          value,
          color: category?.color || '#6b7280',
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [transactions, categories, period]);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Spending by Category
        </h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          No expenses in this period
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <h3 className="text-lg font-medium text-gray-900 mb-4">
        Spending by Category
      </h3>
      <div className="flex items-center gap-4">
        <div className="w-40 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => formatCurrency(value, currencySymbol)}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 space-y-2">
          {data.slice(0, 5).map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-600">{item.name}</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-medium text-gray-900">
                  {formatCurrency(item.value, currencySymbol)}
                </span>
                <span className="text-xs text-gray-500 ml-2">
                  {Math.round((item.value / total) * 100)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
