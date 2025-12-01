import { useMemo } from 'react';
import { Target, Calendar, TrendingUp, CheckCircle2 } from 'lucide-react';
import type { Transaction, Goal } from '../../types';
import { calculateGoalProgress, calculateSummary, type GoalProgress } from '../../utils/analyticsUtils';
import { format } from 'date-fns';

interface GoalProgressPanelProps {
  goals: Goal[];
  transactions: Transaction[];
  currencySymbol: string;
}

export function GoalProgressPanel({
  goals,
  transactions,
  currencySymbol,
}: GoalProgressPanelProps) {
  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const monthlySavings = summary.net > 0 ? summary.net : 0;

  const goalProgresses = useMemo(() => {
    return goals.map(goal => calculateGoalProgress(goal, monthlySavings));
  }, [goals, monthlySavings]);

  const activeGoals = goalProgresses.filter(g => !g.goal.isCompleted);
  const completedGoals = goalProgresses.filter(g => g.goal.isCompleted);

  if (goals.length === 0) {
    return null;
  }

  const renderGoalCard = (goalProgress: GoalProgress) => {
    const { goal, progress, amountRemaining, daysRemaining, projectedCompletionDate, isOnTrack } = goalProgress;

    return (
      <div
        key={goal.id}
        className={`p-4 rounded-lg border ${
          goal.isCompleted
            ? 'bg-green-50/50 border-green-100'
            : isOnTrack
              ? 'bg-white border-gray-200'
              : 'bg-amber-50/50 border-amber-100'
        }`}
      >
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            {goal.isCompleted ? (
              <CheckCircle2 size={16} className="text-green-600" />
            ) : (
              <Target size={16} className={isOnTrack ? 'text-purple-600' : 'text-amber-600'} />
            )}
            <span className="text-sm font-medium text-gray-900">{goal.name}</span>
          </div>
          {!goal.isCompleted && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
              isOnTrack ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {isOnTrack ? 'On Track' : 'Behind'}
            </span>
          )}
        </div>

        {/* Progress Bar */}
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all ${
              goal.isCompleted ? 'bg-green-500' : isOnTrack ? 'bg-purple-500' : 'bg-amber-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">
            {currencySymbol}{goal.currentAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            <span className="text-gray-400"> / {currencySymbol}{goal.targetAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
          </span>
          <span className="font-medium text-gray-900">{progress.toFixed(0)}%</span>
        </div>

        {!goal.isCompleted && (
          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
            {amountRemaining > 0 && (
              <span>{currencySymbol}{amountRemaining.toLocaleString(undefined, { maximumFractionDigits: 0 })} to go</span>
            )}
            {daysRemaining !== null && goal.deadline && (
              <span className="flex items-center gap-1">
                <Calendar size={10} />
                {daysRemaining}d left
              </span>
            )}
            {projectedCompletionDate && (
              <span className="flex items-center gap-1">
                <TrendingUp size={10} />
                Est. {format(projectedCompletionDate, 'MMM yyyy')}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-50 rounded-lg">
            <Target size={18} className="text-emerald-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Savings Goals</h3>
            <p className="text-xs text-gray-500">
              {activeGoals.length} active · {completedGoals.length} completed
            </p>
          </div>
        </div>
        {monthlySavings > 0 && (
          <div className="text-right">
            <p className="text-sm font-semibold text-green-600">
              +{currencySymbol}{monthlySavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-gray-500">monthly savings</p>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {activeGoals.map(renderGoalCard)}
        {completedGoals.length > 0 && activeGoals.length > 0 && (
          <div className="pt-2">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Completed</p>
          </div>
        )}
        {completedGoals.map(renderGoalCard)}
      </div>
    </div>
  );
}

