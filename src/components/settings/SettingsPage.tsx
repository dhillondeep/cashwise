import { useState, useRef, useEffect } from 'react';
import { Download, Upload, Plus, Trash2, X, Edit2 } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import type { Category, TransactionType, AppData, Account, Currency } from '../../types';
import {
  exportTransactionsToCsv,
  downloadCsv,
  exportFullBackup,
  parseTransactionsCsv,
} from '../../services/csvExport';
import { getToday } from '../../utils/dateUtils';
import { AIProviderManager } from './AIProviderManager';
import { TagManager } from './TagManager';
import { DEFAULT_CURRENCIES } from '../../constants/defaults';

export function SettingsPage() {
  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold text-gray-900">Settings</h2>

      <GeneralSettings />
      <CurrencyManager />
      <AIProviderManager />
      <AccountManager />
      <CategoryManager />
      <TagManager />
      <DataExport />
    </div>
  );
}

function GeneralSettings() {
  const { state, dispatch } = useFinance();
  const { settings } = state;

  // Use currencies from state
  const currencies = state.currencies || [];

  const handleCurrencyChange = (currencyId: string) => {
    const currency = currencies.find(c => c.id === currencyId);
    if (currency) {
      dispatch({
        type: 'UPDATE_SETTINGS',
        payload: {
          currency: currency.code,
          currencySymbol: currency.symbol,
        },
      });
    }
  };

  // Find current currency by code
  const currentCurrency = currencies.find(c => c.code === settings.currency) || currencies[0];

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <h3 className="text-lg font-medium text-gray-900">General</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Currency
          </label>
          <select
            value={currentCurrency?.id || ''}
            onChange={(e) => handleCurrencyChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {currencies.map((currency) => (
              <option key={currency.id} value={currency.id}>
                {currency.code} ({currency.symbol}) - {currency.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Theme
          </label>
          <select
            value={settings.theme}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_SETTINGS',
                payload: { theme: e.target.value as 'light' | 'dark' | 'system' },
              })
            }
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="light">Light</option>
            <option value="dark">Dark (coming soon)</option>
            <option value="system">System (coming soon)</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function CurrencyManager() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);
  const [code, setCode] = useState('');
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [isInitializing, setIsInitializing] = useState(false);

  const currencies = state.currencies || [];

  // Initialize default currencies if none exist (only once)
  useEffect(() => {
    if (currencies.length === 0 && !isInitializing && state.loadingState === 'ready') {
      setIsInitializing(true);
      // Add default currencies to the database
      const initCurrencies = async () => {
        for (const currency of DEFAULT_CURRENCIES) {
          dispatch({ type: 'ADD_CURRENCY', payload: { ...currency, id: nanoid() } });
        }
      };
      initCurrencies();
    }
  }, [currencies.length, isInitializing, state.loadingState, dispatch]);

  const handleDelete = (currency: Currency) => {
    // Don't allow deleting if it's the current currency
    if (state.settings.currency === currency.code) {
      alert('Cannot delete the currently selected currency. Please switch to a different currency first.');
      return;
    }
    if (currencies.length <= 1) {
      alert('You must have at least one currency.');
      return;
    }
    // Make sure the currency exists in state before trying to delete
    if (!currencies.find(c => c.id === currency.id)) {
      alert('Currency not found in database.');
      return;
    }
    if (confirm(`Delete currency "${currency.name}"?`)) {
      dispatch({ type: 'DELETE_CURRENCY', payload: currency.id });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !symbol || !name) return;

    // Check for duplicate code (only if adding new or changing code)
    if (!editingCurrency || editingCurrency.code !== code.toUpperCase()) {
      const exists = currencies.some(c => c.code === code.toUpperCase());
      if (exists) {
        alert(`Currency with code "${code.toUpperCase()}" already exists.`);
        return;
      }
    }

    if (editingCurrency) {
      dispatch({
        type: 'UPDATE_CURRENCY',
        payload: {
          ...editingCurrency,
          code: code.toUpperCase(),
          symbol,
          name,
        },
      });
      // Update settings if this was the selected currency
      if (state.settings.currency === editingCurrency.code) {
        dispatch({
          type: 'UPDATE_SETTINGS',
          payload: {
            currency: code.toUpperCase(),
            currencySymbol: symbol,
          },
        });
      }
    } else {
      dispatch({
        type: 'ADD_CURRENCY',
        payload: {
          id: nanoid(),
          code: code.toUpperCase(),
          symbol,
          name,
          isDefault: false,
        },
      });
    }
    resetForm();
  };

  const startEditing = (currency: Currency) => {
    setEditingCurrency(currency);
    setCode(currency.code);
    setSymbol(currency.symbol);
    setName(currency.name);
    setShowForm(false);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingCurrency(null);
    setCode('');
    setSymbol('');
    setName('');
  };

  // Show loading while initializing
  if (currencies.length === 0 && isInitializing) {
    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Currencies</h3>
        <p className="text-sm text-gray-500">Initializing currencies...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Currencies</h3>
        <button
          onClick={() => { setShowForm(true); setEditingCurrency(null); setCode(''); setSymbol(''); setName(''); }}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <Plus size={16} />
          Add Currency
        </button>
      </div>

      {(showForm || editingCurrency) && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">{editingCurrency ? 'Edit Currency' : 'New Currency'}</h4>
            <button type="button" onClick={resetForm} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g., USD)"
              maxLength={3}
              className="w-24 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
              required
            />
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="Symbol (e.g., $)"
              maxLength={5}
              className="w-20 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name (e.g., US Dollar)"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              {editingCurrency ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {currencies.map((currency) => (
          <div
            key={currency.id}
            className={`flex items-center justify-between py-2 px-3 rounded-lg ${
              state.settings.currency === currency.code ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg font-medium w-8">{currency.symbol}</span>
              <div>
                <span className="text-sm font-medium">{currency.code}</span>
                <span className="text-xs text-gray-500 ml-2">{currency.name}</span>
              </div>
              {state.settings.currency === currency.code && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Active</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => startEditing(currency)}
                className="p-1 text-gray-400 hover:text-blue-600"
              >
                <Edit2 size={14} />
              </button>
              <button
                onClick={() => handleDelete(currency)}
                className="p-1 text-gray-400 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AccountManager() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState<Account['type']>('credit_card');

  const accounts = state.accounts || [];

  const handleDelete = (account: Account) => {
    if (confirm(`Delete account "${account.name}"?`)) {
      dispatch({ type: 'DELETE_ACCOUNT', payload: account.id });
    }
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountName) return;

    dispatch({
      type: 'ADD_ACCOUNT',
      payload: {
        id: nanoid(),
        name: newAccountName,
        type: newAccountType,
        isDefault: false,
      },
    });
    setNewAccountName('');
    setShowForm(false);
  };

  const handleEditAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !newAccountName) return;

    dispatch({
      type: 'UPDATE_ACCOUNT',
      payload: {
        ...editingAccount,
        name: newAccountName,
        type: newAccountType,
      },
    });
    setEditingAccount(null);
    setNewAccountName('');
  };

  const startEditing = (account: Account) => {
    setEditingAccount(account);
    setNewAccountName(account.name);
    setNewAccountType(account.type);
    setShowForm(false);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingAccount(null);
    setNewAccountName('');
    setNewAccountType('credit_card');
  };

  const accountTypeLabels: Record<Account['type'], string> = {
    credit_card: 'Credit Card',
    debit_card: 'Debit Card',
    bank: 'Bank Account',
    cash: 'Cash',
    other: 'Other',
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Accounts & Cards</h3>
        <button
          onClick={() => { setShowForm(true); setEditingAccount(null); setNewAccountName(''); }}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <Plus size={16} />
          Add Account
        </button>
      </div>

      {(showForm || editingAccount) && (
        <form onSubmit={editingAccount ? handleEditAccount : handleAddAccount} className="bg-gray-50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">{editingAccount ? 'Edit Account' : 'New Account'}</h4>
            <button type="button" onClick={cancelForm} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              placeholder="Account name (e.g., Chase Sapphire)"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <select
              value={newAccountType}
              onChange={(e) => setNewAccountType(e.target.value as Account['type'])}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="credit_card">Credit Card</option>
              <option value="debit_card">Debit Card</option>
              <option value="bank">Bank Account</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              {editingAccount ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
          >
            <div>
              <span className="text-sm font-medium">{account.name}</span>
              <span className="text-xs text-gray-500 ml-2">
                ({accountTypeLabels[account.type]})
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => startEditing(account)}
                className="p-1 text-gray-400 hover:text-blue-600"
              >
                <Edit2 size={14} />
              </button>
              <button
                onClick={() => handleDelete(account)}
                className="p-1 text-gray-400 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {accounts.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-4">
            No accounts added yet.
          </p>
        )}
      </div>
    </div>
  );
}

function CategoryManager() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const expenseCategories = state.categories.filter((c) => c.type === 'expense');
  const incomeCategories = state.categories.filter((c) => c.type === 'income');

  const handleDelete = (category: Category) => {
    if (confirm(`Delete category "${category.name}"?`)) {
      dispatch({ type: 'DELETE_CATEGORY', payload: category.id });
    }
  };

  const startEditing = (category: Category) => {
    setEditingCategory(category);
    setShowForm(false);
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Categories</h3>
        <button
          onClick={() => { setShowForm(true); setEditingCategory(null); }}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <Plus size={16} />
          Add Category
        </button>
      </div>

      {(showForm || editingCategory) && (
        <CategoryForm
          category={editingCategory}
          onClose={() => {
            setShowForm(false);
            setEditingCategory(null);
          }}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-medium text-gray-500 mb-2">Expense Categories</h4>
          <div className="space-y-2">
            {expenseCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-sm">{cat.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => startEditing(cat)}
                    className="p-1 text-gray-400 hover:text-blue-600"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-medium text-gray-500 mb-2">Income Categories</h4>
          <div className="space-y-2">
            {incomeCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-sm">{cat.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => startEditing(cat)}
                    className="p-1 text-gray-400 hover:text-blue-600"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryForm({
  category,
  onClose,
}: {
  category: Category | null;
  onClose: () => void;
}) {
  const { dispatch } = useFinance();
  const [name, setName] = useState(category?.name || '');
  const [type, setType] = useState<TransactionType>(category?.type || 'expense');
  const [color, setColor] = useState(category?.color || '#6b7280');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    if (category) {
      dispatch({
        type: 'UPDATE_CATEGORY',
        payload: { ...category, name, type, color },
      });
    } else {
      dispatch({
        type: 'ADD_CATEGORY',
        payload: {
          id: nanoid(),
          name,
          type,
          color,
          isDefault: false,
        },
      });
    }
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-50 rounded-lg p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">
          {category ? 'Edit Category' : 'New Category'}
        </h4>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X size={16} />
        </button>
      </div>

      <div className="flex gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name"
          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as TransactionType)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          {category ? 'Save' : 'Add'}
        </button>
      </div>
    </form>
  );
}

function DataExport() {
  const { state, dispatch } = useFinance();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(state.transactions);
    downloadCsv(csv, `transactions-${getToday()}.csv`);
  };

  const handleExportBackup = () => {
    exportFullBackup(state);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const content = await file.text();
      const transactions = await parseTransactionsCsv(content);

      const validTransactions = transactions.filter(
        (t) => t.date && t.amount && t.type && t.category
      );

      if (validTransactions.length === 0) {
        alert('No valid transactions found in CSV');
        return;
      }

      const now = new Date().toISOString();
      validTransactions.forEach((t) => {
        dispatch({
          type: 'ADD_TRANSACTION',
          payload: {
            id: nanoid(),
            date: t.date!,
            amount: t.amount!,
            type: t.type!,
            category: t.category!,
            tags: [],
            account: '',
            description: t.description || '',
            paymentMethod: (t.paymentMethod as any) || 'other',
            createdAt: now,
            updatedAt: now,
          },
        });
      });

      alert(`Imported ${validTransactions.length} transactions`);
    } catch (error) {
      alert('Failed to import CSV. Please check the file format.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const data = JSON.parse(content) as AppData;

      if (!data.transactions || !data.categories || !data.settings) {
        alert('Invalid backup file');
        return;
      }

      if (confirm('This will replace all your current data. Continue?')) {
        dispatch({ type: 'IMPORT_DATA', payload: data });
        alert('Backup restored successfully');
      }
    } catch (error) {
      alert('Failed to import backup. Please check the file.');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Data Management</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-700">Export</h4>
          <button
            onClick={handleExportCsv}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={16} />
            Export Transactions (CSV)
          </button>
          <button
            onClick={handleExportBackup}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={16} />
            Full Backup (JSON)
          </button>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-700">Import</h4>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleImportCsv}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <Upload size={16} />
            {importing ? 'Importing...' : 'Import Transactions (CSV)'}
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            onClick={() => backupInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Upload size={16} />
            Restore Backup (JSON)
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        CSV format: date, type, amount, category, description, paymentMethod
      </p>
    </div>
  );
}
