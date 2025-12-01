import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { Transaction } from '../../../types';
import { getMonthOverMonthComparison } from '../../../utils/analyticsUtils';

interface MonthlyComparisonChartProps {
  transactions: Transaction[];
  currencySymbol: string;
  months?: number;
  onSegmentClick?: (monthDate: Date) => void;
}

export function MonthlyComparisonChart({
  transactions,
  currencySymbol,
  months = 6,
  onSegmentClick,
}: MonthlyComparisonChartProps) {
  const data = useMemo(() => {
    return getMonthOverMonthComparison(transactions, months);
  }, [transactions, months]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload) return null;

    const item = data.find((d) => d.month === label);
    if (!item) return null;

    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900 mb-2">{label}</p>
        <div className="space-y-1">
          <p className="text-sm text-green-600">
            Income: {currencySymbol}
            {item.income.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            {item.incomeChange !== undefined && (
              <span className="text-xs ml-1">
                ({item.incomeChange > 0 ? '+' : ''}
                {item.incomeChange.toFixed(1)}%)
              </span>
            )}
          </p>
          <p className="text-sm text-red-600">
            Expenses: {currencySymbol}
            {item.expenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            {item.expenseChange !== undefined && (
              <span className="text-xs ml-1">
                ({item.expenseChange > 0 ? '+' : ''}
                {item.expenseChange.toFixed(1)}%)
              </span>
            )}
          </p>
          <p
            className={`text-sm font-medium pt-1 border-t border-gray-100 ${
              item.net >= 0 ? 'text-green-700' : 'text-red-700'
            }`}
          >
            Net: {currencySymbol}
            {item.net.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </div>
    );
  };

  const formatYAxis = (value: number) => {
    if (Math.abs(value) >= 1000) {
      return `${currencySymbol}${(value / 1000).toFixed(0)}k`;
    }
    return `${currencySymbol}${value}`;
  };

  // Calculate summary stats
  const latestMonth = data[data.length - 1];
  const previousMonth = data[data.length - 2];
  const avgSavings = data.reduce((sum, d) => sum + d.net, 0) / data.length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Monthly Comparison</h3>
          <p className="text-sm text-gray-500 mt-0.5">Last {months} months overview</p>
        </div>

        {/* Summary Stats */}
        {latestMonth && (
          <div className="flex items-center gap-6">
            <div
              className={`text-right ${onSegmentClick ? 'cursor-pointer hover:opacity-80' : ''}`}
              onClick={() => onSegmentClick?.(latestMonth.monthDate)}
            >
              <p className="text-xs text-gray-500 uppercase">This Month Net</p>
              <p
                className={`text-lg font-semibold ${
                  latestMonth.net >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {latestMonth.net >= 0 ? '+' : ''}
                {currencySymbol}
                {latestMonth.net.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase">Avg Savings</p>
              <p
                className={`text-lg font-semibold ${
                  avgSavings >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {avgSavings >= 0 ? '+' : ''}
                {currencySymbol}
                {avgSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="h-72">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-500">
            No data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              onClick={(e) => {
                if (e?.activePayload?.[0]?.payload && onSegmentClick) {
                  onSegmentClick(e.activePayload[0].payload.monthDate);
                }
              }}
              style={{ cursor: onSegmentClick ? 'pointer' : 'default' }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={{ stroke: '#e5e7eb' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={{ stroke: '#e5e7eb' }}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Line
                type="monotone"
                dataKey="net"
                name="Net Savings"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: '#3b82f6', r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Month-over-Month Change Indicators */}
      {previousMonth && latestMonth && (
        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-4">
          <div className="flex items-center gap-2">
            {latestMonth.incomeChange !== undefined &&
              (latestMonth.incomeChange > 0 ? (
                <TrendingUp size={16} className="text-green-500" />
              ) : latestMonth.incomeChange < 0 ? (
                <TrendingDown size={16} className="text-red-500" />
              ) : (
                <Minus size={16} className="text-gray-400" />
              ))}
            <div>
              <p className="text-xs text-gray-500">Income Change</p>
              <p
                className={`text-sm font-medium ${
                  (latestMonth.incomeChange || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {(latestMonth.incomeChange || 0) >= 0 ? '+' : ''}
                {(latestMonth.incomeChange || 0).toFixed(1)}%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {latestMonth.expenseChange !== undefined &&
              (latestMonth.expenseChange > 0 ? (
                <TrendingUp size={16} className="text-red-500" />
              ) : latestMonth.expenseChange < 0 ? (
                <TrendingDown size={16} className="text-green-500" />
              ) : (
                <Minus size={16} className="text-gray-400" />
              ))}
            <div>
              <p className="text-xs text-gray-500">Expense Change</p>
              <p
                className={`text-sm font-medium ${
                  (latestMonth.expenseChange || 0) > 0 ? 'text-red-600' : 'text-green-600'
                }`}
              >
                {(latestMonth.expenseChange || 0) >= 0 ? '+' : ''}
                {(latestMonth.expenseChange || 0).toFixed(1)}%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {latestMonth.net > previousMonth.net ? (
              <TrendingUp size={16} className="text-green-500" />
            ) : latestMonth.net < previousMonth.net ? (
              <TrendingDown size={16} className="text-red-500" />
            ) : (
              <Minus size={16} className="text-gray-400" />
            )}
            <div>
              <p className="text-xs text-gray-500">Savings Trend</p>
              <p
                className={`text-sm font-medium ${
                  latestMonth.net >= previousMonth.net ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {latestMonth.net >= previousMonth.net ? 'Improving' : 'Declining'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
