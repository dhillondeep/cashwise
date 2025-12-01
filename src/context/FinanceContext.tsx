import { createContext, useContext, useReducer, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { AppData, FinanceAction, Profile } from '../types';
import { loadData, saveData, clearData } from '../services/storage';
import { DEFAULT_APP_DATA, STORAGE_KEY } from '../constants/defaults';
import * as api from '../services/api';

type LoadingState = 'loading' | 'ready' | 'error' | 'needs-migration';

interface FinanceState extends AppData {
  profile: Profile | null;
  profiles: Profile[];
  loadingState: LoadingState;
  error: string | null;
}

type ExtendedAction =
  | FinanceAction
  | { type: 'SET_PROFILES'; payload: Profile[] }
  | { type: 'SET_PROFILE'; payload: Profile | null }
  | { type: 'SET_LOADING_STATE'; payload: LoadingState }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'LOAD_FROM_API'; payload: AppData };

function financeReducer(state: FinanceState, action: ExtendedAction): FinanceState {
  switch (action.type) {
    case 'SET_PROFILES':
      return { ...state, profiles: action.payload };
    case 'SET_PROFILE':
      return { ...state, profile: action.payload };
    case 'SET_LOADING_STATE':
      return { ...state, loadingState: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'LOAD_FROM_API':
      return { ...state, ...action.payload, loadingState: 'ready' };
    case 'ADD_TRANSACTION':
      return { ...state, transactions: [...state.transactions, action.payload] };
    case 'UPDATE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === action.payload.id ? action.payload : t
        ),
      };
    case 'DELETE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
      };
    case 'ADD_TRANSACTIONS_BULK':
      return {
        ...state,
        transactions: [...state.transactions, ...action.payload],
      };
    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.payload] };
    case 'UPDATE_CATEGORY':
      return {
        ...state,
        categories: state.categories.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case 'DELETE_CATEGORY':
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== action.payload),
      };
    case 'ADD_ACCOUNT':
      return { ...state, accounts: [...state.accounts, action.payload] };
    case 'UPDATE_ACCOUNT':
      return {
        ...state,
        accounts: state.accounts.map((a) =>
          a.id === action.payload.id ? action.payload : a
        ),
      };
    case 'DELETE_ACCOUNT':
      return {
        ...state,
        accounts: state.accounts.filter((a) => a.id !== action.payload),
      };
    case 'ADD_BUDGET':
      return { ...state, budgets: [...state.budgets, action.payload] };
    case 'UPDATE_BUDGET':
      return {
        ...state,
        budgets: state.budgets.map((b) =>
          b.id === action.payload.id ? action.payload : b
        ),
      };
    case 'DELETE_BUDGET':
      return {
        ...state,
        budgets: state.budgets.filter((b) => b.id !== action.payload),
      };
    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, action.payload] };
    case 'UPDATE_GOAL':
      return {
        ...state,
        goals: state.goals.map((g) =>
          g.id === action.payload.id ? action.payload : g
        ),
      };
    case 'DELETE_GOAL':
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.payload),
        goalContributions: (state.goalContributions || []).filter((c) => c.goalId !== action.payload),
      };
    case 'ADD_GOAL_CONTRIBUTION':
      return {
        ...state,
        goalContributions: [...(state.goalContributions || []), action.payload],
      };
    case 'DELETE_GOAL_CONTRIBUTION':
      return {
        ...state,
        goalContributions: (state.goalContributions || []).filter((c) => c.id !== action.payload),
      };
    case 'ADD_AI_PROVIDER':
      return { ...state, aiProviders: [...state.aiProviders, action.payload] };
    case 'UPDATE_AI_PROVIDER':
      return {
        ...state,
        aiProviders: state.aiProviders.map((p) =>
          p.id === action.payload.id ? action.payload : p
        ),
      };
    case 'DELETE_AI_PROVIDER':
      return {
        ...state,
        aiProviders: state.aiProviders.filter((p) => p.id !== action.payload),
      };
    case 'ADD_TAG':
      return { ...state, tags: [...state.tags, action.payload] };
    case 'UPDATE_TAG':
      return {
        ...state,
        tags: state.tags.map((t) =>
          t.id === action.payload.id ? action.payload : t
        ),
      };
    case 'DELETE_TAG':
      return {
        ...state,
        tags: state.tags.filter((t) => t.id !== action.payload),
      };
    case 'ADD_TAGS_BULK':
      return {
        ...state,
        tags: [...state.tags, ...action.payload],
      };
    case 'ADD_CURRENCY':
      return { ...state, currencies: [...(state.currencies || []), action.payload] };
    case 'UPDATE_CURRENCY':
      return {
        ...state,
        currencies: (state.currencies || []).map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case 'DELETE_CURRENCY':
      return {
        ...state,
        currencies: (state.currencies || []).filter((c) => c.id !== action.payload),
      };
    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };
    case 'IMPORT_DATA':
      return { ...state, ...action.payload };
    case 'LOAD_DATA':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

const initialState: FinanceState = {
  ...DEFAULT_APP_DATA,
  profile: null,
  profiles: [],
  loadingState: 'loading',
  error: null,
};

interface FinanceContextType {
  state: FinanceState;
  dispatch: React.Dispatch<FinanceAction>;
  switchProfile: (profileId: string) => Promise<void>;
  createProfile: (name: string) => Promise<Profile>;
  updateProfile: (profileId: string, name: string) => Promise<Profile>;
  deleteProfile: (profileId: string) => Promise<void>;
  migrateLocalData: () => Promise<void>;
  hasLocalData: boolean;
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, baseDispatch] = useReducer(financeReducer, initialState);
  const [hasLocalData, setHasLocalData] = useState(false);

  // Wrapper dispatch that syncs with API
  const dispatch = useCallback(async (action: FinanceAction) => {
    // Optimistically update state
    baseDispatch(action);

    // Then sync to API
    try {
      switch (action.type) {
        case 'ADD_TRANSACTION':
          await api.createTransaction(action.payload);
          break;
        case 'UPDATE_TRANSACTION':
          await api.updateTransaction(action.payload);
          break;
        case 'DELETE_TRANSACTION':
          await api.deleteTransaction(action.payload);
          break;
        case 'ADD_TRANSACTIONS_BULK':
          await api.createTransactionsBulk(action.payload);
          break;
        case 'ADD_CATEGORY':
          await api.createCategory(action.payload);
          break;
        case 'UPDATE_CATEGORY':
          await api.updateCategory(action.payload);
          break;
        case 'DELETE_CATEGORY':
          await api.deleteCategory(action.payload);
          break;
        case 'ADD_ACCOUNT':
          await api.createAccount(action.payload);
          break;
        case 'UPDATE_ACCOUNT':
          await api.updateAccount(action.payload);
          break;
        case 'DELETE_ACCOUNT':
          await api.deleteAccount(action.payload);
          break;
        case 'ADD_BUDGET':
          await api.createBudget(action.payload);
          break;
        case 'UPDATE_BUDGET':
          await api.updateBudget(action.payload);
          break;
        case 'DELETE_BUDGET':
          await api.deleteBudget(action.payload);
          break;
        case 'ADD_GOAL':
          await api.createGoal(action.payload);
          break;
        case 'UPDATE_GOAL':
          await api.updateGoal(action.payload);
          break;
        case 'DELETE_GOAL':
          await api.deleteGoal(action.payload);
          break;
        case 'ADD_AI_PROVIDER':
          await api.createAIProvider(action.payload);
          break;
        case 'UPDATE_AI_PROVIDER':
          await api.updateAIProvider(action.payload);
          break;
        case 'DELETE_AI_PROVIDER':
          await api.deleteAIProvider(action.payload);
          break;
        case 'ADD_TAG':
          await api.createTag(action.payload);
          break;
        case 'UPDATE_TAG':
          await api.updateTag(action.payload);
          break;
        case 'DELETE_TAG':
          await api.deleteTag(action.payload);
          break;
        case 'ADD_TAGS_BULK':
          for (const tag of action.payload) {
            await api.createTag(tag);
          }
          break;
        case 'ADD_CURRENCY':
          await api.createCurrency(action.payload);
          break;
        case 'UPDATE_CURRENCY':
          await api.updateCurrency(action.payload);
          break;
        case 'DELETE_CURRENCY':
          await api.deleteCurrency(action.payload);
          break;
        case 'UPDATE_SETTINGS':
          await api.updateSettings(action.payload);
          break;
      }
    } catch (error) {
      console.error('Failed to sync with API:', error);
      // Could implement rollback here if needed
    }
  }, []);

  // Initialize app - check for profiles and local data
  useEffect(() => {
    async function init() {
      try {
        // Check for existing local data
        const localData = localStorage.getItem(STORAGE_KEY);
        const hasLocal = localData !== null && localData !== '{}';
        setHasLocalData(hasLocal);

        // Check for profiles on server
        const profiles = await api.getProfiles();
        baseDispatch({ type: 'SET_PROFILES', payload: profiles });

        if (profiles.length === 0) {
          if (hasLocal) {
            // Has local data but no profiles - needs migration
            baseDispatch({ type: 'SET_LOADING_STATE', payload: 'needs-migration' });
          } else {
            // No profiles and no local data - create default profile
            const newProfile = await api.createProfile('Default');
            api.setStoredProfileId(newProfile.id);
            baseDispatch({ type: 'SET_PROFILE', payload: newProfile });
            baseDispatch({ type: 'SET_PROFILES', payload: [newProfile] });

            // Load empty state (with defaults from server)
            const data = await api.getState(newProfile.id);
            baseDispatch({ type: 'LOAD_FROM_API', payload: data });
          }
        } else {
          // Has profiles - load the last used one or first
          const storedId = api.getStoredProfileId();
          const profile = profiles.find((p) => p.id === storedId) || profiles[0];
          api.setStoredProfileId(profile.id);
          baseDispatch({ type: 'SET_PROFILE', payload: profile });

          // If also has local data, show migration option
          if (hasLocal) {
            baseDispatch({ type: 'SET_LOADING_STATE', payload: 'needs-migration' });
          } else {
            // Load data from API
            const data = await api.getState(profile.id);
            baseDispatch({ type: 'LOAD_FROM_API', payload: data });
          }
        }
      } catch (error) {
        console.error('Initialization error:', error);
        // Fall back to local storage
        const data = loadData();
        baseDispatch({ type: 'LOAD_DATA', payload: data });
        baseDispatch({ type: 'SET_LOADING_STATE', payload: 'ready' });
        baseDispatch({ type: 'SET_ERROR', payload: 'Server unavailable, using local storage' });
      }
    }

    init();
  }, []);

  // Switch profile
  const switchProfile = useCallback(async (profileId: string) => {
    baseDispatch({ type: 'SET_LOADING_STATE', payload: 'loading' });
    try {
      const profiles = state.profiles;
      const profile = profiles.find((p) => p.id === profileId);
      if (!profile) throw new Error('Profile not found');

      api.setStoredProfileId(profileId);
      baseDispatch({ type: 'SET_PROFILE', payload: profile });

      const data = await api.getState(profileId);
      baseDispatch({ type: 'LOAD_FROM_API', payload: data });
    } catch (error) {
      baseDispatch({ type: 'SET_ERROR', payload: 'Failed to switch profile' });
      baseDispatch({ type: 'SET_LOADING_STATE', payload: 'error' });
    }
  }, [state.profiles]);

  // Create new profile
  const createProfile = useCallback(async (name: string): Promise<Profile> => {
    const profile = await api.createProfile(name);
    baseDispatch({ type: 'SET_PROFILES', payload: [...state.profiles, profile] });
    return profile;
  }, [state.profiles]);

  // Update profile name
  const updateProfile = useCallback(async (profileId: string, name: string): Promise<Profile> => {
    const updated = await api.updateProfile(profileId, name);
    const updatedProfiles = state.profiles.map((p) =>
      p.id === profileId ? updated : p
    );
    baseDispatch({ type: 'SET_PROFILES', payload: updatedProfiles });

    // Update current profile if it's the one being edited
    if (state.profile?.id === profileId) {
      baseDispatch({ type: 'SET_PROFILE', payload: updated });
    }

    return updated;
  }, [state.profiles, state.profile]);

  // Delete profile
  const deleteProfile = useCallback(async (profileId: string) => {
    await api.deleteProfile(profileId);
    const remaining = state.profiles.filter((p) => p.id !== profileId);
    baseDispatch({ type: 'SET_PROFILES', payload: remaining });

    // If deleted current profile, switch to another
    if (state.profile?.id === profileId && remaining.length > 0) {
      await switchProfile(remaining[0].id);
    } else if (remaining.length === 0) {
      // Create new default profile if none left
      const newProfile = await api.createProfile('Default');
      api.setStoredProfileId(newProfile.id);
      baseDispatch({ type: 'SET_PROFILE', payload: newProfile });
      baseDispatch({ type: 'SET_PROFILES', payload: [newProfile] });
      const data = await api.getState(newProfile.id);
      baseDispatch({ type: 'LOAD_FROM_API', payload: data });
    }
  }, [state.profiles, state.profile, switchProfile]);

  // Migrate local data to current/new profile
  const migrateLocalData = useCallback(async () => {
    baseDispatch({ type: 'SET_LOADING_STATE', payload: 'loading' });
    try {
      const localData = loadData();

      let profile = state.profile;
      if (!profile) {
        // Create a profile for migration
        profile = await api.createProfile('Migrated Data');
        api.setStoredProfileId(profile.id);
        baseDispatch({ type: 'SET_PROFILE', payload: profile });
        baseDispatch({ type: 'SET_PROFILES', payload: [...state.profiles, profile] });
      }

      // Migrate data to the profile
      await api.migrateDataToProfile(profile.id, localData);

      // Clear local storage
      clearData();
      setHasLocalData(false);

      // Reload from API
      const data = await api.getState(profile.id);
      baseDispatch({ type: 'LOAD_FROM_API', payload: data });
    } catch (error) {
      console.error('Migration error:', error);
      baseDispatch({ type: 'SET_ERROR', payload: 'Migration failed' });
      baseDispatch({ type: 'SET_LOADING_STATE', payload: 'error' });
    }
  }, [state.profile, state.profiles]);

  return (
    <FinanceContext.Provider
      value={{
        state,
        dispatch,
        switchProfile,
        createProfile,
        updateProfile,
        deleteProfile,
        migrateLocalData,
        hasLocalData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
}
