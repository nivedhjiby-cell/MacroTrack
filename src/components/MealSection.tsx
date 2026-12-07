import { useRef, useState, type TouchEvent } from 'react';
import { MEAL_LABELS, type FoodEntry, type MealSlot } from '../lib/types';
import { PlusIcon, TrashIcon } from './Icons';

interface MealSectionProps {
  meal: MealSlot;
  entries: FoodEntry[];
  onAdd: () => void;
  onEdit: (entry: FoodEntry) => void;
  onDelete: (id: string) => void;
}

function EntryRow({ entry, onEdit, onDelete }: { entry: FoodEntry; onEdit: (entry: FoodEntry) => void; onDelete: (id: string) => void }) {
  const [offset, setOffset] = useState(0);
  const startX = useRef(0);
  const startY = useRef(0);
  const swiping = useRef(false);

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    startX.current = event.touches[0].clientX;
    startY.current = event.touches[0].clientY;
    swiping.current = false;
  };

  const onTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const dx = event.touches[0].clientX - startX.current;
    const dy = event.touches[0].clientY - startY.current;
    if (!swiping.current && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) swiping.current = true;
    if (swiping.current) setOffset(Math.max(-84, Math.min(0, dx)));
  };

  const onTouchEnd = () => {
    if (!swiping.current) return;
    swiping.current = false;
    setOffset((current) => (current < -42 ? -80 : 0));
  };

  return (
    <div className="relative overflow-hidden rounded-xl">
      <button
        type="button"
        onClick={() => {
          onDelete(entry.id);
          setOffset(0);
        }}
        className="absolute right-0 top-0 flex h-full w-20 items-center justify-center bg-red-600 text-white"
        aria-label={`Delete ${entry.name}`}
      >
        <TrashIcon size={20} />
      </button>
      <div
        role="button"
        tabIndex={0}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={() => {
          if (offset < -10) {
            setOffset(0);
            return;
          }
          onEdit(entry);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') onEdit(entry);
        }}
        style={{ transform: `translateX(${offset}px)`, transition: swiping.current ? 'none' : 'transform 180ms ease' }}
        className="relative flex w-full cursor-pointer items-center justify-between gap-3 bg-zinc-900 px-3 py-3 text-left"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-zinc-100">{entry.name}</p>
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {entry.grams != null ? `${entry.grams}g · ` : ''}
            {Math.round(entry.calories)} kcal · P {Math.round(entry.protein)} · C {Math.round(entry.carbs)} · F {Math.round(entry.fat)}
          </p>
        </div>
        {offset < -10 ? <span className="shrink-0 text-xs font-medium text-red-300">Release to delete</span> : null}
      </div>
    </div>
  );
}

export function MealSection({ meal, entries, onAdd, onEdit, onDelete }: MealSectionProps) {
  const subtotal = entries.reduce((total, entry) => total + entry.calories, 0);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-semibold text-zinc-200">{MEAL_LABELS[meal]}</h3>
          <span className="text-xs tabular-nums text-zinc-500">{Math.round(subtotal)} kcal</span>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="flex h-8 items-center gap-1 rounded-lg bg-zinc-800 px-2.5 text-xs font-medium text-emerald-300 active:bg-zinc-700"
          aria-label={`Add to ${MEAL_LABELS[meal]}`}
        >
          <PlusIcon size={15} /> Add
        </button>
      </div>
      <div className="space-y-2">
        {entries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 px-3 py-4 text-center text-xs text-zinc-600">
            Nothing logged yet
          </p>
        ) : (
          entries.map((entry) => (
            <EntryRow key={entry.id} entry={entry} onEdit={onEdit} onDelete={onDelete} />
          ))
        )}
      </div>
    </section>
  );
}
