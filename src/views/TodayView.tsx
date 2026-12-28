import { useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  Calendar,
  CalendarOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AttendanceRecord, AttendanceStatus, NavTab } from '../types/attendance';
import {
  computeSubjectAnalytics,
  getStatusBadgeClass,
} from '../utils/analytics';
import {
  addDays,
  formatDisplayDate,
  formatRelativeCountdown,
  formatTime12h,
  getCurrentMinutesOfDay,
  getDayOfWeekFromDate,
  getTodayKey,
  timeToMinutes,
} from '../utils/date';
import { ExtraClassModal } from '../components/ExtraClassModal';
import { ConfirmModal } from '../components/ConfirmModal';

interface TodayViewProps {
  onNavigate: (tab: NavTab) => void;
}

export function TodayView({ onNavigate }: TodayViewProps) {
  const {
    activeProfile,
    activeSlots,
    activeRecords,
    nextClassInfo,
    markAttendance,
    markDayBulk,
    addExtraClass,
    updateExtraClass,
    deleteExtraClass,
    setExtraClassStatus,
  } = useApp();

  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [extraModalOpen, setExtraModalOpen] = useState(false);
  const [editingExtra, setEditingExtra] = useState<AttendanceRecord | null>(null);
  const [deletingExtraId, setDeletingExtraId] = useState<string | null>(null);

  const isToday = selectedDate === todayKey;
  const dayOfWeek = getDayOfWeekFromDate(selectedDate);
  const nowMinutes = getCurrentMinutesOfDay();

  const scheduledSlots = useMemo(() => {
    if (!dayOfWeek) return [];
    return activeSlots
      .filter((s) => s.day === dayOfWeek)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [activeSlots, dayOfWeek]);

  const dateRecordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of activeRecords) {
      if (rec.date === selectedDate && !rec.isExtra) {
        map.set(rec.slotId, rec);
      }
    }
    return map;
  }, [activeRecords, selectedDate]);

  const extraRecords = useMemo(() => {
    return activeRecords
      .filter((rec) => rec.date === selectedDate && rec.isExtra)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [activeRecords, selectedDate]);

  const subjectAnalyticsMap = useMemo(() => {
    const list = computeSubjectAnalytics(activeRecords, activeSlots);
    const map = new Map(list.map((s) => [s.subjectName, s]));
    return map;
  }, [activeRecords, activeSlots]);

  const existingSubjects = useMemo(
    () =>
      Array.from(
        new Set([
          ...activeSlots.map((s) => s.subjectName),
          ...activeRecords.map((r) => r.subjectName),
        ])
      ).sort(),
    [activeSlots, activeRecords]
  );

  // Day summary stats
  const dayStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let cancelled = 0;
    let unmarked = 0;

    for (const slot of scheduledSlots) {
      const rec = dateRecordMap.get(slot.id);
      if (!rec) unmarked++;
      else if (rec.status === 'present') present++;
      else if (rec.status === 'absent') absent++;
      else cancelled++;
    }
    for (const extra of extraRecords) {
      if (extra.status === 'present') present++;
      else if (extra.status === 'absent') absent++;
      else cancelled++;
    }

    const total = scheduledSlots.length + extraRecords.length;
    const marked = present + absent + cancelled;
    return { present, absent, cancelled, unmarked, total, marked };
  }, [scheduledSlots, dateRecordMap, extraRecords]);

  const handleToggleMark = (slotId: string, status: AttendanceStatus) => {
    const slot = scheduledSlots.find((s) => s.id === slotId);
    if (!slot) return;
    const current = dateRecordMap.get(slotId)?.status ?? null;
    markAttendance({
      date: selectedDate,
      slot,
      status: current === status ? null : status,
    });
  };

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getSlotLiveTag = (startTime: string, endTime: string) => {
    if (!isToday) return null;
    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    if (nowMinutes >= start && nowMinutes < end) {
      return {
        label: 'Live Now',
        cls: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300',
      };
    }
    const diff = start - nowMinutes;
    if (diff > 0 && diff <= 60) {
      return {
        label: formatRelativeCountdown(diff),
        cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
      };
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {isToday
              ? `${getGreeting()}${activeProfile.studentName ? `, ${activeProfile.studentName}` : ''}`
              : 'Past / Selected Day Log'}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {isToday ? "Today's Classes" : 'Daily Attendance'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {formatDisplayDate(selectedDate)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingExtra(null);
            setExtraModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <Plus className="h-4 w-4" />
          Extra Lecture / Practical
        </button>
      </div>

      {/* Date Picker Bar */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <label className="relative flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <Calendar className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              aria-label="Pick attendance date"
              className="bg-transparent font-mono text-xs font-semibold outline-none sm:text-sm"
            />
          </label>

          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300"
            >
              Jump to Today
            </button>
          )}
          {scheduledSlots.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => markDayBulk(selectedDate, scheduledSlots, 'present')}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                All Present
              </button>
              <button
                type="button"
                onClick={() => markDayBulk(selectedDate, scheduledSlots, 'cancelled')}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Holiday
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Day Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="surface-card rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Progress
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {dayStats.marked}/{dayStats.total}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
              style={{
                width: `${dayStats.total > 0 ? (dayStats.marked / dayStats.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
        <div className="surface-card rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Present
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {dayStats.present}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Marked attended</p>
        </div>
        <div className="surface-card rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
            Absent
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
            {dayStats.absent}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Missed sessions</p>
        </div>
        <div className="surface-card rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cancelled / Holiday
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-700 dark:text-slate-300">
            {dayStats.cancelled}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Excluded from %</p>
        </div>
      </div>

      {/* Next class reminder chip when viewing today */}
      {isToday && nextClassInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-sm dark:border-teal-500/30 dark:bg-teal-500/10">
          <div className="flex items-center gap-2 text-teal-900 dark:text-teal-200">
            <Clock className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <span>
              <strong className="font-bold">
                {nextClassInfo.state === 'ongoing' ? 'In Progress:' : 'Up Next:'}
              </strong>{' '}
              {nextClassInfo.slot.subjectName} ({nextClassInfo.slot.type})
              {nextClassInfo.slot.room ? ` · ${nextClassInfo.slot.room}` : ''}
            </span>
          </div>
          <span className="font-mono text-xs font-bold text-teal-800 dark:text-teal-300">
            {nextClassInfo.state === 'ongoing'
              ? `Ends ${formatTime12h(nextClassInfo.slot.endTime)}`
              : `${formatRelativeCountdown(nextClassInfo.minutesUntilStart)} (${formatTime12h(
                  nextClassInfo.slot.startTime
                )})`}
          </span>
        </div>
      )}

      {/* Scheduled Classes List */}
      <section className="space-y-3">
        {scheduledSlots.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <CalendarOff className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
              {dayOfWeek === null
                ? 'Sunday — No Regular Classes'
                : `No Classes Scheduled for ${dayOfWeek}`}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {activeSlots.length === 0
                ? 'Your weekly timetable is empty. Add your lectures and practicals to start marking attendance.'
                : 'Enjoy your day off, or log an extra lecture/practical if a special class was held.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {activeSlots.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('timetable')}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600"
                >
                  Open Timetable Builder
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingExtra(null);
                  setExtraModalOpen(true);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                + Log Extra Class
              </button>
            </div>
          </div>
        ) : (
          scheduledSlots.map((slot) => {
            const record = dateRecordMap.get(slot.id);
            const currentStatus = record?.status ?? null;
            const liveTag = getSlotLiveTag(slot.startTime, slot.endTime);
            const subjectStat = subjectAnalyticsMap.get(slot.subjectName);
            const typeBucket =
              slot.type === 'Theory' ? subjectStat?.theory : subjectStat?.practical;

            return (
              <article
                key={slot.id}
                className={`surface-card rounded-2xl p-4 transition sm:p-5 ${
                  currentStatus === 'present'
                    ? 'border-emerald-200 dark:border-emerald-500/30'
                    : currentStatus === 'absent'
                    ? 'border-rose-200 dark:border-rose-500/30'
                    : ''
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Info block */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wide ${
                          slot.type === 'Theory'
                            ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                        }`}
                      >
                        {slot.type === 'Theory' ? (
                          <BookOpen className="h-3 w-3" />
                        ) : (
                          <FlaskConical className="h-3 w-3" />
                        )}
                        {slot.type}
                      </span>
                      {liveTag && (
                        <span className={`rounded-lg px-2 py-1 text-[11px] font-bold ${liveTag.cls}`}>
                          {liveTag.label}
                        </span>
                      )}
                      {typeBucket && typeBucket.percentage !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${getStatusBadgeClass(
                            typeBucket.status
                          )}`}
                          title={`Live ${slot.type} attendance for ${slot.subjectName}`}
                        >
                          {typeBucket.percentage.toFixed(1)}% {slot.type === 'Theory' ? 'Th' : 'Pr'}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                      {slot.subjectName}
                      {slot.subjectCode ? (
                        <span className="ml-2 font-mono text-xs font-medium text-slate-400">
                          {slot.subjectCode}
                        </span>
                      ) : null}
                    </h3>

                    {(slot.faculty || slot.room || slot.batch) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {slot.faculty && (
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            {slot.faculty}
                          </span>
                        )}
                        {slot.room && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {slot.room}
                          </span>
                        )}
                        {slot.batch && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            Batch {slot.batch}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick One-Tap Attendance Buttons */}
                  <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleMark(slot.id, 'present')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
                        currentStatus === 'present'
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      Present
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleMark(slot.id, 'absent')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
                        currentStatus === 'absent'
                          ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300'
                      }`}
                    >
                      <X className="h-4 w-4" />
                      Absent
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleMark(slot.id, 'cancelled')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
                        currentStatus === 'cancelled'
                          ? 'border-slate-600 bg-slate-600 text-white shadow-xs dark:border-slate-500 dark:bg-slate-500'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Cancelled</span>
                      <span className="sm:hidden">Off</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Extra Classes Logged on Selected Date */}
      {extraRecords.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Extra Classes Logged ({extraRecords.length})
            </h2>
          </div>
          {extraRecords.map((rec) => (
            <article
              key={rec.id}
              className="surface-card rounded-2xl border-dashed border-sky-300 p-4 dark:border-sky-500/40"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
                      Extra
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {formatTime12h(rec.startTime)} – {formatTime12h(rec.endTime)}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {rec.type}
                    </span>
                  </div>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    {rec.subjectName}
                  </p>
                  {(rec.faculty || rec.room || rec.note) && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {[rec.faculty, rec.room, rec.note].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['present', 'absent', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setExtraClassStatus(rec.id, st)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold capitalize transition ${
                        rec.status === st
                          ? st === 'present'
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : st === 'absent'
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-600 bg-slate-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExtra(rec);
                      setExtraModalOpen(true);
                    }}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label="Edit extra class"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingExtraId(rec.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    aria-label="Delete extra class"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      <ExtraClassModal
        open={extraModalOpen}
        date={selectedDate}
        existingSubjects={existingSubjects}
        editingRecord={editingExtra}
        onSave={(payload) => {
          if (editingExtra) {
            updateExtraClass(editingExtra.id, payload);
          } else {
            addExtraClass({ date: selectedDate, ...payload });
          }
        }}
        onClose={() => {
          setExtraModalOpen(false);
          setEditingExtra(null);
        }}
      />

      <ConfirmModal
        open={deletingExtraId !== null}
        title="Delete Extra Class?"
        description="This unscheduled lecture or practical log will be removed from your attendance history and analytics."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deletingExtraId) deleteExtraClass(deletingExtraId);
          setDeletingExtraId(null);
        }}
        onCancel={() => setDeletingExtraId(null)}
      />
    </div>
  );
}
