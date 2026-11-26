import React, { useEffect, useState } from 'react';
import {
  Clock,
  Copy,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AppSettings, WorkEntry } from '../types/worklog';
import {
  calculateHoursFromSchedule,
  formatCurrency,
  formatHours,
  formatLongSpanishDate,
} from '../utils/dateUtils';

interface DayEntrySheetProps {
  dateISO: string | null;
  dayEntries: WorkEntry[];
  lastWorkedEntry: WorkEntry | null;
  settings: AppSettings;
  onClose: () => void;
  onSaveEntry: (entry: Omit<WorkEntry, 'id' | 'createdAt'>, existingId?: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onClearDay: (dateISO: string) => void;
}

const HOUR_PRESETS = [4, 6, 7.5, 8, 9, 10, 12];

export const DayEntrySheet: React.FC<DayEntrySheetProps> = ({
  dateISO,
  dayEntries,
  lastWorkedEntry,
  settings,
  onClose,
  onSaveEntry,
  onDeleteEntry,
  onClearDay,
}) => {
  const defaultTariff =
    settings.tariffs.find((t) => t.isDefault) || settings.tariffs[0];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [hours, setHours] = useState<string>('8');
  const [tariffId, setTariffId] = useState<string>(defaultTariff.id);
  const [useSchedule, setUseSchedule] = useState<boolean>(false);
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('17:30');
  const [breakMinutes, setBreakMinutes] = useState<string>('30');
  const [note, setNote] = useState<string>('');

  // Reset form when opening a new date
  useEffect(() => {
    if (!dateISO) return;
    setEditingId(null);
    setHours('8');
    setTariffId(defaultTariff.id);
    setUseSchedule(false);
    setStartTime('09:00');
    setEndTime('17:30');
    setBreakMinutes('30');
    setNote('');
  }, [dateISO, defaultTariff.id]);

  // Auto-calculate hours when schedule calculator is enabled
  useEffect(() => {
    if (!useSchedule) return;
    const computed = calculateHoursFromSchedule(
      startTime,
      endTime,
      Number(breakMinutes) || 0
    );
    if (computed !== null) {
      setHours(String(computed));
    }
  }, [useSchedule, startTime, endTime, breakMinutes]);

  if (!dateISO) return null;

  const selectedTariff =
    settings.tariffs.find((t) => t.id === tariffId) || defaultTariff;
  const numericHours = Math.max(0, Math.min(24, Number(hours) || 0));
  const previewEarnings =
    Math.round(numericHours * selectedTariff.hourlyRate * 100) / 100;

  const dayTotalHours = dayEntries.reduce((sum, e) => sum + e.hours, 0);
  const dayTotalIncome = dayEntries.reduce(
    (sum, e) => sum + e.hours * e.hourlyRate,
    0
  );

  const handleEditExisting = (entry: WorkEntry) => {
    setEditingId(entry.id);
    setHours(String(entry.hours));
    setTariffId(
      settings.tariffs.some((t) => t.id === entry.tariffId)
        ? entry.tariffId
        : defaultTariff.id
    );
    if (entry.startTime && entry.endTime) {
      setUseSchedule(true);
      setStartTime(entry.startTime);
      setEndTime(entry.endTime);
      setBreakMinutes(String(entry.breakMinutes || 0));
    } else {
      setUseSchedule(false);
    }
    setNote(entry.note || '');
  };

  const handleStepHours = (delta: number) => {
    setUseSchedule(false);
    const next = Math.max(0.5, Math.min(24, Math.round((numericHours + delta) * 100) / 100));
    setHours(String(next));
  };

  const handleCopyLastWorked = () => {
    if (!lastWorkedEntry) return;
    onSaveEntry({
      date: dateISO,
      hours: lastWorkedEntry.hours,
      tariffId: lastWorkedEntry.tariffId,
      tariffName: lastWorkedEntry.tariffName,
      hourlyRate: lastWorkedEntry.hourlyRate,
      startTime: lastWorkedEntry.startTime,
      endTime: lastWorkedEntry.endTime,
      breakMinutes: lastWorkedEntry.breakMinutes,
      note: lastWorkedEntry.note,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericHours <= 0) return;

    onSaveEntry(
      {
        date: dateISO,
        hours: numericHours,
        tariffId: selectedTariff.id,
        tariffName: selectedTariff.name,
        hourlyRate: selectedTariff.hourlyRate,
        startTime: useSchedule ? startTime : undefined,
        endTime: useSchedule ? endTime : undefined,
        breakMinutes: useSchedule ? Number(breakMinutes) || 0 : undefined,
        note: note.trim() || undefined,
      },
      editingId || undefined
    );

    // Reset form for adding another shift or close if editing
    setEditingId(null);
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-sheet-title"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#161B22] border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-3 pb-1">
          <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-3 sm:pt-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              id="day-sheet-title"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-white capitalize"
            >
              {formatLongSpanishDate(dateISO)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              {dayEntries.length > 0
                ? `${formatHours(dayTotalHours)} · ${formatCurrency(dayTotalIncome, settings.currencySymbol)}`
                : 'Sin horas registradas'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Existing Day Entries */}
          {dayEntries.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Turnos del día ({dayEntries.length})
                </span>
                <button
                  type="button"
                  onClick={() => onClearDay(dateISO)}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Vaciar día
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {dayEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 bg-slate-50/50 dark:bg-slate-900/30 ${
                      editingId === entry.id ? 'bg-teal-50/60 dark:bg-teal-950/30' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleEditExisting(entry)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                        <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                          {formatHours(entry.hours)}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className="truncate">{entry.tariffName}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {entry.startTime && entry.endTime
                          ? `${entry.startTime}–${entry.endTime}${entry.note ? ` · ${entry.note}` : ''}`
                          : entry.note || `${formatCurrency(entry.hourlyRate, settings.currencySymbol)}/h`}
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatCurrency(entry.hours * entry.hourlyRate, settings.currencySymbol)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingId === entry.id) setEditingId(null);
                          onDeleteEntry(entry.id);
                        }}
                        aria-label="Eliminar registro"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Copy Last Worked Day (only when day is empty) */}
          {dayEntries.length === 0 && lastWorkedEntry && (
            <button
              type="button"
              onClick={handleCopyLastWorked}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>
                Repetir último turno ({formatHours(lastWorkedEntry.hours)} · {lastWorkedEntry.tariffName})
              </span>
            </button>
          )}

          {/* Add / Edit Shift Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {editingId ? 'Editando turno seleccionado' : 'Añadir turno'}
              </span>
              {editingId && (
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancelar edición
                </button>
              )}
            </div>

            {/* Hour Presets */}
            <div className="grid grid-cols-7 gap-1.5">
              {HOUR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setUseSchedule(false);
                    setHours(String(preset));
                  }}
                  className={`min-h-[40px] rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer ${
                    !useSchedule && numericHours === preset
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset}h
                </button>
              ))}
            </div>

            {/* Numeric Hours Stepper */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStepHours(-0.5)}
                aria-label="Restar media hora"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="relative flex-1">
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="24"
                  value={hours}
                  onChange={(e) => {
                    setUseSchedule(false);
                    setHours(e.target.value);
                  }}
                  aria-label="Horas trabajadas"
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-center text-lg font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                  horas
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleStepHours(0.5)}
                aria-label="Sumar media hora"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Optional Schedule Calculator Toggle */}
            <div>
              <button
                type="button"
                onClick={() => setUseSchedule((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {useSchedule ? 'Ocultar horario entrada/salida' : 'Calcular por horario (entrada / salida)'}
                </span>
              </button>

              {useSchedule && (
                <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Entrada
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Salida
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Pausa (min)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="300"
                      step="5"
                      value={breakMinutes}
                      onChange={(e) => setBreakMinutes(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Tariff Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Tipo de jornada / tarifa
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {settings.tariffs.map((tariff) => {
                  const active = tariff.id === selectedTariff.id;
                  return (
                    <button
                      key={tariff.id}
                      type="button"
                      onClick={() => setTariffId(tariff.id)}
                      className={`min-h-[44px] flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'border-teal-700 dark:border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: tariff.color }}
                        />
                        <span className="truncate">{tariff.name}</span>
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-400 shrink-0 tabular-nums">
                        {formatCurrency(tariff.hourlyRate, settings.currencySymbol)}/h
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota opcional (ej. Turno tarde, Proyecto cliente...)"
                maxLength={80}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={numericHours <= 0}
              className="w-full min-h-[48px] flex items-center justify-between rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
            >
              <span>{editingId ? 'Actualizar turno' : 'Guardar horas'}</span>
              <span className="font-mono tabular-nums">
                {formatHours(numericHours)} · {formatCurrency(previewEarnings, settings.currencySymbol)}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
