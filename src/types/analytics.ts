// Analytics-specific types

export type DatePreset =
  | 'last7days'
  | 'last30days'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'lastQuarter'
  | 'ytd'
  | 'lastYear'
  | 'custom';

export interface DateRange {
  start: Date;
  end: Date;
  preset?: DatePreset;
}

export interface AnalyticsFilters {
  dateRange: DateRange;
  categories: string[];
  tags: string[];
  transactionType: 'income' | 'expense' | 'all';
}

export interface ComparisonConfig {
  enabled: boolean;
  mode: 'categories' | 'tags' | 'periods';
  itemA: string | DateRange;
  itemB: string | DateRange;
}

export interface PeriodAggregate {
  periodStart: Date;
  periodEnd: Date;
  label: string;
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
}

export interface CategoryAggregate {
  category: string;
  color: string;
  amount: number;
  percentage: number;
  transactionCount: number;
  trend?: TrendInfo;
}

export interface TagAggregate {
  tag: string;
  color: string;
  amount: number;
  categories: string[];
  transactionCount: number;
}

export interface TrendInfo {
  percentage: number;
  direction: 'up' | 'down' | 'flat';
}

export interface MonthComparison {
  month: string;
  monthDate: Date;
  income: number;
  expenses: number;
  net: number;
  incomeChange?: number;
  expenseChange?: number;
}

// AI Query types
export interface AIQueryMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  filters?: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>;
}

export interface AIQueryRequest {
  query: string;
  currentFilters: AnalyticsFilters;
  comparison?: ComparisonConfig;
  availableCategories: string[];
  availableTags: string[];
  currencySymbol: string;
}

export interface AIQueryResponse {
  message: string;
  filters?: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>;
}

// Transaction detail panel context
export interface TransactionDetailContext {
  visible: boolean;
  title: string;
  filters: {
    category?: string;
    tag?: string;
    dateRange?: DateRange;
    account?: string;
    transactionIds?: string[];
  };
}

// Burn rate types
export interface BurnRate {
  dailyAverage: number;
  weeklyAverage: number;
  monthlyProjected: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  percentChange: number;
}

// Aggregation period types
export type AggregationPeriod = 'day' | 'week' | 'month';

// Chart display options
export type ChartType = 'line' | 'bar' | 'area';
