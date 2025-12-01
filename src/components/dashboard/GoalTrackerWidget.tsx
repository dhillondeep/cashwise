import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Target, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { calculateGoalProgress, calculateSummary } from '../../utils/analyticsUtils';

export function GoalTrackerWidget() {
  const { state } = useFinance();
  const { currencySymbol } = state.settings;

  const summary = useMemo(() => calculateSummary(state.transactions), [state.transactions]);
  const monthlySavings = summary.net > 0 ? summary.net : 0;

  const goalProgresses = useMemo(() => {
    return state.goals.map(goal => calculateGoalProgress(goal, monthlySavings));
  }, [state.goals, monthlySavings]);

  const activeGoals = goalProgresses.filter(g => !g.goal.isCompleted);
  const completedGoals = goalProgresses.filter(g => g.goal.isCompleted);

  if (state.goals.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-emerald-100 rounded-lg">
            <Target size={20} className="text-emerald-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Savings Goals</h3>
        </div>
        <div className="text-center py-6">
          <p className="text-gray-500 text-sm mb-3">No goals set yet</p>
          <Link
            to="/budget"
            className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-700 font-medium"
          >
            Create a goal
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-lg">
            <Target size={20} className="text-emerald-600" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">Savings Goals</h3>
            <p className="text-xs text-gray-500">
              {activeGoals.length} active · {completedGoals.length} completed
            </p>
          </div>
        </div>
        <Link
          to="/analytics"
          className="text-sm text-emerald-600 hover:text-emerald-700"
        >
          Details
        </Link>
      </div>

      <div className="space-y-4">
        {activeGoals.slice(0, 3).map(({ goal, progress, daysRemaining, isOnTrack }) => (
          <div key={goal.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900">{goal.name}</span>
                {!isOnTrack && daysRemaining !== null && daysRemaining < 30 && (
                  <span className="text-xs px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded">
                    Behind
                  </span>
                )}
              </div>
              <span className="text-sm text-gray-500">{progress.toFixed(0)}%</span>
            </div>
            
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  goal.isCompleted ? 'bg-green-500' : isOnTrack ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>
                {currencySymbol}{goal.currentAmount.toLocaleString()} of {currencySymbol}{goal.targetAmount.toLocaleString()}
              </span>
              {goal.deadline && (
                <span className="flex items-center gap-1">
                  <Clock size={10} />
                  {daysRemaining !== null && daysRemaining > 0 ? `${daysRemaining}d left` : 'Due'}
                </span>
              )}
            </div>
          </div>
        ))}

        {completedGoals.length > 0 && activeGoals.length < 3 && (
          <div className="pt-2 border-t border-gray-100">
            {completedGoals.slice(0, 3 - activeGoals.length).map(({ goal }) => (
              <div key={goal.id} className="flex items-center gap-2 py-1 text-green-600">
                <CheckCircle2 size={14} />
                <span className="text-sm">{goal.name}</span>
                <span className="text-xs text-green-500">Completed!</span>
              </div>
            ))}
          </div>
        )}

        {activeGoals.length > 3 && (
          <Link
            to="/analytics"
            className="flex items-center justify-center gap-1 text-sm text-emerald-600 hover:text-emerald-700 font-medium pt-2"
          >
            View all {activeGoals.length} goals
            <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </div>
  );
}

