import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  Layers,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  DIVISION_OPTIONS,
  TIMETABLE_TEMPLATES,
  YEAR_OPTIONS,
} from '../data/templates';
import {
  DAYS_OF_WEEK,
  type DayOfWeek,
  type TimetableSlot,
} from '../types/attendance';
import { formatTime12h, timeToMinutes } from '../utils/date';
import { SlotModal } from './SlotModal';

type DraftSlot = Omit<TimetableSlot, 'id' | 'profileId'> & { draftId: string };

const STEPS = [
  { id: 1, label: 'Profile' },
  { id: 2, label: 'Timetable' },
  { id: 3, label: 'Alerts' },
  { id: 4, label: 'Launch' },
] as const;

export function OnboardingWizard() {
  const {
    completeOnboarding,
    notificationPermission,
    requestNotifications,
    resolvedTheme,
    toggleThemeQuick,
  } = useApp();

  const [step, setStep] = useState(1);

  // Step 1: Student profile
  const [studentName, setStudentName] = useState('');
  const [department, setDepartment] = useState('Computer Engineering');
  const [year, setYear] = useState('TE (3rd Year)');
  const [division, setDivision] = useState('A');
  const [batch, setBatch] = useState('B1');
  const [semester, setSemester] = useState('Sem 5');

  // Step 2: Timetable setup
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('comp-te-a');
  const [draftSlots, setDraftSlots] = useState<DraftSlot[]>(() => {
    const tpl = TIMETABLE_TEMPLATES.find((t) => t.id === 'comp-te-a')!;
    return tpl.slots.map((s, idx) => ({ ...s, draftId: `init_${idx}` }));
  });
  const [activeDay, setActiveDay] = useState<DayOfWeek>('Mon');
  const [slotModalOpen, setSlotModalOpen] = useState(false);

  // Step 3: Notifications
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [leadMinutes, setLeadMinutes] = useState(5);

  // Step 4: Sample logs toggle
  const [loadSampleData, setLoadSampleData] = useState(true);

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = TIMETABLE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setDraftSlots(
      tpl.slots.map((s, idx) => ({
        ...s,
        batch: s.type === 'Practical' ? batch : s.batch,
        draftId: `${templateId}_${idx}_${Date.now()}`,
      }))
    );
  };

  const daySlots = useMemo(
    () =>
      draftSlots
        .filter((s) => s.day === activeDay)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [draftSlots, activeDay]
  );

  const existingSubjects = useMemo(
    () => Array.from(new Set(draftSlots.map((s) => s.subjectName))).sort(),
    [draftSlots]
  );

  const theoryCount = draftSlots.filter((s) => s.type === 'Theory').length;
  const practicalCount = draftSlots.filter((s) => s.type === 'Practical').length;

  const handleAddDraftSlot = (slot: Omit<TimetableSlot, 'id' | 'profileId'>) => {
    setDraftSlots((prev) => [
      ...prev,
      { ...slot, draftId: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
    ]);
  };

  const handleRemoveDraftSlot = (draftId: string) => {
    setDraftSlots((prev) => prev.filter((s) => s.draftId !== draftId));
  };

  const handleFinish = (withSample: boolean) => {
    completeOnboarding({
      profile: {
        studentName: studentName.trim() || undefined,
        department: department.trim() || 'Computer Engineering',
        year: year.trim() || 'TE (3rd Year)',
        division: division.trim() || 'A',
        batch: batch.trim() || 'B1',
        semester: semester.trim() || undefined,
      },
      slots: draftSlots.map(({ draftId: _d, ...rest }) => rest),
      notifications: {
        enabled: alertsEnabled,
        leadMinutes,
      },
      loadSampleData: withSample,
    });
  };

  const canProceedStep1 = department.trim().length > 0 && year.trim().length > 0;

  return (
    <div className="min-h-screen bg-[var(--bg-app)] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        {/* Top brand bar */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm dark:bg-teal-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Attendly
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                First-Time Setup Wizard
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleThemeQuick}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            aria-label="Toggle theme"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Step indicator */}
        <div className="mb-6 grid grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const done = step > s.id;
            const current = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id);
                }}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                  current
                    ? 'border-teal-600 bg-teal-50/80 text-teal-900 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-200'
                    : done
                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : 'border-slate-200 bg-white/70 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    current
                      ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                </span>
                <span className="truncate text-xs font-semibold sm:text-sm">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main wizard card */}
        <div className="surface-card animate-fade-in rounded-3xl p-5 shadow-sm sm:p-8">
          {/* STEP 1: Profile */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Set up your class profile
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Tell us your department, year, division, and practical batch. You can add more profiles anytime.
                </p>
              </div>

              <div>
                <label
                  htmlFor="onboard-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Your Name (optional)
                </label>
                <input
                  id="onboard-name"
                  type="text"
                  placeholder="e.g., Aarav Deshmukh"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="onboard-dept"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Department *
                </label>
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {DEPARTMENT_OPTIONS.map((dept) => {
                    const active = department === dept;
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setDepartment(dept)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-teal-600 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
                <input
                  id="onboard-dept"
                  type="text"
                  placeholder="Or type your custom department..."
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="onboard-year"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Class / Year *
                  </label>
                  <select
                    id="onboard-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="onboard-div"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Division
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIVISION_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDivision(d)}
                        className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                          division === d
                            ? 'border-teal-600 bg-teal-700 text-white dark:bg-teal-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Practical Batch
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BATCH_OPTIONS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBatch(b)}
                        className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                          batch === b
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="onboard-sem"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Semester (optional)
                </label>
                <input
                  id="onboard-sem"
                  type="text"
                  placeholder="e.g., Sem 5"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Timetable Builder */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Build your weekly timetable
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Pick a starter template or start blank, then customize Theory & Practical slots for Monday–Saturday.
                </p>
              </div>

              {/* Template selector */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {TIMETABLE_TEMPLATES.map((tpl) => {
                  const selected = selectedTemplateId === tpl.id;
                  const tCount = tpl.slots.filter((s) => s.type === 'Theory').length;
                  const pCount = tpl.slots.filter((s) => s.type === 'Practical').length;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/20 dark:border-teal-500 dark:bg-teal-500/12'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {tpl.name}
                        </p>
                        {selected && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {tpl.description}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          {tCount} Theory
                        </span>
                        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                          {pCount} Practical
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Day tabs + quick add */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1 overflow-x-auto no-scrollbar">
                    {DAYS_OF_WEEK.map((d) => {
                      const count = draftSlots.filter((s) => s.day === d).length;
                      const active = activeDay === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setActiveDay(d)}
                          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            active
                              ? 'bg-teal-700 text-white dark:bg-teal-600'
                              : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {d}
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlotModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Slot
                  </button>
                </div>

                {daySlots.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-8 text-center dark:border-slate-700">
                    <CalendarDays className="h-7 w-7 text-slate-400" />
                    <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                      No slots on {activeDay} yet
                    </p>
                    <p className="text-xs text-slate-400">
                      Click &ldquo;Add Slot&rdquo; to schedule a lecture or lab.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.draftId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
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
                          </div>
                          <p className="mt-0.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {slot.subjectName}
                            {slot.room ? (
                              <span className="ml-2 font-normal text-xs text-slate-500 dark:text-slate-400">
                                · {slot.room}
                              </span>
                            ) : null}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftSlot(slot.draftId)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          aria-label={`Remove ${slot.subjectName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Total scheduled: <strong className="text-slate-700 dark:text-slate-200">{theoryCount} theory</strong> &middot;{' '}
                  <strong className="text-slate-700 dark:text-slate-200">{practicalCount} practical</strong> slots across the week. You can edit, duplicate, or add more anytime in Timetable.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: Smart Notifications */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Enable 5-minute class reminders
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Never miss a lecture or lab. Attendly alerts you before every scheduled class starts — with an automatic in-app banner fallback if browser alerts are disabled.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                    <BellRing className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Preview notification
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                      &ldquo;DBMS Theory starts in {leadMinutes} minutes in Room 204&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Pre-class alerts
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Automatically schedule alerts before each lecture &amp; practical.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={alertsEnabled}
                  onClick={() => setAlertsEnabled((v) => !v)}
                  className={`relative h-7 w-12 rounded-full transition ${
                    alertsEnabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      alertsEnabled ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Reminder Lead Time
                </label>
                <div className="flex flex-wrap gap-2">
                  {[2, 5, 10, 15, 30].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setLeadMinutes(mins)}
                      className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                        leadMinutes === mins
                          ? 'border-teal-600 bg-teal-700 text-white dark:bg-teal-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {mins} min {mins === 5 ? '(default)' : ''}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  <Bell className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Browser notification status:{' '}
                      <span
                        className={
                          notificationPermission === 'granted'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : notificationPermission === 'denied'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        {notificationPermission === 'granted'
                          ? 'Allowed'
                          : notificationPermission === 'denied'
                          ? 'Blocked (using in-app banner)'
                          : notificationPermission === 'unsupported'
                          ? 'Unsupported (using in-app banner)'
                          : 'Not requested yet'}
                      </span>
                    </p>
                  </div>
                </div>
                {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={() => void requestNotifications()}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    Allow Notifications
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Launch */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Everything is ready!
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Review your setup summary. All data stays safely stored on your device via persistent local storage.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Layers className="h-3.5 w-3.5" />
                    Profile
                  </div>
                  <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                    {department}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {year} &middot; Div {division} &middot; Batch {batch}
                    {semester ? ` · ${semester}` : ''}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Schedule
                  </div>
                  <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                    {draftSlots.length} Weekly Slots
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {theoryCount} Theory Lectures &middot; {practicalCount} Practicals
                  </p>
                </div>
              </div>

              {draftSlots.length > 0 && (
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/50 p-4 transition hover:bg-teal-50 dark:border-teal-500/30 dark:bg-teal-500/10">
                  <input
                    type="checkbox"
                    checked={loadSampleData}
                    onChange={(e) => setLoadSampleData(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-teal-700"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-teal-950 dark:text-teal-200">
                      <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                      Load 4 weeks of sample attendance logs
                    </p>
                    <p className="mt-0.5 text-xs text-teal-800/80 dark:text-teal-300/80">
                      Populates realistic Present / Absent / Cancelled history so you can immediately explore charts, Theory vs Practical splits, and 75% recovery predictions. You can clear logs anytime in Settings.
                    </p>
                  </div>
                </label>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            ) : (
              <span className="text-xs text-slate-400">Step 1 of 4</span>
            )}

            {step < 4 ? (
              <button
                type="button"
                disabled={step === 1 && !canProceedStep1}
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {draftSlots.length > 0 && loadSampleData && (
                  <button
                    type="button"
                    onClick={() => handleFinish(false)}
                    className="hidden rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:text-slate-300"
                  >
                    Start Empty
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleFinish(draftSlots.length > 0 && loadSampleData)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Launch Attendly
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <SlotModal
        open={slotModalOpen}
        mode="create"
        initialDay={activeDay}
        existingSubjects={existingSubjects}
        defaultBatch={batch}
        onSave={(payload) => handleAddDraftSlot(payload)}
        onClose={() => setSlotModalOpen(false)}
      />
    </div>
  );
}
