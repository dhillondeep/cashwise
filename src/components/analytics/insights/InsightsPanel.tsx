import { useState, useMemo } from 'react';
import { Sparkles, Loader2, RefreshCw, X, ArrowRight, Lightbulb, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { useFinance } from '../../../context/FinanceContext';
import type { Transaction, Category, Budget, Goal } from '../../../types';
import type { DateRange, AnalyticsFilters, ComparisonConfig } from '../../../types/analytics';
import { calculateSummary, calculateBudgetHealth, detectAnomalies } from '../../../utils/analyticsUtils';

interface Insight {
  id: string;
  type: 'spending' | 'saving' | 'budget' | 'goal' | 'anomaly' | 'trend';
  title: string;
  description: string;
  action?: {
    label: string;
    filters?: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>;
  };
  severity: 'info' | 'warning' | 'success' | 'alert';
}

interface InsightsPanelProps {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  goals: Goal[];
  dateRange: DateRange;
  currencySymbol: string;
  onFilterUpdate?: (filters: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>) => void;
}

export function InsightsPanel({
  transactions,
  categories,
  budgets,
  goals,
  dateRange,
  currencySymbol,
  onFilterUpdate,
}: InsightsPanelProps) {
  const { state } = useFinance();
  const { analyticsProviderId } = state.settings;

  const aiConfig = useMemo(() => {
    if (analyticsProviderId) {
      const analyticsProvider = state.aiProviders?.find(p => p.id === analyticsProviderId);
      if (analyticsProvider) return analyticsProvider;
    }
    const defaultProvider = state.aiProviders?.find(p => p.isDefault);
    return defaultProvider || state.aiProviders?.[0];
  }, [state.aiProviders, analyticsProviderId]);

  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [aiInsights, setAiInsights] = useState<string | null>(null);

  const hasAIConfig = aiConfig?.apiKey && aiConfig?.modelId;

  // Generate local insights (no AI needed)
  const generateLocalInsights = (): Insight[] => {
    const localInsights: Insight[] = [];
    const summary = calculateSummary(transactions);
    const budgetHealth = calculateBudgetHealth(transactions, budgets, categories, dateRange);
    const anomalies = detectAnomalies(transactions);

    // Savings rate insight
    if (summary.totalIncome > 0) {
      const savingsRate = ((summary.totalIncome - summary.totalExpenses) / summary.totalIncome) * 100;
      if (savingsRate >= 20) {
        localInsights.push({
          id: 'savings-great',
          type: 'saving',
          title: 'Great savings rate!',
          description: `You're saving ${savingsRate.toFixed(0)}% of your income.`,
          severity: 'success',
        });
      } else if (savingsRate < 0) {
        localInsights.push({
          id: 'savings-negative',
          type: 'saving',
          title: 'Spending exceeds income',
          description: `You're spending ${Math.abs(savingsRate).toFixed(0)}% more than you earn.`,
          severity: 'alert',
        });
      }
    }

    // Budget alerts
    budgetHealth.budgetStatuses.forEach(status => {
      if (status.isOverBudget) {
        localInsights.push({
          id: `budget-over-${status.budget.id}`,
          type: 'budget',
          title: `${status.categoryName} over budget`,
          description: `${currencySymbol}${status.spent.toLocaleString()} of ${currencySymbol}${status.budget.amount.toLocaleString()} (${status.percentUsed.toFixed(0)}%)`,
          action: {
            label: 'View',
            filters: { categories: [status.categoryName] },
          },
          severity: 'alert',
        });
      } else if (status.isNearLimit) {
        localInsights.push({
          id: `budget-near-${status.budget.id}`,
          type: 'budget',
          title: `${status.categoryName} near limit`,
          description: `${status.percentUsed.toFixed(0)}% used, ${status.daysRemaining} days left`,
          action: {
            label: 'View',
            filters: { categories: [status.categoryName] },
          },
          severity: 'warning',
        });
      }
    });

    // Goal progress
    goals.filter(g => !g.isCompleted).forEach(goal => {
      const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
      if (progress >= 90 && progress < 100) {
        localInsights.push({
          id: `goal-almost-${goal.id}`,
          type: 'goal',
          title: `Almost there: ${goal.name}`,
          description: `${progress.toFixed(0)}% towards ${currencySymbol}${goal.targetAmount.toLocaleString()}`,
          severity: 'success',
        });
      }
    });

    // Anomaly detection
    if (anomalies.length > 0) {
      const topAnomaly = anomalies.sort((a, b) => b.amount - a.amount)[0];
      localInsights.push({
        id: 'anomaly-detected',
        type: 'anomaly',
        title: 'Unusual transaction',
        description: `${topAnomaly.description} (${currencySymbol}${topAnomaly.amount.toLocaleString()}) is unusually high`,
        action: {
          label: 'View',
          filters: { categories: [topAnomaly.category] },
        },
        severity: 'warning',
      });
    }

    // Top spending category
    const expensesByCategory: Record<string, number> = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
    });
    const topCategory = Object.entries(expensesByCategory).sort(([,a], [,b]) => b - a)[0];
    if (topCategory && summary.totalExpenses > 0) {
      const percentage = (topCategory[1] / summary.totalExpenses) * 100;
      localInsights.push({
        id: 'top-spending',
        type: 'spending',
        title: `Top: ${topCategory[0]}`,
        description: `${percentage.toFixed(0)}% of expenses (${currencySymbol}${topCategory[1].toLocaleString()})`,
        action: {
          label: 'View',
          filters: { categories: [topCategory[0]], transactionType: 'expense' },
        },
        severity: 'info',
      });
    }

    return localInsights;
  };

  // Generate AI insights
  const generateAIInsights = async () => {
    if (!hasAIConfig) return;

    setLoading(true);
    setIsExpanded(true);

    try {
      const summary = calculateSummary(transactions);
      const budgetHealth = calculateBudgetHealth(transactions, budgets, categories, dateRange);

      const context = {
        totalIncome: summary.totalIncome,
        totalExpenses: summary.totalExpenses,
        net: summary.net,
        transactionCount: summary.transactionCount,
        budgetStatus: budgetHealth.budgetStatuses.map(s => ({
          category: s.categoryName,
          spent: s.spent,
          budget: s.budget.amount,
          percentUsed: s.percentUsed,
        })),
        goals: goals.map(g => ({
          name: g.name,
          target: g.targetAmount,
          current: g.currentAmount,
          progress: g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0,
        })),
        dateRange: {
          start: dateRange.start.toISOString(),
          end: dateRange.end.toISOString(),
        },
      };

      const response = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: aiConfig.provider,
          modelId: aiConfig.modelId,
          baseUrl: aiConfig.baseUrl,
          apiKey: aiConfig.apiKey,
          transactionSummary: JSON.stringify(context, null, 2),
          budgetInfo: budgetHealth.budgetStatuses.map(s => `${s.categoryName}: ${s.spent}/${s.budget.amount}`).join('\n'),
          currencySymbol,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate AI insights');
      }

      const data = await response.json();
      setAiInsights(data.insights?.[0]?.text || data.answer || 'No additional insights available.');
    } catch (error) {
      console.error('Failed to generate AI insights:', error);
      setAiInsights('Unable to generate AI insights. Check your AI configuration.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateInsights = () => {
    const localInsights = generateLocalInsights();
    setInsights(localInsights);
    setIsExpanded(true);

    if (hasAIConfig) {
      generateAIInsights();
    }
  };

  const clearInsights = () => {
    setInsights([]);
    setAiInsights(null);
    setIsExpanded(false);
  };

  const getInsightIcon = (type: Insight['type']) => {
    switch (type) {
      case 'spending': return TrendingDown;
      case 'saving': return TrendingUp;
      case 'budget': return AlertTriangle;
      case 'goal': return Lightbulb;
      case 'anomaly': return AlertTriangle;
      default: return Lightbulb;
    }
  };

  const getSeverityStyles = (severity: Insight['severity']) => {
    switch (severity) {
      case 'success': return { bg: 'bg-green-50', border: 'border-green-100', text: 'text-green-800', icon: 'text-green-600' };
      case 'warning': return { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-800', icon: 'text-amber-600' };
      case 'alert': return { bg: 'bg-red-50', border: 'border-red-100', text: 'text-red-800', icon: 'text-red-600' };
      default: return { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-800', icon: 'text-blue-600' };
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-50 rounded-lg">
            <Sparkles size={18} className="text-purple-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Insights</h3>
            <p className="text-xs text-gray-500">
              {hasAIConfig ? 'AI-powered analysis' : 'Smart analysis'} of your finances
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isExpanded && insights.length > 0 && (
            <button
              onClick={clearInsights}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={16} />
            </button>
          )}
          <button
            onClick={handleGenerateInsights}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : insights.length > 0 ? (
              <RefreshCw size={14} />
            ) : (
              <Sparkles size={14} />
            )}
            {loading ? 'Analyzing...' : insights.length > 0 ? 'Refresh' : 'Generate Insights'}
          </button>
        </div>
      </div>

      {/* Insights Content */}
      {isExpanded && (insights.length > 0 || aiInsights) && (
        <div className="p-5">
          {/* Local Insights */}
          {insights.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {insights.slice(0, 6).map((insight) => {
                const Icon = getInsightIcon(insight.type);
                const styles = getSeverityStyles(insight.severity);
                return (
                  <div
                    key={insight.id}
                    className={`p-3 rounded-lg border ${styles.bg} ${styles.border}`}
                  >
                    <div className="flex items-start gap-2">
                      <Icon size={16} className={`${styles.icon} flex-shrink-0 mt-0.5`} />
                      <div className="flex-1 min-w-0">
                        <h4 className={`text-sm font-medium ${styles.text}`}>{insight.title}</h4>
                        <p className={`text-xs ${styles.text} opacity-80 mt-0.5`}>{insight.description}</p>
                        {insight.action && onFilterUpdate && (
                          <button
                            onClick={() => onFilterUpdate(insight.action!.filters!)}
                            className={`flex items-center gap-1 text-xs font-medium mt-2 ${styles.text} hover:underline`}
                          >
                            {insight.action.label}
                            <ArrowRight size={10} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* AI Insights */}
          {aiInsights && (
            <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-100">
              <div className="flex items-start gap-3">
                <Sparkles size={16} className="text-purple-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-purple-900 mb-1">AI Analysis</h4>
                  <p className="text-sm text-purple-800 whitespace-pre-wrap">{aiInsights}</p>
                </div>
              </div>
            </div>
          )}

          {loading && !aiInsights && (
            <div className="flex items-center justify-center py-4 text-gray-500">
              <Loader2 size={18} className="animate-spin mr-2" />
              <span className="text-sm">Generating AI insights...</span>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!isExpanded && (
        <div className="px-5 py-4 text-center text-gray-500 text-sm">
          Click "Generate Insights" to analyze your financial data
        </div>
      )}
    </div>
  );
}
