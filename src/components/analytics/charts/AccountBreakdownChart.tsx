import { useMemo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { CreditCard, Banknote, Building2, ChevronRight } from 'lucide-react';
import type { Transaction } from '../../../types';
import { aggregateByAccount } from '../../../utils/analyticsUtils';

interface AccountBreakdownChartProps {
  transactions: Transaction[];
  currencySymbol: string;
  onSegmentClick?: (account: string) => void;
}

const COLORS = [
  '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4',
  '#14b8a6', '#10b981', '#22c55e', '#84cc16', '#eab308',
];

const getAccountIcon = (account: string) => {
  const lower = account.toLowerCase();
  if (lower.includes('card') || lower.includes('credit') || lower.includes('debit')) {
    return CreditCard;
  }
  if (lower.includes('cash')) {
    return Banknote;
  }
  return Building2;
};

export function AccountBreakdownChart({
  transactions,
  currencySymbol,
  onSegmentClick,
}: AccountBreakdownChartProps) {
  const [viewType, setViewType] = useState<'expense' | 'income' | 'all'>('expense');

  const data = useMemo(() => {
    const aggregated = aggregateByAccount(transactions, viewType);
    return aggregated.map((item, index) => ({
      ...item,
      color: COLORS[index % COLORS.length],
    }));
  }, [transactions, viewType]);

  const total = useMemo(() => {
    return data.reduce((sum, d) => sum + d.amount, 0);
  }, [data]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;
    const item = payload[0].payload;
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900">{item.account}</p>
        <p className="text-sm text-gray-600">
          {currencySymbol}{item.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        </p>
        <p className="text-xs text-gray-500">{item.percentage.toFixed(1)}% · {item.transactionCount} transactions</p>
      </div>
    );
  };

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">By Account</h3>
        <div className="h-48 flex items-center justify-center text-gray-500 text-sm">
          No data for selected period
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-semibold text-gray-900">By Account</h3>
          <p className="text-xs text-gray-500">
            {currencySymbol}{total.toLocaleString(undefined, { maximumFractionDigits: 0 })} total
          </p>
        </div>
        <div className="flex gap-1 bg-gray-100 p-0.5 rounded-lg">
          {(['expense', 'income', 'all'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setViewType(type)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize ${
                viewType === type
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-6">
        {/* Chart */}
        <div className="w-40 h-40 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data as any}
                dataKey="amount"
                nameKey="account"
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={70}
                paddingAngle={2}
                onClick={(_: any, index: number) => {
                  if (onSegmentClick && data[index]) {
                    onSegmentClick(data[index].account);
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
        <div className="flex-1 space-y-2">
          {data.slice(0, 6).map((item) => {
            const Icon = getAccountIcon(item.account);
            return (
              <div
                key={item.account}
                className={`group flex items-center justify-between ${
                  onSegmentClick ? 'cursor-pointer hover:bg-gray-50 rounded-lg p-1.5 -m-1.5' : ''
                }`}
                onClick={() => onSegmentClick?.(item.account)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <Icon size={14} className="text-gray-400 flex-shrink-0" />
                  <span className="text-sm text-gray-700 truncate">
                    {item.account}
                  </span>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 tabular-nums">
                      {currencySymbol}{item.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </p>
                  </div>
                  {onSegmentClick && (
                    <ChevronRight size={14} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </div>
              </div>
            );
          })}
          {data.length > 6 && (
            <p className="text-xs text-gray-400 pt-1">+{data.length - 6} more</p>
          )}
        </div>
      </div>
    </div>
  );
}
