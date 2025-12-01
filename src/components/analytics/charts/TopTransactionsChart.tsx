import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { Transaction } from '../../../types';
import { getTopTransactions } from '../../../utils/analyticsUtils';

interface TopTransactionsChartProps {
  transactions: Transaction[];
  currencySymbol: string;
  type?: 'income' | 'expense' | 'all';
  limit?: number;
  onTransactionClick?: (transaction: Transaction) => void;
}

export function TopTransactionsChart({
  transactions,
  currencySymbol,
  type = 'expense',
  limit = 5,
  onTransactionClick,
}: TopTransactionsChartProps) {
  const [viewType, setViewType] = useState<'expense' | 'income'>(type === 'all' ? 'expense' : type);

  const topTransactions = useMemo(() => {
    return getTopTransactions(transactions, viewType, limit);
  }, [transactions, viewType, limit]);

  const maxAmount = useMemo(() => {
    return topTransactions.length > 0 ? topTransactions[0].amount : 0;
  }, [topTransactions]);

  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Transactions</h3>
        <div className="h-48 flex items-center justify-center text-gray-500">
          No transactions found
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-lg font-semibold text-gray-900">Top Transactions</h3>
        {type === 'all' && (
          <div className="flex gap-1 bg-gray-100 p-0.5 rounded-lg">
            <button
              onClick={() => setViewType('expense')}
              className={`flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                viewType === 'expense'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Expenses
            </button>
            <button
              onClick={() => setViewType('income')}
              className={`flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                viewType === 'income'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Income
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {topTransactions.map((transaction, index) => {
          const percentage = maxAmount > 0 ? (transaction.amount / maxAmount) * 100 : 0;
          
          return (
            <div
              key={transaction.id}
              className={`group relative ${onTransactionClick ? 'cursor-pointer' : ''}`}
              onClick={() => onTransactionClick?.(transaction)}
            >
              {/* Background progress bar */}
              <div
                className={`absolute inset-0 rounded-lg transition-all ${
                  transaction.type === 'income' ? 'bg-green-50' : 'bg-red-50'
                }`}
                style={{ width: `${percentage}%` }}
              />
              
              {/* Content */}
              <div className="relative flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50/50 transition-colors">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium ${
                    transaction.type === 'income' 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {transaction.description || 'No description'}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {transaction.category} · {new Date(transaction.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <span className={`text-sm font-semibold tabular-nums ${
                    transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {transaction.type === 'income' ? '+' : '-'}{currencySymbol}{transaction.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  {onTransactionClick && (
                    <ChevronRight size={16} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {topTransactions.length === 0 && (
        <div className="text-center py-8 text-gray-500 text-sm">
          No {viewType === 'income' ? 'income' : 'expenses'} in this period
        </div>
      )}
    </div>
  );
}
