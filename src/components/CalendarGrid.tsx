import React, { useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Zap,
  CalendarDays,
} from 'lucide-react';
import { AppSettings, TariffCategory, WorkEntry } from '../types/worklog';
import {
  SPANISH_MONTHS,
  SPANISH_WEEKDAYS_MON,
  SPANISH_WEEKDAYS_SUN,
  buildCalendarGrid,
  formatCurrency,
  formatHours,
} from '../utils/dateUtils';

interface CalendarGridProps {
  year: number;
  month: number;
  entries: WorkEntry[];
  settings: AppSettings;
  selectedDate: string | null;
  quickMarkActive: boolean;
  quickMarkHours: number;
  quickMarkTariffId: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onToggleQuickMark: () => void;
  onChangeQuickHours: (hours: number) => void;
  onChangeQuickTariff: (tariffId: string) => void;
  onDayClick: (isoDate: string) => void;
}

const QUICK_HOUR_PRESETS = [2, 4, 6, 8, 10, 12];

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  entries,
  settings,
  selectedDate,
  quickMarkActive,
  quickMarkHours,
  quickMarkTariffId,
  onPrevMonth,
  onNextMonth,
  onToday,
  onToggleQuickMark,
  onChangeQuickHours,
  onChangeQuickTariff,
  onDayClick,
}) => {
  const weekdays = settings.weekStartsOnMonday
    ? SPANISH_WEEKDAYS_MON
    : SPANISH_WEEKDAYS_SUN;

  const cells = useMemo(
    () => buildCalendarGrid(year, month, settings.weekStartsOnMonday),
    [year, month, settings.weekStartsOnMonday]
  );

  // Group entries by date for O(1) lookup per cell
  const dayMap = useMemo(() => {
    const map = new Map<
      string,
      { totalHours: number; totalAmount: number; entries: WorkEntry[] }
    >();
    for (const entry of entries) {
      const existing = map.get(entry.date);
      const amount = entry.hours * entry.hourlyRate;
      if (existing) {
        existing.totalHours += entry.hours;
        existing.totalAmount += amount;
        existing.entries.push(entry);
      } else {
        map.set(entry.date, {
          totalHours: entry.hours,
          totalAmount: amount,
          entries: [entry],
        });
      }
    }
    return map;
  }, [entries]);

  const getTariffColor = (tariffId: string): string => {
    const found = settings.tariffs.find((t: TariffCategory) => t.id === tariffId);
    return found?.color || '#0F766E';
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] overflow-hidden">
      {/* Calendar Header Navigation */}
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {SPANISH_MONTHS[month]} {year}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToday}
            className="min-h-[44px] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Mes anterior"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Mes siguiente"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mode Switcher Bar: Detail Edit vs Quick Stamp */}
      <div className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            {quickMarkActive ? (
              <span>Toca cualquier día para marcar o quitar {formatHours(quickMarkHours)}</span>
            ) : (
              <span>Toca un día para registrar o editar sus horas</span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleQuickMark}
            aria-pressed={quickMarkActive}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              quickMarkActive
                ? 'bg-teal-700 text-white hover:bg-teal-800'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {quickMarkActive ? (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>Marcado rápido activo</span>
              </>
            ) : (
              <>
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Marcado rápido</span>
              </>
            )}
          </button>
        </div>

        {quickMarkActive && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-1 overflow-x-auto py-0.5">
              {QUICK_HOUR_PRESETS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChangeQuickHours(h)}
                  className={`min-h-[36px] min-w-[40px] px-2.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                    quickMarkHours === h
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>

            <select
              aria-label="Tarifa para marcado rápido"
              value={quickMarkTariffId}
              onChange={(e) => onChangeQuickTariff(e.target.value)}
              className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {settings.tariffs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({formatCurrency(t.hourlyRate, settings.currencySymbol)}/h)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Weekday Column Headers */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/20">
        {weekdays.map((wd) => (
          <div
            key={wd}
            className="py-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar Cells */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
        {cells.map((cell) => {
          const dayData = dayMap.get(cell.iso);
          const hasWork = !!dayData && dayData.totalHours > 0;
          const isSelected = selectedDate === cell.iso;
          const primaryColor = hasWork
            ? getTariffColor(dayData.entries[0].tariffId)
            : undefined;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onDayClick(cell.iso)}
              aria-label={`${cell.iso}${hasWork ? `, ${formatHours(dayData.totalHours)}` : ''}`}
              className={`group relative min-h-[60px] sm:min-h-[78px] p-1.5 sm:p-2 flex flex-col items-stretch justify-between text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 cursor-pointer ${
                !cell.inCurrentMonth
                  ? 'bg-slate-50/60 dark:bg-slate-950/30 text-slate-400 dark:text-slate-600'
                  : cell.isWeekend
                  ? 'bg-slate-50/30 dark:bg-slate-900/15 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                  : 'bg-white dark:bg-[#161B22] hover:bg-slate-50 dark:hover:bg-slate-800/40'
              } ${
                isSelected
                  ? 'ring-2 ring-inset ring-teal-700 dark:ring-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 text-xs font-mono font-medium rounded-lg ${
                    cell.isToday
                      ? 'bg-teal-700 text-white font-semibold'
                      : cell.inCurrentMonth
                      ? 'text-slate-800 dark:text-slate-200'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {cell.day}
                </span>

                {hasWork && dayData.entries.length > 1 && (
                  <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                    ×{dayData.entries.length}
                  </span>
                )}
              </div>

              {hasWork ? (
                <div className="mt-1 flex flex-col gap-0.5">
                  <span
                    className="text-xs sm:text-sm font-mono font-semibold tabular-nums leading-tight"
                    style={{ color: primaryColor }}
                  >
                    {formatHours(dayData.totalHours)}
                  </span>
                  <span className="hidden sm:block text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {formatCurrency(dayData.totalAmount, settings.currencySymbol)}
                  </span>
                  <span
                    className="h-1 w-full rounded-full mt-0.5 opacity-85"
                    style={{ backgroundColor: primaryColor }}
                  />
                </div>
              ) : (
                <div className="h-4" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
