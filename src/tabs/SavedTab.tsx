import { useState } from 'react';
import { CheckIcon, ChevronRightIcon, PencilIcon, PlusIcon, TrashIcon } from '../components/Icons';
import { Modal } from '../components/Modal';
import { btnDanger, btnGhost, btnPrimary, inputCls, labelCls } from '../components/ui';
import { formatKey } from '../lib/dates';
import { parseNumber, sum } from '../lib/nutrition';
import { MEAL_LABELS, type MealSlot, type SavedMeal, type SavedMealItem } from '../lib/types';
import { useStore } from '../store/StoreContext';

interface DraftItem {
  name: string;
  grams: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

const emptyItem = (): DraftItem => ({ name: '', grams: '', calories: '', protein: '', carbs: '', fat: '' });

function toDraft(item: SavedMealItem): DraftItem {
  return {
    name: item.name,
    grams: item.grams != null ? String(item.grams) : '',
    calories: String(item.calories),
    protein: String(item.protein),
    carbs: String(item.carbs),
    fat: String(item.fat),
  };
}

function fromDraft(item: DraftItem): SavedMealItem | null {
  const name = item.name.trim();
  if (!name) return null;
  return {
    name,
    grams: parseNumber(item.grams),
    calories: parseNumber(item.calories) ?? 0,
    protein: parseNumber(item.protein) ?? 0,
    carbs: parseNumber(item.carbs) ?? 0,
    fat: parseNumber(item.fat) ?? 0,
  };
}

function MealBuilder({
  initial,
  onClose,
  onSave,
}: {
  initial: SavedMeal | null;
  onClose: () => void;
  onSave: (name: string, items: SavedMealItem[], id?: string) => void;
}) {
  const { notify } = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [items, setItems] = useState<DraftItem[]>(initial?.items.map(toDraft) ?? [emptyItem()]);

  const change = (index: number, field: keyof DraftItem, value: string) => {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const save = () => {
    if (!name.trim()) {
      notify('Name your meal first.');
      return;
    }
    const parsed = items.map(fromDraft).filter((item): item is SavedMealItem => item !== null);
    if (!parsed.length) {
      notify('Add at least one ingredient with a name.');
      return;
    }
    onSave(name.trim(), parsed, initial?.id);
    onClose();
  };

  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + (parseNumber(item.calories) ?? 0),
      protein: acc.protein + (parseNumber(item.protein) ?? 0),
      carbs: acc.carbs + (parseNumber(item.carbs) ?? 0),
      fat: acc.fat + (parseNumber(item.fat) ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  return (
    <Modal title={initial ? 'Edit saved meal' : 'Create a meal'} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className={labelCls} htmlFor="meal-name">Meal name</label>
          <input id="meal-name" className={inputCls} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Post-workout chicken & rice" autoFocus />
        </div>

        <div className="space-y-3">
          <p className={labelCls}>Ingredients</p>
          {items.map((item, index) => (
            <div key={index} className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  value={item.name}
                  onChange={(event) => change(index, 'name', event.target.value)}
                  placeholder={`Ingredient ${index + 1}`}
                  aria-label={`Ingredient ${index + 1} name`}
                />
                {items.length > 1 ? (
                  <button
                    type="button"
                    className="rounded-lg px-2 text-red-400"
                    onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                    aria-label="Remove ingredient"
                  >
                    <TrashIcon size={18} />
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['grams', 'Grams (g)'],
                  ['calories', 'Calories'],
                  ['protein', 'Protein (g)'],
                  ['carbs', 'Carbs (g)'],
                  ['fat', 'Fat (g)'],
                ] as const).map(([field, label]) => (
                  <div key={field}>
                    <label className="mb-1 block text-[10px] uppercase tracking-wide text-zinc-600">{label}</label>
                    <input
                      className={inputCls}
                      inputMode="decimal"
                      type="number"
                      step="any"
                      min="0"
                      value={item[field]}
                      onChange={(event) => change(index, field, event.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button type="button" className={`${btnGhost} w-full`} onClick={() => setItems((current) => [...current, emptyItem()])}>
            <PlusIcon size={17} /> Add ingredient
          </button>
        </div>

        <div className="rounded-xl bg-zinc-900 p-3 text-center text-xs text-zinc-400">
          Total: <span className="font-semibold text-emerald-300">{Math.round(totals.calories)} kcal</span> · P {Math.round(totals.protein)} · C {Math.round(totals.carbs)} · F {Math.round(totals.fat)}
        </div>

        <button type="button" className={`${btnPrimary} w-full`} onClick={save}>
          <CheckIcon size={18} /> {initial ? 'Save changes' : 'Save meal'}
        </button>
      </div>
    </Modal>
  );
}

export function SavedTab({ date, meal }: { date: string; meal: MealSlot }) {
  const { data, addEntries, saveMeal, updateMeal, deleteMeal, notify } = useStore();
  const [builder, setBuilder] = useState<SavedMeal | null | 'new'>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const saveCurrentMeal = () => {
    const items = data.entries
      .filter((entry) => entry.date === date && entry.meal === meal)
      .map((entry) => ({ name: entry.name, grams: entry.grams, calories: entry.calories, protein: entry.protein, carbs: entry.carbs, fat: entry.fat }));
    if (!items.length) {
      notify(`Nothing logged for ${MEAL_LABELS[meal]} on ${formatKey(date)}.`);
      return;
    }
    saveMeal({ name: `${MEAL_LABELS[meal]} preset`, items });
    notify('Meal saved — one tap next time');
  };

  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 pb-32 pt-6">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">One-tap repeat</p>
          <h1 className="mt-1 text-2xl font-bold text-zinc-50">Saved Meals</h1>
        </div>
        <button type="button" className={`${btnPrimary} px-3`} onClick={() => setBuilder('new')} aria-label="Create meal">
          <PlusIcon size={19} />
        </button>
      </header>

      <button type="button" onClick={saveCurrentMeal} className="w-full rounded-2xl border border-emerald-900/50 bg-emerald-950/30 p-4 text-left active:bg-emerald-950/60">
        <p className="text-sm font-semibold text-emerald-200">Save {MEAL_LABELS[meal]} from {formatKey(date)}</p>
        <p className="mt-1 text-xs text-emerald-200/60">Turn everything logged in this meal slot into a reusable preset.</p>
      </button>

      {data.savedMeals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center">
          <p className="text-sm font-medium text-zinc-300">No saved meals yet</p>
          <p className="mt-1 text-xs text-zinc-500">Log a food with “Save”, or build a multi-ingredient meal below.</p>
          <button type="button" className={`${btnGhost} mx-auto mt-4`} onClick={() => setBuilder('new')}>
            <PlusIcon size={17} /> Create a meal
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {data.savedMeals.map((saved) => {
            const totals = sum(saved.items);
            const isOpen = expanded === saved.id;
            return (
              <div key={saved.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 text-left"
                  onClick={() => setExpanded(isOpen ? null : saved.id)}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-100">{saved.name}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {saved.items.length} {saved.items.length === 1 ? 'item' : 'items'} · {Math.round(totals.calories)} kcal · P {Math.round(totals.protein)} · C {Math.round(totals.carbs)} · F {Math.round(totals.fat)}
                    </p>
                  </div>
                  <ChevronRightIcon size={18} className={`mt-1 shrink-0 text-zinc-500 transition ${isOpen ? 'rotate-90' : ''}`} />
                </button>

                {isOpen ? (
                  <div className="mt-3 space-y-1 border-t border-zinc-800 pt-3">
                    {saved.items.map((item, index) => (
                      <p key={index} className="flex justify-between gap-2 text-xs text-zinc-400">
                        <span className="truncate">{item.name}</span>
                        <span className="shrink-0 tabular-nums text-zinc-500">{Math.round(item.calories)} kcal</span>
                      </p>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    className={`${btnPrimary} flex-1`}
                    onClick={() => {
                      addEntries(
                        saved.items.map((item) => ({
                          date,
                          meal,
                          name: item.name,
                          grams: item.grams,
                          source: 'saved' as const,
                          calories: item.calories,
                          protein: item.protein,
                          carbs: item.carbs,
                          fat: item.fat,
                        })),
                      );
                      notify(`Logged ${saved.name}`);
                    }}
                  >
                    <CheckIcon size={17} /> Log to {MEAL_LABELS[meal]}
                  </button>
                  <button type="button" className={`${btnGhost} px-3`} onClick={() => setBuilder(saved)} aria-label={`Edit ${saved.name}`}>
                    <PencilIcon size={17} />
                  </button>
                  <button
                    type="button"
                    className={btnDanger}
                    onClick={() => {
                      deleteMeal(saved.id);
                      notify('Meal deleted');
                    }}
                    aria-label={`Delete ${saved.name}`}
                  >
                    <TrashIcon size={17} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {builder ? (
        <MealBuilder
          initial={builder === 'new' ? null : builder}
          onClose={() => setBuilder(null)}
          onSave={(name, items, id) => {
            if (id) {
              updateMeal(id, { name, items });
              notify('Meal updated');
            } else {
              saveMeal({ name, items });
              notify('Meal saved');
            }
          }}
        />
      ) : null}
    </div>
  );
}
