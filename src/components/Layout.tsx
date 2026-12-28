import React, { useMemo } from 'react';
import {
  BarChart3,
  Bell,
  BellOff,
  BellRing,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavTab } from '../types/attendance';
import { getStatusBadgeClass, summarizeRecords } from '../utils/analytics';
import { formatRelativeCountdown, formatTime12h } from '../utils/date';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof CalendarCheck2 }[] = [
  { id: 'today', label: 'Today', icon: CalendarCheck2 },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({ activeTab, onTabChange, children }: LayoutProps) {
  const {
    data,
    activeProfile,
    activeRecords,
    activeAlert,
    activeSlots,
    dismissAlert,
    markAttendance,
    nextClassInfo,
    resolvedTheme,
    toggleThemeQuick,
    switchProfile,
    toasts,
    dismissToast,
  } = useApp();

  const overallSummary = useMemo(() => summarizeRecords(activeRecords).combined, [activeRecords]);

  const handleMarkFromAlert = () => {
    if (!activeAlert) return;
    const slot = activeSlots.find((s) => s.id === activeAlert.slotId);
    if (slot && !activeAlert.isTest) {
      markAttendance({ date: activeAlert.date, slot, status: 'present' });
    }
    dismissAlert();
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] md:flex">
        {/* Brand */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs dark:bg-teal-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Attendly
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Attendance Tracker
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleThemeQuick}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle dark/light mode"
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Profile Switcher */}
        <div className="px-4 pb-4">
          <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700/80 dark:bg-slate-800/60">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Class Profile
            </p>
            {data.profiles.length > 1 ? (
              <div className="relative mt-1">
                <select
                  aria-label="Switch profile"
                  value={activeProfile.id}
                  onChange={(e) => switchProfile(e.target.value)}
                  className="w-full appearance-none bg-transparent pr-5 text-sm font-bold text-slate-900 outline-none dark:text-slate-100"
                >
                  {data.profiles.map((p) => (
                    <option key={p.id} value={p.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                      {p.department} ({p.division})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 top-1 h-4 w-4 text-slate-400" />
              </div>
            ) : (
              <p className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                {activeProfile.department}
              </p>
            )}
            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
              {activeProfile.year} &middot; Div {activeProfile.division} &middot; Batch {activeProfile.batch}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {item.id === 'analytics' && overallSummary.percentage !== null && (
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${getStatusBadgeClass(
                      overallSummary.status
                    )}`}
                  >
                    {overallSummary.percentage.toFixed(1)}%
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Status Footer */}
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] p-4">
          {nextClassInfo && (
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {nextClassInfo.state === 'ongoing' ? 'Happening Now' : 'Next Class'}
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                {nextClassInfo.slot.subjectName} ({nextClassInfo.slot.type})
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {nextClassInfo.state === 'ongoing'
                  ? `Until ${formatTime12h(nextClassInfo.slot.endTime)}`
                  : `${formatRelativeCountdown(nextClassInfo.minutesUntilStart)} · ${formatTime12h(
                      nextClassInfo.slot.startTime
                    )}`}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => onTabChange('settings')}
            className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-1.5">
              {data.notifications.enabled ? (
                <Bell className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              ) : (
                <BellOff className="h-3.5 w-3.5" />
              )}
              {data.notifications.enabled
                ? `${data.notifications.leadMinutes}-min alert on`
                : 'Alerts paused'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-600">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Attendly
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {activeProfile.department} &middot; {activeProfile.division}/{activeProfile.batch}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {overallSummary.percentage !== null && (
            <button
              type="button"
              onClick={() => onTabChange('analytics')}
              className={`rounded-full px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${getStatusBadgeClass(
                overallSummary.status
              )}`}
            >
              {overallSummary.percentage.toFixed(1)}%
            </button>
          )}
          <button
            type="button"
            onClick={toggleThemeQuick}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            aria-label="Toggle theme"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="md:pl-64">
        {/* In-App Smart Pre-Class Alert Banner Fallback */}
        {activeAlert && (
          <div className="animate-slide-down sticky top-[57px] z-20 mx-auto max-w-5xl px-4 pt-3 md:top-0 md:px-8">
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-teal-300 bg-teal-50 px-4 py-3 text-teal-950 shadow-sm sm:items-center dark:border-teal-500/40 dark:bg-teal-950/80 dark:text-teal-100">
              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
                  <BellRing className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-snug">
                    {activeAlert.subjectName} {activeAlert.type} starts in {activeAlert.minutesLeft}{' '}
                    minute{activeAlert.minutesLeft === 1 ? '' : 's'}
                    {activeAlert.room ? ` in ${activeAlert.room}` : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-teal-800/80 dark:text-teal-300/80">
                    {formatTime12h(activeAlert.startTime)} – {formatTime12h(activeAlert.endTime)}
                    {activeAlert.faculty ? ` · ${activeAlert.faculty}` : ''}
                    {activeAlert.isTest ? ' · Test notification preview' : ''}
                  </p>
                  {!activeAlert.isTest && (
                    <button
                      type="button"
                      onClick={handleMarkFromAlert}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 sm:hidden dark:bg-teal-500 dark:text-slate-950"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Present
                    </button>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!activeAlert.isTest && (
                  <button
                    type="button"
                    onClick={handleMarkFromAlert}
                    className="hidden items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 sm:inline-flex dark:bg-teal-500 dark:text-slate-950"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Present
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissAlert}
                  className="rounded-lg p-1.5 text-teal-700 transition hover:bg-teal-100 dark:text-teal-300 dark:hover:bg-teal-900/60"
                  aria-label="Dismiss alert"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-5xl px-4 pt-5 pb-24 sm:px-6 md:px-8 md:py-8 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md md:hidden"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-4 px-2 pt-1.5 pb-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    active ? 'bg-teal-50 dark:bg-teal-500/15' : ''
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col items-center gap-2 md:bottom-5">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`animate-fade-in pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${
                toast.tone === 'success'
                  ? 'border-emerald-200 bg-white text-emerald-800 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300'
                  : toast.tone === 'warning'
                  ? 'border-amber-200 bg-white text-amber-800 dark:border-amber-500/30 dark:bg-slate-900 dark:text-amber-300'
                  : toast.tone === 'error'
                  ? 'border-rose-200 bg-white text-rose-800 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-300'
                  : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
