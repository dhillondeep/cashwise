import { useState, useRef, useEffect } from 'react';
import { Filter, X, ChevronDown, GitCompare } from 'lucide-react';
import type { Category, Tag } from '../../types';
import type { ComparisonConfig } from '../../types/analytics';

interface CategoryTagFilterProps {
  selectedCategories: string[];
  selectedTags: string[];
  onCategoriesChange: (categories: string[]) => void;
  onTagsChange: (tags: string[]) => void;
  transactionType: 'income' | 'expense' | 'all';
  onTransactionTypeChange: (type: 'income' | 'expense' | 'all') => void;
  comparison: ComparisonConfig;
  onComparisonChange: (comparison: ComparisonConfig) => void;
  categories: Category[];
  tags: Tag[];
}

export function CategoryTagFilter({
  selectedCategories,
  selectedTags,
  onCategoriesChange,
  onTagsChange,
  transactionType,
  onTransactionTypeChange,
  comparison,
  onComparisonChange,
  categories,
  tags,
}: CategoryTagFilterProps) {
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [comparisonDropdownOpen, setComparisonDropdownOpen] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const comparisonRef = useRef<HTMLDivElement>(null);

  // Filter categories based on transaction type
  const availableCategories = categories.filter(
    (c) => transactionType === 'all' || c.type === transactionType
  );

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
        setCategoryDropdownOpen(false);
      }
      if (tagRef.current && !tagRef.current.contains(event.target as Node)) {
        setTagDropdownOpen(false);
      }
      if (comparisonRef.current && !comparisonRef.current.contains(event.target as Node)) {
        setComparisonDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleCategory = (categoryName: string) => {
    if (selectedCategories.includes(categoryName)) {
      onCategoriesChange(selectedCategories.filter((c) => c !== categoryName));
    } else {
      onCategoriesChange([...selectedCategories, categoryName]);
    }
  };

  const toggleTag = (tagName: string) => {
    if (selectedTags.includes(tagName)) {
      onTagsChange(selectedTags.filter((t) => t !== tagName));
    } else {
      onTagsChange([...selectedTags, tagName]);
    }
  };

  const clearAll = () => {
    onCategoriesChange([]);
    onTagsChange([]);
    onTransactionTypeChange('all');
    onComparisonChange({ enabled: false, mode: 'categories', itemA: '', itemB: '' });
  };

  const hasFilters = selectedCategories.length > 0 || selectedTags.length > 0 || transactionType !== 'all' || comparison.enabled;

  const comparisonItems = comparison.mode === 'categories'
    ? availableCategories.map(c => c.name)
    : tags.map(t => t.name);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Transaction Type Toggle */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
        {(['all', 'expense', 'income'] as const).map((type) => (
          <button
            key={type}
            onClick={() => onTransactionTypeChange(type)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              transactionType === type
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {/* Category Filter */}
      <div ref={categoryRef} className="relative">
        <button
          type="button"
          onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
          className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm transition-colors ${
            selectedCategories.length > 0
              ? 'border-blue-300 bg-blue-50 text-blue-700'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Filter size={16} />
          <span>
            Categories
            {selectedCategories.length > 0 && ` (${selectedCategories.length})`}
          </span>
          <ChevronDown size={16} className={`transition-transform ${categoryDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {categoryDropdownOpen && (
          <div className="absolute z-50 top-full left-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
            <div className="p-2">
              {availableCategories.length === 0 ? (
                <p className="text-sm text-gray-500 px-2 py-1">No categories available</p>
              ) : (
                availableCategories.map((category) => (
                  <label
                    key={category.id}
                    className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category.name)}
                      onChange={() => toggleCategory(category.name)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="text-sm text-gray-700">{category.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tag Filter */}
      <div ref={tagRef} className="relative">
        <button
          type="button"
          onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
          className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm transition-colors ${
            selectedTags.length > 0
              ? 'border-blue-300 bg-blue-50 text-blue-700'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Filter size={16} />
          <span>
            Tags
            {selectedTags.length > 0 && ` (${selectedTags.length})`}
          </span>
          <ChevronDown size={16} className={`transition-transform ${tagDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {tagDropdownOpen && (
          <div className="absolute z-50 top-full left-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
            <div className="p-2">
              {tags.length === 0 ? (
                <p className="text-sm text-gray-500 px-2 py-1">No tags available</p>
              ) : (
                tags.map((tag) => (
                  <label
                    key={tag.id}
                    className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTags.includes(tag.name)}
                      onChange={() => toggleTag(tag.name)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="text-sm text-gray-700">{tag.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Comparison Mode */}
      <div ref={comparisonRef} className="relative">
        <button
          type="button"
          onClick={() => setComparisonDropdownOpen(!comparisonDropdownOpen)}
          className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm transition-colors ${
            comparison.enabled
              ? 'border-purple-300 bg-purple-50 text-purple-700'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <GitCompare size={16} />
          <span>
            Compare
            {comparison.enabled && ` (${comparison.mode})`}
          </span>
          <ChevronDown size={16} className={`transition-transform ${comparisonDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {comparisonDropdownOpen && (
          <div className="absolute z-50 top-full left-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg">
            <div className="p-4 space-y-4">
              {/* Enable/Disable Toggle */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Enable Comparison</span>
                <button
                  onClick={() => onComparisonChange({ ...comparison, enabled: !comparison.enabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    comparison.enabled ? 'bg-purple-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      comparison.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {comparison.enabled && (
                <>
                  {/* Comparison Mode */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-2">Compare by</label>
                    <div className="flex gap-2">
                      {(['categories', 'tags'] as const).map((mode) => (
                        <button
                          key={mode}
                          onClick={() => onComparisonChange({ ...comparison, mode, itemA: '', itemB: '' })}
                          className={`flex-1 px-3 py-1.5 text-sm rounded-lg transition-colors ${
                            comparison.mode === mode
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {mode.charAt(0).toUpperCase() + mode.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Item A */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-2">First item</label>
                    <select
                      value={comparison.itemA}
                      onChange={(e) => onComparisonChange({ ...comparison, itemA: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="">Select {comparison.mode === 'categories' ? 'category' : 'tag'}...</option>
                      {comparisonItems.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>

                  {/* Item B */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-2">Second item</label>
                    <select
                      value={comparison.itemB}
                      onChange={(e) => onComparisonChange({ ...comparison, itemB: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="">Select {comparison.mode === 'categories' ? 'category' : 'tag'}...</option>
                      {comparisonItems.filter(item => item !== comparison.itemA).map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clear Filters Button */}
      {hasFilters && (
        <button
          type="button"
          onClick={clearAll}
          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-500 hover:text-gray-700"
        >
          <X size={16} />
          Clear filters
        </button>
      )}
    </div>
  );
}
