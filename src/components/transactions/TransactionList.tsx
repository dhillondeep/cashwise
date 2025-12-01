import { useState, useMemo } from 'react';
import { Trash2, Edit2, X, Check, FileUp, Plus, MoreHorizontal, Pencil } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import type { Transaction, TransactionType, PaymentMethod } from '../../types';
import { nanoid } from 'nanoid';
import { getToday } from '../../utils/dateUtils';
import { PDFImport } from '../import/PDFImport';
import { TagInput } from '../common/TagInput';

export function TransactionList() {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [filter, setFilter] = useState<'all' | TransactionType>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [showPDFImport, setShowPDFImport] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);

  const filtered = useMemo(() => {
    let transactions = [...state.transactions];
    if (filter !== 'all') {
      transactions = transactions.filter((t) => t.type === filter);
    }
    return transactions.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [state.transactions, filter]);

  const handleDelete = (id: string) => {
    if (confirm('Delete this transaction?')) {
      dispatch({ type: 'DELETE_TRANSACTION', payload: id });
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(t => t.id)));
    }
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    if (confirm(`Delete ${selectedIds.size} transaction(s)?`)) {
      selectedIds.forEach(id => {
        dispatch({ type: 'DELETE_TRANSACTION', payload: id });
      });
      setSelectedIds(new Set());
      setBulkEditMode(false);
    }
  };

  const exitBulkMode = () => {
    setBulkEditMode(false);
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-900">Transactions</h2>
        <div className="flex items-center gap-4">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            {(['all', 'income', 'expense'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  filter === f
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          {bulkEditMode ? (
            <>
              <span className="text-sm text-gray-600">
                {selectedIds.size} selected
              </span>
              <button
                onClick={() => setShowBulkEditModal(true)}
                disabled={selectedIds.size === 0}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                <Pencil size={16} />
                Edit Selected
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={selectedIds.size === 0}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 size={16} />
                Delete
              </button>
              <button
                onClick={exitBulkMode}
                className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setBulkEditMode(true)}
                className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-900"
                title="Bulk edit mode"
              >
                <MoreHorizontal size={18} />
              </button>
              <button
                onClick={() => setShowPDFImport(true)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
              >
                <FileUp size={16} />
                Import PDF
              </button>
              <button
                onClick={() => setShowBulkAdd(true)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
              >
                <Plus size={16} />
                Bulk Add
              </button>
              <button
                onClick={() => setShowAddForm(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                Add Transaction
              </button>
            </>
          )}
        </div>
      </div>

      {showAddForm && (
        <AddTransactionForm onClose={() => setShowAddForm(false)} />
      )}

      {showBulkAdd && (
        <BulkAddForm onClose={() => setShowBulkAdd(false)} />
      )}

      {showPDFImport && (
        <PDFImport onClose={() => setShowPDFImport(false)} />
      )}

      {showBulkEditModal && (
        <BulkEditModal
          transactionIds={selectedIds}
          onClose={() => setShowBulkEditModal(false)}
          onSave={() => {
            setShowBulkEditModal(false);
            setSelectedIds(new Set());
            setBulkEditMode(false);
          }}
        />
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No transactions yet. Add your first transaction above.
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {bulkEditMode && (
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filtered.length && filtered.length > 0}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-gray-300"
                    />
                  </th>
                )}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Description
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Account
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Tags
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Amount
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((t) =>
                editingId === t.id ? (
                  <EditRow
                    key={t.id}
                    transaction={t}
                    onCancel={() => setEditingId(null)}
                    onSave={() => setEditingId(null)}
                  />
                ) : (
                  <tr key={t.id} className={`hover:bg-gray-50 ${selectedIds.has(t.id) ? 'bg-blue-50' : ''}`}>
                    {bulkEditMode && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(t.id)}
                          onChange={() => handleSelectOne(t.id)}
                          className="w-4 h-4 rounded border-gray-300"
                        />
                      </td>
                    )}
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatDate(t.date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {t.description || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                        style={{
                          backgroundColor: `${
                            state.categories.find((c) => c.name === t.category)
                              ?.color || '#6b7280'
                          }20`,
                          color:
                            state.categories.find((c) => c.name === t.category)
                              ?.color || '#6b7280',
                        }}
                      >
                        {t.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {t.account || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(t.tags || []).map((tagName) => {
                          const tag = state.tags.find(tg => tg.name === tagName);
                          const color = tag?.color || '#6b7280';
                          return (
                            <span
                              key={tagName}
                              className="inline-flex px-2 py-0.5 text-xs font-medium rounded"
                              style={{
                                backgroundColor: `${color}20`,
                                color: color,
                              }}
                            >
                              {tagName}
                            </span>
                          );
                        })}
                        {(!t.tags || t.tags.length === 0) && (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3 text-sm font-medium text-right ${
                        t.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}
                      {formatCurrency(t.amount, currencySymbol)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setEditingId(t.id)}
                        className="p-1 text-gray-400 hover:text-gray-600"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-1 text-gray-400 hover:text-red-600 ml-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const DEFAULT_TAG_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#a855f7', '#ec4899',
];

function createNewTags(
  tagNames: string[],
  existingTags: { name: string }[],
  dispatch: React.Dispatch<any>
) {
  const existingTagNames = new Set(existingTags.map(t => t.name.toLowerCase()));
  const now = new Date().toISOString();

  tagNames.forEach(tagName => {
    if (!existingTagNames.has(tagName.toLowerCase())) {
      const hash = tagName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      dispatch({
        type: 'ADD_TAG',
        payload: {
          id: nanoid(),
          name: tagName,
          color: DEFAULT_TAG_COLORS[hash % DEFAULT_TAG_COLORS.length],
          createdAt: now,
        },
      });
      existingTagNames.add(tagName.toLowerCase());
    }
  });
}

function AddTransactionForm({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useFinance();
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [account, setAccount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getToday());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [tags, setTags] = useState<string[]>([]);

  const categories = state.categories.filter((c) => c.type === type);
  const accounts = state.accounts || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;

    // Create any new tags first
    createNewTags(tags, state.tags || [], dispatch);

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
        paymentMethod,
        account: account || 'Unspecified',
        tags,
        createdAt: now,
        updatedAt: now,
      },
    });
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl p-6 border border-gray-200 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Add Transaction</h3>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X size={20} />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Type
          </label>
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value as TransactionType);
              setCategory('');
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Amount
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Select</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Account / Card
          </label>
          <select
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Tags
        </label>
        <TagInput
          value={tags}
          onChange={setTags}
          placeholder="Add tags..."
        />
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-gray-600 hover:text-gray-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          Add Transaction
        </button>
      </div>
    </form>
  );
}

function EditRow({
  transaction,
  onCancel,
  onSave,
}: {
  transaction: Transaction;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { state, dispatch } = useFinance();
  const [amount, setAmount] = useState(String(transaction.amount));
  const [category, setCategory] = useState(transaction.category);
  const [description, setDescription] = useState(transaction.description);
  const [account, setAccount] = useState(transaction.account || '');
  const [tags, setTags] = useState<string[]>(transaction.tags || []);

  const categories = state.categories.filter(
    (c) => c.type === transaction.type
  );
  const accounts = state.accounts || [];

  const handleSave = () => {
    // Create any new tags first
    createNewTags(tags, state.tags || [], dispatch);

    dispatch({
      type: 'UPDATE_TRANSACTION',
      payload: {
        ...transaction,
        amount: parseFloat(amount),
        category,
        description,
        account,
        tags,
        updatedAt: new Date().toISOString(),
      },
    });
    onSave();
  };

  return (
    <tr className="bg-blue-50">
      <td className="px-4 py-2 text-sm text-gray-600">
        {formatDate(transaction.date)}
      </td>
      <td className="px-4 py-2">
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-2 py-1 border border-gray-200 rounded text-sm"
        />
      </td>
      <td className="px-4 py-2">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-2 py-1 border border-gray-200 rounded text-sm"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-2">
        <select
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          className="px-2 py-1 border border-gray-200 rounded text-sm"
        >
          <option value="">-</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.name}>
              {a.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-2 min-w-[150px]">
        <TagInput
          value={tags}
          onChange={setTags}
          compact
          placeholder="Tags..."
        />
      </td>
      <td className="px-4 py-2">
        <input
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-24 px-2 py-1 border border-gray-200 rounded text-sm text-right"
        />
      </td>
      <td className="px-4 py-2 text-right">
        <button
          onClick={handleSave}
          className="p-1 text-green-600 hover:text-green-700"
        >
          <Check size={16} />
        </button>
        <button
          onClick={onCancel}
          className="p-1 text-gray-400 hover:text-gray-600 ml-1"
        >
          <X size={16} />
        </button>
      </td>
    </tr>
  );
}

interface BulkRow {
  id: string;
  type: TransactionType;
  amount: string;
  category: string;
  account: string;
  description: string;
  date: string;
  tags: string[];
}

function BulkAddForm({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useFinance();
  const accounts = state.accounts || [];

  const createEmptyRow = (): BulkRow => ({
    id: nanoid(),
    type: 'expense',
    amount: '',
    category: '',
    account: '',
    description: '',
    date: getToday(),
    tags: [],
  });

  const [rows, setRows] = useState<BulkRow[]>([createEmptyRow(), createEmptyRow(), createEmptyRow()]);

  const updateRow = (id: string, field: keyof BulkRow, value: string) => {
    setRows(rows.map(r => {
      if (r.id !== id) return r;
      if (field === 'type') {
        return { ...r, type: value as TransactionType, category: '' };
      }
      return { ...r, [field]: value };
    }));
  };

  const updateRowTags = (id: string, tags: string[]) => {
    setRows(rows.map(r => r.id === id ? { ...r, tags } : r));
  };

  const addRow = () => {
    setRows([...rows, createEmptyRow()]);
  };

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const getCategories = (type: TransactionType) => {
    return state.categories.filter(c => c.type === type);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validRows = rows.filter(r => r.amount && r.category);
    if (validRows.length === 0) return;

    // Collect all tags from all rows and create any new ones
    const allTags = validRows.flatMap(r => r.tags);
    createNewTags(allTags, state.tags || [], dispatch);

    const now = new Date().toISOString();
    const transactions = validRows.map(r => ({
      id: nanoid(),
      date: r.date,
      amount: parseFloat(r.amount),
      type: r.type,
      category: r.category,
      description: r.description,
      paymentMethod: 'card' as PaymentMethod,
      account: r.account || 'Unspecified',
      tags: r.tags,
      createdAt: now,
      updatedAt: now,
    }));

    dispatch({ type: 'ADD_TRANSACTIONS_BULK', payload: transactions });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Bulk Add Transactions</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-auto p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Date</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Type</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Amount</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Category</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Account</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Tags</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600">Description</th>
                  <th className="px-2 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-gray-100">
                    <td className="px-2 py-2">
                      <input
                        type="date"
                        value={row.date}
                        onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        value={row.type}
                        onChange={(e) => updateRow(row.id, 'type', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm"
                      >
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.amount}
                        onChange={(e) => updateRow(row.id, 'amount', e.target.value)}
                        placeholder="0.00"
                        className="w-24 px-2 py-1.5 border border-gray-200 rounded text-sm"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        value={row.category}
                        onChange={(e) => updateRow(row.id, 'category', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm"
                      >
                        <option value="">Select</option>
                        {getCategories(row.type).map(c => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        value={row.account}
                        onChange={(e) => updateRow(row.id, 'account', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm"
                      >
                        <option value="">Select</option>
                        {accounts.map(a => (
                          <option key={a.id} value={a.name}>{a.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 min-w-[150px]">
                      <TagInput
                        value={row.tags}
                        onChange={(tags) => updateRowTags(row.id, tags)}
                        compact
                        placeholder="Tags..."
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        value={row.description}
                        onChange={(e) => updateRow(row.id, 'description', e.target.value)}
                        placeholder="Optional"
                        className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="p-1 text-gray-400 hover:text-red-600"
                        disabled={rows.length === 1}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={addRow}
            className="mt-4 flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
          >
            <Plus size={16} />
            Add Row
          </button>
        </form>

        <div className="p-6 border-t border-gray-200 flex justify-between items-center">
          <span className="text-sm text-gray-500">
            {rows.filter(r => r.amount && r.category).length} valid transaction(s)
          </span>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={rows.filter(r => r.amount && r.category).length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              Add Transactions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BulkEditModal({
  transactionIds,
  onClose,
  onSave,
}: {
  transactionIds: Set<string>;
  onClose: () => void;
  onSave: () => void;
}) {
  const { state, dispatch } = useFinance();
  const accounts = state.accounts || [];

  // Get all unique types from selected transactions
  const selectedTransactions = state.transactions.filter(t => transactionIds.has(t.id));
  const hasExpense = selectedTransactions.some(t => t.type === 'expense');
  const hasIncome = selectedTransactions.some(t => t.type === 'income');
  const isMixedType = hasExpense && hasIncome;

  // Form state - empty means "don't change"
  const [category, setCategory] = useState('');
  const [account, setAccount] = useState('');
  const [type, setType] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagMode, setTagMode] = useState<'none' | 'add' | 'replace'>('none');

  const expenseCategories = state.categories.filter(c => c.type === 'expense');
  const incomeCategories = state.categories.filter(c => c.type === 'income');

  // Get appropriate categories based on type selection or current transaction types
  const availableCategories = type === 'expense'
    ? expenseCategories
    : type === 'income'
    ? incomeCategories
    : isMixedType
    ? []
    : hasExpense
    ? expenseCategories
    : incomeCategories;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Create any new tags first (if tags are being changed)
    if (tagMode !== 'none' && tags.length > 0) {
      createNewTags(tags, state.tags || [], dispatch);
    }

    const now = new Date().toISOString();
    selectedTransactions.forEach(t => {
      const updates: Partial<Transaction> = { updatedAt: now };

      if (category) updates.category = category;
      if (account) updates.account = account;
      if (type) updates.type = type as TransactionType;

      if (tagMode === 'add' && tags.length > 0) {
        const existingTags = t.tags || [];
        const newTags = [...new Set([...existingTags, ...tags])];
        updates.tags = newTags;
      } else if (tagMode === 'replace') {
        updates.tags = tags;
      }

      if (Object.keys(updates).length > 1) {
        dispatch({
          type: 'UPDATE_TRANSACTION',
          payload: { ...t, ...updates },
        });
      }
    });

    onSave();
  };

  const hasChanges = category || account || type || (tagMode !== 'none');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Edit {transactionIds.size} Transaction(s)</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-gray-500">
          Only fill in fields you want to change. Empty fields will be left unchanged.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type - only show if not mixed */}
          {!isMixedType && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setCategory(''); // Reset category when type changes
                }}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Don't change</option>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          )}

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            {isMixedType && !type ? (
              <p className="text-sm text-amber-600 py-2">
                Cannot bulk edit category for mixed expense/income transactions.
              </p>
            ) : (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Don't change</option>
                {availableCategories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Account */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account
            </label>
            <select
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Don't change</option>
              {accounts.map(a => (
                <option key={a.id} value={a.name}>{a.name}</option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags
            </label>
            <select
              value={tagMode}
              onChange={(e) => {
                setTagMode(e.target.value as 'none' | 'add' | 'replace');
                if (e.target.value === 'none') setTags([]);
              }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
            >
              <option value="none">Don't change</option>
              <option value="add">Add tags</option>
              <option value="replace">Replace all tags</option>
            </select>
            {tagMode !== 'none' && (
              <TagInput
                value={tags}
                onChange={setTags}
                placeholder={tagMode === 'add' ? 'Add tags...' : 'Set tags...'}
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hasChanges}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              Apply Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
