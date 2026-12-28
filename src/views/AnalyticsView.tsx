import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AnalyticsRange, AttendanceBucket } from '../types/attendance';
import {
  computeBucket,
  computeSubjectAnalytics,
  getPredictorCopy,
  getStatusBadgeClass,
  getStatusBarClass,
  getStatusLabel,
  getStatusTextClass,
  summarizeRecords,
} from '../utils/analytics';
import {
  addDays,
  formatMonthLabel,
  formatShortDate,
  formatTime12h,
  getMonthKey,
  getTodayKey,
  getWeekStartEnd,
  shiftMonth,
  timeToMinutes,
} from '../utils/date';

const RANGE_TABS: { id: AnalyticsRange; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'overall', label: 'Overall' },
];

export function AnalyticsView() {
  const { activeProfile, activeSlots, activeRecords, resolvedTheme } = useApp();

  const todayKey = getTodayKey();
  const [range, setRange] = useState<AnalyticsRange>('overall');
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [weekAnchor, setWeekAnchor] = useState<string>(todayKey);
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey(todayKey));
  const [typeFilter, setTypeFilter] = useState<'all' | 'Theory' | 'Practical'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'safe' | 'warning' | 'danger'>('all');

  // Interactive What-If Calculator state
  const [simSubject, setSimSubject] = useState<string>('__overall__');
  const [simType, setSimType] = useState<'Theory' | 'Practical'>('Theory');
  const [simAttendMore, setSimAttendMore] = useState<number>(0);
  const [simMissMore, setSimMissMore] = useState<number>(0);

  const weekInfo = useMemo(() => getWeekStartEnd(weekAnchor), [weekAnchor]);

  // Filter records by active range & optional class type filter for top KPIs/charts
  const rangeRecords = useMemo(() => {
    return activeRecords.filter((rec) => {
      if (range === 'daily') return rec.date === selectedDay;
      if (range === 'weekly') return weekInfo.dates.includes(rec.date);
      if (range === 'monthly') return rec.date.startsWith(selectedMonth);
      return true;
    });
  }, [activeRecords, range, selectedDay, weekInfo.dates, selectedMonth]);

  const summary = useMemo(() => summarizeRecords(rangeRecords), [rangeRecords]);

  // Subject analytics for the selected range
  const subjectList = useMemo(() => {
    const slotsForList = range === 'overall' ? activeSlots : [];
    const list = computeSubjectAnalytics(rangeRecords, slotsForList);
    if (statusFilter === 'all') return list;
    return list.filter((item) => {
      const target =
        typeFilter === 'Theory'
          ? item.theory
          : typeFilter === 'Practical'
          ? item.practical
          : item.combined;
      return target.status === statusFilter;
    });
  }, [rangeRecords, activeSlots, range, statusFilter, typeFilter]);

  // Chart colors tuned for light & dark themes
  const chartColors = useMemo(
    () => ({
      grid: resolvedTheme === 'dark' ? '#243242' : '#e2e8f0',
      axis: resolvedTheme === 'dark' ? '#94a3b8' : '#64748b',
      tooltipBg: resolvedTheme === 'dark' ? '#121a23' : '#ffffff',
      tooltipBorder: resolvedTheme === 'dark' ? '#334155' : '#e2e8f0',
      tooltipText: resolvedTheme === 'dark' ? '#f1f5f9' : '#0f172a',
      theory: resolvedTheme === 'dark' ? '#2dd4bf' : '#0f766e',
      practical: resolvedTheme === 'dark' ? '#38bdf8' : '#0284c7',
      present: resolvedTheme === 'dark' ? '#34d399' : '#059669',
      absent: resolvedTheme === 'dark' ? '#f87171' : '#dc2626',
      cancelled: resolvedTheme === 'dark' ? '#64748b' : '#94a3b8',
      ref75: resolvedTheme === 'dark' ? '#fbbf24' : '#d97706',
    }),
    [resolvedTheme]
  );

  // Subject-wise comparison chart data
  const subjectChartData = useMemo(() => {
    const abbreviate = (name: string): string => {
      if (name.length <= 12) return name;
      const words = name.split(/\s+/).filter((w) => !['of', 'and', 'the', '&'].includes(w.toLowerCase()));
      if (words.length >= 2) {
        return words.map((w) => w[0].toUpperCase()).join('');
      }
      return `${name.slice(0, 10)}…`;
    };
    return computeSubjectAnalytics(rangeRecords, [])
      .filter((s) => s.combined.total > 0)
      .map((s) => ({
        name: abbreviate(s.subjectName),
        fullName: s.subjectName,
        Theory: s.theory.percentage ?? undefined,
        Practical: s.practical.percentage ?? undefined,
        Combined: s.combined.percentage ?? 0,
      }));
  }, [rangeRecords]);

  // Weekly day-by-day stacked bar data
  const weeklyChartData = useMemo(() => {
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return weekInfo.dates.map((dateKey, idx) => {
      const recs = rangeRecords.filter((r) => {
        if (r.date !== dateKey) return false;
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
        return true;
      });
      return {
        day: dayNames[idx],
        date: formatShortDate(dateKey),
        Present: recs.filter((r) => r.status === 'present').length,
        Absent: recs.filter((r) => r.status === 'absent').length,
        Cancelled: recs.filter((r) => r.status === 'cancelled').length,
      };
    });
  }, [weekInfo.dates, rangeRecords, typeFilter]);

  // Monthly week-by-week attendance % chart
  const monthlyChartData = useMemo(() => {
    const weeks: { label: string; present: number; absent: number; cancelled: number }[] = [
      { label: 'Week 1 (1–7)', present: 0, absent: 0, cancelled: 0 },
      { label: 'Week 2 (8–14)', present: 0, absent: 0, cancelled: 0 },
      { label: 'Week 3 (15–21)', present: 0, absent: 0, cancelled: 0 },
      { label: 'Week 4 (22–28)', present: 0, absent: 0, cancelled: 0 },
      { label: 'Days 29–31', present: 0, absent: 0, cancelled: 0 },
    ];
    for (const r of rangeRecords) {
      if (typeFilter !== 'all' && r.type !== typeFilter) continue;
      const dayNum = Number(r.date.slice(8, 10));
      const idx = dayNum <= 7 ? 0 : dayNum <= 14 ? 1 : dayNum <= 21 ? 2 : dayNum <= 28 ? 3 : 4;
      if (r.status === 'present') weeks[idx].present++;
      else if (r.status === 'absent') weeks[idx].absent++;
      else weeks[idx].cancelled++;
    }
    return weeks
      .filter((w, idx) => idx < 4 || w.present + w.absent + w.cancelled > 0)
      .map((w) => {
        const b = computeBucket(w.present, w.absent, w.cancelled);
        return {
          name: w.label,
          Percentage: b.percentage ?? 0,
          Present: w.present,
          Absent: w.absent,
          Cancelled: w.cancelled,
        };
      });
  }, [rangeRecords, typeFilter]);

  // Daily pie data
  const dailyPieData = useMemo(() => {
    const bucket =
      typeFilter === 'Theory'
        ? summary.theory
        : typeFilter === 'Practical'
        ? summary.practical
        : summary.combined;
    return [
      { name: 'Present', value: bucket.present, color: chartColors.present },
      { name: 'Absent', value: bucket.absent, color: chartColors.absent },
      { name: 'Cancelled', value: bucket.cancelled, color: chartColors.cancelled },
    ].filter((d) => d.value > 0);
  }, [summary, typeFilter, chartColors]);

  const dailySortedRecords = useMemo(
    () =>
      rangeRecords
        .filter((r) => (typeFilter === 'all' ? true : r.type === typeFilter))
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [rangeRecords, typeFilter]
  );

  // Overall subject list for simulator dropdown
  const allTimeSubjects = useMemo(
    () => computeSubjectAnalytics(activeRecords, activeSlots),
    [activeRecords, activeSlots]
  );

  const simBaseBucket: AttendanceBucket = useMemo(() => {
    if (simSubject === '__overall__') {
      const s = summarizeRecords(activeRecords);
      return simType === 'Theory' ? s.theory : s.practical;
    }
    const found = allTimeSubjects.find((s) => s.subjectName === simSubject);
    if (!found) return computeBucket(0, 0, 0);
    return simType === 'Theory' ? found.theory : found.practical;
  }, [simSubject, simType, activeRecords, allTimeSubjects]);

  const simResultBucket = useMemo(() => {
    return computeBucket(
      simBaseBucket.present + simAttendMore,
      simBaseBucket.absent + simMissMore,
      simBaseBucket.cancelled
    );
  }, [simBaseBucket, simAttendMore, simMissMore]);

  const renderBucketDetail = (
    label: string,
    bucket: AttendanceBucket,
    unit: 'lectures' | 'practicals',
    icon: 'theory' | 'practical'
  ) => {
    const predictor = getPredictorCopy(bucket, unit);
    const barPct = bucket.percentage ?? 0;

    return (
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-700/70 dark:bg-slate-800/45">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {icon === 'theory' ? (
              <BookOpen className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
            )}
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {label}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {bucket.present}/{bucket.total}
              {bucket.cancelled > 0 ? ` (${bucket.cancelled} off)` : ''}
            </span>
            <span
              className={`font-mono text-sm font-extrabold tabular-nums ${getStatusTextClass(
                bucket.status
              )}`}
            >
              {bucket.percentage !== null ? `${bucket.percentage.toFixed(1)}%` : '—'}
            </span>
          </div>
        </div>

        {/* Progress Bar with 75% tick */}
        <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className={`h-full rounded-full transition-all duration-300 ${getStatusBarClass(
              bucket.status
            )}`}
            style={{ width: `${Math.min(100, barPct)}%` }}
          />
          <div
            className="absolute inset-y-0 w-0.5 bg-slate-700/60 dark:bg-white/60"
            style={{ left: '75%' }}
            title="75% Threshold"
          />
        </div>

        {/* Predictor copy */}
        <div className="mt-2.5 flex items-start gap-1.5 text-xs leading-snug">
          {bucket.total === 0 ? (
            <span className="text-slate-400">{predictor.text}</span>
          ) : (bucket.percentage ?? 0) >= 75 ? (
            <>
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="font-medium text-emerald-800 dark:text-emerald-300">
                {predictor.text}
              </span>
            </>
          ) : (
            <>
              <AlertCircle
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                  bucket.status === 'warning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              />
              <span
                className={`font-medium ${
                  bucket.status === 'warning'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {predictor.text}
              </span>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {activeProfile.department} &middot; {activeProfile.year} &middot; Div {activeProfile.division}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Attendance Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Separate Theory &amp; Practical tracking with 75% recovery and safe-to-miss predictor.
          </p>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            ≥ 75%
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            70–74.9%
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            &lt; 70%
          </span>
        </div>
      </div>

      {/* View Range Tabs + Range Navigator */}
      <div className="surface-card flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          {RANGE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRange(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                range === tab.id
                  ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-900 dark:text-teal-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Dynamic Range Selector */}
        {range === 'daily' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDay((d) => addDays(d, -1))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700">
              <Calendar className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <input
                type="date"
                value={selectedDay}
                onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
                className="bg-transparent font-mono outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setSelectedDay((d) => addDays(d, 1))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {range === 'weekly' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => addDays(d, -7))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[165px] text-center font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
              {formatShortDate(weekInfo.start)} – {formatShortDate(weekInfo.end)}
            </span>
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => addDays(d, 7))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {range === 'monthly' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[130px] text-center text-xs font-bold text-slate-800 dark:text-slate-200">
              {formatMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {range === 'overall' && (
          <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <TrendingUp className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            All recorded sessions ({activeRecords.length} logs)
          </span>
        )}
      </div>

      {/* Top KPI Summary Cards (Strictly Separated Theory / Practical / Combined) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Combined Total',
            subtitle: 'Theory + Practical',
            bucket: summary.combined,
            accent: 'border-slate-200 dark:border-slate-700',
            unit: 'classes' as const,
          },
          {
            title: 'Theory Attendance',
            subtitle: 'Lectures only',
            bucket: summary.theory,
            accent: 'border-teal-200/80 dark:border-teal-500/30',
            unit: 'lectures' as const,
          },
          {
            title: 'Practical Attendance',
            subtitle: 'Labs & sessions only',
            bucket: summary.practical,
            accent: 'border-sky-200/80 dark:border-sky-500/30',
            unit: 'practicals' as const,
          },
        ].map((card) => {
          const pred = getPredictorCopy(card.bucket, card.unit);
          return (
            <div key={card.title} className={`surface-card rounded-2xl p-5 ${card.accent}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {card.title}
                  </p>
                  <p className="text-[11px] text-slate-400">{card.subtitle}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClass(
                    card.bucket.status
                  )}`}
                >
                  {getStatusLabel(card.bucket.status)}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2.5">
                <span
                  className={`font-mono text-3xl font-extrabold tabular-nums ${getStatusTextClass(
                    card.bucket.status
                  )}`}
                >
                  {card.bucket.percentage !== null ? `${card.bucket.percentage.toFixed(1)}%` : '—'}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {card.bucket.present}/{card.bucket.total} attended
                </span>
              </div>

              <div className="relative mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${getStatusBarClass(
                    card.bucket.status
                  )}`}
                  style={{ width: `${Math.min(100, card.bucket.percentage ?? 0)}%` }}
                />
                <div
                  className="absolute inset-y-0 w-0.5 bg-slate-700/50 dark:bg-white/50"
                  style={{ left: '75%' }}
                />
              </div>

              <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300">{pred.text}</p>
            </div>
          );
        })}
      </div>

      {/* Main Chart Card */}
      <div className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {range === 'daily'
                ? `Daily Distribution — ${formatShortDate(selectedDay)}`
                : range === 'weekly'
                ? 'Weekly Attendance Breakdown (Mon–Sat)'
                : range === 'monthly'
                ? `Monthly Trend — ${formatMonthLabel(selectedMonth)}`
                : 'Subject-wise Theory vs Practical (%)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {range === 'overall'
                ? 'Dashed amber line marks the mandatory 75% requirement.'
                : 'Cancelled/holiday sessions are excluded from percentage calculation.'}
            </p>
          </div>

          {range !== 'overall' && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(['all', 'Theory', 'Practical'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTypeFilter(tf)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                    typeFilter === tf
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tf === 'all' ? 'All' : tf}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chart body */}
        {range === 'daily' ? (
          dailyPieData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              No attendance logged for this day.
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dailyPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {dailyPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: chartColors.tooltipBg,
                        borderColor: chartColors.tooltipBorder,
                        borderRadius: '12px',
                        color: chartColors.tooltipText,
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {dailySortedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-slate-100">
                        {rec.subjectName}
                        <span className="ml-1.5 font-normal text-slate-400">({rec.type})</span>
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {formatTime12h(rec.startTime)} – {formatTime12h(rec.endTime)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold capitalize ${
                        rec.status === 'present'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : rec.status === 'absent'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : range === 'weekly' ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartColors.tooltipBg,
                    borderColor: chartColors.tooltipBorder,
                    borderRadius: '12px',
                    color: chartColors.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Present" stackId="a" fill={chartColors.present} radius={[0, 0, 0, 0]} />
                <Bar dataKey="Absent" stackId="a" fill={chartColors.absent} />
                <Bar dataKey="Cancelled" stackId="a" fill={chartColors.cancelled} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : range === 'monthly' ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chartColors.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Attendance']}
                  contentStyle={{
                    backgroundColor: chartColors.tooltipBg,
                    borderColor: chartColors.tooltipBorder,
                    borderRadius: '12px',
                    color: chartColors.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine y={75} stroke={chartColors.ref75} strokeDasharray="5 5" strokeWidth={1.5} />
                <Bar dataKey="Percentage" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {monthlyChartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.Percentage >= 75
                          ? chartColors.present
                          : entry.Percentage >= 70
                          ? '#f59e0b'
                          : chartColors.absent
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : subjectChartData.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-sm text-slate-400">
            Mark attendance on the Today tab (or load sample data in Settings) to visualize subject trends.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chartColors.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value, name) => [`${value ?? '—'}%`, name]}
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullName ?? ''}
                  contentStyle={{
                    backgroundColor: chartColors.tooltipBg,
                    borderColor: chartColors.tooltipBorder,
                    borderRadius: '12px',
                    color: chartColors.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine y={75} stroke={chartColors.ref75} strokeDasharray="5 5" strokeWidth={1.5} />
                <Bar dataKey="Theory" fill={chartColors.theory} radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Practical" fill={chartColors.practical} radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Subject-wise Breakdown with Strict Theory / Practical Split & 75% Predictor */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Subject-wise Breakdown &amp; 75% Predictor
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'all', label: 'All' },
              { id: 'safe', label: '≥ 75%' },
              { id: 'warning', label: '70–74.9%' },
              { id: 'danger', label: '< 70%' },
            ] as const).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === pill.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {subjectList.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No subjects match the selected range and filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {subjectList.map((subject) => (
              <article key={subject.subjectName} className="surface-card rounded-2xl p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {subject.subjectName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Combined: {subject.combined.present}/{subject.combined.total} attended
                      {subject.combined.cancelled > 0
                        ? ` · ${subject.combined.cancelled} cancelled`
                        : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-3 py-1 font-mono text-sm font-extrabold tabular-nums ${getStatusBadgeClass(
                        subject.combined.status
                      )}`}
                    >
                      {subject.combined.percentage !== null
                        ? `${subject.combined.percentage.toFixed(1)}%`
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {renderBucketDetail('Theory', subject.theory, 'lectures', 'theory')}
                  {renderBucketDetail('Practical', subject.practical, 'practicals', 'practical')}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Interactive 75% What-If Simulator */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Interactive Bunk &amp; Recovery Simulator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Simulate attending or missing upcoming lectures/practicals to preview your future percentage.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Subject
                </label>
                <select
                  value={simSubject}
                  onChange={(e) => {
                    setSimSubject(e.target.value);
                    setSimAttendMore(0);
                    setSimMissMore(0);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="__overall__">All Subjects Combined</option>
                  {allTimeSubjects.map((s) => (
                    <option key={s.subjectName} value={s.subjectName}>
                      {s.subjectName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Type
                </label>
                <select
                  value={simType}
                  onChange={(e) => setSimType(e.target.value as 'Theory' | 'Practical')}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Theory">Theory</option>
                  <option value="Practical">Practical</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span className="text-emerald-700 dark:text-emerald-400">Attend next</span>
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  +{simAttendMore} {simType === 'Theory' ? 'lectures' : 'practicals'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={simAttendMore}
                onChange={(e) => setSimAttendMore(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span className="text-rose-700 dark:text-rose-400">Miss next</span>
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  +{simMissMore} {simType === 'Theory' ? 'lectures' : 'practicals'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={simMissMore}
                onChange={(e) => setSimMissMore(Number(e.target.value))}
                className="w-full accent-rose-600"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Current ({simType})</span>
              <span className="font-mono font-semibold">
                {simBaseBucket.present}/{simBaseBucket.total} (
                {simBaseBucket.percentage !== null ? `${simBaseBucket.percentage.toFixed(1)}%` : '—'})
              </span>
            </div>

            <div className="my-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Projected Attendance
              </p>
              <p
                className={`mt-1 font-mono text-4xl font-extrabold tabular-nums ${getStatusTextClass(
                  simResultBucket.status
                )}`}
              >
                {simResultBucket.percentage !== null
                  ? `${simResultBucket.percentage.toFixed(1)}%`
                  : '—'}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                {simResultBucket.present} / {simResultBucket.total} total classes
              </p>
            </div>

            <p className="text-center text-xs font-medium text-slate-700 dark:text-slate-300">
              {
                getPredictorCopy(
                  simResultBucket,
                  simType === 'Theory' ? 'lectures' : 'practicals'
                ).text
              }
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
