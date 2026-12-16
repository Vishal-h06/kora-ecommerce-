import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../../../shared/types';
import { useStore } from '../context/StoreContext';

export const ThemeSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { themePreference, resolvedTheme, setThemePreference } = useStore();

  const options: Array<{
    id: ThemePreference;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'light', label: 'Light', desc: 'Vibrant lavender & crisp white', icon: Sun },
    { id: 'dark', label: 'Dark', desc: 'Deep navy night palette', icon: Moon },
    { id: 'system', label: 'System', desc: 'Match OS appearance', icon: Monitor },
  ];

  return (
    <div
      className={`rounded-2xl border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] ${
        compact ? 'p-4' : 'p-5'
      } space-y-3`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#20213A] dark:text-[#F8FAFC]">Appearance</h3>
          <p className="text-xs text-neutral-500 dark:text-slate-400">
            Choose your preferred theme across all pages.
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5546FF]/10 text-[#5546FF] dark:bg-[#5546FF]/25 dark:text-indigo-300 capitalize">
          Active: {resolvedTheme}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = themePreference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => void setThemePreference(opt.id)}
              className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                active
                  ? 'border-[#5546FF] bg-gradient-to-br from-[#5546FF] to-[#8B5CF6] text-white shadow-md shadow-[#5546FF]/25'
                  : 'border-[#E2DDF8] dark:border-[#2A3556] bg-white dark:bg-[#1E2740] text-[#20213A] dark:text-slate-200 hover:border-[#5546FF]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4" />
                {active && <span className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <div className="text-xs font-bold">{opt.label}</div>
              {!compact && (
                <div
                  className={`text-[10px] leading-tight ${
                    active ? 'text-indigo-100' : 'text-neutral-400 dark:text-slate-400'
                  }`}
                >
                  {opt.desc}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
