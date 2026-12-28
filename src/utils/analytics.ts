import type {
  AttendanceBucket,
  AttendanceRecord,
  SubjectAnalytics,
  TimetableSlot,
} from '../types/attendance';

export function getStatusTier(percentage: number | null): AttendanceBucket['status'] {
  if (percentage === null) return 'none';
  if (percentage >= 75) return 'safe';
  if (percentage >= 70) return 'warning';
  return 'danger';
}

export function computeBucket(present: number, absent: number, cancelled: number): AttendanceBucket {
  const total = present + absent;
  if (total === 0) {
    return {
      present,
      absent,
      cancelled,
      total: 0,
      percentage: null,
      status: 'none',
      neededFor75: 0,
      canMiss75: 0,
    };
  }

  const ratio = present / total;
  const percentage = Math.round(ratio * 1000) / 10; // 1 decimal place

  // Exact formulas from specification:
  // If below 75%: Math.ceil((0.75 * total - attended) / 0.25)
  // If at or above 75%: Math.floor((attended - 0.75 * total) / 0.75)
  const neededFor75 =
    ratio < 0.75 ? Math.max(0, Math.ceil((0.75 * total - present) / 0.25)) : 0;
  const canMiss75 =
    ratio >= 0.75 ? Math.max(0, Math.floor((present - 0.75 * total) / 0.75)) : 0;

  return {
    present,
    absent,
    cancelled,
    total,
    percentage,
    status: getStatusTier(percentage),
    neededFor75,
    canMiss75,
  };
}

export function summarizeRecords(records: AttendanceRecord[]): {
  theory: AttendanceBucket;
  practical: AttendanceBucket;
  combined: AttendanceBucket;
} {
  let tP = 0;
  let tA = 0;
  let tC = 0;
  let pP = 0;
  let pA = 0;
  let pC = 0;

  for (const rec of records) {
    if (rec.type === 'Theory') {
      if (rec.status === 'present') tP++;
      else if (rec.status === 'absent') tA++;
      else tC++;
    } else {
      if (rec.status === 'present') pP++;
      else if (rec.status === 'absent') pA++;
      else pC++;
    }
  }

  return {
    theory: computeBucket(tP, tA, tC),
    practical: computeBucket(pP, pA, pC),
    combined: computeBucket(tP + pP, tA + pA, tC + pC),
  };
}

export function computeSubjectAnalytics(
  records: AttendanceRecord[],
  profileSlots: TimetableSlot[]
): SubjectAnalytics[] {
  const subjectNames = new Set<string>();
  for (const slot of profileSlots) {
    subjectNames.add(slot.subjectName.trim());
  }
  for (const rec of records) {
    subjectNames.add(rec.subjectName.trim());
  }

  const map = new Map<
    string,
    { tP: number; tA: number; tC: number; pP: number; pA: number; pC: number }
  >();

  for (const name of subjectNames) {
    if (!name) continue;
    map.set(name, { tP: 0, tA: 0, tC: 0, pP: 0, pA: 0, pC: 0 });
  }

  for (const rec of records) {
    const key = rec.subjectName.trim();
    if (!map.has(key)) {
      map.set(key, { tP: 0, tA: 0, tC: 0, pP: 0, pA: 0, pC: 0 });
    }
    const entry = map.get(key)!;
    if (rec.type === 'Theory') {
      if (rec.status === 'present') entry.tP++;
      else if (rec.status === 'absent') entry.tA++;
      else entry.tC++;
    } else {
      if (rec.status === 'present') entry.pP++;
      else if (rec.status === 'absent') entry.pA++;
      else entry.pC++;
    }
  }

  return Array.from(map.entries())
    .map(([subjectName, counts]) => ({
      subjectName,
      theory: computeBucket(counts.tP, counts.tA, counts.tC),
      practical: computeBucket(counts.pP, counts.pA, counts.pC),
      combined: computeBucket(
        counts.tP + counts.pP,
        counts.tA + counts.pA,
        counts.tC + counts.pC
      ),
    }))
    .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
}

export function getStatusLabel(status: AttendanceBucket['status']): string {
  switch (status) {
    case 'safe':
      return 'On Track';
    case 'warning':
      return 'Borderline';
    case 'danger':
      return 'At Risk';
    default:
      return 'No Data';
  }
}

export function getStatusTextClass(status: AttendanceBucket['status']): string {
  switch (status) {
    case 'safe':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'warning':
      return 'text-amber-700 dark:text-amber-400';
    case 'danger':
      return 'text-rose-700 dark:text-rose-400';
    default:
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function getStatusBadgeClass(status: AttendanceBucket['status']): string {
  switch (status) {
    case 'safe':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30';
    case 'warning':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30';
    case 'danger':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30';
    default:
      return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700';
  }
}

export function getStatusBarClass(status: AttendanceBucket['status']): string {
  switch (status) {
    case 'safe':
      return 'bg-emerald-500 dark:bg-emerald-400';
    case 'warning':
      return 'bg-amber-500 dark:bg-amber-400';
    case 'danger':
      return 'bg-rose-500 dark:bg-rose-400';
    default:
      return 'bg-slate-300 dark:bg-slate-700';
  }
}

export function getPredictorCopy(bucket: AttendanceBucket, unit: 'lectures' | 'practicals' | 'classes'): {
  text: string;
  tone: AttendanceBucket['status'];
} {
  if (bucket.total === 0) {
    return { text: `No ${unit} conducted yet.`, tone: 'none' };
  }
  const unitSingular =
    unit === 'lectures' ? 'lecture' : unit === 'practicals' ? 'practical' : 'class';
  if ((bucket.percentage ?? 0) < 75 && bucket.neededFor75 > 0) {
    const label = bucket.neededFor75 === 1 ? unitSingular : unit;
    return {
      text: `Attend the next ${bucket.neededFor75} ${label} continuously to reach 75%.`,
      tone: bucket.status,
    };
  }
  const label = bucket.canMiss75 === 1 ? unitSingular : unit;
  return {
    text: `You can safely miss ${bucket.canMiss75} ${label} and still maintain 75%.`,
    tone: 'safe',
  };
}
