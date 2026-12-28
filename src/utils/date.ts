import { DAYS_OF_WEEK, type DayOfWeek } from '../types/attendance';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return formatDateKey(dt);
}

export function getDayOfWeekFromDate(dateKey: string): DayOfWeek | null {
  const dayIndex = parseDateKey(dateKey).getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  if (dayIndex === 0) return null;
  return DAYS_OF_WEEK[dayIndex - 1] ?? null;
}

export function formatDisplayDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, 1, 12, 0, 0, 0);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0, 0);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
}

export function getWeekStartEnd(dateKey: string): { start: string; end: string; dates: string[] } {
  const dt = parseDateKey(dateKey);
  const day = dt.getDay(); // 0=Sun, 1=Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMonday);

  const dates: string[] = [];
  for (let i = 0; i < 6; i++) {
    const cur = new Date(dt);
    cur.setDate(dt.getDate() + i);
    dates.push(formatDateKey(cur));
  }
  return {
    start: dates[0],
    end: dates[dates.length - 1],
    dates,
  };
}

export function formatTime12h(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24;
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${pad2(m)} ${suffix}`;
}

export function timeToMinutes(time24: string): number {
  const [h, m] = time24.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getCurrentMinutesOfDay(date: Date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function isValidTimeRange(startTime: string, endTime: string): boolean {
  return timeToMinutes(endTime) > timeToMinutes(startTime);
}

export function formatRelativeCountdown(minutesDiff: number): string {
  if (minutesDiff <= 0) return 'Now';
  const rounded = Math.ceil(minutesDiff);
  if (rounded < 60) return `in ${rounded} min`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (mins === 0) return `in ${hrs}h`;
  return `in ${hrs}h ${mins}m`;
}
