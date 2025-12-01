import { useState } from 'react';
import { nanoid } from 'nanoid';
import { Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { TransactionType, PaymentMethod } from '../../types';
import { getToday } from '../../utils/dateUtils';

export function QuickAdd() {
  const { state, dispatch } = useFinance();
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('');
  const [account, setAccount] = useState('');
  const [date, setDate] = useState(getToday());
  const [description, setDescription] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const categories = state.categories.filter((c) => c.type === type);
  const accounts = state.accounts || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;

    const now = new Date().toISOString();
    dispatch({
      type: 'ADD_TRANSACTION',
      payload: {
        id: nanoid(),
        date,
        amount: parseFloat(amount),
        type,
        category,
        description,
        paymentMethod: 'card' as PaymentMethod,
        account: account || 'Unspecified',
        createdAt: now,
        updatedAt: now,
      },
    });

    setAmount('');
    setCategory('');
    setDescription('');
    setDate(getToday());
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl p-4 border border-gray-200"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-gray-500 text-lg">
            {state.settings.currencySymbol}
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-28 px-3 py-2 border border-gray-200 rounded-lg text-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex bg-gray-100 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setCategory('');
            }}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              type === 'expense'
                ? 'bg-white text-red-600 shadow-sm'
                : 'text-gray-600'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => {
              setType('income');
              setCategory('');
            }}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              type === 'income'
                ? 'bg-white text-green-600 shadow-sm'
                : 'text-gray-600'
            }`}
          >
            Income
          </button>
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[140px]"
        >
          <option value="">Category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[140px]"
        >
          <option value="">Account</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.name}>
              {a.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-1 text-gray-400 hover:text-gray-600 text-sm"
        >
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          {isExpanded ? 'Less' : 'More'}
        </button>

        <button
          type="submit"
          disabled={!amount || !category}
          className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Plus size={18} />
          Add
        </button>
      </div>

      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description / notes (optional)"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      )}
    </form>
  );
}
