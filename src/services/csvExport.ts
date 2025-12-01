import Papa from 'papaparse';
import type { Transaction, AppData } from '../types';

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const data = transactions.map((t) => ({
    date: t.date,
    type: t.type,
    amount: t.amount,
    category: t.category,
    description: t.description,
    paymentMethod: t.paymentMethod,
  }));

  return Papa.unparse(data);
}

export function downloadCsv(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFullBackup(data: AppData): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `finance-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseTransactionsCsv(
  csvContent: string
): Promise<Partial<Transaction>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const transactions = results.data.map((row: any) => ({
          date: row.date,
          type: row.type as 'income' | 'expense',
          amount: parseFloat(row.amount),
          category: row.category,
          description: row.description || '',
          paymentMethod: row.paymentMethod || 'other',
        }));
        resolve(transactions);
      },
      error: (error) => reject(error),
    });
  });
}
