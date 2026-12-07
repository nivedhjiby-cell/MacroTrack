import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { loadData, saveData } from '../lib/store';
import { emptyData } from '../lib/store';
import { uid, type AppData, type FoodEntry, type Goals, type SavedMeal } from '../lib/types';

export interface ToastMessage {
  id: number;
  text: string;
}

export interface StoreApi {
  data: AppData;
  loading: boolean;
  toast: ToastMessage | null;
  notify: (message: string) => void;
  addEntries: (items: Array<Omit<FoodEntry, 'id' | 'createdAt'>>) => void;
  updateEntry: (id: string, patch: Partial<FoodEntry>) => void;
  deleteEntry: (id: string) => void;
  saveMeal: (meal: Omit<SavedMeal, 'id' | 'createdAt'>) => void;
  updateMeal: (id: string, patch: Partial<SavedMeal>) => void;
  deleteMeal: (id: string) => void;
  setGoals: (goals: Goals) => void;
  replaceData: (next: AppData) => void;
  clearAll: () => void;
}

const StoreContext = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    let active = true;
    void loadData().then((loaded) => {
      if (!active) return;
      setData(loaded);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    void saveData(data).catch(() => {
      // Storage can be unavailable in private browsing; the in-memory state still works.
    });
  }, [data, loading]);

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now(), text: message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const addEntries = useCallback((items: Array<Omit<FoodEntry, 'id' | 'createdAt'>>) => {
    if (!items.length) return;
    const now = Date.now();
    const created = items.map((item, index) => ({
      ...item,
      id: uid(),
      createdAt: now + index,
    }));
    setData((current) => ({ ...current, entries: [...created, ...current.entries] }));
  }, []);

  const updateEntry = useCallback((id: string, patch: Partial<FoodEntry>) => {
    setData((current) => ({
      ...current,
      entries: current.entries.map((entry) => (entry.id === id ? { ...entry, ...patch, id: entry.id } : entry)),
    }));
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setData((current) => ({ ...current, entries: current.entries.filter((entry) => entry.id !== id) }));
  }, []);

  const saveMeal = useCallback((meal: Omit<SavedMeal, 'id' | 'createdAt'>) => {
    setData((current) => ({
      ...current,
      savedMeals: [{ ...meal, id: uid(), createdAt: Date.now() }, ...current.savedMeals],
    }));
  }, []);

  const updateMeal = useCallback((id: string, patch: Partial<SavedMeal>) => {
    setData((current) => ({
      ...current,
      savedMeals: current.savedMeals.map((meal) => (meal.id === id ? { ...meal, ...patch, id: meal.id } : meal)),
    }));
  }, []);

  const deleteMeal = useCallback((id: string) => {
    setData((current) => ({ ...current, savedMeals: current.savedMeals.filter((meal) => meal.id !== id) }));
  }, []);

  const setGoals = useCallback((goals: Goals) => {
    setData((current) => ({ ...current, goals }));
  }, []);

  const replaceData = useCallback((next: AppData) => {
    setData(next);
  }, []);

  const clearAll = useCallback(() => {
    setData(emptyData());
  }, []);

  const api = useMemo<StoreApi>(
    () => ({
      data,
      loading,
      toast,
      notify,
      addEntries,
      updateEntry,
      deleteEntry,
      saveMeal,
      updateMeal,
      deleteMeal,
      setGoals,
      replaceData,
      clearAll,
    }),
    [
      data,
      loading,
      toast,
      notify,
      addEntries,
      updateEntry,
      deleteEntry,
      saveMeal,
      updateMeal,
      deleteMeal,
      setGoals,
      replaceData,
      clearAll,
    ],
  );

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreApi {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
