import { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Download,
  Laptop,
  Moon,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  DIVISION_OPTIONS,
  TIMETABLE_TEMPLATES,
  YEAR_OPTIONS,
} from '../data/templates';
import type { ExportPayload, ThemeMode } from '../types/attendance';
import {
  buildFullBackupPayload,
  buildTimetableExportPayload,
  downloadJson,
  parseImportedJson,
} from '../utils/storage';
import { ConfirmModal } from '../components/ConfirmModal';

export function SettingsView() {
  const {
    data,
    activeProfile,
    activeSlots,
    activeRecords,
    notificationPermission,
    setTheme,
    switchProfile,
    createProfile,
    updateProfile,
    deleteProfile,
    updateNotificationSettings,
    requestNotifications,
    triggerTestNotification,
    importPayload,
    seedSampleAttendanceForActive,
    clearActiveAttendance,
    reopenOnboarding,
    factoryReset,
    showToast,
  } = useApp();

  // Edit active profile inline
  const [editingProfile, setEditingProfile] = useState(false);
  const [pName, setPName] = useState(activeProfile.studentName ?? '');
  const [pDept, setPDept] = useState(activeProfile.department);
  const [pYear, setPYear] = useState(activeProfile.year);
  const [pDiv, setPDiv] = useState(activeProfile.division);
  const [pBatch, setPBatch] = useState(activeProfile.batch);

  // Create new profile form
  const [newProfileOpen, setNewProfileOpen] = useState(false);
  const [npDept, setNpDept] = useState('Mechanical Engineering');
  const [npYear, setNpYear] = useState('TE (3rd Year)');
  const [npDiv, setNpDiv] = useState('B');
  const [npBatch, setNpBatch] = useState('B1');
  const [npTemplate, setNpTemplate] = useState('mech-te-b');

  // Import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<ExportPayload | null>(null);

  // Confirmations
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [confirmDeleteProfileId, setConfirmDeleteProfileId] = useState<string | null>(null);

  const openProfileEdit = () => {
    setPName(activeProfile.studentName ?? '');
    setPDept(activeProfile.department);
    setPYear(activeProfile.year);
    setPDiv(activeProfile.division);
    setPBatch(activeProfile.batch);
    setEditingProfile(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pDept.trim()) return;
    updateProfile(activeProfile.id, {
      studentName: pName.trim() || undefined,
      department: pDept.trim(),
      year: pYear,
      division: pDiv,
      batch: pBatch,
    });
    setEditingProfile(false);
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!npDept.trim()) return;
    createProfile(
      {
        department: npDept.trim(),
        year: npYear,
        division: npDiv,
        batch: npBatch,
      },
      npTemplate
    );
    setNewProfileOpen(false);
  };

  const handleExportBackup = () => {
    const payload = buildFullBackupPayload(data);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(`attendly-backup-${stamp}.json`, payload);
    showToast('Downloaded full JSON backup.', 'success');
  };

  const handleExportTimetable = () => {
    const payload = buildTimetableExportPayload(activeProfile, activeSlots);
    const slug = `${activeProfile.department}-${activeProfile.division}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    downloadJson(`attendly-timetable-${slug}.json`, payload);
    showToast('Exported shareable timetable JSON.', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseImportedJson(String(reader.result ?? ''));
        setPendingImport(parsed);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to parse JSON file.', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Preferences &amp; Data
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage department profiles, 5-minute class reminders, theme, and JSON backups.
        </p>
      </div>

      {/* Profiles Section */}
      <section className="surface-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCircle2 className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Department &amp; Class Profiles
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Keep separate timetables &amp; logs for different classes or departments.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNewProfileOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
          >
            <Plus className="h-3.5 w-3.5" />
            New Profile
          </button>
        </div>

        {/* Profile List */}
        <div className="space-y-2">
          {data.profiles.map((profile) => {
            const isActive = profile.id === activeProfile.id;
            const slotCount = data.slots.filter((s) => s.profileId === profile.id).length;
            return (
              <div
                key={profile.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                  isActive
                    ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-500/10'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {profile.department}
                    </p>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-teal-500 dark:text-slate-950">
                        <Check className="h-2.5 w-2.5" />
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {profile.year} &middot; Div {profile.division} &middot; Batch {profile.batch} &middot;{' '}
                    {slotCount} slots
                    {profile.studentName ? ` · ${profile.studentName}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => switchProfile(profile.id)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Switch
                    </button>
                  )}
                  {isActive && (
                    <button
                      type="button"
                      onClick={openProfileEdit}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Edit
                    </button>
                  )}
                  {data.profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProfileId(profile.id)}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      aria-label={`Delete ${profile.department}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Inline Edit Active Profile */}
        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="animate-fade-in space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Edit Active Profile
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Student Name (opt.)"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                placeholder="Department"
                value={pDept}
                onChange={(e) => setPDept(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={pYear}
                onChange={(e) => setPYear(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                value={pDiv}
                onChange={(e) => setPDiv(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {DIVISION_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    Div {d}
                  </option>
                ))}
              </select>
              <select
                value={pBatch}
                onChange={(e) => setPBatch(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {BATCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    Batch {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white dark:bg-teal-600"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}

        {/* Inline Create New Profile */}
        {newProfileOpen && (
          <form
            onSubmit={handleCreateProfile}
            className="animate-fade-in space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 dark:border-teal-500/30 dark:bg-teal-500/10"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
              Add New Department / Class Profile
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={npDept}
                onChange={(e) => setNpDept(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={npTemplate}
                onChange={(e) => setNpTemplate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {TIMETABLE_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    Template: {tpl.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={npYear}
                onChange={(e) => setNpYear(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                value={npDiv}
                onChange={(e) => setNpDiv(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {DIVISION_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    Div {d}
                  </option>
                ))}
              </select>
              <select
                value={npBatch}
                onChange={(e) => setNpBatch(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {BATCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    Batch {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewProfileOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white dark:bg-teal-600"
              >
                Create Profile
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Smart Notifications Section */}
      <section className="surface-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-teal-700 dark:text-teal-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Smart Pre-Class Notifications
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Browser push notification with automatic in-app alert banner fallback.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Enable pre-class reminders
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alerts fire {data.notifications.leadMinutes} min before every scheduled class.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data.notifications.enabled}
            onClick={() => updateNotificationSettings({ enabled: !data.notifications.enabled })}
            className={`relative h-7 w-12 rounded-full transition ${
              data.notifications.enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                data.notifications.enabled ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Reminder Lead Time (minutes before class)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {[1, 2, 5, 10, 15, 30].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => updateNotificationSettings({ leadMinutes: mins })}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  data.notifications.leadMinutes === mins
                    ? 'border-teal-600 bg-teal-700 text-white dark:bg-teal-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {mins} min
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={60}
              aria-label="Custom lead time in minutes"
              value={data.notifications.leadMinutes}
              onChange={(e) => {
                const v = Math.min(60, Math.max(1, Number(e.target.value) || 5));
                updateNotificationSettings({ leadMinutes: v });
              }}
              className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Permission status:{' '}
            <strong
              className={
                notificationPermission === 'granted'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }
            >
              {notificationPermission === 'granted'
                ? 'Granted (Push + In-App)'
                : notificationPermission === 'denied'
                ? 'Blocked (In-App Fallback)'
                : notificationPermission === 'unsupported'
                ? 'Unsupported (In-App Fallback)'
                : 'Default (Click to Allow)'}
            </strong>
          </p>
          <div className="flex flex-wrap gap-2">
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void requestNotifications()}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-teal-600"
              >
                Enable Browser Alerts
              </button>
            )}
            <button
              type="button"
              onClick={() => void triggerTestNotification()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300"
            >
              <BellRing className="h-3.5 w-3.5" />
              Send Test Alert
            </button>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="surface-card space-y-4 rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Appearance</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {([
            { id: 'light', label: 'Light', icon: Sun },
            { id: 'dark', label: 'Dark', icon: Moon },
            { id: 'system', label: 'System', icon: Laptop },
          ] as { id: ThemeMode; label: string; icon: typeof Sun }[]).map((opt) => {
            const Icon = opt.icon;
            const active = data.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-semibold transition ${
                  active
                    ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Data Export / Import (JSON) */}
      <section className="surface-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Data Backup &amp; Timetable Sharing (JSON)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All data is persisted locally in your browser. Export a full backup or share just your timetable with classmates.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            Export Full Backup
          </button>

          <button
            type="button"
            onClick={handleExportTimetable}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Share2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            Share Timetable JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-3 text-xs font-bold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Upload className="h-4 w-4" />
            Import JSON File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Pending import chooser */}
        {pendingImport && (
          <div className="animate-fade-in rounded-2xl border border-teal-300 bg-teal-50/70 p-4 dark:border-teal-500/40 dark:bg-teal-500/10">
            <p className="text-sm font-bold text-teal-950 dark:text-teal-200">
              {pendingImport.schema === 'attendly-backup'
                ? `Backup file ready (${pendingImport.data?.profiles.length ?? 0} profile(s), ${
                    pendingImport.data?.records.length ?? 0
                  } logs)`
                : `Shared timetable ready: ${pendingImport.timetable?.profile.department} (${
                    pendingImport.timetable?.slots.length ?? 0
                  } slots)`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  importPayload(pendingImport, 'merge-profile');
                  setPendingImport(null);
                }}
                className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Import as New Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  importPayload(pendingImport, 'replace');
                  setPendingImport(null);
                }}
                className="rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:bg-slate-900 dark:text-rose-400"
              >
                {pendingImport.schema === 'attendly-backup'
                  ? 'Replace All Existing Data'
                  : 'Replace Current Timetable'}
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Utilities & Reset */}
      <section className="surface-card space-y-3 rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Utilities &amp; Reset
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={seedSampleAttendanceForActive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            Load Sample Attendance (4 wks)
          </button>
          <button
            type="button"
            onClick={reopenOnboarding}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Re-run Setup Wizard
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearLogs(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
          >
            Clear Attendance Logs ({activeRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setConfirmFactoryReset(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Factory Reset
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmClearLogs}
        title="Clear Attendance Logs?"
        description={`This deletes all ${activeRecords.length} attendance records for ${activeProfile.department} (${activeProfile.division}). Your timetable stays intact.`}
        confirmLabel="Clear Logs"
        destructive
        onConfirm={() => {
          clearActiveAttendance();
          setConfirmClearLogs(false);
        }}
        onCancel={() => setConfirmClearLogs(false)}
      />

      <ConfirmModal
        open={confirmFactoryReset}
        title="Factory Reset Attendly?"
        description="This permanently erases all profiles, timetables, and attendance logs from local storage and restarts the First-Time Setup Wizard."
        confirmLabel="Erase Everything"
        destructive
        onConfirm={() => {
          factoryReset();
          setConfirmFactoryReset(false);
        }}
        onCancel={() => setConfirmFactoryReset(false)}
      />

      <ConfirmModal
        open={confirmDeleteProfileId !== null}
        title="Delete Department Profile?"
        description="This deletes the selected profile along with its timetable slots and attendance logs."
        confirmLabel="Delete Profile"
        destructive
        onConfirm={() => {
          if (confirmDeleteProfileId) deleteProfile(confirmDeleteProfileId);
          setConfirmDeleteProfileId(null);
        }}
        onCancel={() => setConfirmDeleteProfileId(null)}
      />
    </div>
  );
}
