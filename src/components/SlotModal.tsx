import { useEffect, useState } from 'react';
import { BookOpen, FlaskConical, X } from 'lucide-react';
import {
  DAYS_OF_WEEK,
  DAY_FULL_LABELS,
  type ClassType,
  type DayOfWeek,
  type TimetableSlot,
} from '../types/attendance';
import { isValidTimeRange } from '../utils/date';

interface SlotModalProps {
  open: boolean;
  mode: 'create' | 'edit' | 'duplicate';
  initialDay?: DayOfWeek;
  initialSlot?: TimetableSlot | null;
  existingSubjects?: string[];
  defaultBatch?: string;
  onSave: (
    payload: Omit<TimetableSlot, 'id' | 'profileId'>,
    duplicateDays?: DayOfWeek[]
  ) => void;
  onClose: () => void;
}

export function SlotModal({
  open,
  mode,
  initialDay = 'Mon',
  initialSlot = null,
  existingSubjects = [],
  defaultBatch = '',
  onSave,
  onClose,
}: SlotModalProps) {
  const [day, setDay] = useState<DayOfWeek>(initialDay);
  const [duplicateDays, setDuplicateDays] = useState<DayOfWeek[]>([initialDay]);
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [type, setType] = useState<ClassType>('Theory');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [faculty, setFaculty] = useState('');
  const [room, setRoom] = useState('');
  const [batch, setBatch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialSlot) {
      setDay(initialSlot.day);
      setDuplicateDays([initialSlot.day]);
      setSubjectName(initialSlot.subjectName);
      setSubjectCode(initialSlot.subjectCode ?? '');
      setType(initialSlot.type);
      setStartTime(initialSlot.startTime);
      setEndTime(initialSlot.endTime);
      setFaculty(initialSlot.faculty ?? '');
      setRoom(initialSlot.room ?? '');
      setBatch(initialSlot.batch ?? (initialSlot.type === 'Practical' ? defaultBatch : ''));
    } else {
      setDay(initialDay);
      setDuplicateDays([initialDay]);
      setSubjectName('');
      setSubjectCode('');
      setType('Theory');
      setStartTime('09:00');
      setEndTime('10:00');
      setFaculty('');
      setRoom('');
      setBatch('');
    }
    setError('');
  }, [open, initialSlot, initialDay, defaultBatch]);

  if (!open) return null;

  const toggleDuplicateDay = (d: DayOfWeek) => {
    setDuplicateDays((prev) =>
      prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      setError('Please enter a subject name.');
      return;
    }
    if (!isValidTimeRange(startTime, endTime)) {
      setError('End time must be after start time.');
      return;
    }
    if (mode === 'duplicate' && duplicateDays.length === 0) {
      setError('Select at least one day to copy this slot to.');
      return;
    }
    setError('');
    onSave(
      {
        day: mode === 'duplicate' ? duplicateDays[0] : day,
        subjectName: subjectName.trim(),
        subjectCode: subjectCode.trim() || undefined,
        type,
        startTime,
        endTime,
        faculty: faculty.trim() || undefined,
        room: room.trim() || undefined,
        batch: type === 'Practical' && batch.trim() ? batch.trim() : undefined,
      },
      mode === 'duplicate' ? duplicateDays : undefined
    );
    onClose();
  };

  const title =
    mode === 'edit'
      ? 'Edit Timetable Slot'
      : mode === 'duplicate'
      ? 'Duplicate Slot'
      : 'Add Timetable Slot';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in surface-card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div>
            <h3
              id="slot-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'duplicate'
                ? 'Choose which day(s) should receive a copy of this slot.'
                : 'Configure subject, class type, timing, and optional room details.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Type segmented control */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Class Type
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Theory', 'Practical'] as const).map((option) => {
                const active = type === option;
                const Icon = option === 'Theory' ? BookOpen : FlaskConical;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setType(option);
                      if (option === 'Practical' && startTime === '09:00' && endTime === '10:00') {
                        setEndTime('11:00');
                      }
                      if (option === 'Practical' && !batch && defaultBatch) {
                        setBatch(defaultBatch);
                      }
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? option === 'Theory'
                          ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-300'
                          : 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {option === 'Theory' ? 'Theory Lecture' : 'Practical / Lab'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day selection */}
          {mode === 'duplicate' ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Copy To Days
              </label>
              <div className="grid grid-cols-6 gap-1.5">
                {DAYS_OF_WEEK.map((d) => {
                  const selected = duplicateDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDuplicateDay(d)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        selected
                          ? 'border-teal-600 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="slot-day"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Day of Week
              </label>
              <select
                id="slot-day"
                value={day}
                onChange={(e) => setDay(e.target.value as DayOfWeek)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {DAY_FULL_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Subject name & code */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="slot-subject"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Subject Name *
              </label>
              <input
                id="slot-subject"
                type="text"
                list="subject-suggestions"
                placeholder="e.g., DBMS, Operating Systems"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {existingSubjects.length > 0 && (
                <datalist id="subject-suggestions">
                  {existingSubjects.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              )}
            </div>
            <div>
              <label
                htmlFor="slot-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Code (opt.)
              </label>
              <input
                id="slot-code"
                type="text"
                placeholder="CS301"
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Start & End time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="slot-start"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Start Time *
              </label>
              <input
                id="slot-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="slot-end"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                End Time *
              </label>
              <input
                id="slot-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Optional Faculty & Room */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="slot-faculty"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Faculty Name (opt.)
              </label>
              <input
                id="slot-faculty"
                type="text"
                placeholder="e.g., Prof. Kulkarni"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="slot-room"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Room / Lab No. (opt.)
              </label>
              <input
                id="slot-room"
                type="text"
                placeholder={type === 'Practical' ? 'e.g., Lab 3' : 'e.g., Room 204'}
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {type === 'Practical' && (
            <div>
              <label
                htmlFor="slot-batch"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Batch Tag (opt.)
              </label>
              <input
                id="slot-batch"
                type="text"
                placeholder="e.g., B1, B2"
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {mode === 'edit' ? 'Save Changes' : mode === 'duplicate' ? 'Duplicate Slot' : 'Add Slot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
