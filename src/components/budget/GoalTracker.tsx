import { useState } from 'react';
import { Plus, Trash2, X, Target, CheckCircle } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import type { Goal } from '../../types';

export function GoalTracker() {
  const { state, dispatch } = useFinance();
  const { currencySymbol } = state.settings;
  const [showForm, setShowForm] = useState(false);
  const [contributingTo, setContributingTo] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    if (confirm('Delete this goal?')) {
      dispatch({ type: 'DELETE_GOAL', payload: id });
    }
  };

  const activeGoals = state.goals.filter((g) => !g.isCompleted);
  const completedGoals = state.goals.filter((g) => g.isCompleted);

  return (
    <div className="space-y-6">
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
      >
        <Plus size={18} />
        Add Goal
      </button>

      {showForm && <GoalForm onClose={() => setShowForm(false)} />}

      {activeGoals.length === 0 && completedGoals.length === 0 ? (
        <div className="bg-white rounded-xl p-8 border border-gray-200 text-center text-gray-500">
          No savings goals yet. Create one to start tracking your progress.
        </div>
      ) : (
        <>
          {activeGoals.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-500 uppercase">Active Goals</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGoals.map((goal) => {
                  const percentage = Math.min(
                    (goal.currentAmount / goal.targetAmount) * 100,
                    100
                  );

                  return (
                    <div
                      key={goal.id}
                      className="bg-white rounded-xl p-5 border border-gray-200"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Target className="text-blue-500" size={20} />
                          <div>
                            <h3 className="font-medium text-gray-900">{goal.name}</h3>
                            {goal.deadline && (
                              <p className="text-xs text-gray-500">
                                Target: {new Date(goal.deadline).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDelete(goal.id)}
                          className="p-1 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="mb-3">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">
                            {formatCurrency(goal.currentAmount, currencySymbol)}
                          </span>
                          <span className="text-gray-500">
                            of {formatCurrency(goal.targetAmount, currencySymbol)}
                          </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-1 text-right">
                          {percentage.toFixed(0)}% complete
                        </p>
                      </div>

                      {contributingTo === goal.id ? (
                        <ContributeForm
                          goal={goal}
                          onClose={() => setContributingTo(null)}
                        />
                      ) : (
                        <button
                          onClick={() => setContributingTo(goal.id)}
                          className="w-full px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                        >
                          Add Contribution
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {completedGoals.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-500 uppercase">Completed</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="bg-green-50 rounded-xl p-5 border border-green-200"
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
                        onClick={() => handleDelete(goal.id)}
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

function GoalForm({ onClose }: { onClose: () => void }) {
  const { dispatch } = useFinance();
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount) return;

    dispatch({
      type: 'ADD_GOAL',
      payload: {
        id: nanoid(),
        name,
        targetAmount: parseFloat(targetAmount),
        currentAmount: 0,
        deadline: deadline || undefined,
        isCompleted: false,
        createdAt: new Date().toISOString(),
      },
    });
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl p-6 border border-gray-200 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">New Savings Goal</h3>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X size={20} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Goal Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Emergency Fund"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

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

        <div>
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

      <div className="flex justify-end gap-2">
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
          Create Goal
        </button>
      </div>
    </form>
  );
}

function ContributeForm({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const { dispatch } = useFinance();
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    const newAmount = goal.currentAmount + parseFloat(amount);
    const isCompleted = newAmount >= goal.targetAmount;

    dispatch({
      type: 'UPDATE_GOAL',
      payload: {
        ...goal,
        currentAmount: newAmount,
        isCompleted,
      },
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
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
      <button
        type="submit"
        className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
      >
        Add
      </button>
      <button
        type="button"
        onClick={onClose}
        className="px-3 py-2 text-gray-600 hover:text-gray-900"
      >
        Cancel
      </button>
    </form>
  );
}
