import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { DownloadIcon, InfoIcon, UploadIcon } from '../components/Icons';
import { btnDanger, btnGhost, btnPrimary, cardCls, inputCls, labelCls } from '../components/ui';
import { downloadBackup, mergeBackup, parseBackup } from '../lib/backup';
import { parseNumber } from '../lib/nutrition';
import { usdaKeyInfo } from '../lib/usda';
import type { AppData, Goals } from '../lib/types';
import { useStore } from '../store/StoreContext';

type GoalForm = Record<keyof Goals, string>;

function toGoalForm(goals: Goals): GoalForm {
  return {
    calories: String(goals.calories),
    protein: String(goals.protein),
    carbs: String(goals.carbs),
    fat: String(goals.fat),
  };
}

export function SettingsTab() {
  const { data, setGoals, replaceData, clearAll, notify } = useStore();
  const [goals, setGoalsLocal] = useState<GoalForm>(() => toGoalForm(data.goals));
  const [incoming, setIncoming] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setGoalsLocal(toGoalForm(data.goals)), [data.goals]);

  const saveGoals = () => {
    const next: Goals = {
      calories: parseNumber(goals.calories) ?? 0,
      protein: parseNumber(goals.protein) ?? 0,
      carbs: parseNumber(goals.carbs) ?? 0,
      fat: parseNumber(goals.fat) ?? 0,
    };
    if (Object.values(next).some((value) => value <= 0)) {
      notify('Every daily target must be greater than zero.');
      return;
    }
    setGoals(next);
    notify('Daily targets updated');
  };

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = parseBackup(await file.text());
      setIncoming(parsed);
      setError(null);
    } catch (caught) {
      setIncoming(null);
      setError(caught instanceof Error ? caught.message : 'Could not read that backup.');
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-32 pt-6">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">Your data, your device</p>
        <h1 className="mt-1 text-2xl font-bold text-zinc-50">Settings</h1>
      </header>

      <section className={cardCls}>
        <h2 className="text-sm font-semibold text-zinc-100">Daily targets</h2>
        <p className="mt-1 text-xs text-zinc-500">Used by the progress rings on the Today tab.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {([
            ['calories', 'Calories (kcal)'],
            ['protein', 'Protein (g)'],
            ['carbs', 'Carbs (g)'],
            ['fat', 'Fat (g)'],
          ] as const).map(([key, label]) => (
            <div key={key}>
              <label className={labelCls} htmlFor={`goal-${key}`}>{label}</label>
              <input
                id={`goal-${key}`}
                className={inputCls}
                inputMode="decimal"
                type="number"
                step="any"
                min="1"
                value={goals[key]}
                onChange={(event) => setGoalsLocal((current) => ({ ...current, [key]: event.target.value }))}
              />
            </div>
          ))}
        </div>
        <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={saveGoals}>Save targets</button>
      </section>

      <section className={cardCls}>
        <h2 className="text-sm font-semibold text-zinc-100">Backup &amp; transfer</h2>
        <p className="mt-1 text-xs text-zinc-500">Everything lives on this device. Export a JSON file whenever you want a copy.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className={btnGhost} onClick={() => { downloadBackup(data); notify('Backup downloaded'); }}>
            <DownloadIcon size={17} /> Export JSON
          </button>
          <button type="button" className={btnGhost} onClick={() => fileRef.current?.click()}>
            <UploadIcon size={17} /> Import JSON
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={readFile} className="hidden" aria-label="Import backup file" />

        {error ? <p className="mt-3 rounded-lg bg-red-950/50 p-3 text-xs text-red-300">{error}</p> : null}

        {incoming ? (
          <div className="mt-4 rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-3">
            <p className="text-xs font-semibold text-emerald-200">Backup ready to import</p>
            <p className="mt-1 text-xs text-emerald-200/70">
              {incoming.entries.length} entries · {incoming.savedMeals.length} saved meals · {incoming.goals.calories} kcal goal
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className={`${btnPrimary} flex-1`}
                onClick={() => {
                  replaceData(incoming);
                  setIncoming(null);
                  notify('Backup restored');
                }}
              >
                Replace all
              </button>
              <button
                type="button"
                className={`${btnGhost} flex-1`}
                onClick={() => {
                  replaceData(mergeBackup(data, incoming));
                  setIncoming(null);
                  notify('Backup merged');
                }}
              >
                Merge
              </button>
            </div>
            <p className="mt-2 text-[10px] text-emerald-200/50">Merge keeps your current targets and adds any new entries or meals.</p>
          </div>
        ) : null}
      </section>

      <section className={cardCls}>
        <h2 className="text-sm font-semibold text-zinc-100">Install on iPhone</h2>
        <div className="mt-3 flex gap-2 rounded-xl bg-zinc-950/60 p-3 text-xs text-zinc-400">
          <InfoIcon size={18} className="mt-0.5 shrink-0 text-emerald-400" />
          <p>Open this app in <span className="font-medium text-zinc-200">Safari</span>, tap the Share button, then choose <span className="font-medium text-zinc-200">Add to Home Screen</span>. It works offline once installed.</p>
        </div>
      </section>

      <section className={cardCls}>
        <h2 className="text-sm font-semibold text-zinc-100">About</h2>
        <dl className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Version</dt>
            <dd className="text-zinc-300">1.0.0</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Storage</dt>
            <dd className="text-zinc-300">IndexedDB (offline)</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">USDA key</dt>
            <dd className="truncate text-zinc-300">{usdaKeyInfo()}</dd>
          </div>
        </dl>
        <button
          type="button"
          className={`${btnDanger} mt-4 w-full`}
          onClick={() => {
            if (window.confirm('Delete all entries, saved meals and targets from this device? This cannot be undone.')) {
              clearAll();
              notify('All local data cleared');
            }
          }}
        >
          Clear all data
        </button>
      </section>
    </div>
  );
}
