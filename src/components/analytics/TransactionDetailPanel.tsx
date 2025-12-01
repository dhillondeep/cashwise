import { useState, useMemo } from 'react';
import { X, TrendingUp, TrendingDown, ArrowUpDown, Search, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Transaction } from '../../types';
import type { BudgetStatus } from '../../utils/analyticsUtils';

type SortField = 'date' | 'amount';
type SortDirection = 'asc' | 'desc';

interface TransactionDetailPanelProps {
  visible: boolean;
  title: string;
  transactions: Transaction[];
  currencySymbol: string;
  budgetContext?: BudgetStatus;
  onClose: () => void;
}

export function TransactionDetailPanel({
  visible,
  title,
  transactions,
  currencySymbol,
  budgetContext,
  onClose,
}: TransactionDetailPanelProps) {
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  const totalIncome = useMemo(() => 
    transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );
  
  const totalExpenses = useMemo(() =>
    transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const filteredAndSorted = useMemo(() => {
    let result = [...transactions];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t =>
        t.description.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else {
        comparison = a.amount - b.amount;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [transactions, searchQuery, sortField, sortDirection]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 transform transition-transform duration-300 ease-out">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative bg-white rounded-t-2xl shadow-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <div className="flex items-center gap-4 mt-1">
              <span className="text-sm text-gray-500">
                {filteredAndSorted.length} transaction{filteredAndSorted.length !== 1 ? 's' : ''}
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
          <div className="flex items-center gap-2">
            <Link
              to="/transactions"
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors"
            >
              <ExternalLink size={14} />
              View All
            </Link>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Budget Context */}
        {budgetContext && (
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Budget Status</span>
              <span className={`text-sm font-medium ${
                budgetContext.isOverBudget ? 'text-red-600' :
                budgetContext.isNearLimit ? 'text-amber-600' : 'text-green-600'
              }`}>
                {currencySymbol}{budgetContext.spent.toLocaleString()} of {currencySymbol}{budgetContext.budget.amount.toLocaleString()}
                ({budgetContext.percentUsed.toFixed(0)}%)
              </span>
            </div>
            <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  budgetContext.isOverBudget ? 'bg-red-500' :
                  budgetContext.isNearLimit ? 'bg-amber-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(budgetContext.percentUsed, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Search and Sort */}
        <div className="px-6 py-3 border-b border-gray-200 flex items-center gap-4">
          <div className="relative flex-1 max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Sort:</span>
            <button
              onClick={() => toggleSort('date')}
              className={`flex items-center gap-1 px-2 py-1 text-xs rounded ${
                sortField === 'date' ? 'bg-purple-100 text-purple-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Date
              {sortField === 'date' && (
                <ArrowUpDown size={12} className={sortDirection === 'desc' ? '' : 'rotate-180'} />
              )}
            </button>
            <button
              onClick={() => toggleSort('amount')}
              className={`flex items-center gap-1 px-2 py-1 text-xs rounded ${
                sortField === 'amount' ? 'bg-purple-100 text-purple-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Amount
              {sortField === 'amount' && (
                <ArrowUpDown size={12} className={sortDirection === 'desc' ? '' : 'rotate-180'} />
              )}
            </button>
          </div>
        </div>

        {/* Transaction List */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredAndSorted.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>{searchQuery ? 'No matching transactions found' : 'No transactions found'}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredAndSorted.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {transaction.description || 'No description'}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-xs text-gray-500">
                        {new Date(transaction.date).toLocaleDateString()}
                      </span>
                      <span className="text-xs text-gray-400">|</span>
                      <span className="text-xs text-gray-500">{transaction.category}</span>
                      {transaction.account && (
                        <>
                          <span className="text-xs text-gray-400">|</span>
                          <span className="text-xs text-gray-500">{transaction.account}</span>
                        </>
                      )}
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
