import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { Html5Qrcode } from 'html5-qrcode';
import {
  BarcodeIcon,
  CameraIcon,
  CheckIcon,
  MinusIcon,
  PlusIcon,
  ScaleIcon,
  SearchIcon,
} from '../components/Icons';
import { btnGhost, btnPrimary, inputCls, labelCls, selectCls } from '../components/ui';
import { lookupBarcode, type ProductInfo } from '../lib/openFoodFacts';
import { forGrams, multiply, parseNumber, round } from '../lib/nutrition';
import { searchFoods, usdaKeyInfo, type UsdaFood } from '../lib/usda';
import { MEAL_SLOTS, MEAL_LABELS, type EntrySource, type Macros, type MealSlot } from '../lib/types';
import { useStore } from '../store/StoreContext';

type Mode = 'barcode' | 'whole' | 'manual';

interface LogPayload {
  name: string;
  grams: number | null;
  macros: Macros;
  source: EntrySource;
}

interface PanelProps {
  onLog: (payload: LogPayload) => void;
  onSaveFood: (payload: LogPayload) => void;
}

function MacroReadout({ macros }: { macros: Macros }) {
  return (
    <div className="grid grid-cols-4 gap-2 rounded-xl bg-zinc-950/70 p-3 text-center">
      {([
        ['Calories', Math.round(macros.calories), 'text-emerald-300'],
        ['Protein', Math.round(macros.protein), 'text-blue-300'],
        ['Carbs', Math.round(macros.carbs), 'text-amber-300'],
        ['Fat', Math.round(macros.fat), 'text-purple-300'],
      ] as const).map(([label, value, color]) => (
        <div key={label}>
          <p className={`text-base font-bold tabular-nums ${color}`}>{value}</p>
          <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
        </div>
      ))}
    </div>
  );
}

function MealHint({ meal, date }: { meal: MealSlot; date: string }) {
  return (
    <p className="text-center text-[11px] text-zinc-500">
      Logging to <span className="font-medium text-zinc-300">{MEAL_LABELS[meal]}</span> on {date}
    </p>
  );
}

function BarcodePanel({ onLog, onSaveFood }: PanelProps) {
  const { notify } = useStore();
  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [amountMode, setAmountMode] = useState<'servings' | 'grams'>('servings');
  const [servings, setServings] = useState('1');
  const [grams, setGrams] = useState('100');
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const lookup = async (code: string) => {
    setLoading(true);
    setError(null);
    setProduct(null);
    try {
      const info = await lookupBarcode(code);
      setProduct(info);
      setServings('1');
      setGrams(String(info.servingGrams));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Barcode lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!scanning) return;
    let cancelled = false;
    let started = false;
    let scanner: Html5Qrcode | null = null;

    // Loaded on demand: the scanner is by far the largest dependency in the app.
    void (async () => {
      try {
        const { Html5Qrcode: Scanner } = await import('html5-qrcode');
        if (cancelled) return;
        scanner = new Scanner('barcode-reader', { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: Math.min(260, window.innerWidth - 80), height: 160 } },
          (decodedText) => {
            if (cancelled) return;
            setBarcode(decodedText);
            setScanning(false);
            void lookup(decodedText);
          },
          () => {
            // Most frames will not contain a barcode; ignore decode noise.
          },
        );
        started = true;
        if (cancelled) await scanner.stop().catch(() => undefined);
      } catch {
        if (!cancelled) {
          setError('Camera unavailable. Check camera permission or enter the barcode manually.');
          setScanning(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      scannerRef.current = null;
      if (scanner && started) void scanner.stop().catch(() => undefined);
    };
  }, [scanning]);

  const servingCount = parseNumber(servings) ?? 1;
  const gramWeight = parseNumber(grams) ?? 0;
  const computed = product
    ? amountMode === 'servings'
      ? multiply(product.perServing, Math.max(0, servingCount))
      : forGrams(product.per100, Math.max(0, gramWeight))
    : null;

  const payload = (): LogPayload | null =>
    product && computed
      ? {
          name: product.name,
          grams: amountMode === 'grams' ? gramWeight : round(product.servingGrams * servingCount),
          macros: computed,
          source: 'barcode',
        }
      : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="mb-3 flex items-center gap-2">
          <CameraIcon size={19} className="text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Scan a barcode</h2>
        </div>
        {scanning ? (
          <div className="space-y-3">
            <div
              id="barcode-reader"
              className="h-44 w-full overflow-hidden rounded-xl border border-zinc-700 bg-black"
            />
            <button type="button" className={`${btnGhost} w-full`} onClick={() => setScanning(false)}>
              Stop camera
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={`${btnPrimary} w-full`}
            onClick={() => {
              setError(null);
              setScanning(true);
            }}
          >
            <CameraIcon size={19} /> Open rear camera
          </button>
        )}
        <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-zinc-600">
          <span className="h-px flex-1 bg-zinc-800" /> or type it <span className="h-px flex-1 bg-zinc-800" />
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (barcode.trim()) void lookup(barcode);
          }}
        >
          <input
            className={inputCls}
            inputMode="numeric"
            pattern="[0-9]*"
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            placeholder="Barcode number"
            aria-label="Barcode number"
          />
          <button type="submit" className={btnPrimary} disabled={loading || !barcode.trim()}>
            <SearchIcon size={18} />
          </button>
        </form>
        <p className="mt-2 text-[11px] text-zinc-600">Poor lighting? Use the manual number above.</p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-900/60 bg-red-950/40 p-3 text-sm text-red-300">{error}</div>
      ) : null}
      {loading ? <p className="text-center text-sm text-zinc-400">Looking up product…</p> : null}

      {product ? (
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-start gap-3">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-white object-contain" />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-500">
                <BarcodeIcon size={26} />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-semibold leading-snug text-zinc-100">{product.name}</h3>
              <p className="mt-1 truncate text-xs text-zinc-500">
                {[product.brand, product.quantity].filter(Boolean).join(' · ') || product.barcode}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-zinc-950/70 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Per 100 g</p>
              <p className="text-sm font-semibold text-emerald-300">{Math.round(product.per100.calories)} kcal</p>
              <p className="mt-1 text-xs text-zinc-400">
                P {product.per100.protein} · C {product.per100.carbs} · F {product.per100.fat}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-950/70 p-3">
              <p className="mb-2 truncate text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Per serving ({product.servingLabel})
              </p>
              <p className="text-sm font-semibold text-emerald-300">{Math.round(product.perServing.calories)} kcal</p>
              <p className="mt-1 text-xs text-zinc-400">
                P {product.perServing.protein} · C {product.perServing.carbs} · F {product.perServing.fat}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 grid grid-cols-2 gap-2 rounded-xl bg-zinc-800/70 p-1">
              {(['servings', 'grams'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setAmountMode(option)}
                  className={`rounded-lg py-2 text-xs font-semibold capitalize transition ${
                    amountMode === option ? 'bg-zinc-700 text-zinc-50' : 'text-zinc-400'
                  }`}
                >
                  {option === 'servings' ? 'Servings' : 'Exact grams'}
                </button>
              ))}
            </div>
            {amountMode === 'servings' ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-2">
                <button
                  type="button"
                  onClick={() => setServings(String(Math.max(0.25, servingCount - 0.5)))}
                  className="flex h-11 w-11 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 active:bg-zinc-700"
                  aria-label="Decrease servings"
                >
                  <MinusIcon size={18} />
                </button>
                <div className="text-center">
                  <input
                    className="w-20 bg-transparent text-center text-xl font-bold tabular-nums text-zinc-50 outline-none"
                    inputMode="decimal"
                    type="number"
                    step="any"
                    min="0"
                    value={servings}
                    onChange={(event) => setServings(event.target.value)}
                    aria-label="Number of servings"
                  />
                  <p className="text-[11px] text-zinc-500">servings</p>
                </div>
                <button
                  type="button"
                  onClick={() => setServings(String(round(servingCount + 0.5)))}
                  className="flex h-11 w-11 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 active:bg-zinc-700"
                  aria-label="Increase servings"
                >
                  <PlusIcon size={18} />
                </button>
              </div>
            ) : (
              <div>
                <label className={labelCls} htmlFor="barcode-grams">Exact weight (g)</label>
                <div className="relative">
                  <input
                    id="barcode-grams"
                    className={`${inputCls} pr-12`}
                    inputMode="decimal"
                    type="number"
                    step="any"
                    min="0"
                    value={grams}
                    onChange={(event) => setGrams(event.target.value)}
                  />
                  <ScaleIcon size={18} className="pointer-events-none absolute right-4 top-3.5 text-zinc-500" />
                </div>
              </div>
            )}
          </div>

          {computed ? <MacroReadout macros={computed} /> : null}

          <div className="flex gap-2">
            <button
              type="button"
              className={`${btnPrimary} flex-1`}
              onClick={() => {
                const value = payload();
                if (value) {
                  onLog(value);
                  notify(`Logged ${value.name}`);
                }
              }}
            >
              <CheckIcon size={18} /> Log food
            </button>
            <button
              type="button"
              className={`${btnGhost} px-3`}
              onClick={() => {
                const value = payload();
                if (value) {
                  onSaveFood(value);
                  notify('Saved as a custom food');
                }
              }}
              aria-label="Save as custom food"
            >
              Save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function WholeFoodPanel({ onLog, onSaveFood }: PanelProps) {
  const { notify } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UsdaFood[]>([]);
  const [selected, setSelected] = useState<UsdaFood | null>(null);
  const [grams, setGrams] = useState('100');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (query.trim().length < 2 || selected) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchFoods(query, controller.signal)
        .then(setResults)
        .catch((caught: unknown) => {
          if (caught instanceof DOMException && caught.name === 'AbortError') return;
          setError(caught instanceof Error ? caught.message : 'USDA search failed.');
          setResults([]);
        })
        .finally(() => setLoading(false));
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selected]);

  const gramWeight = Math.max(0, parseNumber(grams) ?? 0);
  const computed = selected ? forGrams(selected.per100, gramWeight) : null;
  const payload = (): LogPayload | null =>
    selected && computed ? { name: selected.name, grams: gramWeight, macros: computed, source: 'usda' } : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="mb-3 flex items-center gap-2">
          <SearchIcon size={19} className="text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Search whole foods</h2>
        </div>
        <div className="relative">
          <input
            className={`${inputCls} pr-11`}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(null);
            }}
            placeholder="e.g. chicken breast, raw"
            aria-label="Search USDA foods"
          />
          <SearchIcon size={18} className="pointer-events-none absolute right-4 top-3.5 text-zinc-500" />
        </div>
        <p className="mt-2 text-[11px] text-zinc-600">
          Foundation &amp; SR Legacy foods first · API key: {usdaKeyInfo()}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-900/60 bg-red-950/40 p-3 text-sm text-red-300">{error}</div>
      ) : null}

      {!selected && query.trim().length >= 2 ? (
        <div className="space-y-2">
          {loading ? <p className="text-center text-sm text-zinc-400">Searching USDA…</p> : null}
          {results.map((food) => (
            <button
              key={food.id}
              type="button"
              onClick={() => {
                setSelected(food);
                setGrams('100');
              }}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left active:border-emerald-600"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="line-clamp-2 text-sm font-medium text-zinc-100">{food.name}</p>
                <span className="shrink-0 rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                  {food.dataType === 'Foundation' ? 'Foundation' : 'SR Legacy'}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {Math.round(food.per100.calories)} kcal / 100g · P {food.per100.protein} · C {food.per100.carbs} · F {food.per100.fat}
              </p>
            </button>
          ))}
          {!loading && results.length === 0 && !error ? (
            <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-600">
              No whole foods found. Try a simpler name.
            </p>
          ) : null}
        </div>
      ) : null}

      {selected ? (
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-zinc-100">{selected.name}</h3>
              <p className="mt-1 text-xs text-zinc-500">
                {selected.dataType} · per 100 g: {Math.round(selected.per100.calories)} kcal
              </p>
            </div>
            <button type="button" className="shrink-0 text-xs font-medium text-emerald-400" onClick={() => setSelected(null)}>
              Change
            </button>
          </div>
          <div>
            <label className={labelCls} htmlFor="usda-grams">Weight in grams</label>
            <div className="relative">
              <input
                id="usda-grams"
                className={`${inputCls} pr-12`}
                inputMode="decimal"
                type="number"
                step="any"
                min="0"
                value={grams}
                onChange={(event) => setGrams(event.target.value)}
              />
              <ScaleIcon size={18} className="pointer-events-none absolute right-4 top-3.5 text-zinc-500" />
            </div>
            <div className="mt-2 flex gap-2">
              {[50, 100, 150, 200].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setGrams(String(amount))}
                  className={`flex-1 rounded-lg py-2 text-xs font-medium ${
                    grams === String(amount) ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {amount}g
                </button>
              ))}
            </div>
          </div>
          {computed ? <MacroReadout macros={computed} /> : null}
          <div className="flex gap-2">
            <button
              type="button"
              className={`${btnPrimary} flex-1`}
              onClick={() => {
                const value = payload();
                if (value) {
                  onLog(value);
                  notify(`Logged ${value.name}`);
                }
              }}
            >
              <CheckIcon size={18} /> Log food
            </button>
            <button
              type="button"
              className={`${btnGhost} px-3`}
              onClick={() => {
                const value = payload();
                if (value) {
                  onSaveFood(value);
                  notify('Saved as a custom food');
                }
              }}
              aria-label="Save as custom food"
            >
              Save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ManualPanel({ onLog, onSaveFood }: PanelProps) {
  const { notify } = useStore();
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [grams, setGrams] = useState('');
  const [saveAsFood, setSaveAsFood] = useState(false);

  const macros: Macros = {
    calories: parseNumber(calories) ?? 0,
    protein: parseNumber(protein) ?? 0,
    carbs: parseNumber(carbs) ?? 0,
    fat: parseNumber(fat) ?? 0,
  };
  const payload = (): LogPayload | null =>
    name.trim() ? { name: name.trim(), grams: parseNumber(grams), macros, source: 'manual' } : null;

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div>
        <label className={labelCls} htmlFor="manual-name">Food name</label>
        <input id="manual-name" className={inputCls} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Grandma's cookie" />
      </div>
      <div>
        <label className={labelCls} htmlFor="manual-grams">Weight in grams (optional)</label>
        <input
          id="manual-grams"
          className={inputCls}
          inputMode="decimal"
          type="number"
          step="any"
          min="0"
          value={grams}
          onChange={(event) => setGrams(event.target.value)}
          placeholder="e.g. 40"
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
            <label className={labelCls} htmlFor={`manual-${label}`}>{label}</label>
            <input
              id={`manual-${label}`}
              className={inputCls}
              inputMode="decimal"
              type="number"
              step="any"
              min="0"
              value={value}
              onChange={(event) => setter(event.target.value)}
              placeholder="0"
            />
          </div>
        ))}
      </div>
      <label className="flex items-center gap-3 rounded-xl bg-zinc-950/60 p-3 text-sm text-zinc-300">
        <input
          type="checkbox"
          checked={saveAsFood}
          onChange={(event) => setSaveAsFood(event.target.checked)}
          className="h-5 w-5 accent-emerald-500"
        />
        Also save as a reusable custom food
      </label>
      <button
        type="button"
        className={`${btnPrimary} w-full`}
        onClick={() => {
          const value = payload();
          if (!value) {
            notify('Give the food a name first.');
            return;
          }
          onLog(value);
          if (saveAsFood) onSaveFood(value);
          notify(saveAsFood ? 'Logged and saved as a custom food' : `Logged ${value.name}`);
        }}
      >
        <CheckIcon size={18} /> Log food
      </button>
    </div>
  );
}

export function LogTab({
  date,
  setDate,
  meal,
  setMeal,
}: {
  date: string;
  setDate: (date: string) => void;
  meal: MealSlot;
  setMeal: (meal: MealSlot) => void;
}) {
  const { addEntries, saveMeal } = useStore();
  const [mode, setMode] = useState<Mode>('barcode');

  const onLog = (payload: LogPayload) => {
    addEntries([
      {
        date,
        meal,
        name: payload.name,
        grams: payload.grams,
        source: payload.source,
        ...payload.macros,
      },
    ]);
  };

  const onSaveFood = (payload: LogPayload) => {
    saveMeal({
      name: payload.name,
      items: [{ name: payload.name, grams: payload.grams, ...payload.macros }],
    });
  };

  const panels: Record<Mode, ReactElement> = {
    barcode: <BarcodePanel onLog={onLog} onSaveFood={onSaveFood} />,
    whole: <WholeFoodPanel onLog={onLog} onSaveFood={onSaveFood} />,
    manual: <ManualPanel onLog={onLog} onSaveFood={onSaveFood} />,
  };

  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 pb-32 pt-6">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">Quick &amp; accurate</p>
        <h1 className="mt-1 text-2xl font-bold text-zinc-50">Log Food</h1>
      </header>

      <div className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-2">
        <div>
          <label className={labelCls} htmlFor="log-date">Date</label>
          <input
            id="log-date"
            type="date"
            className={selectCls}
            value={date}
            onChange={(event) => event.target.value && setDate(event.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="log-meal">Meal</label>
          <select id="log-meal" className={selectCls} value={meal} onChange={(event) => setMeal(event.target.value as MealSlot)}>
            {MEAL_SLOTS.map((slot) => (
              <option key={slot} value={slot}>{MEAL_LABELS[slot]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-900 p-1">
        {([
          ['barcode', 'Barcode', BarcodeIcon],
          ['whole', 'Whole food', SearchIcon],
          ['manual', 'Manual', PlusIcon],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg text-center text-[11px] font-semibold transition ${
              mode === id ? 'bg-zinc-700 text-zinc-50' : 'text-zinc-400'
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>

      {panels[mode]}
      <MealHint meal={meal} date={date} />
    </div>
  );
}
