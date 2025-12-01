import { useState, useEffect, useMemo } from 'react';
import { FileUp, Loader2, AlertCircle, Server } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { extractTransactionsFromPDF, checkServerHealth } from '../../services/pdfImport';
import { TransactionPreview } from './TransactionPreview';
import type { ExtractedTransaction } from '../../types';

interface PDFImportProps {
  onClose: () => void;
}

export function PDFImport({ onClose }: PDFImportProps) {
  const { state } = useFinance();
  const [file, setFile] = useState<File | null>(null);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedTransactions, setExtractedTransactions] = useState<ExtractedTransaction[] | null>(null);
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  const providers = state.aiProviders || [];
  const accounts = state.accounts || [];
  const { pdfImportProviderId } = state.settings;

  // Get PDF import-specific AI provider, or fall back to default
  const selectedProvider = useMemo(() => {
    // First try PDF import-specific provider
    if (pdfImportProviderId) {
      const pdfProvider = providers.find(p => p.id === pdfImportProviderId);
      if (pdfProvider) return pdfProvider;
    }
    // Fall back to default provider
    const defaultProvider = providers.find(p => p.isDefault);
    return defaultProvider || providers[0];
  }, [providers, pdfImportProviderId]);

  // Check server health on mount
  useEffect(() => {
    checkServerHealth().then(online => {
      setServerStatus(online ? 'online' : 'offline');
    });
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.type === 'application/pdf') {
      setFile(selected);
      setError(null);
    } else {
      setError('Please select a PDF file');
    }
  };

  const handleExtract = async () => {
    if (!file || !selectedProvider) return;

    setIsProcessing(true);
    setError(null);

    try {
      const transactions = await extractTransactionsFromPDF(
        file,
        selectedProvider,
        state.categories,
        state.tags || []
      );
      setExtractedTransactions(transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process PDF');
    } finally {
      setIsProcessing(false);
    }
  };

  // If we have extracted transactions, show the preview
  if (extractedTransactions) {
    return (
      <TransactionPreview
        transactions={extractedTransactions}
        account={selectedAccount || 'Unspecified'}
        onClose={() => {
          setExtractedTransactions(null);
          onClose();
        }}
        onBack={() => setExtractedTransactions(null)}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Import PDF Statement</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Server Status */}
        {serverStatus === 'offline' && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <Server size={18} />
            <div className="flex-1">
              <p className="text-sm font-medium">Proxy server is not running</p>
              <p className="text-xs mt-0.5">
                Start it with: <code className="bg-red-100 px-1 rounded">cd server && npm run dev</code>
              </p>
            </div>
          </div>
        )}

        {/* No providers warning */}
        {providers.length === 0 && (
          <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700">
            <AlertCircle size={18} />
            <div className="flex-1">
              <p className="text-sm font-medium">No AI providers configured</p>
              <p className="text-xs mt-0.5">
                Go to Settings → AI Providers to add one first.
              </p>
            </div>
          </div>
        )}

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            PDF Statement
          </label>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-colors">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            {file ? (
              <div className="text-center">
                <FileUp size={24} className="mx-auto text-blue-500 mb-2" />
                <p className="text-sm font-medium text-gray-700">{file.name}</p>
                <p className="text-xs text-gray-500">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            ) : (
              <div className="text-center">
                <FileUp size={24} className="mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Click to upload PDF</p>
                <p className="text-xs text-gray-400">or drag and drop</p>
              </div>
            )}
          </label>
        </div>

        {/* Account Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Link to Account
          </label>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select account</option>
            {accounts.map(a => (
              <option key={a.id} value={a.name}>{a.name}</option>
            ))}
          </select>
        </div>

        {/* AI Provider Info */}
        {selectedProvider && (
          <p className="text-xs text-gray-500">
            Using AI provider: <span className="font-medium">{selectedProvider.name}</span> ({selectedProvider.modelId})
          </p>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <AlertCircle size={18} />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-900"
          >
            Cancel
          </button>
          <button
            onClick={handleExtract}
            disabled={!file || !selectedProvider || !selectedAccount || isProcessing || serverStatus === 'offline'}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Processing...
              </>
            ) : (
              'Extract Transactions'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
