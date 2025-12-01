import { useState, useRef, useEffect, useMemo } from 'react';
import { Send, Sparkles, Loader2, X } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { queryVisualization } from '../../services/aiInsights';
import type { AnalyticsFilters, ComparisonConfig, AIQueryMessage } from '../../types/analytics';
import type { Category, Tag } from '../../types';

interface AIQueryBarProps {
  messages: AIQueryMessage[];
  onMessagesChange: (messages: AIQueryMessage[]) => void;
  onFilterUpdate: (filters: Partial<AnalyticsFilters & { comparison?: ComparisonConfig }>) => void;
  currentFilters: AnalyticsFilters;
  comparison: ComparisonConfig;
  categories: Category[];
  tags: Tag[];
  currencySymbol: string;
}

const SUGGESTED_QUERIES = [
  'Show me food expenses for this month',
  'Compare food vs transport spending',
  'What are my top expense categories?',
  'Show spending trends for the last 3 months',
];

export function AIQueryBar({
  messages,
  onMessagesChange,
  onFilterUpdate,
  currentFilters,
  comparison,
  categories,
  tags,
  currencySymbol,
}: AIQueryBarProps) {
  const { state } = useFinance();
  const { analyticsProviderId } = state.settings;

  // Get analytics-specific AI provider, or fall back to default
  const aiConfig = useMemo(() => {
    if (analyticsProviderId) {
      const analyticsProvider = state.aiProviders?.find(p => p.id === analyticsProviderId);
      if (analyticsProvider) return analyticsProvider;
    }
    const defaultProvider = state.aiProviders?.find(p => p.isDefault);
    return defaultProvider || state.aiProviders?.[0];
  }, [state.aiProviders, analyticsProviderId]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const hasAIConfig = aiConfig?.apiKey && aiConfig?.modelId;

  useEffect(() => {
    if (messages.length > 0 && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages]);

  const handleSubmit = async (query: string) => {
    if (!query.trim() || !hasAIConfig || loading) return;

    const userMessage: AIQueryMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query.trim(),
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    onMessagesChange(newMessages);
    setInput('');
    setLoading(true);
    setIsExpanded(true);

    try {
      const response = await queryVisualization(
        {
          provider: aiConfig.provider,
          modelId: aiConfig.modelId,
          baseUrl: aiConfig.baseUrl,
          apiKey: aiConfig.apiKey,
        },
        {
          query: query.trim(),
          currentFilters,
          comparison,
          availableCategories: categories.map(c => c.name),
          availableTags: tags.map(t => t.name),
          currencySymbol,
        }
      );

      const assistantMessage: AIQueryMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.message,
        timestamp: new Date(),
        filters: response.filters,
      };

      onMessagesChange([...newMessages, assistantMessage]);

      // Apply filters if provided
      if (response.filters) {
        onFilterUpdate(response.filters);
      }
    } catch (err) {
      const errorMessage: AIQueryMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `Sorry, I couldn't process that request. ${err instanceof Error ? err.message : 'Please try again.'}`,
        timestamp: new Date(),
      };
      onMessagesChange([...newMessages, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit(input);
  };

  const clearMessages = () => {
    onMessagesChange([]);
    setIsExpanded(false);
  };

  if (!hasAIConfig) {
    return (
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-200 p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Sparkles size={20} className="text-purple-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">AI-Powered Analytics</p>
            <p className="text-xs text-gray-500">
              Configure an AI provider in Settings to ask questions about your finances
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
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-50 to-blue-50 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-purple-600" />
          <span className="text-sm font-medium text-gray-900">Ask AI about your finances</span>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearMessages}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
            title="Clear conversation"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Messages */}
      {isExpanded && messages.length > 0 && (
        <div className="max-h-48 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 ${
                  message.role === 'user'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-900'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                {message.filters && (
                  <div className="mt-2 pt-2 border-t border-gray-200/50">
                    <p className="text-xs opacity-75">Filters applied</p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-lg px-3 py-2">
                <Loader2 size={16} className="animate-spin text-purple-600" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input */}
      <div className="p-4">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {SUGGESTED_QUERIES.map((q) => (
              <button
                key={q}
                onClick={() => handleSubmit(q)}
                disabled={loading}
                className="text-xs px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about spending, compare categories, filter data..."
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
      </div>
    </div>
  );
}
