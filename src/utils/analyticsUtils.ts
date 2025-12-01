import type { Transaction, Category, Tag } from '../types';
import type {
  DateRange,
  DatePreset,
  AnalyticsFilters,
  PeriodAggregate,
  CategoryAggregate,
  TagAggregate,
  TrendInfo,
  MonthComparison,
  AggregationPeriod,
  BurnRate,
} from '../types/analytics';
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  startOfQuarter,
  endOfQuarter,
  subDays,
  subMonths,
  subQuarters,
  subYears,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  parseISO,
  isWithinInterval,
  format,
  differenceInDays,
} from 'date-fns';

// =====================
// Date Range Helpers
// =====================

export function getDateRangeFromPreset(preset: DatePreset): DateRange {
  const now = new Date();

  switch (preset) {
    case 'last7days':
      return {
        start: startOfDay(subDays(now, 6)),
        end: endOfDay(now),
        preset,
      };
    case 'last30days':
      return {
        start: startOfDay(subDays(now, 29)),
        end: endOfDay(now),
        preset,
      };
    case 'thisMonth':
      return {
        start: startOfMonth(now),
        end: endOfMonth(now),
        preset,
      };
    case 'lastMonth':
      const lastMonth = subMonths(now, 1);
      return {
        start: startOfMonth(lastMonth),
        end: endOfMonth(lastMonth),
        preset,
      };
    case 'thisQuarter':
      return {
        start: startOfQuarter(now),
        end: endOfQuarter(now),
        preset,
      };
    case 'lastQuarter':
      const lastQuarter = subQuarters(now, 1);
      return {
        start: startOfQuarter(lastQuarter),
        end: endOfQuarter(lastQuarter),
        preset,
      };
    case 'ytd':
      return {
        start: startOfYear(now),
        end: endOfDay(now),
        preset,
      };
    case 'lastYear':
      const lastYear = subYears(now, 1);
      return {
        start: startOfYear(lastYear),
        end: endOfDay(subDays(startOfYear(now), 1)),
        preset,
      };
    case 'custom':
    default:
      return {
        start: startOfMonth(now),
        end: endOfMonth(now),
        preset: 'custom',
      };
  }
}

export function formatDateRangeLabel(range: DateRange): string {
  if (range.preset && range.preset !== 'custom') {
    const labels: Record<DatePreset, string> = {
      last7days: 'Last 7 Days',
      last30days: 'Last 30 Days',
      thisMonth: 'This Month',
      lastMonth: 'Last Month',
      thisQuarter: 'This Quarter',
      lastQuarter: 'Last Quarter',
      ytd: 'Year to Date',
      lastYear: 'Last Year',
      custom: 'Custom',
    };
    return labels[range.preset];
  }
  return `${format(range.start, 'MMM d, yyyy')} - ${format(range.end, 'MMM d, yyyy')}`;
}

// =====================
// Filter Transactions
// =====================

export function filterTransactions(
  transactions: Transaction[],
  filters: AnalyticsFilters
): Transaction[] {
  return transactions.filter((t) => {
    const date = parseISO(t.date);

    // Date range filter
    if (!isWithinInterval(date, { start: filters.dateRange.start, end: filters.dateRange.end })) {
      return false;
    }

    // Transaction type filter
    if (filters.transactionType !== 'all' && t.type !== filters.transactionType) {
      return false;
    }

    // Category filter (match any)
    if (filters.categories.length > 0 && !filters.categories.includes(t.category)) {
      return false;
    }

    // Tag filter (match any) - case-insensitive
    if (filters.tags.length > 0) {
      const transactionTags = (t.tags || []).map(tag => tag.toLowerCase());
      const filterTags = filters.tags.map(tag => tag.toLowerCase());
      if (!transactionTags.some((tag) => filterTags.includes(tag))) {
        return false;
      }
    }

    return true;
  });
}

// =====================
// Period Aggregation
// =====================

export function aggregateByPeriod(
  transactions: Transaction[],
  period: AggregationPeriod,
  dateRange: DateRange
): PeriodAggregate[] {
  // Get intervals based on period type
  let intervals: Date[];
  switch (period) {
    case 'day':
      intervals = eachDayOfInterval({ start: dateRange.start, end: dateRange.end });
      break;
    case 'week':
      intervals = eachWeekOfInterval({ start: dateRange.start, end: dateRange.end });
      break;
    case 'month':
      intervals = eachMonthOfInterval({ start: dateRange.start, end: dateRange.end });
      break;
  }

  return intervals.map((intervalStart) => {
    const intervalEnd =
      period === 'day'
        ? endOfDay(intervalStart)
        : period === 'week'
          ? endOfWeek(intervalStart)
          : endOfMonth(intervalStart);

    const periodTransactions = transactions.filter((t) => {
      const date = parseISO(t.date);
      return isWithinInterval(date, { start: intervalStart, end: intervalEnd });
    });

    const income = periodTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = periodTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      periodStart: intervalStart,
      periodEnd: intervalEnd,
      label:
        period === 'day'
          ? format(intervalStart, 'MMM d')
          : period === 'week'
            ? format(intervalStart, 'MMM d')
            : format(intervalStart, 'MMM yyyy'),
      income,
      expenses,
      net: income - expenses,
      transactionCount: periodTransactions.length,
    };
  });
}

// Determine best period granularity based on date range
export function getRecommendedPeriod(dateRange: DateRange): AggregationPeriod {
  const days = Math.ceil(
    (dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (days <= 31) return 'day';
  if (days <= 90) return 'week';
  return 'month';
}

// =====================
// Category Aggregation
// =====================

export function aggregateByCategory(
  transactions: Transaction[],
  categories: Category[],
  type: 'income' | 'expense' | 'all' = 'expense'
): CategoryAggregate[] {
  const filtered = type === 'all' ? transactions : transactions.filter((t) => t.type === type);

  const total = filtered.reduce((sum, t) => sum + t.amount, 0);

  const byCategory: Record<string, { amount: number; count: number }> = {};

  filtered.forEach((t) => {
    if (!byCategory[t.category]) {
      byCategory[t.category] = { amount: 0, count: 0 };
    }
    byCategory[t.category].amount += t.amount;
    byCategory[t.category].count += 1;
  });

  return Object.entries(byCategory)
    .map(([category, data]) => {
      const cat = categories.find((c) => c.name === category);
      return {
        category,
        color: cat?.color || '#6b7280',
        amount: data.amount,
        percentage: total > 0 ? (data.amount / total) * 100 : 0,
        transactionCount: data.count,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

// =====================
// Tag Aggregation
// =====================

export function aggregateByTag(transactions: Transaction[], tags: Tag[]): TagAggregate[] {
  const byTag: Record<string, { amount: number; categories: Set<string>; count: number }> = {};

  transactions.forEach((t) => {
    (t.tags || []).forEach((tagName) => {
      if (!byTag[tagName]) {
        byTag[tagName] = { amount: 0, categories: new Set(), count: 0 };
      }
      byTag[tagName].amount += t.amount;
      byTag[tagName].categories.add(t.category);
      byTag[tagName].count += 1;
    });
  });

  return Object.entries(byTag)
    .map(([tag, data]) => {
      const tagObj = tags.find((t) => t.name === tag);
      return {
        tag,
        color: tagObj?.color || '#6b7280',
        amount: data.amount,
        categories: Array.from(data.categories),
        transactionCount: data.count,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

// =====================
// Trend Calculations
// =====================

export function calculateTrend(current: number, previous: number): TrendInfo {
  if (previous === 0) {
    return {
      percentage: current > 0 ? 100 : 0,
      direction: current > 0 ? 'up' : 'flat',
    };
  }

  const percentage = ((current - previous) / previous) * 100;

  return {
    percentage: Math.abs(percentage),
    direction: percentage > 1 ? 'up' : percentage < -1 ? 'down' : 'flat',
  };
}

export function getMonthOverMonthComparison(
  transactions: Transaction[],
  months: number = 6
): MonthComparison[] {
  const now = new Date();
  const result: MonthComparison[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const monthStart = startOfMonth(subMonths(now, i));
    const monthEnd = endOfMonth(monthStart);

    const monthTransactions = transactions.filter((t) => {
      const date = parseISO(t.date);
      return isWithinInterval(date, { start: monthStart, end: monthEnd });
    });

    const income = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const prev = result[result.length - 1];

    result.push({
      month: format(monthStart, 'MMM yyyy'),
      monthDate: monthStart,
      income,
      expenses,
      net: income - expenses,
      incomeChange: prev ? calculateTrend(income, prev.income).percentage : undefined,
      expenseChange: prev ? calculateTrend(expenses, prev.expenses).percentage : undefined,
    });
  }

  return result;
}

// =====================
// Anomaly Detection
// =====================

export function detectAnomalies(
  transactions: Transaction[],
  thresholdMultiplier: number = 2
): Transaction[] {
  // Group by category
  const byCategory: Record<string, number[]> = {};

  transactions.forEach((t) => {
    if (!byCategory[t.category]) {
      byCategory[t.category] = [];
    }
    byCategory[t.category].push(t.amount);
  });

  // Calculate mean and std dev for each category
  const stats: Record<string, { mean: number; stdDev: number }> = {};

  Object.entries(byCategory).forEach(([category, amounts]) => {
    if (amounts.length < 3) {
      // Not enough data for meaningful stats
      stats[category] = { mean: amounts[0] || 0, stdDev: 0 };
      return;
    }
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const variance = amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;
    const stdDev = Math.sqrt(variance);
    stats[category] = { mean, stdDev };
  });

  // Find anomalies (transactions > threshold * stdDev from mean)
  return transactions.filter((t) => {
    const { mean, stdDev } = stats[t.category];
    if (stdDev === 0) return false; // Not enough variation
    return Math.abs(t.amount - mean) > thresholdMultiplier * stdDev;
  });
}

// =====================
// Summary Statistics
// =====================

export function calculateSummary(transactions: Transaction[]): {
  totalIncome: number;
  totalExpenses: number;
  net: number;
  avgTransaction: number;
  transactionCount: number;
} {
  const income = transactions.filter((t) => t.type === 'income');
  const expenses = transactions.filter((t) => t.type === 'expense');

  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);

  return {
    totalIncome,
    totalExpenses,
    net: totalIncome - totalExpenses,
    avgTransaction: transactions.length > 0 ? (totalIncome + totalExpenses) / transactions.length : 0,
    transactionCount: transactions.length,
  };
}

// =====================
// Comparison Helpers
// =====================

export function compareCategories(
  transactions: Transaction[],
  categories: Category[],
  categoryA: string,
  categoryB: string
): { categoryA: CategoryAggregate | null; categoryB: CategoryAggregate | null } {
  const allAggregates = aggregateByCategory(transactions, categories, 'all');

  return {
    categoryA: allAggregates.find((a) => a.category === categoryA) || null,
    categoryB: allAggregates.find((a) => a.category === categoryB) || null,
  };
}

export function compareTags(
  transactions: Transaction[],
  tags: Tag[],
  tagA: string,
  tagB: string
): { tagA: TagAggregate | null; tagB: TagAggregate | null } {
  const allAggregates = aggregateByTag(transactions, tags);

  return {
    tagA: allAggregates.find((a) => a.tag === tagA) || null,
    tagB: allAggregates.find((a) => a.tag === tagB) || null,
  };
}

export function comparePeriods(
  transactions: Transaction[],
  periodA: DateRange,
  periodB: DateRange
): {
  periodA: { income: number; expenses: number; net: number };
  periodB: { income: number; expenses: number; net: number };
} {
  const filterA: AnalyticsFilters = {
    dateRange: periodA,
    categories: [],
    tags: [],
    transactionType: 'all',
  };
  const filterB: AnalyticsFilters = {
    dateRange: periodB,
    categories: [],
    tags: [],
    transactionType: 'all',
  };

  const txA = filterTransactions(transactions, filterA);
  const txB = filterTransactions(transactions, filterB);

  const summaryA = calculateSummary(txA);
  const summaryB = calculateSummary(txB);

  return {
    periodA: {
      income: summaryA.totalIncome,
      expenses: summaryA.totalExpenses,
      net: summaryA.net,
    },
    periodB: {
      income: summaryB.totalIncome,
      expenses: summaryB.totalExpenses,
      net: summaryB.net,
    },
  };
}

// =====================
// Burn Rate Calculation
// =====================

export function calculateBurnRate(
  transactions: Transaction[],
  dateRange: DateRange
): BurnRate {
  // Filter to expenses only
  const expenses = transactions.filter((t) => t.type === 'expense');

  // Calculate total expenses in the date range
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);

  // Calculate number of days in the range
  const days = Math.max(1, differenceInDays(dateRange.end, dateRange.start) + 1);

  // Current period averages
  const dailyAverage = totalExpenses / days;
  const weeklyAverage = dailyAverage * 7;
  const monthlyProjected = dailyAverage * 30;

  // Calculate previous period for comparison
  const previousStart = subDays(dateRange.start, days);
  const previousEnd = subDays(dateRange.start, 1);

  const previousExpenses = transactions.filter((t) => {
    if (t.type !== 'expense') return false;
    const date = typeof t.date === 'string' ? parseISO(t.date) : t.date;
    return date >= previousStart && date <= previousEnd;
  });

  const previousTotal = previousExpenses.reduce((sum, t) => sum + t.amount, 0);
  const previousDaily = previousTotal / days;

  // Calculate trend
  let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
  let percentChange = 0;

  if (previousDaily > 0) {
    percentChange = ((dailyAverage - previousDaily) / previousDaily) * 100;

    if (percentChange > 5) {
      trend = 'increasing';
    } else if (percentChange < -5) {
      trend = 'decreasing';
    }
  }

  return {
    dailyAverage,
    weeklyAverage,
    monthlyProjected,
    trend,
    percentChange,
  };
}
