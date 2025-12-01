import { useState, useRef, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  allowCreate?: boolean;
  placeholder?: string;
  compact?: boolean;
}

const DEFAULT_TAG_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#a855f7', '#ec4899',
];

export function TagInput({
  value,
  onChange,
  allowCreate = true,
  placeholder = 'Add tags...',
  compact = false,
}: TagInputProps) {
  const { state } = useFinance();
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const existingTags = state.tags || [];
  const existingTagNames = new Set(existingTags.map(t => t.name.toLowerCase()));

  // Filter available tags based on input
  const availableTags = existingTags.filter(
    (tag) =>
      !value.includes(tag.name) &&
      tag.name.toLowerCase().includes(inputValue.toLowerCase())
  );

  // Check if input is a new tag
  const isNewTag = inputValue.trim() &&
    !existingTagNames.has(inputValue.trim().toLowerCase()) &&
    !value.some(v => v.toLowerCase() === inputValue.trim().toLowerCase());

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addTag = (tagName: string) => {
    const trimmed = tagName.trim();
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setInputValue('');
    setHighlightedIndex(0);
    inputRef.current?.focus();
  };

  const removeTag = (tagName: string) => {
    onChange(value.filter((t) => t !== tagName));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (availableTags.length > 0 && highlightedIndex < availableTags.length) {
        addTag(availableTags[highlightedIndex].name);
      } else if (isNewTag && allowCreate) {
        addTag(inputValue);
      }
    } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
      removeTag(value[value.length - 1]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const maxIndex = availableTags.length + (isNewTag && allowCreate ? 1 : 0) - 1;
      setHighlightedIndex(Math.min(highlightedIndex + 1, maxIndex));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(Math.max(highlightedIndex - 1, 0));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const getTagColor = (tagName: string) => {
    const existingTag = existingTags.find(t => t.name === tagName);
    if (existingTag) return existingTag.color;
    // Generate consistent color for new tags
    const hash = tagName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return DEFAULT_TAG_COLORS[hash % DEFAULT_TAG_COLORS.length];
  };

  const showDropdown = isOpen && (availableTags.length > 0 || (isNewTag && allowCreate));

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex flex-wrap gap-1 ${compact ? 'p-1' : 'p-2'} border border-gray-200 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent min-h-[38px]`}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tagName) => {
          const isNew = !existingTagNames.has(tagName.toLowerCase());
          return (
            <span
              key={tagName}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                isNew ? 'border border-dashed border-blue-400' : ''
              }`}
              style={{
                backgroundColor: `${getTagColor(tagName)}20`,
                color: getTagColor(tagName),
              }}
            >
              {tagName}
              {isNew && (
                <span className="text-[10px] font-semibold opacity-70">NEW</span>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeTag(tagName);
                }}
                className="hover:opacity-70"
              >
                <X size={12} />
              </button>
            </span>
          );
        })}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={value.length === 0 ? placeholder : ''}
          className={`flex-1 min-w-[80px] outline-none text-sm bg-transparent ${compact ? 'py-0' : 'py-1'}`}
        />
      </div>

      {showDropdown && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {availableTags.map((tag, index) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => addTag(tag.name)}
              className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 ${
                index === highlightedIndex ? 'bg-gray-50' : ''
              }`}
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: tag.color }}
              />
              {tag.name}
            </button>
          ))}
          {isNewTag && allowCreate && (
            <button
              type="button"
              onClick={() => addTag(inputValue)}
              className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-blue-50 text-blue-600 ${
                highlightedIndex === availableTags.length ? 'bg-blue-50' : ''
              }`}
            >
              <Plus size={14} />
              Create "{inputValue.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
}
