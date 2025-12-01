import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { Transaction, Category } from '../../../types';
import { aggregateByCategory } from '../../../utils/analyticsUtils';

interface CategoryBreakdownChartProps {
  transactions: Transaction[];
  categories: Category[];
  currencySymbol: string;
  type: 'income' | 'expense' | 'all';
  onSegmentClick?: (category: string) => void;
}

export function CategoryBreakdownChart({
  transactions,
  categories,
  currencySymbol,
  type,
  onSegmentClick,
}: CategoryBreakdownChartProps) {
  const data = useMemo(() => {
    return aggregateByCategory(transactions, categories, type);
  }, [transactions, categories, type]);

  const total = useMemo(() => {
    return data.reduce((sum, d) => sum + d.amount, 0);
  }, [data]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;
    const item = payload[0].payload;
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900">{item.category}</p>
        <p className="text-sm text-gray-600">
          {currencySymbol}
          {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <p className="text-xs text-gray-500">{item.percentage.toFixed(1)}% of total</p>
        <p className="text-xs text-gray-500">{item.transactionCount} transactions</p>
      </div>
    );
  };

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {type === 'income' ? 'Income' : type === 'expense' ? 'Spending' : 'All'} by Category
        </h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          No data for selected period
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {type === 'income' ? 'Income' : type === 'expense' ? 'Spending' : 'All'} by Category
          </h3>
          <p className="text-sm text-gray-500">
            Total: {currencySymbol}
            {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        {/* Chart */}
        <div className="w-1/2 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="amount"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                onClick={(_, index) => {
                  if (onSegmentClick && data[index]) {
                    onSegmentClick(data[index].category);
                  }
                }}
                style={{ cursor: onSegmentClick ? 'pointer' : 'default' }}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="w-1/2 space-y-2 max-h-64 overflow-y-auto">
          {data.slice(0, 8).map((item) => (
            <div
              key={item.category}
              className={`flex items-center justify-between ${onSegmentClick ? 'cursor-pointer hover:bg-gray-50 rounded-lg p-1 -m-1' : ''}`}
              onClick={() => onSegmentClick?.(item.category)}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-700 truncate max-w-[120px]">
                  {item.category}
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {currencySymbol}
                  {item.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-gray-500">{item.percentage.toFixed(1)}%</p>
              </div>
            </div>
          ))}
          {data.length > 8 && (
            <p className="text-xs text-gray-400 pt-2">+{data.length - 8} more categories</p>
          )}
        </div>
      </div>
    </div>
  );
}
