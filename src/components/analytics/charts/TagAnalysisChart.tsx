import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { Transaction, Tag } from '../../../types';
import { aggregateByTag } from '../../../utils/analyticsUtils';

interface TagAnalysisChartProps {
  transactions: Transaction[];
  tags: Tag[];
  currencySymbol: string;
  limit?: number;
  onSegmentClick?: (tag: string) => void;
}

export function TagAnalysisChart({
  transactions,
  tags,
  currencySymbol,
  limit = 10,
  onSegmentClick,
}: TagAnalysisChartProps) {
  const data = useMemo(() => {
    const aggregated = aggregateByTag(transactions, tags);
    return aggregated.slice(0, limit);
  }, [transactions, tags, limit]);

  const total = useMemo(() => {
    return data.reduce((sum, d) => sum + d.amount, 0);
  }, [data]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;
    const item = payload[0].payload;
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900">{item.tag}</p>
        <p className="text-sm text-gray-600">
          {currencySymbol}
          {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <p className="text-xs text-gray-500">{item.transactionCount} transactions</p>
        {item.categories.length > 0 && (
          <p className="text-xs text-gray-400 mt-1">
            Categories: {item.categories.slice(0, 3).join(', ')}
            {item.categories.length > 3 && ` +${item.categories.length - 3} more`}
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

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Spending by Tag</h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          No tagged transactions found
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Spending by Tag</h3>
          <p className="text-sm text-gray-500">
            Top {Math.min(limit, data.length)} tags by amount
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500 uppercase">Total Tagged</p>
          <p className="text-lg font-semibold text-gray-900">
            {currencySymbol}
            {total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 80 }}
            onClick={(e) => {
              if (e?.activePayload?.[0]?.payload && onSegmentClick) {
                onSegmentClick(e.activePayload[0].payload.tag);
              }
            }}
            style={{ cursor: onSegmentClick ? 'pointer' : 'default' }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={true} vertical={false} />
            <XAxis
              type="number"
              tickFormatter={formatYAxis}
              tick={{ fontSize: 12, fill: '#6b7280' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="tag"
              tick={{ fontSize: 12, fill: '#6b7280' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
              width={70}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Tag List with details */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {data.slice(0, 6).map((item) => (
            <div
              key={item.tag}
              className={`flex items-center gap-2 ${onSegmentClick ? 'cursor-pointer hover:bg-gray-50 rounded-lg p-1 -m-1' : ''}`}
              onClick={() => onSegmentClick?.(item.tag)}
            >
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm text-gray-600 truncate">{item.tag}</span>
              <span className="text-xs text-gray-400 ml-auto">
                {item.transactionCount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
