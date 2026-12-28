import { useEffect, useState } from 'react';
import { BookOpen, FlaskConical, X } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, ClassType } from '../types/attendance';
import { formatShortDate, isValidTimeRange } from '../utils/date';

interface ExtraClassModalProps {
  open: boolean;
  date: string;
  existingSubjects: string[];
  editingRecord?: AttendanceRecord | null;
  onSave: (payload: {
    subjectName: string;
    type: ClassType;
    startTime: string;
    endTime: string;
    faculty?: string;
    room?: string;
    status: AttendanceStatus;
    note?: string;
  }) => void;
  onClose: () => void;
}

export function ExtraClassModal({
  open,
  date,
  existingSubjects,
  editingRecord = null,
  onSave,
  onClose,
}: ExtraClassModalProps) {
  const [subjectName, setSubjectName] = useState('');
  const [type, setType] = useState<ClassType>('Theory');
  const [startTime, setStartTime] = useState('15:30');
  const [endTime, setEndTime] = useState('16:30');
  const [faculty, setFaculty] = useState('');
  const [room, setRoom] = useState('');
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingRecord) {
      setSubjectName(editingRecord.subjectName);
      setType(editingRecord.type);
      setStartTime(editingRecord.startTime);
      setEndTime(editingRecord.endTime);
      setFaculty(editingRecord.faculty ?? '');
      setRoom(editingRecord.room ?? '');
      setStatus(editingRecord.status);
      setNote(editingRecord.note ?? '');
    } else {
      setSubjectName(existingSubjects[0] ?? '');
      setType('Theory');
      setStartTime('15:30');
      setEndTime('16:30');
      setFaculty('');
      setRoom('');
      setStatus('present');
      setNote('');
    }
    setError('');
  }, [open, editingRecord, existingSubjects]);

  if (!open) return null;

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
    setError('');
    onSave({
      subjectName: subjectName.trim(),
      type,
      startTime,
      endTime,
      faculty: faculty.trim() || undefined,
      room: room.trim() || undefined,
      status,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="extra-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in surface-card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div>
            <h3
              id="extra-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {editingRecord ? 'Edit Extra Class' : 'Log Extra Lecture / Practical'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unscheduled class on {formatShortDate(date)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            {(['Theory', 'Practical'] as const).map((option) => {
              const active = type === option;
              const Icon = option === 'Theory' ? BookOpen : FlaskConical;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setType(option)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? option === 'Theory'
                        ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-500/15 dark:text-sky-300'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {option}
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="extra-subject"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Subject Name *
            </label>
            <input
              id="extra-subject"
              type="text"
              list="extra-subject-suggestions"
              placeholder="Choose or type subject name"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {existingSubjects.length > 0 && (
              <datalist id="extra-subject-suggestions">
                {existingSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="extra-start"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Start Time
              </label>
              <input
                id="extra-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="extra-end"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                End Time
              </label>
              <input
                id="extra-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Attendance Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { value: 'present', label: 'Present', cls: 'border-emerald-600 bg-emerald-600 text-white' },
                { value: 'absent', label: 'Absent', cls: 'border-rose-600 bg-rose-600 text-white' },
                { value: 'cancelled', label: 'Cancelled', cls: 'border-slate-600 bg-slate-600 text-white' },
              ] as const).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStatus(item.value)}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    status === item.value
                      ? item.cls
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="extra-faculty"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Faculty (opt.)
              </label>
              <input
                id="extra-faculty"
                type="text"
                placeholder="Prof. Name"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="extra-room"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Room / Lab (opt.)
              </label>
              <input
                id="extra-room"
                type="text"
                placeholder="Room 204 / Lab 2"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="extra-note"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Note (opt.)
            </label>
            <input
              id="extra-note"
              type="text"
              placeholder="e.g., Makeup lecture for unit 3"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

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
              {editingRecord ? 'Save Changes' : 'Log Extra Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
