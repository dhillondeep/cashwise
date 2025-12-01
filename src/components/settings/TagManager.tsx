import { useState } from 'react';
import { Plus, Trash2, Edit2, X } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFinance } from '../../context/FinanceContext';
import type { Tag } from '../../types';

const DEFAULT_TAG_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#a855f7', '#ec4899',
];

export function TagManager() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(DEFAULT_TAG_COLORS[0]);

  const tags = state.tags || [];

  const resetForm = () => {
    setName('');
    setColor(DEFAULT_TAG_COLORS[tags.length % DEFAULT_TAG_COLORS.length]);
  };

  const handleDelete = (tag: Tag) => {
    if (confirm(`Delete tag "${tag.name}"?`)) {
      dispatch({ type: 'DELETE_TAG', payload: tag.id });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingTag) {
      dispatch({
        type: 'UPDATE_TAG',
        payload: { ...editingTag, name: name.trim(), color },
      });
      setEditingTag(null);
    } else {
      dispatch({
        type: 'ADD_TAG',
        payload: {
          id: nanoid(),
          name: name.trim(),
          color,
          createdAt: new Date().toISOString(),
        },
      });
      setShowForm(false);
    }
    resetForm();
  };

  const startEditing = (tag: Tag) => {
    setEditingTag(tag);
    setName(tag.name);
    setColor(tag.color);
    setShowForm(false);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingTag(null);
    resetForm();
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium text-gray-900">Tags</h3>
          <p className="text-sm text-gray-500 mt-1">
            Add tags to organize transactions (e.g., "Amazon", "Coffee", "Subscription")
          </p>
        </div>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingTag(null);
            resetForm();
          }}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <Plus size={16} />
          Add Tag
        </button>
      </div>

      {(showForm || editingTag) && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">
              {editingTag ? 'Edit Tag' : 'New Tag'}
            </h4>
            <button type="button" onClick={cancelForm} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tag name (e.g., Amazon, Coffee)"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              autoFocus
            />
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              {editingTag ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {tags.length === 0 ? (
          <p className="text-sm text-gray-500 py-4 w-full text-center">
            No tags created yet. Tags help you organize transactions beyond categories.
          </p>
        ) : (
          tags.map((tag) => (
            <div
              key={tag.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg group"
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: tag.color }}
              />
              <span className="text-sm">{tag.name}</span>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => startEditing(tag)}
                  className="p-0.5 text-gray-400 hover:text-blue-600"
                >
                  <Edit2 size={12} />
                </button>
                <button
                  onClick={() => handleDelete(tag)}
                  className="p-0.5 text-gray-400 hover:text-red-600"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
