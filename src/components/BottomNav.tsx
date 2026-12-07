import type { ComponentType } from 'react';
import { BookmarkIcon, CalendarIcon, PlusIcon, SettingsIcon, type IconProps } from './Icons';

export type Tab = 'today' | 'log' | 'saved' | 'settings';

const items: Array<{ id: Tab; label: string; Icon: ComponentType<IconProps> }> = [
  { id: 'today', label: 'Today', Icon: CalendarIcon },
  { id: 'log', label: 'Log Food', Icon: PlusIcon },
  { id: 'saved', label: 'Saved Meals', Icon: BookmarkIcon },
  { id: 'settings', label: 'Settings', Icon: SettingsIcon },
];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-lg">
      <div className="safe-bottom mx-auto grid max-w-lg grid-cols-4">
        {items.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors ${
                active ? 'text-emerald-400' : 'text-zinc-500 active:text-zinc-300'
              }`}
            >
              <Icon size={23} />
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
