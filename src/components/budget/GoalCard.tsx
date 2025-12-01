import { useState, useMemo } from 'react';
import { Target, Trash2, Edit2, ChevronDown, ChevronUp, Plus, Minus, TrendingUp, Calendar, RefreshCw, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import { calculateGoalStats, formatProjectedDate, getGoalStatusColor } from '../../utils/goalCalculations';
import type { Goal, GoalContribution } from '../../types';
import * as api from '../../services/api';

interface GoalCardProps {
  goal: Goal;
  contributions: GoalContribution[];
  onEdit: (goal: Goal) => void;
  onDelete: (id: string) => void;
  onViewDetails: (goal: Goal) => void;
}

export function GoalCard({ goal, contributions, onEdit, onDelete, onViewDetails }: GoalCardProps) {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [isExpanded, setIsExpanded] = useState(false);
  const [showContributeForm, setShowContributeForm] = useState(false);
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stats = useMemo(() => 
    calculateGoalStats(goal, contributions),
    [goal, contributions]
  );

  const statusColor = getGoalStatusColor(stats);
  const recentContributions = contributions
    .filter(c => c.goalId === goal.id)
    .slice(0, 3);

  const handleContribute = async (isWithdraw: boolean) => {
    if (!amount || isSubmitting) return;
    
    const contributionAmount = isWithdraw ? -Math.abs(parseFloat(amount)) : Math.abs(parseFloat(amount));
    
    setIsSubmitting(true);
    try {
      const result = await api.createGoalContribution(goal.id, {
        amount: contributionAmount,
        type: 'manual',
        note: note || undefined,
        date: new Date().toISOString().split('T')[0],
      });

      // Update local state
      dispatch({ type: 'ADD_GOAL_CONTRIBUTION', payload: result.contribution });
      dispatch({ type: 'UPDATE_GOAL', payload: result.goal });

      // Reset form
      setAmount('');
      setNote('');
      setShowContributeForm(false);
      setShowWithdrawForm(false);
    } catch (error) {
      console.error('Failed to add contribution:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusColors = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
    gray: 'bg-gray-400',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${goal.isCompleted ? 'bg-green-100' : 'bg-blue-100'}`}>
              <Target className={goal.isCompleted ? 'text-green-600' : 'text-blue-600'} size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{goal.name}</h3>
              {goal.deadline && (
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <Calendar size={12} />
                  Target: {format(new Date(goal.deadline), 'MMM d, yyyy')}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(goal)}
              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
            >
              <Edit2 size={16} />
            </button>
            <button
              onClick={() => onDelete(goal.id)}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-3">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium text-gray-900">
              {formatCurrency(goal.currentAmount, currencySymbol)}
            </span>
            <span className="text-gray-500">
              of {formatCurrency(goal.targetAmount, currencySymbol)}
            </span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${statusColors[statusColor]} rounded-full transition-all duration-500`}
              style={{ width: `${Math.min(100, stats.percentComplete)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{stats.percentComplete.toFixed(0)}% complete</span>
            <span>{formatCurrency(stats.remainingAmount, currencySymbol)} remaining</span>
          </div>
        </div>

        {/* Smart insights row */}
        <div className="flex flex-wrap gap-2 mb-3">
          {stats.requiredMonthly !== null && stats.requiredMonthly > 0 && (
            <div className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full flex items-center gap-1">
              <TrendingUp size={12} />
              {formatCurrency(stats.requiredMonthly, currencySymbol)}/mo needed
            </div>
          )}
          {stats.projectedCompletionDate && !goal.isCompleted && (
            <div className={`px-2 py-1 text-xs rounded-full flex items-center gap-1 ${
              stats.isOnTrack ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'
            }`}>
              <Clock size={12} />
              Est. {formatProjectedDate(stats.projectedCompletionDate)}
            </div>
          )}
          {goal.recurringAmount && goal.recurringFrequency && (
            <div className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded-full flex items-center gap-1">
              <RefreshCw size={12} />
              {formatCurrency(goal.recurringAmount, currencySymbol)}/{goal.recurringFrequency === 'monthly' ? 'mo' : 'wk'}
            </div>
          )}
        </div>

        {/* Action buttons */}
        {!goal.isCompleted && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowContributeForm(true);
                setShowWithdrawForm(false);
              }}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-1"
            >
              <Plus size={16} />
              Add
            </button>
            <button
              onClick={() => {
                setShowWithdrawForm(true);
                setShowContributeForm(false);
              }}
              className="flex-1 px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center gap-1"
            >
              <Minus size={16} />
              Withdraw
            </button>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-3 py-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        )}

        {/* Contribute/Withdraw form */}
        {(showContributeForm || showWithdrawForm) && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg space-y-2">
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount"
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional)"
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleContribute(showWithdrawForm)}
                disabled={!amount || isSubmitting}
                className={`flex-1 px-3 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 ${
                  showWithdrawForm ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {isSubmitting ? 'Saving...' : showWithdrawForm ? 'Withdraw' : 'Add Contribution'}
              </button>
              <button
                onClick={() => {
                  setShowContributeForm(false);
                  setShowWithdrawForm(false);
                  setAmount('');
                  setNote('');
                }}
                className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Expanded section */}
      {isExpanded && (
        <div className="border-t border-gray-100 px-5 py-4 bg-gray-50">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-sm font-medium text-gray-700">Recent Activity</h4>
            <button
              onClick={() => onViewDetails(goal)}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              View Full History
            </button>
          </div>
          
          {recentContributions.length === 0 ? (
            <p className="text-sm text-gray-500">No contributions yet</p>
          ) : (
            <div className="space-y-2">
              {recentContributions.map((contribution) => (
                <div key={contribution.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className={contribution.amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {contribution.amount >= 0 ? '+' : ''}
                      {formatCurrency(contribution.amount, currencySymbol)}
                    </span>
                    {contribution.note && (
                      <span className="text-gray-400">• {contribution.note}</span>
                    )}
                  </div>
                  <span className="text-gray-400 text-xs">
                    {format(new Date(contribution.date), 'MMM d')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Stats summary */}
          <div className="mt-4 pt-3 border-t border-gray-200 grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-500">Avg Monthly:</span>
              <span className="ml-2 font-medium">
                {formatCurrency(stats.averageMonthlyContribution, currencySymbol)}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Total Added:</span>
              <span className="ml-2 font-medium">
                {formatCurrency(stats.totalContributions, currencySymbol)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

