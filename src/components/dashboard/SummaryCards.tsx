import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import { getDateRange, isDateInRange, type Period } from '../../utils/dateUtils';

interface SummaryCardsProps {
  period: Period;
}

export function SummaryCards({ period }: SummaryCardsProps) {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const { income, expenses, balance } = useMemo(() => {
    const { start, end } = getDateRange(period);

    const filtered = state.transactions.filter((t) =>
      isDateInRange(t.date, start, end)
    );

    const income = filtered
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = filtered
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return { income, expenses, balance: income - expenses };
  }, [state.transactions, period]);

  const cards = [
    {
      label: 'Income',
      value: income,
      icon: TrendingUp,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Expenses',
      value: expenses,
      icon: TrendingDown,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      label: 'Balance',
      value: balance,
      icon: Wallet,
      color: balance >= 0 ? 'text-blue-600' : 'text-red-600',
      bg: balance >= 0 ? 'bg-blue-50' : 'bg-red-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map(({ label, value, icon: Icon, color, bg }) => (
        <div
          key={label}
          className="bg-white rounded-xl p-6 border border-gray-200"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">{label}</p>
              <p className={`text-2xl font-semibold ${color}`}>
                {label === 'Balance' && value < 0 ? '-' : ''}
                {formatCurrency(value, currencySymbol)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${bg}`}>
              <Icon className={color} size={24} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
