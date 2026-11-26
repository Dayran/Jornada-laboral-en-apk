import React, { useRef, useState } from 'react';
import {
  Download,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, TariffCategory, WorkEntry } from '../types/worklog';
import { CURRENCY_OPTIONS, TARIFF_COLORS } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  settings: AppSettings;
  entries: WorkEntry[];
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onImportEntries: (entries: WorkEntry[], importedSettings?: AppSettings) => void;
  onLoadSampleMonth: () => void;
  onClearAllEntries: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  entries,
  onUpdateSettings,
  onImportEntries,
  onLoadSampleMonth,
  onClearAllEntries,
}) => {
  const [newTariffName, setNewTariffName] = useState('');
  const [newTariffRate, setNewTariffRate] = useState('18');
  const [newTariffColor, setNewTariffColor] = useState(TARIFF_COLORS[3]);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddTariff = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(newTariffRate);
    if (!newTariffName.trim() || Number.isNaN(rate) || rate < 0) return;

    const created: TariffCategory = {
      id: `tariff-${Date.now()}`,
      name: newTariffName.trim(),
      hourlyRate: Math.round(rate * 100) / 100,
      color: newTariffColor,
    };

    onUpdateSettings({
      tariffs: [...settings.tariffs, created],
    });
    setNewTariffName('');
    setNewTariffRate('18');
  };

  const handleUpdateTariffRate = (id: string, rateStr: string) => {
    const rate = Number(rateStr);
    if (Number.isNaN(rate) || rate < 0) return;
    onUpdateSettings({
      tariffs: settings.tariffs.map((t) =>
        t.id === id ? { ...t, hourlyRate: rate } : t
      ),
    });
  };

  const handleUpdateTariffName = (id: string, name: string) => {
    onUpdateSettings({
      tariffs: settings.tariffs.map((t) => (t.id === id ? { ...t, name } : t)),
    });
  };

  const handleDeleteTariff = (id: string) => {
    if (settings.tariffs.length <= 1) return;
    const remaining = settings.tariffs.filter((t) => t.id !== id);
    if (!remaining.some((t) => t.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    onUpdateSettings({ tariffs: remaining });
  };

  const handleSetDefaultTariff = (id: string) => {
    onUpdateSettings({
      tariffs: settings.tariffs.map((t) => ({ ...t, isDefault: t.id === id })),
    });
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Jornada',
      settings,
      entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jornada_copia_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Copia de seguridad descargada.');
    setTimeout(() => setBackupMessage(null), 3500);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.entries)) {
          onImportEntries(parsed.entries, parsed.settings);
          setBackupMessage(`Importados ${parsed.entries.length} registros correctamente.`);
        } else {
          setBackupMessage('Archivo no válido.');
        }
      } catch {
        setBackupMessage('Error leyendo el archivo JSON.');
      }
      setTimeout(() => setBackupMessage(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Install App on Android */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Instalar en Android / Móvil
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Úsala como aplicación independiente y sin conexión desde tu pantalla de inicio.
            </p>
          </div>
          <PWAInstallButton variant="card" />
        </div>
      </section>

      {/* Tariffs & Hourly Rates */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Tarifas por hora
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configura distintos precios por hora según tipo de turno, extra o cliente.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {settings.tariffs.map((tariff) => (
            <div
              key={tariff.id}
              className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 p-3 bg-slate-50/40 dark:bg-slate-900/20"
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-[160px]">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: tariff.color }}
                />
                <input
                  type="text"
                  value={tariff.name}
                  onChange={(e) => handleUpdateTariffName(tariff.id, e.target.value)}
                  aria-label="Nombre de tarifa"
                  className="w-full min-h-[38px] rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-teal-600 bg-transparent px-2 text-sm font-medium text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="relative w-24">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={tariff.hourlyRate}
                    onChange={(e) => handleUpdateTariffRate(tariff.id, e.target.value)}
                    aria-label="Precio por hora"
                    className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-7 pl-2.5 text-right text-sm font-mono font-semibold text-slate-900 dark:text-white"
                  />
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    {settings.currencySymbol}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleSetDefaultTariff(tariff.id)}
                  className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    tariff.isDefault
                      ? 'bg-teal-700 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tariff.isDefault ? 'Principal' : 'Usar base'}
                </button>

                {settings.tariffs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteTariff(tariff.id)}
                    aria-label="Eliminar tarifa"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add New Tariff Form */}
        <form onSubmit={handleAddTariff} className="flex flex-wrap items-center gap-2 pt-1">
          <div className="flex items-center gap-1">
            {TARIFF_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewTariffColor(c)}
                aria-label={`Color ${c}`}
                className={`w-6 h-6 rounded-md transition-transform cursor-pointer ${
                  newTariffColor === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-105' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <input
            type="text"
            value={newTariffName}
            onChange={(e) => setNewTariffName(e.target.value)}
            placeholder="Nueva tarifa (ej. Turno noche)"
            className="flex-1 min-w-[160px] min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
          />
          <input
            type="number"
            min="0"
            step="0.5"
            value={newTariffRate}
            onChange={(e) => setNewTariffRate(e.target.value)}
            aria-label="Importe por hora"
            className="w-24 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 px-4 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Añadir</span>
          </button>
        </form>
      </section>

      {/* PDF Profile & Preferences */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 sm:p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Datos para PDF y preferencias
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Nombre completo
            </label>
            <input
              type="text"
              value={settings.workerName}
              onChange={(e) => onUpdateSettings({ workerName: e.target.value })}
              placeholder="Aparece en el encabezado del PDF"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Puesto o profesión
            </label>
            <input
              type="text"
              value={settings.workerRole}
              onChange={(e) => onUpdateSettings({ workerRole: e.target.value })}
              placeholder="Ej. Técnico / Freelance"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Empresa o cliente
            </label>
            <input
              type="text"
              value={settings.companyOrClient}
              onChange={(e) => onUpdateSettings({ companyOrClient: e.target.value })}
              placeholder="Opcional"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Retención / IRPF / Deducción (%)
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
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Moneda
            </label>
            <select
              value={settings.currencyCode}
              onChange={(e) => {
                const chosen = CURRENCY_OPTIONS.find((c) => c.code === e.target.value);
                if (chosen) {
                  onUpdateSettings({
                    currencyCode: chosen.code,
                    currencySymbol: chosen.symbol,
                  });
                }
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Inicio de semana y apariencia
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    weekStartsOnMonday: !settings.weekStartsOnMonday,
                  })
                }
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Semana: {settings.weekStartsOnMonday ? 'Lunes' : 'Domingo'}
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
                aria-label="Alternar tema oscuro"
                className="min-h-[44px] px-3.5 inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {settings.darkMode ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>Claro</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-slate-600" />
                    <span>Oscuro</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Backup & Data Management */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Copia de seguridad y datos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
            {entries.length} registros guardados en el dispositivo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar copia JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Restaurar copia</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadSampleMonth}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span>Generar mes de ejemplo</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Borrar todo</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllEntries();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {backupMessage && (
          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
            {backupMessage}
          </p>
        )}
      </section>
    </div>
  );
};
