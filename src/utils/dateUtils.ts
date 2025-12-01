import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  isWithinInterval,
  subMonths,
  format,
  parseISO,
} from 'date-fns';

export type Period = 'week' | 'month' | 'year';

export function getDateRange(period: Period, referenceDate: Date = new Date()): { start: Date; end: Date } {
  switch (period) {
    case 'week':
      return {
        start: startOfWeek(referenceDate, { weekStartsOn: 0 }),
        end: endOfWeek(referenceDate, { weekStartsOn: 0 }),
      };
    case 'month':
      return {
        start: startOfMonth(referenceDate),
        end: endOfMonth(referenceDate),
      };
    case 'year':
      return {
        start: startOfYear(referenceDate),
        end: endOfYear(referenceDate),
      };
  }
}

export function isDateInRange(dateString: string, start: Date, end: Date): boolean {
  const date = parseISO(dateString);
  return isWithinInterval(date, { start, end });
}

export function getLast6Months(): { start: Date; end: Date }[] {
  const now = new Date();
  const months: { start: Date; end: Date }[] = [];

  for (let i = 5; i >= 0; i--) {
    const monthDate = subMonths(now, i);
    months.push({
      start: startOfMonth(monthDate),
      end: endOfMonth(monthDate),
    });
  }

  return months;
}

export function formatDateForInput(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatMonthYear(date: Date): string {
  return format(date, 'MMM yyyy');
}

export function getToday(): string {
  return format(new Date(), 'yyyy-MM-dd');
}
