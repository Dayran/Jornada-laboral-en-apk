import React, { useMemo, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { AppSettings, MonthlyStats } from '../types/worklog';
import {
  SPANISH_MONTHS,
  SPANISH_WEEKDAYS_FULL,
  formatCurrency,
  formatHours,
  formatShortSpanishDate,
  parseISODate,
} from '../utils/dateUtils';
import { buildMonthlyPdf } from '../utils/pdfExport';

interface PdfPreviewModalProps {
  isOpen: boolean;
  stats: MonthlyStats;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onClose: () => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  isOpen,
  stats,
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const sym = settings.currencySymbol;
  const monthLabel = SPANISH_MONTHS[stats.month];
  const hasRetention = settings.taxRetentionPercent > 0;

  const canNativeShare = useMemo(() => {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  }, []);

  if (!isOpen) return null;

  const handleDownload = () => {
    const pdf = buildMonthlyPdf(stats, settings);
    pdf.download();
  };

  const handleShare = async () => {
    const pdf = buildMonthlyPdf(stats, settings);
    const shared = await pdf.share();
    if (!shared) {
      pdf.download();
      setShareFeedback('PDF descargado en tu dispositivo');
      setTimeout(() => setShareFeedback(null), 3000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-slate-100 dark:bg-[#0D1117] border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="pdf-preview-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Vista previa del informe PDF
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {monthLabel} {stats.year} · Formato A4
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Quick PDF Metadata Fields */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Tu nombre (opcional en PDF)
              </label>
              <input
                type="text"
                value={settings.workerName}
                onChange={(e) => onUpdateSettings({ workerName: e.target.value })}
                placeholder="Ej. Laura García"
                className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Empresa / Cliente
              </label>
              <input
                type="text"
                value={settings.companyOrClient}
                onChange={(e) => onUpdateSettings({ companyOrClient: e.target.value })}
                placeholder="Ej. Estudio Norte S.L."
                className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Retención / Impuestos (%)
              </label>
              <input
                type="number"
                min="0"
                max="70"
                step="0.5"
                value={settings.taxRetentionPercent}
                onChange={(e) =>
                  onUpdateSettings({
                    taxRetentionPercent: Math.max(0, Math.min(70, Number(e.target.value) || 0)),
                  })
                }
                className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Paper Sheet Simulation */}
          <div className="rounded-xl bg-white text-slate-900 shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-1.5 bg-teal-700 w-full" />
            <div className="p-5 sm:p-7 space-y-6">
              {/* Document Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                    Informe Mensual de Horas e Ingresos
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Período: {monthLabel} {stats.year}
                  </p>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>Emitido: {new Date().toLocaleDateString('es-ES')}</div>
                  {(settings.workerName || settings.companyOrClient) && (
                    <div className="mt-1 font-medium text-slate-800">
                      {[settings.workerName, settings.companyOrClient]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Días trabajados
                  </div>
                  <div className="mt-1 text-lg font-mono font-bold tabular-nums">
                    {stats.daysWorked}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Horas totales
                  </div>
                  <div className="mt-1 text-lg font-mono font-bold tabular-nums">
                    {formatHours(stats.totalHours)}
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-3 ${
                    !hasRetention
                      ? 'border-teal-700 bg-teal-50/50'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    {hasRetention ? 'Total bruto' : 'Ingreso total'}
                  </div>
                  <div className="mt-1 text-lg font-mono font-bold tabular-nums">
                    {formatCurrency(stats.totalGross, sym)}
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-3 ${
                    hasRetention
                      ? 'border-teal-700 bg-teal-50/50'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    {hasRetention
                      ? `Neto (-${settings.taxRetentionPercent}%)`
                      : 'Media diaria'}
                  </div>
                  <div className="mt-1 text-lg font-mono font-bold tabular-nums text-teal-800">
                    {hasRetention
                      ? formatCurrency(stats.totalNet, sym)
                      : formatCurrency(stats.avgIncomePerDay, sym)}
                  </div>
                </div>
              </div>

              {/* Tariff Summary Table */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">
                  1. Resumen por tipo de jornada / tarifa
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-teal-700 text-white">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Tipo</th>
                        <th className="py-2 px-3 font-semibold text-right">Horas</th>
                        <th className="py-2 px-3 font-semibold text-right">Tarifa/h</th>
                        <th className="py-2 px-3 font-semibold text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {stats.byTariff.map((t) => (
                        <tr key={`${t.tariffId}-${t.hourlyRate}`}>
                          <td className="py-2 px-3 font-medium">{t.tariffName}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatHours(t.totalHours)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatCurrency(t.hourlyRate, sym)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">
                            {formatCurrency(t.subtotal, sym)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Daily Breakdown Table */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">
                  2. Desglose diario detallado ({stats.entries.length} registros)
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-800 text-white">
                      <tr>
                        <th className="py-2 px-2.5 font-semibold">Fecha</th>
                        <th className="py-2 px-2.5 font-semibold">Tipo</th>
                        <th className="py-2 px-2.5 font-semibold">Notas</th>
                        <th className="py-2 px-2.5 font-semibold text-right">Horas</th>
                        <th className="py-2 px-2.5 font-semibold text-right">Importe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {stats.entries.map((entry) => {
                        const wd = SPANISH_WEEKDAYS_FULL[parseISODate(entry.date).getDay()].slice(0, 3);
                        const subtotal = Math.round(entry.hours * entry.hourlyRate * 100) / 100;
                        const detail =
                          [
                            entry.startTime && entry.endTime
                              ? `${entry.startTime}-${entry.endTime}`
                              : '',
                            entry.note || '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—';
                        return (
                          <tr key={entry.id} className="even:bg-slate-50">
                            <td className="py-1.5 px-2.5 font-mono whitespace-nowrap">
                              {formatShortSpanishDate(entry.date)} ({wd})
                            </td>
                            <td className="py-1.5 px-2.5">{entry.tariffName}</td>
                            <td className="py-1.5 px-2.5 text-slate-600">{detail}</td>
                            <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                              {formatHours(entry.hours)}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                              {formatCurrency(subtotal, sym)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Actions */}
        <div className="px-5 py-3.5 bg-white dark:bg-[#161B22] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          {shareFeedback ? (
            <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
              {shareFeedback}
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Total: {formatCurrency(hasRetention ? stats.totalNet : stats.totalGross, sym)}
            </span>
          )}

          <div className="flex items-center gap-2">
            {canNativeShare && (
              <button
                type="button"
                onClick={handleShare}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Compartir</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Descargar PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
