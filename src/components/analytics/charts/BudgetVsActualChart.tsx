import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { Transaction, Budget, Category } from '../../../types';
import type { DateRange } from '../../../types/analytics';
import { calculateBudgetHealth } from '../../../utils/analyticsUtils';

interface BudgetVsActualChartProps {
  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
  dateRange: DateRange;
  currencySymbol: string;
  onCategoryClick?: (category: string) => void;
}

export function BudgetVsActualChart({
  transactions,
  budgets,
  categories,
  dateRange,
  currencySymbol,
  onCategoryClick,
}: BudgetVsActualChartProps) {
  const data = useMemo(() => {
    const budgetHealth = calculateBudgetHealth(transactions, budgets, categories, dateRange);
    
    return budgetHealth.budgetStatuses.map(status => ({
      category: status.categoryName,
      budget: status.budget.amount,
      actual: status.spent,
      remaining: Math.max(0, status.remaining),
      overspend: status.isOverBudget ? status.spent - status.budget.amount : 0,
      percentUsed: status.percentUsed,
      isOverBudget: status.isOverBudget,
      isNearLimit: status.isNearLimit,
    }));
  }, [transactions, budgets, categories, dateRange]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload) return null;

    const item = data.find(d => d.category === label);
    if (!item) return null;

    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900 mb-2">{label}</p>
        <div className="space-y-1">
          <p className="text-sm text-blue-600">
            Budget: {currencySymbol}{item.budget.toLocaleString()}
          </p>
          <p className={`text-sm ${item.isOverBudget ? 'text-red-600' : 'text-green-600'}`}>
            Actual: {currencySymbol}{item.actual.toLocaleString()}
          </p>
          {item.overspend > 0 && (
            <p className="text-sm text-red-600 font-medium">
              Over by: {currencySymbol}{item.overspend.toLocaleString()}
            </p>
          )}
          {item.remaining > 0 && (
            <p className="text-sm text-green-600">
              Remaining: {currencySymbol}{item.remaining.toLocaleString()}
            </p>
          )}
          <p className="text-xs text-gray-500 pt-1 border-t border-gray-100">
            {item.percentUsed.toFixed(0)}% of budget used
          </p>
        </div>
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
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Budget vs Actual</h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          No active budgets to display
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Budget vs Actual</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Compare your spending against budgets
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-blue-500 rounded" />
            <span className="text-gray-600">Budget</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-green-500 rounded" />
            <span className="text-gray-600">Under Budget</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-red-500 rounded" />
            <span className="text-gray-600">Over Budget</span>
          </div>
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            onClick={(e: any) => {
              if (e?.activePayload?.[0]?.payload && onCategoryClick) {
                onCategoryClick(e.activePayload[0].payload.category);
              }
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="category"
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
            
            {/* Budget bars (background) */}
            <Bar
              dataKey="budget"
              fill="#93c5fd"
              radius={[4, 4, 0, 0]}
              opacity={0.5}
            />
            
            {/* Actual spending bars */}
            <Bar
              dataKey="actual"
              radius={[4, 4, 0, 0]}
              cursor={onCategoryClick ? 'pointer' : 'default'}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isOverBudget ? '#ef4444' : entry.isNearLimit ? '#f59e0b' : '#22c55e'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-4">
        <div className="text-center">
          <p className="text-2xl font-semibold text-gray-900">
            {data.filter(d => !d.isOverBudget && !d.isNearLimit).length}
          </p>
          <p className="text-xs text-green-600">On Track</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-gray-900">
            {data.filter(d => d.isNearLimit).length}
          </p>
          <p className="text-xs text-amber-600">Near Limit</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-gray-900">
            {data.filter(d => d.isOverBudget).length}
          </p>
          <p className="text-xs text-red-600">Over Budget</p>
        </div>
      </div>
    </div>
  );
}

