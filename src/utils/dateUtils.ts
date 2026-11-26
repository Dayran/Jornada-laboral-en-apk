export const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const SPANISH_WEEKDAYS_MON = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const SPANISH_WEEKDAYS_SUN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export const SPANISH_WEEKDAYS_FULL = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatLongSpanishDate(iso: string): string {
  const date = parseISODate(iso);
  const weekday = SPANISH_WEEKDAYS_FULL[date.getDay()];
  const day = date.getDate();
  const month = SPANISH_MONTHS[date.getMonth()].toLowerCase();
  const year = date.getFullYear();
  return `${weekday}, ${day} de ${month} de ${year}`;
}

export function formatShortSpanishDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function getMonthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
}

export function buildCalendarGrid(
  year: number,
  month: number,
  weekStartsOnMonday: boolean
): CalendarCell[] {
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayISO = toISODate(new Date());

  const firstWeekday = firstDayOfMonth.getDay(); // 0=Sun..6=Sat
  const leadingEmptyDays = weekStartsOnMonday
    ? (firstWeekday + 6) % 7
    : firstWeekday;

  const cells: CalendarCell[] = [];

  // Previous month trailing days
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = leadingEmptyDays - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const d = new Date(year, month - 1, day);
    const wd = d.getDay();
    cells.push({
      iso: toISODate(d),
      day,
      inCurrentMonth: false,
      isToday: toISODate(d) === todayISO,
      isWeekend: wd === 0 || wd === 6,
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const wd = d.getDay();
    cells.push({
      iso: toISODate(d),
      day,
      inCurrentMonth: true,
      isToday: toISODate(d) === todayISO,
      isWeekend: wd === 0 || wd === 6,
    });
  }

  // Next month leading days to fill 35 or 42 cells cleanly
  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const d = new Date(year, month + 1, nextDay);
    const wd = d.getDay();
    cells.push({
      iso: toISODate(d),
      day: nextDay,
      inCurrentMonth: false,
      isToday: toISODate(d) === todayISO,
      isWeekend: wd === 0 || wd === 6,
    });
    nextDay++;
  }

  return cells;
}

export function calculateHoursFromSchedule(
  startTime: string,
  endTime: string,
  breakMinutes: number = 0
): number | null {
  if (!startTime || !endTime) return null;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) {
    return null;
  }
  let startTotal = sh * 60 + sm;
  let endTotal = eh * 60 + em;
  if (endTotal <= startTotal) {
    // Overnight shift (e.g. 22:00 to 06:00)
    endTotal += 24 * 60;
  }
  const workedMinutes = Math.max(0, endTotal - startTotal - (breakMinutes || 0));
  return Math.round((workedMinutes / 60) * 100) / 100;
}

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded.toFixed(2).replace(/\.?0+$/, '')}h`;
}

export function formatHoursPlain(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function formatCurrency(amount: number, symbol: string): string {
  const formatted = amount.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${symbol}`;
}
