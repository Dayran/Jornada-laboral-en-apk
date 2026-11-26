export interface TariffCategory {
  id: string;
  name: string;
  hourlyRate: number;
  color: string;
  isDefault?: boolean;
}

export interface WorkEntry {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  tariffId: string;
  tariffName: string;
  hourlyRate: number;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  breakMinutes?: number;
  note?: string;
  createdAt: number;
}

export interface AppSettings {
  currencyCode: string;
  currencySymbol: string;
  workerName: string;
  workerRole: string;
  companyOrClient: string;
  taxRetentionPercent: number;
  weekStartsOnMonday: boolean;
  darkMode: boolean;
  tariffs: TariffCategory[];
}

export interface TariffSummary {
  tariffId: string;
  tariffName: string;
  color: string;
  hourlyRate: number;
  entriesCount: number;
  daysCount: number;
  totalHours: number;
  subtotal: number;
  percentageOfIncome: number;
}

export interface MonthlyStats {
  year: number;
  month: number; // 0-11
  totalHours: number;
  totalGross: number;
  totalRetention: number;
  totalNet: number;
  daysWorked: number;
  entriesCount: number;
  avgHoursPerDay: number;
  avgIncomePerDay: number;
  avgHourlyRate: number;
  byTariff: TariffSummary[];
  entries: WorkEntry[];
}

export type AppTab = 'calendar' | 'breakdown' | 'settings';
