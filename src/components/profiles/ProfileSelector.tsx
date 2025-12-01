import { useState, useRef, useEffect } from 'react';
import { User, ChevronDown, Plus, Trash2, Check, Loader2, Pencil, X } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export function ProfileSelector() {
  const { state, switchProfile, createProfile, updateProfile, deleteProfile } = useFinance();
  const { profile, profiles, loadingState } = state;

  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newProfileName, setNewProfileName] = useState('');
  const [editName, setEditName] = useState('');
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsCreating(false);
        setEditingId(null);
        setNewProfileName('');
        setEditName('');
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleProfileSwitch = async (profileId: string) => {
    if (profileId === profile?.id || editingId) {
      if (!editingId) setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      await switchProfile(profileId);
    } finally {
      setLoading(false);
      setIsOpen(false);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;

    setLoading(true);
    try {
      const newProfile = await createProfile(newProfileName.trim());
      await switchProfile(newProfile.id);
      setNewProfileName('');
      setIsCreating(false);
    } finally {
      setLoading(false);
      setIsOpen(false);
    }
  };

  const handleStartEdit = (e: React.MouseEvent, profileId: string, currentName: string) => {
    e.stopPropagation();
    setEditingId(profileId);
    setEditName(currentName);
  };

  const handleCancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditName('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editName.trim()) return;

    setLoading(true);
    try {
      await updateProfile(editingId, editName.trim());
      setEditingId(null);
      setEditName('');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProfile = async (e: React.MouseEvent, profileId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this profile? All data will be lost.')) {
      return;
    }

    setLoading(true);
    try {
      await deleteProfile(profileId);
    } finally {
      setLoading(false);
    }
  };

  if (loadingState === 'loading' || loadingState === 'needs-migration') {
    return null;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <User size={16} />
        <span className="max-w-[120px] truncate">{profile?.name || 'Select Profile'}</span>
        <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-72 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
          {/* Profile list */}
          <div className="max-h-64 overflow-y-auto">
            {profiles.map((p) => (
              <div
                key={p.id}
                onClick={() => handleProfileSwitch(p.id)}
                className={`group flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-gray-50 ${
                  p.id === profile?.id ? 'bg-blue-50' : ''
                }`}
              >
                {editingId === p.id ? (
                  <form onSubmit={handleSaveEdit} className="flex items-center gap-2 flex-1" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={!editName.trim() || loading}
                      className="p-1 text-green-600 hover:text-green-700 disabled:opacity-50"
                    >
                      {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <User size={14} className="text-gray-400 flex-shrink-0" />
                      <span className="text-sm truncate">{p.name}</span>
                      {p.id === profile?.id && (
                        <Check size={14} className="text-blue-600 flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => handleStartEdit(e, p.id, p.name)}
                        className="p-1 text-gray-400 hover:text-blue-600"
                        title="Edit profile name"
                      >
                        <Pencil size={14} />
                      </button>
                      {profiles.length > 1 && (
                        <button
                          onClick={(e) => handleDeleteProfile(e, p.id)}
                          className="p-1 text-gray-400 hover:text-red-600"
                          title="Delete profile"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100 my-1" />

          {/* Create new profile */}
          {isCreating ? (
            <form onSubmit={handleCreateProfile} className="px-3 py-2">
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="Profile name..."
                className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setNewProfileName('');
                  }}
                  className="flex-1 px-2 py-1 text-xs text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newProfileName.trim() || loading}
                  className="flex-1 px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? <Loader2 size={12} className="animate-spin mx-auto" /> : 'Create'}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setIsCreating(true)}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-blue-600 hover:bg-blue-50"
            >
              <Plus size={14} />
              New Profile
            </button>
          )}
        </div>
      )}
    </div>
  );
}
