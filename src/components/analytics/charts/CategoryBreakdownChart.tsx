import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import type { Transaction, Category, Budget } from '../../../types';
import { aggregateByCategory, calculateBudgetStatus } from '../../../utils/analyticsUtils';
import type { DateRange } from '../../../types/analytics';

interface CategoryBreakdownChartProps {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  currencySymbol: string;
  type: 'income' | 'expense' | 'all';
  dateRange?: DateRange;
  onSegmentClick?: (category: string) => void;
}

export function CategoryBreakdownChart({
  transactions,
  categories,
  budgets,
  currencySymbol,
  type,
  dateRange,
  onSegmentClick,
}: CategoryBreakdownChartProps) {
  const data = useMemo(() => {
    return aggregateByCategory(transactions, categories, type);
  }, [transactions, categories, type]);

  const total = useMemo(() => {
    return data.reduce((sum, d) => sum + d.amount, 0);
  }, [data]);

  // Get budget status for each category
  const budgetStatuses = useMemo(() => {
    if (!dateRange || type === 'income') return new Map();
    
    const statuses = new Map<string, { percentUsed: number; isOverBudget: boolean; isNearLimit: boolean; budgetAmount: number }>();
    
    budgets.filter(b => b.isActive).forEach(budget => {
      const status = calculateBudgetStatus(budget, transactions, categories, dateRange);
      statuses.set(status.categoryName, {
        percentUsed: status.percentUsed,
        isOverBudget: status.isOverBudget,
        isNearLimit: status.isNearLimit,
        budgetAmount: budget.amount,
      });
    });
    
    return statuses;
  }, [budgets, transactions, categories, dateRange, type]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;
    const item = payload[0].payload;
    const budgetStatus = budgetStatuses.get(item.category);
    
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900">{item.category}</p>
        <p className="text-sm text-gray-600">
          {currencySymbol}
          {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <p className="text-xs text-gray-500">{item.percentage.toFixed(1)}% of total</p>
        <p className="text-xs text-gray-500">{item.transactionCount} transactions</p>
        {budgetStatus && (
          <div className={`mt-2 pt-2 border-t border-gray-100 text-xs ${
            budgetStatus.isOverBudget ? 'text-red-600' :
            budgetStatus.isNearLimit ? 'text-amber-600' : 'text-green-600'
          }`}>
            {budgetStatus.percentUsed.toFixed(0)}% of {currencySymbol}{budgetStatus.budgetAmount.toLocaleString()} budget
          </div>
        )}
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
                data={data as any}
                dataKey="amount"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                onClick={(_: any, index: number) => {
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

        {/* Legend with Budget Status */}
        <div className="w-1/2 space-y-2 max-h-64 overflow-y-auto">
          {data.slice(0, 8).map((item) => {
            const budgetStatus = budgetStatuses.get(item.category);
            return (
              <div
                key={item.category}
                className={`${onSegmentClick ? 'cursor-pointer hover:bg-gray-50 rounded-lg p-1.5 -m-1.5' : ''}`}
                onClick={() => onSegmentClick?.(item.category)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-gray-700 truncate max-w-[100px]">
                      {item.category}
                    </span>
                    {budgetStatus?.isOverBudget && (
                      <AlertTriangle size={12} className="text-red-500" />
                    )}
                    {budgetStatus?.isNearLimit && (
                      <TrendingUp size={12} className="text-amber-500" />
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {currencySymbol}
                      {item.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </p>
                    <p className="text-xs text-gray-500">{item.percentage.toFixed(1)}%</p>
                  </div>
                </div>
                {/* Budget Progress Bar */}
                {budgetStatus && (
                  <div className="mt-1.5 ml-5">
                    <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          budgetStatus.isOverBudget ? 'bg-red-500' :
                          budgetStatus.isNearLimit ? 'bg-amber-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(budgetStatus.percentUsed, 100)}%` }}
                      />
                    </div>
                    <p className={`text-[10px] mt-0.5 ${
                      budgetStatus.isOverBudget ? 'text-red-600' :
                      budgetStatus.isNearLimit ? 'text-amber-600' : 'text-gray-500'
                    }`}>
                      {budgetStatus.percentUsed.toFixed(0)}% of budget
                    </p>
                  </div>
                )}
              </div>
            );
          })}
          {data.length > 8 && (
            <p className="text-xs text-gray-400 pt-2">+{data.length - 8} more categories</p>
          )}
        </div>
      </div>
    </div>
  );
}
