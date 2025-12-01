import { useState, useEffect, useRef } from 'react';
import { Plus, X, Target, CheckCircle, Trash2 } from 'lucide-react';
import { nanoid } from 'nanoid';
import { startOfMonth, endOfMonth } from 'date-fns';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import { isRecurringDue, calculateAvailableSavings, calculateAllocatedToGoals } from '../../utils/goalCalculations';
import type { Goal } from '../../types';
import { SavingsSummaryBanner } from './SavingsSummaryBanner';
import { GoalCard } from './GoalCard';
import { GoalDetailModal } from './GoalDetailModal';
import * as api from '../../services/api';

export function GoalTracker() {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [detailGoal, setDetailGoal] = useState<Goal | null>(null);

  const processedRecurringRef = useRef(false);

  // Process recurring contributions on mount
  useEffect(() => {
    if (processedRecurringRef.current) return;
    processedRecurringRef.current = true;

    const processRecurring = async () => {
      const now = new Date();
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);

      // Calculate available savings
      const { available } = calculateAvailableSavings(
        state.transactions,
        monthStart,
        monthEnd
      );

      const allocated = calculateAllocatedToGoals(
        state.goalContributions || [],
        monthStart,
        monthEnd
      );

      let unallocated = available - allocated;

      // Check each goal for due recurring contributions
      for (const goal of state.goals) {
        if (goal.isCompleted) continue;
        if (!isRecurringDue(goal)) continue;
        if (!goal.recurringAmount) continue;

        // Only process if we have enough unallocated savings
        if (unallocated < goal.recurringAmount) {
          console.log(`Skipping recurring for ${goal.name}: insufficient unallocated savings`);
          continue;
        }

        try {
          const result = await api.createGoalContribution(goal.id, {
            amount: goal.recurringAmount,
            type: 'recurring',
            note: `Auto-contribution (${goal.recurringFrequency})`,
            date: new Date().toISOString().split('T')[0],
          });

          // Update goal with new lastRecurringDate
          const updatedGoal = {
            ...result.goal,
            lastRecurringDate: new Date().toISOString(),
          };
          
          dispatch({ type: 'ADD_GOAL_CONTRIBUTION', payload: result.contribution });
          dispatch({ type: 'UPDATE_GOAL', payload: updatedGoal });
          
          // Update the goal on the server with lastRecurringDate
          await api.updateGoal(updatedGoal);

          unallocated -= goal.recurringAmount;

          console.log(`Processed recurring contribution for ${goal.name}: ${goal.recurringAmount}`);
        } catch (error) {
          console.error(`Failed to process recurring for ${goal.name}:`, error);
        }
      }
    };

    processRecurring();
  }, [state.goals, state.transactions, state.goalContributions, dispatch]);

  const handleDelete = (id: string) => {
    if (confirm('Delete this goal? All contribution history will be lost.')) {
      dispatch({ type: 'DELETE_GOAL', payload: id });
    }
  };

  const activeGoals = state.goals.filter((g) => !g.isCompleted);
  const completedGoals = state.goals.filter((g) => g.isCompleted);
  const contributions = state.goalContributions || [];

  return (
    <div className="space-y-6">
      {/* Savings Summary Banner */}
      <SavingsSummaryBanner />

      {/* Add Goal Button */}
      <button
        onClick={() => {
          setEditingGoal(null);
          setShowForm(true);
        }}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
      >
        <Plus size={18} />
        Add Goal
      </button>

      {/* Goal Form Modal */}
      {showForm && (
        <GoalForm 
          goal={editingGoal}
          onClose={() => {
            setShowForm(false);
            setEditingGoal(null);
          }} 
        />
      )}

      {/* Goal Detail Modal */}
      {detailGoal && (
        <GoalDetailModal
          goal={detailGoal}
          contributions={contributions}
          onClose={() => setDetailGoal(null)}
          onEdit={(goal) => {
            setDetailGoal(null);
            setEditingGoal(goal);
            setShowForm(true);
          }}
        />
      )}

      {activeGoals.length === 0 && completedGoals.length === 0 ? (
        <div className="bg-white rounded-xl p-8 border border-gray-200 text-center">
          <Target className="mx-auto mb-3 text-gray-300" size={48} />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No savings goals yet</h3>
          <p className="text-gray-500 mb-4">Create a goal to start tracking your progress toward financial milestones.</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            Create Your First Goal
          </button>
        </div>
      ) : (
        <>
          {/* Active Goals */}
          {activeGoals.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                Active Goals ({activeGoals.length})
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeGoals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    contributions={contributions}
                    onEdit={(g) => {
                      setEditingGoal(g);
                      setShowForm(true);
                    }}
                    onDelete={handleDelete}
                    onViewDetails={setDetailGoal}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Completed Goals */}
          {completedGoals.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                Completed ({completedGoals.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="bg-green-50 rounded-xl p-5 border border-green-200 cursor-pointer hover:bg-green-100 transition-colors"
                    onClick={() => setDetailGoal(goal)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="text-green-600" size={20} />
                        <div>
                          <h3 className="font-medium text-gray-900">{goal.name}</h3>
                          <p className="text-sm text-green-600">
                            {formatCurrency(goal.targetAmount, currencySymbol)} saved
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(goal.id);
                        }}
                        className="p-1 text-gray-400 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface GoalFormProps {
  goal?: Goal | null;
  onClose: () => void;
}

function GoalForm({ goal, onClose }: GoalFormProps) {
  const { dispatch } = useFinance();
  const [name, setName] = useState(goal?.name || '');
  const [targetAmount, setTargetAmount] = useState(goal?.targetAmount?.toString() || '');
  const [currentAmount, setCurrentAmount] = useState(goal?.currentAmount?.toString() || '0');
  const [deadline, setDeadline] = useState(goal?.deadline || '');
  const [recurringAmount, setRecurringAmount] = useState(goal?.recurringAmount?.toString() || '');
  const [recurringFrequency, setRecurringFrequency] = useState<'weekly' | 'monthly'>(
    goal?.recurringFrequency || 'monthly'
  );
  const [showRecurring, setShowRecurring] = useState(!!goal?.recurringAmount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount) return;

    const goalData: Goal = {
      id: goal?.id || nanoid(),
      name,
      targetAmount: parseFloat(targetAmount),
      currentAmount: parseFloat(currentAmount) || 0,
      deadline: deadline || undefined,
      isCompleted: (parseFloat(currentAmount) || 0) >= parseFloat(targetAmount),
      createdAt: goal?.createdAt || new Date().toISOString(),
      recurringAmount: showRecurring && recurringAmount ? parseFloat(recurringAmount) : undefined,
      recurringFrequency: showRecurring && recurringAmount ? recurringFrequency : undefined,
      lastRecurringDate: goal?.lastRecurringDate,
    };

    if (goal) {
      dispatch({ type: 'UPDATE_GOAL', payload: goalData });
    } else {
      dispatch({ type: 'ADD_GOAL', payload: goalData });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl p-6 max-w-lg w-full space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            {goal ? 'Edit Goal' : 'New Savings Goal'}
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Goal Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Emergency Fund, Vacation, New Car"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Amount
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {goal && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div className={goal ? '' : 'col-span-2'}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Date (optional)
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Recurring Section */}
          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showRecurring}
                onChange={(e) => setShowRecurring(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Set up recurring auto-save
              </span>
            </label>

            {showRecurring && (
              <div className="mt-3 grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={recurringAmount}
                    onChange={(e) => setRecurringAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Frequency
                  </label>
                  <select
                    value={recurringFrequency}
                    onChange={(e) => setRecurringFrequency(e.target.value as 'weekly' | 'monthly')}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-900"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            {goal ? 'Save Changes' : 'Create Goal'}
          </button>
        </div>
      </form>
    </div>
  );
}
