import { useState, useMemo } from 'react';
import { Sparkles, Send, Loader2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { processAIBulkEdit } from '../../services/aiBulkEdit';
import type { AIBulkEditResponse } from '../../types';

interface AIBulkEditorProps {
  onPreviewChanges: (response: AIBulkEditResponse) => void;
}

const EXAMPLE_PROMPTS = [
  'Add "Coffee" tag to all Starbucks transactions',
  'Add "Food Delivery" tag to all DoorDash orders',
  'Change category to Entertainment for all Netflix transactions',
  'Add "Recurring" tag to all subscription transactions',
  'Add "Work Expense" tag to all Uber transactions',
];

export function AIBulkEditor({ onPreviewChanges }: AIBulkEditorProps) {
  const { state } = useFinance();
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  // Get AI provider config
  const aiConfig = useMemo(() => {
    const { analyticsProviderId } = state.settings;
    if (analyticsProviderId) {
      const provider = state.aiProviders?.find(p => p.id === analyticsProviderId);
      if (provider) return provider;
    }
    const defaultProvider = state.aiProviders?.find(p => p.isDefault);
    return defaultProvider || state.aiProviders?.[0];
  }, [state.aiProviders, state.settings]);

  const hasAIConfig = aiConfig?.apiKey && aiConfig?.modelId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || !hasAIConfig || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await processAIBulkEdit(
        {
          provider: aiConfig.provider,
          modelId: aiConfig.modelId,
          baseUrl: aiConfig.baseUrl,
          apiKey: aiConfig.apiKey,
        },
        query.trim(),
        state.transactions,
        state.categories,
        state.tags || []
      );

      if (response.changes.length === 0) {
        setError(response.message || 'No matching transactions found. Try a different query.');
      } else {
        onPreviewChanges(response);
        setQuery('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process request');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setQuery(example);
  };

  if (!hasAIConfig) {
    return (
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-200 p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Sparkles size={20} className="text-purple-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">AI Bulk Editor</p>
            <p className="text-xs text-gray-500">
              Configure an AI provider in Settings to use natural language bulk editing
            </p>
          </div>
          <a
            href="/settings"
            className="px-3 py-1.5 text-sm font-medium text-purple-600 hover:text-purple-700 hover:bg-purple-100 rounded-lg transition-colors"
          >
            Configure
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-200 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-purple-100/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-purple-600" />
          <span className="text-sm font-medium text-gray-900">AI Bulk Editor</span>
          <span className="text-xs text-gray-500">— Edit multiple transactions with natural language</span>
        </div>
        {isExpanded ? (
          <ChevronUp size={18} className="text-gray-400" />
        ) : (
          <ChevronDown size={18} className="text-gray-400" />
        )}
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          {/* Input form */}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Describe what you want to change (e.g., 'Add Coffee tag to all Starbucks purchases')"
              className="flex-1 px-4 py-2.5 bg-white border border-purple-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Apply with AI
                </>
              )}
            </button>
          </form>

          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {/* Example prompts */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-500">Try:</span>
            {EXAMPLE_PROMPTS.slice(0, 3).map((example) => (
              <button
                key={example}
                onClick={() => handleExampleClick(example)}
                disabled={isLoading}
                className="text-xs px-2.5 py-1 bg-white border border-purple-200 text-purple-700 rounded-full hover:bg-purple-50 transition-colors disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

