import { useState, useMemo, useCallback } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { DateRangePicker } from './DateRangePicker';
import { CategoryTagFilter } from './CategoryTagFilter';
import { SpendingTrendsChart } from './charts/SpendingTrendsChart';
import { CategoryBreakdownChart } from './charts/CategoryBreakdownChart';
import { MonthlyComparisonChart } from './charts/MonthlyComparisonChart';
import { TagAnalysisChart } from './charts/TagAnalysisChart';
import { ComparisonChart } from './charts/ComparisonChart';
import { AIQueryBar } from './AIQueryBar';
import { TransactionDetailPanel } from './TransactionDetailPanel';
import type { DateRange, AnalyticsFilters, ComparisonConfig, TransactionDetailContext, AIQueryMessage } from '../../types/analytics';
import { getDateRangeFromPreset, filterTransactions, calculateSummary, calculateBurnRate } from '../../utils/analyticsUtils';
import { TrendingUp, TrendingDown, DollarSign, Receipt, Flame } from 'lucide-react';

export function AnalyticsPage() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  // Filter state
  const [dateRange, setDateRange] = useState<DateRange>(() => getDateRangeFromPreset('last30days'));
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [transactionType, setTransactionType] = useState<'income' | 'expense' | 'all'>('all');

  // Comparison mode state
  const [comparison, setComparison] = useState<ComparisonConfig>({
    enabled: false,
    mode: 'categories',
    itemA: '',
    itemB: '',
  });

  // AI Query state
  const [queryMessages, setQueryMessages] = useState<AIQueryMessage[]>([]);

  // Transaction detail panel state
  const [detailPanel, setDetailPanel] = useState<TransactionDetailContext>({
    visible: false,
    title: '',
    filters: {},
  });

  // Build filters object
  const filters: AnalyticsFilters = useMemo(
    () => ({
      dateRange,
      categories: selectedCategories,
      tags: selectedTags,
      transactionType,
    }),
    [dateRange, selectedCategories, selectedTags, transactionType]
  );

  // Filter transactions
  const filteredTransactions = useMemo(
    () => filterTransactions(state.transactions, filters),
    [state.transactions, filters]
  );

  // Calculate summary
  const summary = useMemo(() => calculateSummary(filteredTransactions), [filteredTransactions]);

  // Calculate burn rate
  const burnRate = useMemo(
    () => calculateBurnRate(filteredTransactions, dateRange),
    [filteredTransactions, dateRange]
  );

  // Handle AI filter updates
  const handleAIFilterUpdate = useCallback((newFilters: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>) => {
    if (newFilters.dateRange) {
      const dr = newFilters.dateRange;
      // If AI returned a preset, convert it to proper DateRange with Date objects
      if (dr.preset && dr.preset !== 'custom') {
        setDateRange(getDateRangeFromPreset(dr.preset));
      } else if (dr.start && dr.end) {
        // Convert string dates to Date objects if needed
        setDateRange({
          start: dr.start instanceof Date ? dr.start : new Date(dr.start),
          end: dr.end instanceof Date ? dr.end : new Date(dr.end),
          preset: 'custom',
        });
      }
    }
    // Always apply categories if present (even empty array means clear filter)
    if (newFilters.categories !== undefined) setSelectedCategories(newFilters.categories);
    // Always apply tags if present (even empty array means clear filter)
    if (newFilters.tags !== undefined) setSelectedTags(newFilters.tags);
    if (newFilters.transactionType) setTransactionType(newFilters.transactionType);
    // Always apply comparison state if present (to properly disable it when not comparing)
    if (newFilters.comparison !== undefined) {
      setComparison({
        enabled: newFilters.comparison.enabled ?? false,
        mode: newFilters.comparison.mode || 'categories',
        itemA: typeof newFilters.comparison.itemA === 'string' ? newFilters.comparison.itemA : '',
        itemB: typeof newFilters.comparison.itemB === 'string' ? newFilters.comparison.itemB : '',
      });
    }
  }, []);

  // Handle chart segment click
  const handleChartClick = useCallback((context: TransactionDetailContext) => {
    setDetailPanel(context);
  }, []);

  // Get detail panel transactions
  const detailTransactions = useMemo(() => {
    if (!detailPanel.visible) return [];

    let filtered = filteredTransactions;

    if (detailPanel.filters.category) {
      filtered = filtered.filter(t => t.category === detailPanel.filters.category);
    }
    if (detailPanel.filters.tag) {
      filtered = filtered.filter(t => t.tags.includes(detailPanel.filters.tag!));
    }
    if (detailPanel.filters.dateRange) {
      const { start, end } = detailPanel.filters.dateRange;
      filtered = filtered.filter(t => {
        const date = new Date(t.date);
        return date >= start && date <= end;
      });
    }

    return filtered;
  }, [detailPanel, filteredTransactions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Analytics</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Deep insights into your financial data
          </p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* AI Query Bar */}
      <AIQueryBar
        messages={queryMessages}
        onMessagesChange={setQueryMessages}
        onFilterUpdate={handleAIFilterUpdate}
        currentFilters={filters}
        comparison={comparison}
        categories={state.categories}
        tags={state.tags || []}
        currencySymbol={currencySymbol}
      />

      {/* Filters */}
      <CategoryTagFilter
        selectedCategories={selectedCategories}
        selectedTags={selectedTags}
        onCategoriesChange={setSelectedCategories}
        onTagsChange={setSelectedTags}
        transactionType={transactionType}
        onTransactionTypeChange={setTransactionType}
        comparison={comparison}
        onComparisonChange={setComparison}
        categories={state.categories}
        tags={state.tags || []}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Income</p>
              <p className="text-lg font-semibold text-gray-900">
                {currencySymbol}
                {summary.totalIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <TrendingDown size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Expenses</p>
              <p className="text-lg font-semibold text-gray-900">
                {currencySymbol}
                {summary.totalExpenses.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${summary.net >= 0 ? 'bg-blue-100' : 'bg-amber-100'}`}>
              <DollarSign size={20} className={summary.net >= 0 ? 'text-blue-600' : 'text-amber-600'} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Net</p>
              <p className={`text-lg font-semibold ${summary.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {summary.net >= 0 ? '+' : ''}
                {currencySymbol}
                {summary.net.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-lg">
              <Receipt size={20} className="text-gray-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Transactions</p>
              <p className="text-lg font-semibold text-gray-900">{summary.transactionCount}</p>
            </div>
          </div>
        </div>

        {/* Burn Rate Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              burnRate.trend === 'increasing' ? 'bg-red-100' :
              burnRate.trend === 'decreasing' ? 'bg-green-100' : 'bg-gray-100'
            }`}>
              <Flame size={20} className={
                burnRate.trend === 'increasing' ? 'text-red-600' :
                burnRate.trend === 'decreasing' ? 'text-green-600' : 'text-gray-600'
              } />
            </div>
            <div>
              <p className="text-sm text-gray-500">Daily Burn</p>
              <p className="text-lg font-semibold text-gray-900">
                {currencySymbol}
                {burnRate.dailyAverage.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
              {burnRate.percentChange !== 0 && (
                <p className={`text-xs ${burnRate.trend === 'increasing' ? 'text-red-600' : 'text-green-600'}`}>
                  {burnRate.trend === 'increasing' ? '↑' : '↓'} {Math.abs(burnRate.percentChange).toFixed(0)}%
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Chart - shown when comparison mode is enabled */}
      {comparison.enabled && (
        <ComparisonChart
          transactions={state.transactions}
          categories={state.categories}
          tags={state.tags || []}
          comparison={comparison}
          dateRange={dateRange}
          currencySymbol={currencySymbol}
          onItemClick={(item) => {
            handleChartClick({
              visible: true,
              title: `${item} transactions`,
              filters: comparison.mode === 'categories' ? { category: item } : { tag: item },
            });
          }}
        />
      )}

      {/* Spending Trends Chart */}
      <SpendingTrendsChart
        transactions={filteredTransactions}
        dateRange={dateRange}
        currencySymbol={currencySymbol}
        onSegmentClick={(periodStart, periodEnd) => {
          handleChartClick({
            visible: true,
            title: `Transactions from ${periodStart.toLocaleDateString()} to ${periodEnd.toLocaleDateString()}`,
            filters: { dateRange: { start: periodStart, end: periodEnd } },
          });
        }}
      />

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryBreakdownChart
          transactions={filteredTransactions}
          categories={state.categories}
          currencySymbol={currencySymbol}
          type={transactionType === 'all' ? 'expense' : transactionType}
          onSegmentClick={(category) => {
            handleChartClick({
              visible: true,
              title: `${category} transactions`,
              filters: { category },
            });
          }}
        />
        <TagAnalysisChart
          transactions={filteredTransactions}
          tags={state.tags || []}
          currencySymbol={currencySymbol}
          onSegmentClick={(tag) => {
            handleChartClick({
              visible: true,
              title: `Transactions tagged "${tag}"`,
              filters: { tag },
            });
          }}
        />
      </div>

      {/* Monthly Comparison */}
      <MonthlyComparisonChart
        transactions={state.transactions}
        currencySymbol={currencySymbol}
        onSegmentClick={(monthDate) => {
          const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
          const end = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
          handleChartClick({
            visible: true,
            title: `Transactions in ${monthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}`,
            filters: { dateRange: { start, end } },
          });
        }}
      />

      {/* Transaction Detail Panel */}
      <TransactionDetailPanel
        visible={detailPanel.visible}
        title={detailPanel.title}
        transactions={detailTransactions}
        currencySymbol={currencySymbol}
        onClose={() => setDetailPanel({ visible: false, title: '', filters: {} })}
      />
    </div>
  );
}
