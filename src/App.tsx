import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  FileDown,
  Settings,
  X,
} from 'lucide-react';
import { CalendarGrid } from './components/CalendarGrid';
import { DayEntrySheet } from './components/DayEntrySheet';
import { MonthlyBreakdown } from './components/MonthlyBreakdown';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { SettingsPanel } from './components/SettingsPanel';
import { usePWAInstall } from './hooks/usePWAInstall';
import { AppSettings, AppTab, WorkEntry } from './types/worklog';
import {
  SPANISH_MONTHS,
  formatCurrency,
  formatHours,
} from './utils/dateUtils';
import { buildMonthlyPdf } from './utils/pdfExport';
import {
  computeMonthlyStats,
  generateSampleMonthEntries,
  loadEntries,
  loadSettings,
  saveEntries,
  saveSettings,
} from './utils/storage';

export default function App() {
  const now = new Date();
  const [currentYear, setCurrentYear] = useState<number>(now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(now.getMonth());
  const [activeTab, setActiveTab] = useState<AppTab>('calendar');

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [entries, setEntries] = useState<WorkEntry[]>(() => loadEntries());

  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState<boolean>(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(false);

  // Quick-stamp mode state
  const [quickMarkActive, setQuickMarkActive] = useState<boolean>(false);
  const [quickMarkHours, setQuickMarkHours] = useState<number>(8);
  const [quickMarkTariffId, setQuickMarkTariffId] = useState<string>(() => {
    const initial = loadSettings();
    return (initial.tariffs.find((t) => t.isDefault) || initial.tariffs[0]).id;
  });

  const { isInstallable, isInstalled, isIOS } = usePWAInstall();

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  // Persist settings and entries
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  // Ensure quickMarkTariffId remains valid if user deletes tariffs
  useEffect(() => {
    if (!settings.tariffs.some((t) => t.id === quickMarkTariffId)) {
      const fallback = settings.tariffs.find((t) => t.isDefault) || settings.tariffs[0];
      if (fallback) setQuickMarkTariffId(fallback.id);
    }
  }, [settings.tariffs, quickMarkTariffId]);

  const monthlyStats = useMemo(
    () => computeMonthlyStats(entries, currentYear, currentMonth, settings),
    [entries, currentYear, currentMonth, settings]
  );

  const lastWorkedEntry = useMemo(() => {
    if (entries.length === 0) return null;
    const sorted = [...entries].sort((a, b) => b.createdAt - a.createdAt);
    return sorted[0];
  }, [entries]);

  const sheetDayEntries = useMemo(() => {
    if (!sheetDate) return [];
    return entries
      .filter((e) => e.date === sheetDate)
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [entries, sheetDate]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  };

  const handleDayClick = (isoDate: string) => {
    if (quickMarkActive) {
      const existingOnDay = entries.filter((e) => e.date === isoDate);
      const tariff =
        settings.tariffs.find((t) => t.id === quickMarkTariffId) ||
        settings.tariffs[0];

      // If the day already has the exact same single quick-mark shift, toggle it off
      if (
        existingOnDay.length === 1 &&
        existingOnDay[0].hours === quickMarkHours &&
        existingOnDay[0].tariffId === tariff.id
      ) {
        setEntries((prev) => prev.filter((e) => e.date !== isoDate));
      } else {
        const newEntry: WorkEntry = {
          id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: isoDate,
          hours: quickMarkHours,
          tariffId: tariff.id,
          tariffName: tariff.name,
          hourlyRate: tariff.hourlyRate,
          createdAt: Date.now(),
        };
        setEntries((prev) => [
          ...prev.filter((e) => e.date !== isoDate),
          newEntry,
        ]);
      }
      return;
    }

    setSheetDate(isoDate);
  };

  const handleSaveEntry = (
    payload: Omit<WorkEntry, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === existingId ? { ...e, ...payload } : e
        )
      );
    } else {
      const newEntry: WorkEntry = {
        ...payload,
        id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      setEntries((prev) => [...prev, newEntry]);
    }
  };

  const handleDeleteEntry = (entryId: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const handleClearDay = (isoDate: string) => {
    setEntries((prev) => prev.filter((e) => e.date !== isoDate));
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const handleLoadSampleMonth = () => {
    const sample = generateSampleMonthEntries(
      currentYear,
      currentMonth,
      settings.tariffs
    );
    const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    setEntries((prev) => [
      ...prev.filter((e) => !e.date.startsWith(monthPrefix)),
      ...sample,
    ]);
  };

  const handleQuickDownloadPdf = () => {
    if (monthlyStats.entriesCount === 0) {
      setActiveTab('breakdown');
      return;
    }
    const pdf = buildMonthlyPdf(monthlyStats, settings);
    pdf.download();
  };

  const sym = settings.currencySymbol;
  const hasRetention = settings.taxRetentionPercent > 0;
  const displayTotal = hasRetention ? monthlyStats.totalNet : monthlyStats.totalGross;

  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-8">
      {/* Sticky Top Bar (Desktop 3-Zone Contract / Compact Mobile App Bar) */}
      <header className="sticky top-0 z-30 pt-safe bg-white/90 dark:bg-[#161B22]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 md:h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Jornada
          </span>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'calendar'
                  ? 'border-teal-700 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Calendario
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('breakdown')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'breakdown'
                  ? 'border-teal-700 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Desglose mensual
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-teal-700 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tarifas y ajustes
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (monthlyStats.entriesCount > 0) {
                  setPdfPreviewOpen(true);
                } else {
                  handleQuickDownloadPdf();
                }
              }}
              disabled={monthlyStats.entriesCount === 0}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* In-App PWA Install Banner (Android / iOS when installable) */}
        {!isInstalled && (isInstallable || isIOS) && !installBannerDismissed && (
          <div className="rounded-2xl border border-teal-200 dark:border-teal-900/60 bg-teal-50/70 dark:bg-teal-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Instala Jornada en tu móvil
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Acceso directo en pantalla de inicio y funcionamiento sin conexión.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setInstallBannerDismissed(true)}
                aria-label="Ocultar aviso de instalación"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-teal-100/70 dark:hover:bg-teal-900/40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mobile Quick Monthly Totals Strip (visible on < lg in Calendar Tab) */}
        {activeTab === 'calendar' && (
          <div className="lg:hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {SPANISH_MONTHS[currentMonth]} {currentYear} · {monthlyStats.daysWorked}{' '}
                {monthlyStats.daysWorked === 1 ? 'día' : 'días'}
              </p>
              <p className="text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(displayTotal, sym)}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Horas</p>
                <p className="text-base font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                  {formatHours(monthlyStats.totalHours)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('breakdown')}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                Ver desglose
              </button>
            </div>
          </div>
        )}

        {/* Tab 1: Calendar (+ Desktop Live Breakdown Side Panel) */}
        {activeTab === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <CalendarGrid
                year={currentYear}
                month={currentMonth}
                entries={entries}
                settings={settings}
                selectedDate={sheetDate}
                quickMarkActive={quickMarkActive}
                quickMarkHours={quickMarkHours}
                quickMarkTariffId={quickMarkTariffId}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onToday={handleToday}
                onToggleQuickMark={() => setQuickMarkActive((p) => !p)}
                onChangeQuickHours={setQuickMarkHours}
                onChangeQuickTariff={setQuickMarkTariffId}
                onDayClick={handleDayClick}
              />
            </div>

            <div className="hidden lg:block lg:col-span-5">
              <MonthlyBreakdown
                stats={monthlyStats}
                settings={settings}
                compact={true}
                onOpenPdfPreview={() => setPdfPreviewOpen(true)}
                onQuickDownloadPdf={handleQuickDownloadPdf}
                onSelectDate={(iso) => setSheetDate(iso)}
                onLoadSampleMonth={handleLoadSampleMonth}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Detailed Monthly Breakdown */}
        {activeTab === 'breakdown' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Desglose mensual de ingresos
              </h1>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161B22] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161B22] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            </div>

            <MonthlyBreakdown
              stats={monthlyStats}
              settings={settings}
              compact={false}
              onOpenPdfPreview={() => setPdfPreviewOpen(true)}
              onQuickDownloadPdf={handleQuickDownloadPdf}
              onSelectDate={(iso) => setSheetDate(iso)}
              onLoadSampleMonth={handleLoadSampleMonth}
            />
          </div>
        )}

        {/* Tab 3: Settings & Tariffs */}
        {activeTab === 'settings' && (
          <SettingsPanel
            settings={settings}
            entries={entries}
            onUpdateSettings={handleUpdateSettings}
            onImportEntries={(importedEntries, importedSettings) => {
              setEntries(importedEntries);
              if (importedSettings) setSettings(importedSettings);
            }}
            onLoadSampleMonth={() => {
              handleLoadSampleMonth();
              setActiveTab('calendar');
            }}
            onClearAllEntries={() => setEntries([])}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Android Thumb-Zone) */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-3 items-center h-14">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === 'calendar'
                ? 'text-teal-700 dark:text-teal-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span className="text-[11px] tracking-tight">Calendario</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('breakdown')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === 'breakdown'
                ? 'text-teal-700 dark:text-teal-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[11px] tracking-tight">Desglose</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'text-teal-700 dark:text-teal-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[11px] tracking-tight">Ajustes</span>
          </button>
        </div>
      </nav>

      {/* Day Entry Bottom Sheet */}
      <DayEntrySheet
        dateISO={sheetDate}
        dayEntries={sheetDayEntries}
        lastWorkedEntry={lastWorkedEntry}
        settings={settings}
        onClose={() => setSheetDate(null)}
        onSaveEntry={handleSaveEntry}
        onDeleteEntry={handleDeleteEntry}
        onClearDay={handleClearDay}
      />

      {/* PDF Preview & Share/Download Modal */}
      <PdfPreviewModal
        isOpen={pdfPreviewOpen}
        stats={monthlyStats}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onClose={() => setPdfPreviewOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
