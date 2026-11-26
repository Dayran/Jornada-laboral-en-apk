import { AppSettings, MonthlyStats, TariffCategory, TariffSummary, WorkEntry } from '../types/worklog';
import { getMonthKey, toISODate } from './dateUtils';

const ENTRIES_KEY = 'jornada_work_entries_v1';
const SETTINGS_KEY = 'jornada_settings_v1';

export const CURRENCY_OPTIONS = [
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'USD', symbol: '$', label: 'Dólar estadounidense ($)' },
  { code: 'MXN', symbol: '$', label: 'Peso mexicano (MXN)' },
  { code: 'ARS', symbol: '$', label: 'Peso argentino (ARS)' },
  { code: 'COP', symbol: '$', label: 'Peso colombiano (COP)' },
  { code: 'CLP', symbol: '$', label: 'Peso chileno (CLP)' },
  { code: 'PEN', symbol: 'S/', label: 'Sol peruano (S/)' },
  { code: 'GBP', symbol: '£', label: 'Libra esterlina (£)' },
];

export const TARIFF_COLORS = [
  '#0F766E', // Deep Teal
  '#B45309', // Warm Amber
  '#1D4ED8', // Cobalt Blue
  '#7C3AED', // Indigo Violet
  '#BE123C', // Crimson
  '#334155', // Slate
];

export const DEFAULT_TARIFFS: TariffCategory[] = [
  {
    id: 'tariff-regular',
    name: 'Jornada normal',
    hourlyRate: 15,
    color: '#0F766E',
    isDefault: true,
  },
  {
    id: 'tariff-overtime',
    name: 'Hora extra',
    hourlyRate: 22.5,
    color: '#B45309',
  },
  {
    id: 'tariff-weekend',
    name: 'Festivo / Fin de semana',
    hourlyRate: 25,
    color: '#1D4ED8',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  currencyCode: 'EUR',
  currencySymbol: '€',
  workerName: '',
  workerRole: '',
  companyOrClient: '',
  taxRetentionPercent: 0,
  weekStartsOnMonday: true,
  darkMode: false,
  tariffs: DEFAULT_TARIFFS,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      tariffs: parsed.tariffs && parsed.tariffs.length > 0 ? parsed.tariffs : DEFAULT_TARIFFS,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Error guardando ajustes:', err);
  }
}

export function loadEntries(): WorkEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries: WorkEntry[]): void {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
  } catch (err) {
    console.error('Error guardando registros:', err);
  }
}

export function computeMonthlyStats(
  entries: WorkEntry[],
  year: number,
  month: number,
  settings: AppSettings
): MonthlyStats {
  const prefix = getMonthKey(year, month);
  const monthEntries = entries
    .filter((e) => e.date.startsWith(prefix))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);

  const uniqueDays = new Set<string>();
  let totalHours = 0;
  let totalGross = 0;

  const tariffMap = new Map<
    string,
    {
      tariffId: string;
      tariffName: string;
      color: string;
      hourlyRate: number;
      entriesCount: number;
      days: Set<string>;
      totalHours: number;
      subtotal: number;
    }
  >();

  for (const entry of monthEntries) {
    uniqueDays.add(entry.date);
    totalHours += entry.hours;
    const lineAmount = Math.round(entry.hours * entry.hourlyRate * 100) / 100;
    totalGross += lineAmount;

    const matchedTariff = settings.tariffs.find((t) => t.id === entry.tariffId);
    const key = `${entry.tariffId}_${entry.hourlyRate}`;
    const existing = tariffMap.get(key);
    if (existing) {
      existing.entriesCount += 1;
      existing.days.add(entry.date);
      existing.totalHours += entry.hours;
      existing.subtotal += lineAmount;
    } else {
      tariffMap.set(key, {
        tariffId: entry.tariffId,
        tariffName: entry.tariffName,
        color: matchedTariff?.color || '#0F766E',
        hourlyRate: entry.hourlyRate,
        entriesCount: 1,
        days: new Set([entry.date]),
        totalHours: entry.hours,
        subtotal: lineAmount,
      });
    }
  }

  totalHours = Math.round(totalHours * 100) / 100;
  totalGross = Math.round(totalGross * 100) / 100;
  const retentionRate = Math.max(0, Math.min(100, settings.taxRetentionPercent || 0));
  const totalRetention = Math.round(totalGross * (retentionRate / 100) * 100) / 100;
  const totalNet = Math.round((totalGross - totalRetention) * 100) / 100;
  const daysWorked = uniqueDays.size;

  const byTariff: TariffSummary[] = Array.from(tariffMap.values())
    .map((item) => ({
      tariffId: item.tariffId,
      tariffName: item.tariffName,
      color: item.color,
      hourlyRate: item.hourlyRate,
      entriesCount: item.entriesCount,
      daysCount: item.days.size,
      totalHours: Math.round(item.totalHours * 100) / 100,
      subtotal: Math.round(item.subtotal * 100) / 100,
      percentageOfIncome:
        totalGross > 0 ? Math.round((item.subtotal / totalGross) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.subtotal - a.subtotal);

  return {
    year,
    month,
    totalHours,
    totalGross,
    totalRetention,
    totalNet,
    daysWorked,
    entriesCount: monthEntries.length,
    avgHoursPerDay: daysWorked > 0 ? Math.round((totalHours / daysWorked) * 100) / 100 : 0,
    avgIncomePerDay: daysWorked > 0 ? Math.round((totalGross / daysWorked) * 100) / 100 : 0,
    avgHourlyRate: totalHours > 0 ? Math.round((totalGross / totalHours) * 100) / 100 : 0,
    byTariff,
    entries: monthEntries,
  };
}

export function generateSampleMonthEntries(year: number, month: number, tariffs: TariffCategory[]): WorkEntry[] {
  const regular = tariffs[0] || DEFAULT_TARIFFS[0];
  const overtime = tariffs[1] || regular;
  const weekend = tariffs[2] || overtime;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const sample: WorkEntry[] = [];
  const now = Date.now();

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const wd = d.getDay();
    const iso = toISODate(d);

    if (wd >= 1 && wd <= 5) {
      // Weekday shift
      if (day % 9 === 0) {
        sample.push({
          id: `sample-${iso}-1`,
          date: iso,
          hours: 6,
          tariffId: regular.id,
          tariffName: regular.name,
          hourlyRate: regular.hourlyRate,
          startTime: '09:00',
          endTime: '15:00',
          note: 'Jornada continua',
          createdAt: now + day,
        });
      } else {
        sample.push({
          id: `sample-${iso}-1`,
          date: iso,
          hours: 8,
          tariffId: regular.id,
          tariffName: regular.name,
          hourlyRate: regular.hourlyRate,
          startTime: '09:00',
          endTime: '17:30',
          breakMinutes: 30,
          note: 'Turno estándar',
          createdAt: now + day,
        });
        if (day % 5 === 0) {
          sample.push({
            id: `sample-${iso}-2`,
            date: iso,
            hours: 2,
            tariffId: overtime.id,
            tariffName: overtime.name,
            hourlyRate: overtime.hourlyRate,
            startTime: '17:30',
            endTime: '19:30',
            note: 'Cierre de entrega',
            createdAt: now + day + 1,
          });
        }
      }
    } else if (wd === 6 && day <= 15) {
      sample.push({
        id: `sample-${iso}-sat`,
        date: iso,
        hours: 4,
        tariffId: weekend.id,
        tariffName: weekend.name,
        hourlyRate: weekend.hourlyRate,
        startTime: '10:00',
        endTime: '14:00',
        note: 'Guardia sábado',
        createdAt: now + day,
      });
    }
  }
  return sample;
}
