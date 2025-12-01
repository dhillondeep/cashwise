import { useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp, BarChart3 } from 'lucide-react';
import type { Transaction } from '../../../types';
import type { DateRange, AggregationPeriod } from '../../../types/analytics';
import { aggregateByPeriod, getRecommendedPeriod } from '../../../utils/analyticsUtils';

interface SpendingTrendsChartProps {
  transactions: Transaction[];
  dateRange: DateRange;
  currencySymbol: string;
  onSegmentClick?: (periodStart: Date, periodEnd: Date) => void;
}

export function SpendingTrendsChart({
  transactions,
  dateRange,
  currencySymbol,
  onSegmentClick,
}: SpendingTrendsChartProps) {
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');
  const [showIncome, setShowIncome] = useState(true);
  const [showExpenses, setShowExpenses] = useState(true);

  const period = useMemo(() => getRecommendedPeriod(dateRange), [dateRange]);

  const data = useMemo(() => {
    return aggregateByPeriod(transactions, period, dateRange);
  }, [transactions, period, dateRange]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload) return null;

    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900 mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {currencySymbol}
            {entry.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        ))}
        {payload.length === 2 && (
          <p className="text-sm text-gray-500 mt-1 pt-1 border-t border-gray-100">
            Net: {currencySymbol}
            {(payload[0]?.value - payload[1]?.value || 0).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        )}
      </div>
    );
  };

  const formatYAxis = (value: number) => {
    if (value >= 1000) {
      return `${currencySymbol}${(value / 1000).toFixed(0)}k`;
    }
    return `${currencySymbol}${value}`;
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Spending Trends</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Income vs expenses over time ({period}ly view)
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Legend toggles */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showIncome}
                onChange={(e) => setShowIncome(e.target.checked)}
                className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
              />
              <span className="text-sm text-gray-600">Income</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showExpenses}
                onChange={(e) => setShowExpenses(e.target.checked)}
                className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
              />
              <span className="text-sm text-gray-600">Expenses</span>
            </label>
          </div>

          {/* Chart type toggle */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setChartType('line')}
              className={`p-1.5 rounded ${
                chartType === 'line' ? 'bg-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
              title="Line chart"
            >
              <TrendingUp size={18} />
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`p-1.5 rounded ${
                chartType === 'bar' ? 'bg-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
              title="Bar chart"
            >
              <BarChart3 size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="h-80">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-500">
            No data for selected period
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'line' ? (
              <LineChart
                data={data}
                onClick={(e) => {
                  if (e?.activePayload?.[0]?.payload && onSegmentClick) {
                    const item = e.activePayload[0].payload;
                    onSegmentClick(item.periodStart, item.periodEnd);
                  }
                }}
                style={{ cursor: onSegmentClick ? 'pointer' : 'default' }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="label"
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
                {showIncome && (
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={{ fill: '#22c55e', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                )}
                {showExpenses && (
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ fill: '#ef4444', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                )}
              </LineChart>
            ) : (
              <BarChart
                data={data}
                onClick={(e) => {
                  if (e?.activePayload?.[0]?.payload && onSegmentClick) {
                    const item = e.activePayload[0].payload;
                    onSegmentClick(item.periodStart, item.periodEnd);
                  }
                }}
                style={{ cursor: onSegmentClick ? 'pointer' : 'default' }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="label"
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
                {showIncome && <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />}
                {showExpenses && <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />}
              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
