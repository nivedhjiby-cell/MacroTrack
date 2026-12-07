import { useState } from 'react';
import { BottomNav, type Tab } from './components/BottomNav';
import { todayKey } from './lib/dates';
import type { MealSlot } from './lib/types';
import { StoreProvider, useStore } from './store/StoreContext';
import { LogTab } from './tabs/LogTab';
import { SavedTab } from './tabs/SavedTab';
import { SettingsTab } from './tabs/SettingsTab';
import { TodayTab } from './tabs/TodayTab';

function Shell() {
  const { loading, toast } = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [date, setDate] = useState(todayKey);
  const [meal, setMeal] = useState<MealSlot>('breakfast');

  const goToLog = (slot: MealSlot) => {
    setMeal(slot);
    setTab('log');
  };

  return (
    <div className="min-h-dvh bg-zinc-950">
      <main>
        {tab === 'today' ? <TodayTab date={date} setDate={setDate} onAdd={goToLog} /> : null}
        {tab === 'log' ? <LogTab date={date} setDate={setDate} meal={meal} setMeal={setMeal} /> : null}
        {tab === 'saved' ? <SavedTab date={date} meal={meal} /> : null}
        {tab === 'settings' ? <SettingsTab /> : null}
      </main>

      <BottomNav tab={tab} onChange={setTab} />

      {toast ? (
        <div
          key={toast.id}
          role="status"
          className="toast-in fixed bottom-24 left-1/2 z-40 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-center text-sm text-zinc-100 shadow-xl"
        >
          {toast.text}
        </div>
      ) : null}

      {loading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950 text-sm text-zinc-500">
          Loading your day…
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
