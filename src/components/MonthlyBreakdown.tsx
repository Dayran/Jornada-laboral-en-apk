import React, { useMemo, useState } from 'react';
import {
  FileDown,
  Eye,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { AppSettings, MonthlyStats, WorkEntry } from '../types/worklog';
import {
  SPANISH_MONTHS,
  SPANISH_WEEKDAYS_FULL,
  formatCurrency,
  formatHours,
  formatShortSpanishDate,
  parseISODate,
} from '../utils/dateUtils';

interface MonthlyBreakdownProps {
  stats: MonthlyStats;
  settings: AppSettings;
  compact?: boolean;
  onOpenPdfPreview: () => void;
  onQuickDownloadPdf: () => void;
  onSelectDate: (isoDate: string) => void;
  onLoadSampleMonth: () => void;
}

export const MonthlyBreakdown: React.FC<MonthlyBreakdownProps> = ({
  stats,
  settings,
  compact = false,
  onOpenPdfPreview,
  onQuickDownloadPdf,
  onSelectDate,
  onLoadSampleMonth,
}) => {
  const [tariffFilter, setTariffFilter] = useState<string>('all');
  const sym = settings.currencySymbol;
  const hasRetention = settings.taxRetentionPercent > 0;
  const monthLabel = SPANISH_MONTHS[stats.month];

  const filteredEntries = useMemo(() => {
    if (tariffFilter === 'all') return stats.entries;
    return stats.entries.filter((e) => e.tariffId === tariffFilter);
  }, [stats.entries, tariffFilter]);

  return (
    <div className="space-y-4">
      {/* Executive Summary Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Resumen de {monthLabel} {stats.year}
            </p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(hasRetention ? stats.totalNet : stats.totalGross, sym)}
              </span>
              {hasRetention && (
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  Bruto {formatCurrency(stats.totalGross, sym)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPdfPreview}
              disabled={stats.entriesCount === 0}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>Vista previa</span>
            </button>
            <button
              type="button"
              onClick={onQuickDownloadPdf}
              disabled={stats.entriesCount === 0}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>

        {/* 4 Key Metrics Grid */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Horas totales</p>
            <p className="mt-0.5 text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {formatHours(stats.totalHours)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Días trabajados</p>
            <p className="mt-0.5 text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {stats.daysWorked}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Media diaria</p>
            <p className="mt-0.5 text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {formatCurrency(stats.avgIncomePerDay, sym)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {hasRetention ? `Retención (${settings.taxRetentionPercent}%)` : 'Tarifa media'}
            </p>
            <p className="mt-0.5 text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {hasRetention
                ? `-${formatCurrency(stats.totalRetention, sym)}`
                : `${formatCurrency(stats.avgHourlyRate, sym)}/h`}
            </p>
          </div>
        </div>
      </section>

      {/* Empty State or Breakdown Content */}
      {stats.entriesCount === 0 ? (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No hay horas registradas en {monthLabel} {stats.year}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Marca tus días en el calendario para calcular tus ingresos y generar el informe mensual en PDF.
          </p>
          <button
            type="button"
            onClick={onLoadSampleMonth}
            className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>Rellenar mes de ejemplo para probar</span>
          </button>
        </section>
      ) : (
        <>
          {/* Breakdown by Tariff / Category */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 sm:p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Desglose por tipo de jornada
            </h3>

            <div className="mt-3 space-y-3">
              {stats.byTariff.map((item) => (
                <div key={`${item.tariffId}-${item.hourlyRate}`} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.tariffName}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                        {formatHours(item.totalHours)} × {formatCurrency(item.hourlyRate, sym)}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white shrink-0 tabular-nums">
                      {formatCurrency(item.subtotal, sym)}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, item.percentageOfIncome)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Detailed Chronological Log */}
          {!compact && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Detalle diario ({filteredEntries.length} registros)
                </h3>

                {stats.byTariff.length > 1 && (
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl overflow-x-auto max-w-full">
                    <button
                      type="button"
                      onClick={() => setTariffFilter('all')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        tariffFilter === 'all'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Todas
                    </button>
                    {settings.tariffs
                      .filter((t) => stats.entries.some((e) => e.tariffId === t.id))
                      .map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTariffFilter(t.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            tariffFilter === t.id
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {t.name}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEntries.map((entry: WorkEntry) => {
                  const weekday = SPANISH_WEEKDAYS_FULL[parseISODate(entry.date).getDay()];
                  const amount = Math.round(entry.hours * entry.hourlyRate * 100) / 100;
                  const tariffColor =
                    settings.tariffs.find((t) => t.id === entry.tariffId)?.color || '#0F766E';

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelectDate(entry.date)}
                      className="w-full min-h-[56px] flex items-center justify-between gap-3 px-4 sm:px-5 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-1.5 h-8 rounded-full shrink-0"
                          style={{ backgroundColor: tariffColor }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                            <span className="font-mono tabular-nums">
                              {formatShortSpanishDate(entry.date)}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className="font-normal text-slate-600 dark:text-slate-300 truncate">
                              {weekday}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {entry.tariffName}
                            {entry.startTime && entry.endTime
                              ? ` · ${entry.startTime}–${entry.endTime}`
                              : ''}
                            {entry.note ? ` · ${entry.note}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <div className="text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatCurrency(amount, sym)}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatHours(entry.hours)} · {formatCurrency(entry.hourlyRate, sym)}/h
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
