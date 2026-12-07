import { useState } from 'react';
import { EntryEditor } from '../components/EntryEditor';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/Icons';
import { MealSection } from '../components/MealSection';
import { ProgressRing } from '../components/ProgressRing';
import { cardCls } from '../components/ui';
import { formatKey, relativeLabel, shiftKey, todayKey } from '../lib/dates';
import { pct, remaining, sum } from '../lib/nutrition';
import { MEAL_SLOTS, type FoodEntry, type MealSlot } from '../lib/types';
import { useStore } from '../store/StoreContext';

interface TodayTabProps {
  date: string;
  setDate: (date: string) => void;
  onAdd: (meal: MealSlot) => void;
}

const MACRO_COLORS = { protein: '#60a5fa', carbs: '#fbbf24', fat: '#c084fc' };

function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-xs">
        <span className="font-medium" style={{ color }}>{label}</span>
        <span className="tabular-nums text-zinc-400">
          <span className="font-semibold text-zinc-200">{Math.round(value)}</span> / {goal} g
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct(value, goal)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function TodayTab({ date, setDate, onAdd }: TodayTabProps) {
  const { data, deleteEntry, updateEntry, notify } = useStore();
  const [editing, setEditing] = useState<FoodEntry | null>(null);

  const dayEntries = data.entries.filter((entry) => entry.date === date);
  const totals = sum(dayEntries);
  const kcalRemaining = remaining(totals.calories, data.goals.calories);

  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-32 pt-6">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">MacroTrack</p>
        <div className="mt-1 flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-zinc-50">{relativeLabel(date)}</h1>
            <p className="mt-0.5 text-xs text-zinc-500">{formatKey(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
          <div className="flex items-center gap-0.5 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            <button type="button" onClick={() => setDate(shiftKey(date, -1))} className="rounded-lg p-2 text-zinc-400 active:bg-zinc-800" aria-label="Previous day">
              <ChevronLeftIcon size={18} />
            </button>
            <label className="relative cursor-pointer rounded-lg px-1.5 py-2 text-center text-xs font-medium text-zinc-300">
              <span className="whitespace-nowrap">{formatKey(date, { month: 'short', day: 'numeric' })}</span>
              <input
                type="date"
                value={date}
                max={todayKey()}
                onChange={(event) => event.target.value && setDate(event.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label="Choose date"
              />
            </label>
            <button
              type="button"
              onClick={() => setDate(shiftKey(date, 1))}
              disabled={date >= todayKey()}
              className="rounded-lg p-2 text-zinc-400 active:bg-zinc-800 disabled:opacity-25"
              aria-label="Next day"
            >
              <ChevronRightIcon size={18} />
            </button>
          </div>
        </div>
      </header>

      <section className={`${cardCls} flex flex-col items-center gap-5 sm:flex-row sm:gap-4`}>
        <ProgressRing value={totals.calories} goal={data.goals.calories} size={180} stroke={13}>
          <span className="text-[32px] font-bold leading-none tabular-nums text-zinc-50">{Math.round(totals.calories)}</span>
          <span className="mt-1 text-[11px] text-zinc-500">of {data.goals.calories} kcal</span>
        </ProgressRing>
        <div className="w-full flex-1 space-y-3.5">
          <div className="text-center sm:text-left">
            <p className={`text-sm font-semibold tabular-nums ${kcalRemaining >= 0 ? 'text-emerald-300' : 'text-red-400'}`}>
              {kcalRemaining >= 0 ? `${Math.round(kcalRemaining)} kcal remaining` : `${Math.abs(Math.round(kcalRemaining))} kcal over`}
            </p>
            <p className="text-xs text-zinc-500">{Math.round(pct(totals.calories, data.goals.calories))}% of daily target</p>
          </div>
          <MacroBar label="Protein" value={totals.protein} goal={data.goals.protein} color={MACRO_COLORS.protein} />
          <MacroBar label="Carbs" value={totals.carbs} goal={data.goals.carbs} color={MACRO_COLORS.carbs} />
          <MacroBar label="Fat" value={totals.fat} goal={data.goals.fat} color={MACRO_COLORS.fat} />
        </div>
      </section>

      <div className="space-y-3">
        {MEAL_SLOTS.map((meal) => (
          <MealSection
            key={meal}
            meal={meal}
            entries={dayEntries.filter((entry) => entry.meal === meal)}
            onAdd={() => onAdd(meal)}
            onEdit={setEditing}
            onDelete={(id) => {
              deleteEntry(id);
              notify('Entry deleted');
            }}
          />
        ))}
      </div>

      {editing ? (
        <EntryEditor
          entry={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            updateEntry(editing.id, patch);
            notify('Entry updated');
          }}
          onDelete={(id) => {
            deleteEntry(id);
            notify('Entry deleted');
          }}
        />
      ) : null}
    </div>
  );
}
