import { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Copy,
  FlaskConical,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TIMETABLE_TEMPLATES } from '../data/templates';
import {
  DAYS_OF_WEEK,
  DAY_FULL_LABELS,
  type ClassType,
  type DayOfWeek,
  type TimetableSlot,
} from '../types/attendance';
import { formatTime12h, getDayOfWeekFromDate, getTodayKey, timeToMinutes } from '../utils/date';
import { SlotModal } from '../components/SlotModal';
import { ConfirmModal } from '../components/ConfirmModal';

export function TimetableView() {
  const {
    activeProfile,
    activeSlots,
    addSlot,
    updateSlot,
    deleteSlot,
    duplicateSlot,
    applyTemplateToActive,
    clearDaySlots,
  } = useApp();

  const initialDay = getDayOfWeekFromDate(getTodayKey()) ?? 'Mon';
  const [activeDay, setActiveDay] = useState<DayOfWeek>(initialDay);
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [typeFilter, setTypeFilter] = useState<'All' | ClassType>('All');

  // Modals
  const [slotModalState, setSlotModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit' | 'duplicate';
    slot: TimetableSlot | null;
    day: DayOfWeek;
  }>({ open: false, mode: 'create', slot: null, day: initialDay });

  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [deletingSlot, setDeletingSlot] = useState<TimetableSlot | null>(null);
  const [clearingDay, setClearingDay] = useState<DayOfWeek | null>(null);

  const existingSubjects = useMemo(
    () => Array.from(new Set(activeSlots.map((s) => s.subjectName))).sort(),
    [activeSlots]
  );

  const filteredSlots = useMemo(() => {
    return activeSlots.filter((s) => (typeFilter === 'All' ? true : s.type === typeFilter));
  }, [activeSlots, typeFilter]);

  const activeDaySlots = useMemo(
    () =>
      filteredSlots
        .filter((s) => s.day === activeDay)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [filteredSlots, activeDay]
  );

  const totalTheory = activeSlots.filter((s) => s.type === 'Theory').length;
  const totalPractical = activeSlots.filter((s) => s.type === 'Practical').length;

  const handleSaveSlot = (
    payload: Omit<TimetableSlot, 'id' | 'profileId'>,
    duplicateDays?: DayOfWeek[]
  ) => {
    if (slotModalState.mode === 'edit' && slotModalState.slot) {
      updateSlot(slotModalState.slot.id, payload);
    } else if (slotModalState.mode === 'duplicate' && slotModalState.slot) {
      duplicateSlot(slotModalState.slot.id, duplicateDays);
    } else {
      addSlot(payload);
    }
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
            Timetable Builder
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {totalTheory} theory lectures &middot; {totalPractical} practical labs scheduled weekly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setTemplateMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Templates
            </button>
            {templateMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setTemplateMenuOpen(false)}
                />
                <div className="animate-fade-in surface-card absolute right-0 z-30 mt-2 w-72 rounded-2xl p-2 shadow-xl">
                  <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Load Department Template
                  </p>
                  {TIMETABLE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setTemplateMenuOpen(false);
                        setPendingTemplateId(tpl.id);
                      }}
                      className="flex w-full flex-col rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {tpl.name}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {tpl.slots.length} slots
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setSlotModalState({ open: true, mode: 'create', slot: null, day: activeDay })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" />
            Add Slot
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Type filter */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {(['All', 'Theory', 'Practical'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                typeFilter === t
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* View switcher */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'day'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Day View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'week'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Week Grid
          </button>
        </div>
      </div>

      {/* Day View */}
      {viewMode === 'day' ? (
        <div className="space-y-4">
          {/* Day selector pills */}
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const count = filteredSlots.filter((s) => s.day === day).length;
              const selected = activeDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setActiveDay(day)}
                  className={`flex flex-col items-center justify-center rounded-2xl border py-2.5 transition ${
                    selected
                      ? 'border-teal-600 bg-teal-700 text-white shadow-xs dark:border-teal-500 dark:bg-teal-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold sm:text-sm">{day}</span>
                  <span
                    className={`mt-0.5 text-[10px] font-semibold ${
                      selected ? 'text-teal-100' : 'text-slate-400'
                    }`}
                  >
                    {count} slot{count === 1 ? '' : 's'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {DAY_FULL_LABELS[activeDay]} Schedule
            </h2>
            {activeDaySlots.length > 0 && (
              <button
                type="button"
                onClick={() => setClearingDay(activeDay)}
                className="text-xs font-semibold text-rose-600 transition hover:underline dark:text-rose-400"
              >
                Clear {activeDay}
              </button>
            )}
          </div>

          {activeDaySlots.length === 0 ? (
            <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-12 text-center">
              <CalendarDays className="h-9 w-9 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-base font-bold text-slate-800 dark:text-slate-200">
                No {typeFilter === 'All' ? 'classes' : typeFilter.toLowerCase() + ' slots'} on{' '}
                {DAY_FULL_LABELS[activeDay]}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add a Theory lecture or Practical lab slot to build your schedule.
              </p>
              <button
                type="button"
                onClick={() =>
                  setSlotModalState({ open: true, mode: 'create', slot: null, day: activeDay })
                }
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Slot to {activeDay}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeDaySlots.map((slot) => (
                <article
                  key={slot.id}
                  className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                        {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          slot.type === 'Theory'
                            ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                        }`}
                      >
                        {slot.type === 'Theory' ? (
                          <BookOpen className="h-2.5 w-2.5" />
                        ) : (
                          <FlaskConical className="h-2.5 w-2.5" />
                        )}
                        {slot.type}
                      </span>
                      {slot.batch && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Batch {slot.batch}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {slot.subjectName}
                      {slot.subjectCode ? (
                        <span className="ml-2 font-mono text-xs font-medium text-slate-400">
                          {slot.subjectCode}
                        </span>
                      ) : null}
                    </h3>

                    {(slot.faculty || slot.room) && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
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
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSlotModalState({ open: true, mode: 'edit', slot, day: slot.day })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlotModalState({ open: true, mode: 'duplicate', slot, day: slot.day })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      title="Duplicate slot to one or more days"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSlot(slot)}
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      aria-label={`Delete ${slot.subjectName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Week Grid Overview */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {DAYS_OF_WEEK.map((day) => {
            const slots = filteredSlots
              .filter((s) => s.day === day)
              .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
            return (
              <div key={day} className="surface-card flex flex-col rounded-2xl p-4">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {DAY_FULL_LABELS[day]}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {slots.length} slot{slots.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSlotModalState({ open: true, mode: 'create', slot: null, day })
                    }
                    className="rounded-lg p-1.5 text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-500/15"
                    aria-label={`Add slot to ${day}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {slots.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No slots scheduled</p>
                ) : (
                  <div className="space-y-2">
                    {slots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() =>
                          setSlotModalState({ open: true, mode: 'edit', slot, day: slot.day })
                        }
                        className={`w-full rounded-xl border p-2.5 text-left transition hover:shadow-xs ${
                          slot.type === 'Theory'
                            ? 'border-teal-100 bg-teal-50/50 dark:border-teal-500/20 dark:bg-teal-500/10'
                            : 'border-sky-100 bg-sky-50/50 dark:border-sky-500/20 dark:bg-sky-500/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {formatTime12h(slot.startTime)}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              slot.type === 'Theory'
                                ? 'text-teal-700 dark:text-teal-300'
                                : 'text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {slot.type}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                          {slot.subjectName}
                        </p>
                        {slot.room && (
                          <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                            {slot.room}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Slot Add / Edit / Duplicate Modal */}
      <SlotModal
        open={slotModalState.open}
        mode={slotModalState.mode}
        initialDay={slotModalState.day}
        initialSlot={slotModalState.slot}
        existingSubjects={existingSubjects}
        defaultBatch={activeProfile.batch}
        onSave={handleSaveSlot}
        onClose={() => setSlotModalState((s) => ({ ...s, open: false, slot: null }))}
      />

      {/* Confirm Load Template */}
      <ConfirmModal
        open={pendingTemplateId !== null}
        title="Replace Timetable with Template?"
        description="This will replace the current profile's weekly timetable slots with the selected department template. Your past attendance history will remain intact."
        confirmLabel="Load Template"
        onConfirm={() => {
          if (pendingTemplateId) applyTemplateToActive(pendingTemplateId);
          setPendingTemplateId(null);
        }}
        onCancel={() => setPendingTemplateId(null)}
      />

      {/* Confirm Delete Slot */}
      <ConfirmModal
        open={deletingSlot !== null}
        title="Delete Timetable Slot?"
        description={`Remove ${deletingSlot?.subjectName ?? ''} (${deletingSlot?.type ?? ''}) on ${
          deletingSlot?.day ?? ''
        }? Historical attendance logs will remain preserved.`}
        confirmLabel="Delete Slot"
        destructive
        onConfirm={() => {
          if (deletingSlot) deleteSlot(deletingSlot.id);
          setDeletingSlot(null);
        }}
        onCancel={() => setDeletingSlot(null)}
      />

      {/* Confirm Clear Day */}
      <ConfirmModal
        open={clearingDay !== null}
        title={`Clear all ${clearingDay ? DAY_FULL_LABELS[clearingDay] : ''} slots?`}
        description="All scheduled lectures and practicals for this weekday will be deleted from your timetable."
        confirmLabel="Clear Day"
        destructive
        onConfirm={() => {
          if (clearingDay) clearDaySlots(clearingDay);
          setClearingDay(null);
        }}
        onCancel={() => setClearingDay(null)}
      />
    </div>
  );
}
