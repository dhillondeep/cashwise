import { useState } from 'react';
import { Plus, Trash2, Edit2, X, Eye, EyeOff, BarChart3, FileUp } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import type { AIProvider, AIProviderType } from '../../types';

export function AIProviderManager() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AIProviderType>('openai');
  const [modelId, setModelId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');

  const providers = state.aiProviders || [];
  const { analyticsProviderId, pdfImportProviderId } = state.settings;

  const resetForm = () => {
    setName('');
    setProvider('openai');
    setModelId('');
    setApiKey('');
    setBaseUrl('');
    setShowApiKey(false);
  };

  const startEditing = (p: AIProvider) => {
    setEditingProvider(p);
    setName(p.name);
    setProvider(p.provider);
    setModelId(p.modelId);
    setApiKey(p.apiKey);
    setBaseUrl(p.baseUrl || '');
    setShowForm(false);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingProvider(null);
    resetForm();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !modelId || !apiKey) return;

    if (editingProvider) {
      dispatch({
        type: 'UPDATE_AI_PROVIDER',
        payload: {
          ...editingProvider,
          name,
          provider,
          modelId,
          apiKey,
          baseUrl: baseUrl || undefined,
        },
      });
      setEditingProvider(null);
    } else {
      dispatch({
        type: 'ADD_AI_PROVIDER',
        payload: {
          id: nanoid(),
          name,
          provider,
          modelId,
          apiKey,
          baseUrl: baseUrl || undefined,
          isDefault: providers.length === 0,
          createdAt: new Date().toISOString(),
        },
      });
      setShowForm(false);
    }
    resetForm();
  };

  const handleDelete = (p: AIProvider) => {
    if (confirm(`Delete AI provider "${p.name}"?`)) {
      dispatch({ type: 'DELETE_AI_PROVIDER', payload: p.id });
    }
  };

  const setAsDefault = (p: AIProvider) => {
    // Unset current default
    providers.forEach((provider) => {
      if (provider.isDefault && provider.id !== p.id) {
        dispatch({
          type: 'UPDATE_AI_PROVIDER',
          payload: { ...provider, isDefault: false },
        });
      }
    });
    // Set new default
    dispatch({
      type: 'UPDATE_AI_PROVIDER',
      payload: { ...p, isDefault: true },
    });
  };

  const providerLabels: Record<AIProviderType, string> = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    google: 'Google Gemini',
    custom: 'Custom',
  };

  const modelPlaceholders: Record<AIProviderType, string> = {
    openai: 'gpt-4o',
    anthropic: 'claude-sonnet-4-20250514',
    google: 'gemini-2.5-flash-preview-05-20',
    custom: 'model-name',
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium text-gray-900">AI Providers</h3>
          <p className="text-sm text-gray-500 mt-1">
            Configure AI models for PDF statement parsing
          </p>
        </div>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingProvider(null);
            resetForm();
          }}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <Plus size={16} />
          Add Provider
        </button>
      </div>

      {(showForm || editingProvider) && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">
              {editingProvider ? 'Edit AI Provider' : 'New AI Provider'}
            </h4>
            <button
              type="button"
              onClick={cancelForm}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My GPT-4o"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Provider
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AIProviderType)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="google">Google Gemini</option>
                <option value="custom">Custom (OpenAI-compatible)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Model ID
              </label>
              <input
                type="text"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                placeholder={modelPlaceholders[provider]}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                API Key
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {provider === 'custom' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Base URL (optional)
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.example.com/v1"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                For self-hosted or alternative OpenAI-compatible endpoints
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelForm}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              {editingProvider ? 'Save Changes' : 'Add Provider'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {providers.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p className="text-sm">No AI providers configured yet.</p>
            <p className="text-xs mt-1">Add a provider to enable PDF statement import.</p>
          </div>
        ) : (
          providers.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{p.name}</span>
                    {p.isDefault && (
                      <span className="px-1.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded">
                        Default
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500">
                      {providerLabels[p.provider]}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500 font-mono">
                      {p.modelId}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {!p.isDefault && (
                  <button
                    onClick={() => setAsDefault(p)}
                    className="px-2 py-1 text-xs text-gray-500 hover:text-blue-600"
                  >
                    Set Default
                  </button>
                )}
                <button
                  onClick={() => startEditing(p)}
                  className="p-1.5 text-gray-400 hover:text-blue-600"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => handleDelete(p)}
                  className="p-1.5 text-gray-400 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* PDF Import Provider Selection */}
      {providers.length > 0 && (
        <div className="border-t border-gray-200 pt-4">
          <div className="flex items-center gap-2 mb-3">
            <FileUp size={16} className="text-blue-600" />
            <h4 className="text-sm font-medium text-gray-900">PDF Import AI Provider</h4>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Select which AI provider to use for extracting transactions from PDF statements.
            {providers.length > 1 && ' If not set, the default provider will be used.'}
          </p>
          <select
            value={pdfImportProviderId || ''}
            onChange={(e) => {
              dispatch({
                type: 'UPDATE_SETTINGS',
                payload: { pdfImportProviderId: e.target.value || undefined },
              });
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Use default provider</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({providerLabels[p.provider]} - {p.modelId})
              </option>
            ))}
          </select>
          {pdfImportProviderId && (
            <p className="text-xs text-blue-600 mt-2">
              PDF Import will use: {providers.find(p => p.id === pdfImportProviderId)?.name || 'Unknown'}
            </p>
          )}
        </div>
      )}

      {/* Analytics Provider Selection */}
      {providers.length > 1 && (
        <div className="border-t border-gray-200 pt-4">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 size={16} className="text-purple-600" />
            <h4 className="text-sm font-medium text-gray-900">Analytics AI Provider</h4>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Optionally use a different (cheaper/faster) model for AI insights and chat in Analytics.
            If not set, the default provider will be used.
          </p>
          <select
            value={analyticsProviderId || ''}
            onChange={(e) => {
              dispatch({
                type: 'UPDATE_SETTINGS',
                payload: { analyticsProviderId: e.target.value || undefined },
              });
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">Use default provider</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({providerLabels[p.provider]} - {p.modelId})
              </option>
            ))}
          </select>
          {analyticsProviderId && (
            <p className="text-xs text-purple-600 mt-2">
              Analytics will use: {providers.find(p => p.id === analyticsProviderId)?.name || 'Unknown'}
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-gray-500">
        API keys are stored locally and only sent to a local proxy server for security.
      </p>
    </div>
  );
}
