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
import { AnalyticsTabs, type AnalyticsTab } from './AnalyticsTabs';
import { SummaryHeader } from './SummaryHeader';
import { BudgetOverviewCard } from './BudgetOverviewCard';
import { GoalProgressPanel } from './GoalProgressPanel';
import { TopTransactionsChart } from './charts/TopTransactionsChart';
import { AccountBreakdownChart } from './charts/AccountBreakdownChart';
import { InsightsPanel } from './insights/InsightsPanel';
import type { DateRange, AnalyticsFilters, ComparisonConfig, TransactionDetailContext, AIQueryMessage } from '../../types/analytics';
import { getDateRangeFromPreset, filterTransactions, calculateBudgetHealth } from '../../utils/analyticsUtils';

export function AnalyticsPage() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  // Tab state
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');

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

  // Budget health for context
  const budgetHealth = useMemo(
    () => calculateBudgetHealth(state.transactions, state.budgets, state.categories, dateRange),
    [state.transactions, state.budgets, state.categories, dateRange]
  );

  // Handle AI filter updates
  const handleAIFilterUpdate = useCallback((newFilters: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>) => {
    if (newFilters.dateRange) {
      const dr = newFilters.dateRange;
      if (dr.preset && dr.preset !== 'custom') {
        setDateRange(getDateRangeFromPreset(dr.preset));
      } else if (dr.start && dr.end) {
        setDateRange({
          start: dr.start instanceof Date ? dr.start : new Date(dr.start),
          end: dr.end instanceof Date ? dr.end : new Date(dr.end),
          preset: 'custom',
        });
      }
    }
    if (newFilters.categories !== undefined) setSelectedCategories(newFilters.categories);
    if (newFilters.tags !== undefined) setSelectedTags(newFilters.tags);
    if (newFilters.transactionType) setTransactionType(newFilters.transactionType);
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
    if (detailPanel.filters.account) {
      filtered = filtered.filter(t => t.account === detailPanel.filters.account);
    }
    if (detailPanel.filters.transactionIds) {
      filtered = filtered.filter(t => detailPanel.filters.transactionIds!.includes(t.id));
    }

    return filtered;
  }, [detailPanel, filteredTransactions]);

  // Get budget context for a category
  const getBudgetForCategory = useCallback((categoryName: string) => {
    return budgetHealth.budgetStatuses.find(s => s.categoryName === categoryName);
  }, [budgetHealth]);

  // Render tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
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

            {/* AI Insights Panel */}
            <InsightsPanel
              transactions={filteredTransactions}
              categories={state.categories}
              budgets={state.budgets}
              goals={state.goals}
              dateRange={dateRange}
              currencySymbol={currencySymbol}
              onFilterUpdate={handleAIFilterUpdate}
            />

            {/* Budget Overview */}
            {state.budgets.length > 0 && (
              <BudgetOverviewCard
                transactions={filteredTransactions}
                budgets={state.budgets}
                categories={state.categories}
                dateRange={dateRange}
                currencySymbol={currencySymbol}
                onCategoryClick={(category) => {
                  handleChartClick({
                    visible: true,
                    title: `${category} transactions`,
                    filters: { category },
                  });
                }}
              />
            )}

            {/* Top Transactions */}
            <TopTransactionsChart
              transactions={filteredTransactions}
              currencySymbol={currencySymbol}
              onTransactionClick={(transaction) => {
                handleChartClick({
                  visible: true,
                  title: `Transaction: ${transaction.description}`,
                  filters: { transactionIds: [transaction.id] },
                });
              }}
            />

            {/* Comparison Chart */}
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
          </div>
        );

      case 'spending':
        return (
          <div className="space-y-6">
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

            {/* Spending Trends */}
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
                budgets={state.budgets}
                currencySymbol={currencySymbol}
                type={transactionType === 'all' ? 'expense' : transactionType}
                dateRange={dateRange}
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

            {/* Account Breakdown */}
            <AccountBreakdownChart
              transactions={filteredTransactions}
              currencySymbol={currencySymbol}
              onSegmentClick={(account) => {
                handleChartClick({
                  visible: true,
                  title: `Transactions from ${account}`,
                  filters: { account },
                });
              }}
            />
          </div>
        );

      case 'income':
        return (
          <div className="space-y-6">
            {/* Goal Progress */}
            {state.goals.length > 0 && (
              <GoalProgressPanel
                goals={state.goals}
                transactions={filteredTransactions}
                currencySymbol={currencySymbol}
              />
            )}

            {/* Income Trends - reuse spending trends but filtered to income */}
            <SpendingTrendsChart
              transactions={filteredTransactions.filter(t => t.type === 'income')}
              dateRange={dateRange}
              currencySymbol={currencySymbol}
              onSegmentClick={(periodStart, periodEnd) => {
                handleChartClick({
                  visible: true,
                  title: `Income from ${periodStart.toLocaleDateString()} to ${periodEnd.toLocaleDateString()}`,
                  filters: { dateRange: { start: periodStart, end: periodEnd } },
                });
              }}
            />

            {/* Income by Category */}
            <CategoryBreakdownChart
              transactions={filteredTransactions}
              categories={state.categories}
              budgets={[]}
              currencySymbol={currencySymbol}
              type="income"
              onSegmentClick={(category) => {
                handleChartClick({
                  visible: true,
                  title: `${category} income`,
                  filters: { category },
                });
              }}
            />

            {/* Top Income Transactions */}
            <TopTransactionsChart
              transactions={filteredTransactions}
              type="income"
              currencySymbol={currencySymbol}
              onTransactionClick={(transaction) => {
                handleChartClick({
                  visible: true,
                  title: `Transaction: ${transaction.description}`,
                  filters: { transactionIds: [transaction.id] },
                });
              }}
            />
          </div>
        );

      case 'time':
        return (
          <div className="space-y-6">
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

            {/* Spending Trends with full date range */}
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

            {/* Comparison Chart */}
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
          </div>
        );

      default:
        return null;
    }
  };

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

      {/* Summary Header */}
      <SummaryHeader
        transactions={filteredTransactions}
        budgets={state.budgets}
        goals={state.goals}
        categories={state.categories}
        dateRange={dateRange}
        currencySymbol={currencySymbol}
      />

      {/* Tabs */}
      <AnalyticsTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Tab Content */}
      {renderTabContent()}

      {/* Transaction Detail Panel */}
      <TransactionDetailPanel
        visible={detailPanel.visible}
        title={detailPanel.title}
        transactions={detailTransactions}
        currencySymbol={currencySymbol}
        budgetContext={detailPanel.filters.category ? getBudgetForCategory(detailPanel.filters.category) : undefined}
        onClose={() => setDetailPanel({ visible: false, title: '', filters: {} })}
      />
    </div>
  );
}
