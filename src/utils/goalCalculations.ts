import { differenceInDays, differenceInMonths, differenceInWeeks, addMonths, format } from 'date-fns';
import type { Goal, GoalContribution, Transaction } from '../types';

export interface GoalStats {
  remainingAmount: number;
  percentComplete: number;
  daysRemaining: number | null;
  monthsRemaining: number | null;
  requiredMonthly: number | null;
  requiredWeekly: number | null;
  projectedCompletionDate: Date | null;
  isOnTrack: boolean | null;
  averageMonthlyContribution: number;
  totalContributions: number;
  contributionCount: number;
}

/**
 * Calculate comprehensive stats for a goal based on its contributions
 */
export function calculateGoalStats(
  goal: Goal,
  contributions: GoalContribution[]
): GoalStats {
  const remainingAmount = Math.max(0, goal.targetAmount - goal.currentAmount);
  const percentComplete = goal.targetAmount > 0 
    ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) 
    : 0;

  // Time-based calculations (if deadline exists)
  let daysRemaining: number | null = null;
  let monthsRemaining: number | null = null;
  let requiredMonthly: number | null = null;
  let requiredWeekly: number | null = null;

  if (goal.deadline) {
    const deadlineDate = new Date(goal.deadline);
    const today = new Date();
    daysRemaining = Math.max(0, differenceInDays(deadlineDate, today));
    monthsRemaining = Math.max(0, differenceInMonths(deadlineDate, today));
    
    if (monthsRemaining > 0) {
      requiredMonthly = remainingAmount / monthsRemaining;
    } else if (daysRemaining > 0) {
      requiredMonthly = remainingAmount; // Need full amount this month
    }

    const weeksRemaining = Math.max(0, differenceInWeeks(deadlineDate, today));
    if (weeksRemaining > 0) {
      requiredWeekly = remainingAmount / weeksRemaining;
    } else if (daysRemaining > 0) {
      requiredWeekly = remainingAmount;
    }
  }

  // Calculate average monthly contribution from history
  const goalContributions = contributions.filter(c => c.goalId === goal.id && c.amount > 0);
  const totalContributions = goalContributions.reduce((sum, c) => sum + c.amount, 0);
  const contributionCount = goalContributions.length;

  let averageMonthlyContribution = 0;
  let projectedCompletionDate: Date | null = null;

  if (goalContributions.length > 0) {
    // Calculate the span of contributions
    const dates = goalContributions.map(c => new Date(c.date).getTime());
    const firstDate = new Date(Math.min(...dates));
    const lastDate = new Date(Math.max(...dates));
    const monthSpan = Math.max(1, differenceInMonths(lastDate, firstDate) + 1);
    
    averageMonthlyContribution = totalContributions / monthSpan;

    // Project completion date based on average
    if (averageMonthlyContribution > 0 && remainingAmount > 0) {
      const monthsToComplete = remainingAmount / averageMonthlyContribution;
      projectedCompletionDate = addMonths(new Date(), Math.ceil(monthsToComplete));
    }
  }

  // Determine if on track
  let isOnTrack: boolean | null = null;
  if (goal.deadline && averageMonthlyContribution > 0 && requiredMonthly !== null) {
    isOnTrack = averageMonthlyContribution >= requiredMonthly * 0.9; // 90% threshold
  }

  return {
    remainingAmount,
    percentComplete,
    daysRemaining,
    monthsRemaining,
    requiredMonthly,
    requiredWeekly,
    projectedCompletionDate,
    isOnTrack,
    averageMonthlyContribution,
    totalContributions,
    contributionCount,
  };
}

/**
 * Calculate available savings based on transactions
 */
export function calculateAvailableSavings(
  transactions: Transaction[],
  startDate: Date,
  endDate: Date
): { income: number; expenses: number; available: number } {
  const periodTransactions = transactions.filter(t => {
    const date = new Date(t.date);
    return date >= startDate && date <= endDate;
  });

  const income = periodTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenses = periodTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    income,
    expenses,
    available: income - expenses,
  };
}

/**
 * Calculate total allocated to goals in a period
 */
export function calculateAllocatedToGoals(
  contributions: GoalContribution[],
  startDate: Date,
  endDate: Date
): number {
  return contributions
    .filter(c => {
      const date = new Date(c.date);
      return date >= startDate && date <= endDate && c.amount > 0;
    })
    .reduce((sum, c) => sum + c.amount, 0);
}

/**
 * Format projected date nicely
 */
export function formatProjectedDate(date: Date | null): string {
  if (!date) return 'Unknown';
  return format(date, 'MMM yyyy');
}

/**
 * Get status color based on goal progress
 */
export function getGoalStatusColor(stats: GoalStats): 'green' | 'yellow' | 'red' | 'gray' {
  if (stats.percentComplete >= 100) return 'green';
  if (stats.isOnTrack === null) return 'gray';
  if (stats.isOnTrack) return 'green';
  if (stats.percentComplete >= 50) return 'yellow';
  return 'red';
}

/**
 * Check if recurring contribution is due
 */
export function isRecurringDue(goal: Goal): boolean {
  if (!goal.recurringAmount || !goal.recurringFrequency) return false;
  
  const lastDate = goal.lastRecurringDate ? new Date(goal.lastRecurringDate) : null;
  const today = new Date();
  
  if (!lastDate) return true; // Never contributed
  
  if (goal.recurringFrequency === 'weekly') {
    return differenceInWeeks(today, lastDate) >= 1;
  } else {
    return differenceInMonths(today, lastDate) >= 1;
  }
}

