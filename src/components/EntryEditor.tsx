import { useState } from 'react';
import { parseNumber } from '../lib/nutrition';
import { MEAL_SLOTS, MEAL_LABELS, type FoodEntry, type MealSlot } from '../lib/types';
import { useStore } from '../store/StoreContext';
import { TrashIcon } from './Icons';
import { Modal } from './Modal';
import { btnDanger, btnPrimary, inputCls, labelCls, selectCls } from './ui';

interface EntryEditorProps {
  entry: FoodEntry;
  onClose: () => void;
  onSave: (patch: Partial<FoodEntry>) => void;
  onDelete: (id: string) => void;
}

export function EntryEditor({ entry, onClose, onSave, onDelete }: EntryEditorProps) {
  const { notify } = useStore();
  const [name, setName] = useState(entry.name);
  const [meal, setMeal] = useState<MealSlot>(entry.meal);
  const [grams, setGrams] = useState(entry.grams != null ? String(entry.grams) : '');
  const [calories, setCalories] = useState(String(entry.calories));
  const [protein, setProtein] = useState(String(entry.protein));
  const [carbs, setCarbs] = useState(String(entry.carbs));
  const [fat, setFat] = useState(String(entry.fat));

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Give the entry a name first.');
      return;
    }
    onSave({
      name: trimmed,
      meal,
      grams: parseNumber(grams),
      calories: parseNumber(calories) ?? 0,
      protein: parseNumber(protein) ?? 0,
      carbs: parseNumber(carbs) ?? 0,
      fat: parseNumber(fat) ?? 0,
    });
    onClose();
  };

  return (
    <Modal title="Edit entry" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className={labelCls} htmlFor="edit-name">Food</label>
          <input id="edit-name" className={inputCls} value={name} onChange={(event) => setName(event.target.value)} autoFocus />
        </div>
        <div>
          <label className={labelCls} htmlFor="edit-meal">Meal</label>
          <select id="edit-meal" className={selectCls} value={meal} onChange={(event) => setMeal(event.target.value as MealSlot)}>
            {MEAL_SLOTS.map((slot) => (
              <option key={slot} value={slot}>{MEAL_LABELS[slot]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="edit-grams">Weight in grams (optional)</label>
          <input
            id="edit-grams"
            className={inputCls}
            inputMode="decimal"
            type="number"
            step="any"
            min="0"
            value={grams}
            onChange={(event) => setGrams(event.target.value)}
            placeholder="e.g. 175"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {([
            ['Calories', calories, setCalories],
            ['Protein (g)', protein, setProtein],
            ['Carbs (g)', carbs, setCarbs],
            ['Fat (g)', fat, setFat],
          ] as const).map(([label, value, setter]) => (
            <div key={label}>
              <label className={labelCls} htmlFor={`edit-${label}`}>{label}</label>
              <input
                id={`edit-${label}`}
                className={inputCls}
                inputMode="decimal"
                type="number"
                step="any"
                min="0"
                value={value}
                onChange={(event) => setter(event.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" className={`${btnPrimary} flex-1`} onClick={save}>Save changes</button>
          <button
            type="button"
            className={btnDanger}
            aria-label="Delete entry"
            onClick={() => {
              onDelete(entry.id);
              onClose();
            }}
          >
            <TrashIcon size={18} />
          </button>
        </div>
      </div>
    </Modal>
  );
}
