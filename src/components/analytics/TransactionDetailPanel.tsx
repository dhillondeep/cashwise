import { X, TrendingUp, TrendingDown } from 'lucide-react';
import type { Transaction } from '../../types';

interface TransactionDetailPanelProps {
  visible: boolean;
  title: string;
  transactions: Transaction[];
  currencySymbol: string;
  onClose: () => void;
}

export function TransactionDetailPanel({
  visible,
  title,
  transactions,
  currencySymbol,
  onClose,
}: TransactionDetailPanelProps) {
  if (!visible) return null;

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 transform transition-transform duration-300 ease-out">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative bg-white rounded-t-2xl shadow-2xl max-h-[70vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <div className="flex items-center gap-4 mt-1">
              <span className="text-sm text-gray-500">
                {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
              </span>
              {totalIncome > 0 && (
                <span className="flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp size={14} />
                  {currencySymbol}{totalIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              )}
              {totalExpenses > 0 && (
                <span className="flex items-center gap-1 text-sm text-red-600">
                  <TrendingDown size={14} />
                  {currencySymbol}{totalExpenses.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Transaction List */}
        <div className="flex-1 overflow-y-auto p-6">
          {transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No transactions found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {transaction.description || 'No description'}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500">
                        {new Date(transaction.date).toLocaleDateString()}
                      </span>
                      <span className="text-xs text-gray-400">|</span>
                      <span className="text-xs text-gray-500">{transaction.category}</span>
                      {transaction.tags.length > 0 && (
                        <>
                          <span className="text-xs text-gray-400">|</span>
                          <span className="text-xs text-gray-500">
                            {transaction.tags.slice(0, 2).join(', ')}
                            {transaction.tags.length > 2 && ` +${transaction.tags.length - 2}`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="ml-4">
                    <span
                      className={`text-sm font-semibold ${
                        transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {transaction.type === 'income' ? '+' : '-'}
                      {currencySymbol}
                      {transaction.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
