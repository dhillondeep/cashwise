import { useState, useMemo } from 'react';
import { X, Target, Calendar, TrendingUp, Clock, RefreshCw, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import { calculateGoalStats, formatProjectedDate, getGoalStatusColor } from '../../utils/goalCalculations';
import type { Goal, GoalContribution } from '../../types';
import * as api from '../../services/api';

interface GoalDetailModalProps {
  goal: Goal;
  contributions: GoalContribution[];
  onClose: () => void;
  onEdit: (goal: Goal) => void;
}

export function GoalDetailModal({ goal, contributions, onClose, onEdit }: GoalDetailModalProps) {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const goalContributions = contributions
    .filter(c => c.goalId === goal.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const stats = useMemo(() => 
    calculateGoalStats(goal, contributions),
    [goal, contributions]
  );

  const statusColor = getGoalStatusColor(stats);

  // Build chart data - cumulative over time
  const chartData = useMemo(() => {
    const sorted = [...goalContributions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    
    let cumulative = 0;
    return sorted.map(c => {
      cumulative += c.amount;
      return {
        date: format(new Date(c.date), 'MMM d'),
        amount: cumulative,
        contribution: c.amount,
      };
    });
  }, [goalContributions]);

  const handleDeleteContribution = async (id: string) => {
    setDeletingId(id);
    try {
      const result = await api.deleteGoalContribution(id);
      dispatch({ type: 'DELETE_GOAL_CONTRIBUTION', payload: id });
      dispatch({ type: 'UPDATE_GOAL', payload: result.goal });
    } catch (error) {
      console.error('Failed to delete contribution:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const statusColors = {
    green: 'text-green-600',
    yellow: 'text-yellow-600',
    red: 'text-red-600',
    gray: 'text-gray-600',
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${goal.isCompleted ? 'bg-green-100' : 'bg-blue-100'}`}>
                <Target className={goal.isCompleted ? 'text-green-600' : 'text-blue-600'} size={24} />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{goal.name}</h2>
                <p className={`text-sm ${statusColors[statusColor]}`}>
                  {goal.isCompleted ? '🎉 Goal Completed!' : `${stats.percentComplete.toFixed(0)}% complete`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onEdit(goal)}
                className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg"
              >
                Edit Goal
              </button>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Progress Section */}
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-900">
                {formatCurrency(goal.currentAmount, currencySymbol)}
              </span>
              <span className="text-gray-500">
                of {formatCurrency(goal.targetAmount, currencySymbol)}
              </span>
            </div>
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden mb-2">
              <div
                className={`h-full rounded-full transition-all ${
                  statusColor === 'green' ? 'bg-green-500' :
                  statusColor === 'yellow' ? 'bg-yellow-500' :
                  statusColor === 'red' ? 'bg-red-500' : 'bg-gray-400'
                }`}
                style={{ width: `${Math.min(100, stats.percentComplete)}%` }}
              />
            </div>
            <p className="text-sm text-gray-600">
              {formatCurrency(stats.remainingAmount, currencySymbol)} remaining to reach your goal
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {goal.deadline && (
              <div className="bg-white border border-gray-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                  <Calendar size={12} />
                  Deadline
                </div>
                <div className="font-semibold text-gray-900">
                  {format(new Date(goal.deadline), 'MMM d, yyyy')}
                </div>
                {stats.daysRemaining !== null && (
                  <div className="text-xs text-gray-500">{stats.daysRemaining} days left</div>
                )}
              </div>
            )}

            {stats.requiredMonthly !== null && stats.requiredMonthly > 0 && (
              <div className="bg-white border border-gray-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                  <TrendingUp size={12} />
                  Required/Month
                </div>
                <div className="font-semibold text-gray-900">
                  {formatCurrency(stats.requiredMonthly, currencySymbol)}
                </div>
              </div>
            )}

            {stats.projectedCompletionDate && !goal.isCompleted && (
              <div className="bg-white border border-gray-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                  <Clock size={12} />
                  Projected
                </div>
                <div className="font-semibold text-gray-900">
                  {formatProjectedDate(stats.projectedCompletionDate)}
                </div>
                {stats.isOnTrack !== null && (
                  <div className={`text-xs ${stats.isOnTrack ? 'text-green-600' : 'text-yellow-600'}`}>
                    {stats.isOnTrack ? '✓ On track' : '⚠ Behind schedule'}
                  </div>
                )}
              </div>
            )}

            {goal.recurringAmount && (
              <div className="bg-white border border-gray-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                  <RefreshCw size={12} />
                  Auto-Save
                </div>
                <div className="font-semibold text-gray-900">
                  {formatCurrency(goal.recurringAmount, currencySymbol)}
                </div>
                <div className="text-xs text-gray-500">
                  per {goal.recurringFrequency === 'weekly' ? 'week' : 'month'}
                </div>
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-gray-500 text-xs mb-1">Avg Monthly</div>
              <div className="font-semibold text-gray-900">
                {formatCurrency(stats.averageMonthlyContribution, currencySymbol)}
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-gray-500 text-xs mb-1">Total Added</div>
              <div className="font-semibold text-gray-900">
                {formatCurrency(stats.totalContributions, currencySymbol)}
              </div>
              <div className="text-xs text-gray-500">{stats.contributionCount} contributions</div>
            </div>
          </div>

          {/* Progress Chart */}
          {chartData.length > 1 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">Progress Over Time</h3>
              <div className="h-48 bg-white border border-gray-200 rounded-lg p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11 }} 
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 11 }} 
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `${currencySymbol}${value}`}
                    />
                    <Tooltip 
                      formatter={(value: number) => [formatCurrency(value, currencySymbol), 'Total']}
                      labelStyle={{ color: '#374151' }}
                      contentStyle={{ 
                        borderRadius: '8px', 
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}
                    />
                    <ReferenceLine 
                      y={goal.targetAmount} 
                      stroke="#10b981" 
                      strokeDasharray="5 5"
                      label={{ value: 'Goal', fill: '#10b981', fontSize: 11 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Contribution History */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3">Contribution History</h3>
            {goalContributions.length === 0 ? (
              <div className="bg-gray-50 rounded-lg p-6 text-center text-gray-500">
                No contributions yet. Start saving towards your goal!
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-64 overflow-y-auto">
                {goalContributions.map((contribution) => (
                  <div key={contribution.id} className="flex items-center justify-between p-3 hover:bg-gray-50">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        contribution.amount >= 0 ? 'bg-green-500' : 'bg-red-500'
                      }`} />
                      <div>
                        <div className={`font-medium ${
                          contribution.amount >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {contribution.amount >= 0 ? '+' : ''}
                          {formatCurrency(contribution.amount, currencySymbol)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {format(new Date(contribution.date), 'MMM d, yyyy')}
                          {contribution.note && ` • ${contribution.note}`}
                          {contribution.type !== 'manual' && (
                            <span className="ml-1 px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">
                              {contribution.type}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteContribution(contribution.id)}
                      disabled={deletingId === contribution.id}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

