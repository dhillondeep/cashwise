import { LayoutDashboard, PieChart, TrendingUp, Calendar } from 'lucide-react';

export type AnalyticsTab = 'overview' | 'spending' | 'income' | 'time';

interface AnalyticsTabsProps {
  activeTab: AnalyticsTab;
  onTabChange: (tab: AnalyticsTab) => void;
}

const tabs: { id: AnalyticsTab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'spending', label: 'Spending', icon: PieChart },
  { id: 'income', label: 'Income & Savings', icon: TrendingUp },
  { id: 'time', label: 'Time Analysis', icon: Calendar },
];

export function AnalyticsTabs({ activeTab, onTabChange }: AnalyticsTabsProps) {
  return (
    <div className="border-b border-gray-200">
      <nav className="flex gap-6">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className={`flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === id
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
