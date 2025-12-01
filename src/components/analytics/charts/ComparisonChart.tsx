import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import type { Transaction, Category, Tag } from '../../../types';
import type { ComparisonConfig, DateRange } from '../../../types/analytics';

interface ComparisonChartProps {
  transactions: Transaction[];
  categories: Category[];
  tags: Tag[];
  comparison: ComparisonConfig;
  dateRange: DateRange;
  currencySymbol: string;
  onItemClick?: (item: string) => void;
}

interface ComparisonData {
  month: string;
  [key: string]: number | string;
}

export function ComparisonChart({
  transactions,
  categories,
  tags,
  comparison,
  dateRange,
  currencySymbol,
  onItemClick,
}: ComparisonChartProps) {
  const { mode } = comparison;
  // For categories/tags comparison, itemA and itemB are strings
  const itemA = typeof comparison.itemA === 'string' ? comparison.itemA : '';
  const itemB = typeof comparison.itemB === 'string' ? comparison.itemB : '';

  // Get colors for items
  const colors = useMemo(() => {
    if (mode === 'categories') {
      const catA = categories.find(c => c.name === itemA);
      const catB = categories.find(c => c.name === itemB);
      return {
        itemA: catA?.color || '#3b82f6',
        itemB: catB?.color || '#ef4444',
      };
    } else {
      const tagA = tags.find(t => t.name === itemA);
      const tagB = tags.find(t => t.name === itemB);
      return {
        itemA: tagA?.color || '#3b82f6',
        itemB: tagB?.color || '#ef4444',
      };
    }
  }, [mode, categories, tags, itemA, itemB]);

  // Generate monthly comparison data
  const data = useMemo(() => {
    const monthlyData: Record<string, { itemA: number; itemB: number }> = {};

    // Get all months in range
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);
    const current = new Date(start.getFullYear(), start.getMonth(), 1);

    while (current <= end) {
      const monthKey = current.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
      monthlyData[monthKey] = { itemA: 0, itemB: 0 };
      current.setMonth(current.getMonth() + 1);
    }

    // Aggregate transactions
    for (const t of transactions) {
      const date = new Date(t.date);
      if (date < dateRange.start || date > dateRange.end) continue;

      const monthKey = date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
      if (!monthlyData[monthKey]) continue;

      if (mode === 'categories') {
        if (t.category === itemA) {
          monthlyData[monthKey].itemA += t.amount;
        } else if (t.category === itemB) {
          monthlyData[monthKey].itemB += t.amount;
        }
      } else {
        if (t.tags.includes(itemA)) {
          monthlyData[monthKey].itemA += t.amount;
        }
        if (t.tags.includes(itemB)) {
          monthlyData[monthKey].itemB += t.amount;
        }
      }
    }

    return Object.entries(monthlyData).map(([month, values]) => ({
      month,
      [itemA]: values.itemA,
      [itemB]: values.itemB,
    }));
  }, [transactions, dateRange, mode, itemA, itemB]);

  // Calculate totals
  const totals = useMemo(() => {
    const totalA = data.reduce((sum, d) => sum + (d[itemA] as number || 0), 0);
    const totalB = data.reduce((sum, d) => sum + (d[itemB] as number || 0), 0);
    return { itemA: totalA, itemB: totalB };
  }, [data, itemA, itemB]);

  const formatYAxis = (value: number) => {
    if (value >= 1000) {
      return `${currencySymbol}${(value / 1000).toFixed(0)}k`;
    }
    return `${currencySymbol}${value}`;
  };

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
      </div>
    );
  };

  if (!itemA || !itemB) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {mode === 'categories' ? 'Category' : 'Tag'} Comparison
        </h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          Select two {mode} to compare
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {mode === 'categories' ? 'Category' : 'Tag'} Comparison
          </h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Comparing spending over time
          </p>
        </div>

        {/* Summary Stats */}
        <div className="flex items-center gap-6">
          <div
            className="text-right cursor-pointer hover:opacity-80"
            onClick={() => onItemClick?.(itemA)}
          >
            <div className="flex items-center gap-2 justify-end">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors.itemA }}
              />
              <p className="text-xs text-gray-500 uppercase">{itemA}</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {currencySymbol}
              {totals.itemA.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div className="text-gray-300 text-2xl font-light">vs</div>
          <div
            className="text-right cursor-pointer hover:opacity-80"
            onClick={() => onItemClick?.(itemB)}
          >
            <div className="flex items-center gap-2 justify-end">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors.itemB }}
              />
              <p className="text-xs text-gray-500 uppercase">{itemB}</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {currencySymbol}
              {totals.itemB.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>
      </div>

      {/* Difference indicator */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Difference</span>
          <span className={`text-sm font-medium ${
            totals.itemA > totals.itemB ? 'text-blue-600' : 'text-red-600'
          }`}>
            {itemA} is {currencySymbol}
            {Math.abs(totals.itemA - totals.itemB).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            {' '}({totals.itemA > totals.itemB ? 'higher' : 'lower'})
          </span>
        </div>
        <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden flex">
          <div
            className="h-full transition-all"
            style={{
              backgroundColor: colors.itemA,
              width: `${(totals.itemA / (totals.itemA + totals.itemB)) * 100}%`,
            }}
          />
          <div
            className="h-full transition-all"
            style={{
              backgroundColor: colors.itemB,
              width: `${(totals.itemB / (totals.itemA + totals.itemB)) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="h-72">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-500">
            No data for selected period
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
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
              <Legend />
              <Bar
                dataKey={itemA}
                name={itemA}
                fill={colors.itemA}
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey={itemB}
                name={itemB}
                fill={colors.itemB}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
