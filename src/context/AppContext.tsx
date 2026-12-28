import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppData,
  AttendanceRecord,
  AttendanceStatus,
  ClassType,
  DayOfWeek,
  ExportPayload,
  InAppAlert,
  NotificationSettings,
  Profile,
  ThemeMode,
  TimetableSlot,
  ToastMessage,
} from '../types/attendance';
import {
  createId,
  generateSampleAttendance,
  instantiateTemplateSlots,
} from '../data/templates';
import {
  createInitialData,
  loadAppData,
  saveAppData,
} from '../utils/storage';
import {
  getCurrentMinutesOfDay,
  getDayOfWeekFromDate,
  getTodayKey,
  timeToMinutes,
} from '../utils/date';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showBrowserNotification,
  type BrowserNotificationPermission,
} from '../utils/notifications';

interface NewExtraClassInput {
  date: string;
  subjectName: string;
  type: ClassType;
  startTime: string;
  endTime: string;
  faculty?: string;
  room?: string;
  status: AttendanceStatus;
  note?: string;
}

interface NextClassInfo {
  slot: TimetableSlot;
  minutesUntilStart: number;
  state: 'ongoing' | 'upcoming';
}

interface AppContextValue {
  data: AppData;
  activeProfile: Profile;
  activeSlots: TimetableSlot[];
  activeRecords: AttendanceRecord[];
  activeAlert: InAppAlert | null;
  dismissAlert: () => void;
  notificationPermission: BrowserNotificationPermission;
  nextClassInfo: NextClassInfo | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  resolvedTheme: 'light' | 'dark';
  setTheme: (mode: ThemeMode) => void;
  toggleThemeQuick: () => void;

  // Onboarding
  completeOnboarding: (opts: {
    profile: Omit<Profile, 'id' | 'createdAt'>;
    slots: Omit<TimetableSlot, 'id' | 'profileId'>[];
    notifications: Partial<NotificationSettings>;
    loadSampleData: boolean;
  }) => void;
  reopenOnboarding: () => void;

  // Profiles
  switchProfile: (profileId: string) => void;
  createProfile: (
    profile: Omit<Profile, 'id' | 'createdAt'>,
    templateId?: string
  ) => Profile;
  updateProfile: (profileId: string, updates: Partial<Omit<Profile, 'id' | 'createdAt'>>) => void;
  deleteProfile: (profileId: string) => void;

  // Timetable
  addSlot: (slot: Omit<TimetableSlot, 'id' | 'profileId'>) => TimetableSlot;
  updateSlot: (slotId: string, updates: Partial<Omit<TimetableSlot, 'id' | 'profileId'>>) => void;
  deleteSlot: (slotId: string) => void;
  duplicateSlot: (slotId: string, targetDays?: DayOfWeek[]) => void;
  applyTemplateToActive: (templateId: string) => void;
  clearDaySlots: (day: DayOfWeek) => void;

  // Attendance
  markAttendance: (params: {
    date: string;
    slot: TimetableSlot;
    status: AttendanceStatus | null;
  }) => void;
  markDayBulk: (date: string, slots: TimetableSlot[], status: AttendanceStatus) => void;
  addExtraClass: (input: NewExtraClassInput) => AttendanceRecord;
  updateExtraClass: (recordId: string, updates: Partial<Omit<NewExtraClassInput, 'date'>>) => void;
  deleteExtraClass: (recordId: string) => void;
  setExtraClassStatus: (recordId: string, status: AttendanceStatus) => void;

  // Notifications
  updateNotificationSettings: (updates: Partial<NotificationSettings>) => void;
  requestNotifications: () => Promise<BrowserNotificationPermission>;
  triggerTestNotification: () => Promise<void>;

  // Data / Backup
  importPayload: (payload: ExportPayload, mode: 'replace' | 'merge-profile') => void;
  seedSampleAttendanceForActive: () => void;
  clearActiveAttendance: () => void;
  factoryReset: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getNotificationPermission());
  const [activeAlert, setActiveAlert] = useState<InAppAlert | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  // Persist to localStorage
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Listen to OS dark mode changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    data.theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : data.theme;

  // Apply .dark class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  // Refresh clock tick every 15s for smart pre-class alerts & live badges
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const activeProfile = useMemo<Profile>(() => {
    return (
      data.profiles.find((p) => p.id === data.activeProfileId) ??
      data.profiles[0]
    );
  }, [data.profiles, data.activeProfileId]);

  const activeSlots = useMemo<TimetableSlot[]>(() => {
    return data.slots
      .filter((s) => s.profileId === activeProfile.id)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [data.slots, activeProfile.id]);

  const activeRecords = useMemo<AttendanceRecord[]>(() => {
    return data.records.filter((r) => r.profileId === activeProfile.id);
  }, [data.records, activeProfile.id]);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAlert = useCallback(() => {
    setActiveAlert(null);
  }, []);

  // Live next / ongoing class calculator
  const nextClassInfo = useMemo<NextClassInfo | null>(() => {
    const now = new Date(nowTick);
    const todayKey = getTodayKey();
    const todayDay = getDayOfWeekFromDate(todayKey);
    if (!todayDay) return null;
    const nowMin = getCurrentMinutesOfDay(now);
    const todaySlots = activeSlots.filter((s) => s.day === todayDay);

    for (const slot of todaySlots) {
      const start = timeToMinutes(slot.startTime);
      const end = timeToMinutes(slot.endTime);
      if (nowMin >= start && nowMin < end) {
        return { slot, minutesUntilStart: 0, state: 'ongoing' };
      }
      if (start > nowMin) {
        return { slot, minutesUntilStart: start - nowMin, state: 'upcoming' };
      }
    }
    return null;
  }, [activeSlots, nowTick]);

  // Pre-class smart notification scheduler
  const checkingAlertsRef = useRef(false);
  useEffect(() => {
    if (!data.hasCompletedOnboarding || !data.notifications.enabled) return;
    if (checkingAlertsRef.current) return;

    const now = new Date(nowTick);
    const todayKey = getTodayKey();
    const todayDay = getDayOfWeekFromDate(todayKey);
    if (!todayDay) return;

    const lead = data.notifications.leadMinutes;
    const nowMin = getCurrentMinutesOfDay(now);
    const todaySlots = activeSlots.filter((s) => s.day === todayDay);

    for (const slot of todaySlots) {
      const startMin = timeToMinutes(slot.startTime);
      const diff = startMin - nowMin;
      if (diff > 0 && diff <= lead) {
        const dedupeKey = `${todayKey}__${slot.id}__${lead}`;
        if (!data.sentNotifications[dedupeKey]) {
          checkingAlertsRef.current = true;
          const minutesLeft = Math.max(1, Math.ceil(diff));
          const locationText = slot.room ? ` in ${slot.room}` : '';
          const title = `${slot.subjectName} (${slot.type}) starts in ${minutesLeft} min`;
          const body = `${slot.subjectName} ${slot.type} starts in ${minutesLeft} minute${
            minutesLeft === 1 ? '' : 's'
          }${locationText}.`;

          setData((prev) => ({
            ...prev,
            sentNotifications: {
              ...prev.sentNotifications,
              [dedupeKey]: new Date().toISOString(),
            },
          }));

          setActiveAlert({
            id: dedupeKey,
            slotId: slot.id,
            subjectName: slot.subjectName,
            type: slot.type,
            startTime: slot.startTime,
            endTime: slot.endTime,
            room: slot.room,
            faculty: slot.faculty,
            minutesLeft,
            date: todayKey,
          });

          void showBrowserNotification(title, body, dedupeKey);
          checkingAlertsRef.current = false;
          break;
        }
      }
    }
  }, [
    activeSlots,
    data.hasCompletedOnboarding,
    data.notifications.enabled,
    data.notifications.leadMinutes,
    data.sentNotifications,
    nowTick,
  ]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setData((prev) => ({ ...prev, theme: mode }));
  }, []);

  const toggleThemeQuick = useCallback(() => {
    setData((prev) => {
      const currentDark =
        prev.theme === 'system' ? systemPrefersDark : prev.theme === 'dark';
      return { ...prev, theme: currentDark ? 'light' : 'dark' };
    });
  }, [systemPrefersDark]);

  // Onboarding
  const completeOnboarding = useCallback(
    (opts: {
      profile: Omit<Profile, 'id' | 'createdAt'>;
      slots: Omit<TimetableSlot, 'id' | 'profileId'>[];
      notifications: Partial<NotificationSettings>;
      loadSampleData: boolean;
    }) => {
      setData((prev) => {
        const profileId = prev.profiles[0]?.id ?? createId('prof');
        const updatedProfile: Profile = {
          id: profileId,
          createdAt: new Date().toISOString(),
          ...opts.profile,
        };
        const createdSlots: TimetableSlot[] = opts.slots.map((s) => ({
          ...s,
          id: createId('slot'),
          profileId,
        }));
        const seededRecords = opts.loadSampleData
          ? generateSampleAttendance(profileId, createdSlots)
          : [];

        return {
          ...prev,
          hasCompletedOnboarding: true,
          activeProfileId: profileId,
          profiles: [updatedProfile, ...prev.profiles.slice(1)],
          slots: [
            ...prev.slots.filter((s) => s.profileId !== profileId),
            ...createdSlots,
          ],
          records: [
            ...prev.records.filter((r) => r.profileId !== profileId),
            ...seededRecords,
          ],
          notifications: {
            ...prev.notifications,
            ...opts.notifications,
          },
        };
      });
      showToast('Setup complete! Welcome to Attendly.', 'success');
    },
    [showToast]
  );

  const reopenOnboarding = useCallback(() => {
    setData((prev) => ({ ...prev, hasCompletedOnboarding: false }));
  }, []);

  // Profiles
  const switchProfile = useCallback(
    (profileId: string) => {
      setData((prev) => {
        if (!prev.profiles.some((p) => p.id === profileId)) return prev;
        return { ...prev, activeProfileId: profileId };
      });
      showToast('Switched department profile.', 'info');
    },
    [showToast]
  );

  const createProfile = useCallback(
    (profileInput: Omit<Profile, 'id' | 'createdAt'>, templateId?: string): Profile => {
      const newProfile: Profile = {
        ...profileInput,
        id: createId('prof'),
        createdAt: new Date().toISOString(),
      };
      const newSlots = templateId
        ? instantiateTemplateSlots(templateId, newProfile.id)
        : [];
      setData((prev) => ({
        ...prev,
        activeProfileId: newProfile.id,
        profiles: [...prev.profiles, newProfile],
        slots: [...prev.slots, ...newSlots],
      }));
      showToast(`Created profile: ${newProfile.department} (${newProfile.division})`, 'success');
      return newProfile;
    },
    [showToast]
  );

  const updateProfile = useCallback(
    (profileId: string, updates: Partial<Omit<Profile, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === profileId ? { ...p, ...updates } : p
        ),
      }));
      showToast('Profile updated.', 'success');
    },
    [showToast]
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      setData((prev) => {
        if (prev.profiles.length <= 1) return prev;
        const remaining = prev.profiles.filter((p) => p.id !== profileId);
        return {
          ...prev,
          profiles: remaining,
          activeProfileId:
            prev.activeProfileId === profileId ? remaining[0].id : prev.activeProfileId,
          slots: prev.slots.filter((s) => s.profileId !== profileId),
          records: prev.records.filter((r) => r.profileId !== profileId),
        };
      });
      showToast('Profile deleted.', 'info');
    },
    [showToast]
  );

  // Timetable CRUD
  const addSlot = useCallback(
    (slotInput: Omit<TimetableSlot, 'id' | 'profileId'>): TimetableSlot => {
      const newSlot: TimetableSlot = {
        ...slotInput,
        id: createId('slot'),
        profileId: activeProfile.id,
      };
      setData((prev) => ({
        ...prev,
        slots: [...prev.slots, newSlot],
      }));
      showToast(`Added ${newSlot.subjectName} (${newSlot.type})`, 'success');
      return newSlot;
    },
    [activeProfile.id, showToast]
  );

  const updateSlot = useCallback(
    (slotId: string, updates: Partial<Omit<TimetableSlot, 'id' | 'profileId'>>) => {
      setData((prev) => ({
        ...prev,
        slots: prev.slots.map((s) => (s.id === slotId ? { ...s, ...updates } : s)),
      }));
      showToast('Timetable slot updated.', 'success');
    },
    [showToast]
  );

  const deleteSlot = useCallback(
    (slotId: string) => {
      setData((prev) => ({
        ...prev,
        slots: prev.slots.filter((s) => s.id !== slotId),
      }));
      showToast('Timetable slot removed.', 'info');
    },
    [showToast]
  );

  const duplicateSlot = useCallback(
    (slotId: string, targetDays?: DayOfWeek[]) => {
      setData((prev) => {
        const source = prev.slots.find((s) => s.id === slotId);
        if (!source) return prev;
        const days = targetDays && targetDays.length > 0 ? targetDays : [source.day];
        const copies: TimetableSlot[] = days.map((day) => ({
          ...source,
          id: createId('slot'),
          day,
        }));
        return {
          ...prev,
          slots: [...prev.slots, ...copies],
        };
      });
      showToast(
        targetDays && targetDays.length > 1
          ? `Duplicated slot to ${targetDays.length} days.`
          : 'Slot duplicated.',
        'success'
      );
    },
    [showToast]
  );

  const applyTemplateToActive = useCallback(
    (templateId: string) => {
      const freshSlots = instantiateTemplateSlots(templateId, activeProfile.id);
      setData((prev) => ({
        ...prev,
        slots: [
          ...prev.slots.filter((s) => s.profileId !== activeProfile.id),
          ...freshSlots,
        ],
      }));
      showToast(
        freshSlots.length === 0
          ? 'Timetable cleared.'
          : `Loaded template (${freshSlots.length} slots).`,
        'success'
      );
    },
    [activeProfile.id, showToast]
  );

  const clearDaySlots = useCallback(
    (day: DayOfWeek) => {
      setData((prev) => ({
        ...prev,
        slots: prev.slots.filter(
          (s) => !(s.profileId === activeProfile.id && s.day === day)
        ),
      }));
      showToast(`Cleared all slots for ${day}.`, 'info');
    },
    [activeProfile.id, showToast]
  );

  // Attendance marking
  const markAttendance = useCallback(
    ({
      date,
      slot,
      status,
    }: {
      date: string;
      slot: TimetableSlot;
      status: AttendanceStatus | null;
    }) => {
      const id = `${activeProfile.id}__${date}__${slot.id}`;
      setData((prev) => {
        const filtered = prev.records.filter((r) => r.id !== id);
        if (status === null) {
          return { ...prev, records: filtered };
        }
        const record: AttendanceRecord = {
          id,
          profileId: activeProfile.id,
          date,
          slotId: slot.id,
          subjectName: slot.subjectName,
          type: slot.type,
          status,
          startTime: slot.startTime,
          endTime: slot.endTime,
          faculty: slot.faculty,
          room: slot.room,
          isExtra: false,
          markedAt: new Date().toISOString(),
        };
        return { ...prev, records: [...filtered, record] };
      });
    },
    [activeProfile.id]
  );

  const markDayBulk = useCallback(
    (date: string, slots: TimetableSlot[], status: AttendanceStatus) => {
      if (slots.length === 0) return;
      setData((prev) => {
        const targetIds = new Set(slots.map((s) => `${activeProfile.id}__${date}__${s.id}`));
        const kept = prev.records.filter((r) => !targetIds.has(r.id));
        const added: AttendanceRecord[] = slots.map((slot) => ({
          id: `${activeProfile.id}__${date}__${slot.id}`,
          profileId: activeProfile.id,
          date,
          slotId: slot.id,
          subjectName: slot.subjectName,
          type: slot.type,
          status,
          startTime: slot.startTime,
          endTime: slot.endTime,
          faculty: slot.faculty,
          room: slot.room,
          isExtra: false,
          markedAt: new Date().toISOString(),
        }));
        return { ...prev, records: [...kept, ...added] };
      });
      const label =
        status === 'present' ? 'Present' : status === 'absent' ? 'Absent' : 'Cancelled / Holiday';
      showToast(`Marked all ${slots.length} classes as ${label}.`, 'success');
    },
    [activeProfile.id, showToast]
  );

  const addExtraClass = useCallback(
    (input: NewExtraClassInput): AttendanceRecord => {
      const extraSlotId = createId('extra');
      const record: AttendanceRecord = {
        id: `${activeProfile.id}__${input.date}__${extraSlotId}`,
        profileId: activeProfile.id,
        date: input.date,
        slotId: extraSlotId,
        subjectName: input.subjectName.trim(),
        type: input.type,
        status: input.status,
        startTime: input.startTime,
        endTime: input.endTime,
        faculty: input.faculty?.trim() || undefined,
        room: input.room?.trim() || undefined,
        isExtra: true,
        note: input.note?.trim() || undefined,
        markedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        records: [...prev.records, record],
      }));
      showToast(`Logged extra ${record.subjectName} ${record.type}.`, 'success');
      return record;
    },
    [activeProfile.id, showToast]
  );

  const updateExtraClass = useCallback(
    (recordId: string, updates: Partial<Omit<NewExtraClassInput, 'date'>>) => {
      setData((prev) => ({
        ...prev,
        records: prev.records.map((r) =>
          r.id === recordId
            ? {
                ...r,
                ...updates,
                subjectName: updates.subjectName ? updates.subjectName.trim() : r.subjectName,
                markedAt: new Date().toISOString(),
              }
            : r
        ),
      }));
      showToast('Extra class updated.', 'success');
    },
    [showToast]
  );

  const deleteExtraClass = useCallback(
    (recordId: string) => {
      setData((prev) => ({
        ...prev,
        records: prev.records.filter((r) => r.id !== recordId),
      }));
      showToast('Extra class removed.', 'info');
    },
    [showToast]
  );

  const setExtraClassStatus = useCallback((recordId: string, status: AttendanceStatus) => {
    setData((prev) => ({
      ...prev,
      records: prev.records.map((r) =>
        r.id === recordId ? { ...r, status, markedAt: new Date().toISOString() } : r
      ),
    }));
  }, []);

  // Notifications
  const updateNotificationSettings = useCallback((updates: Partial<NotificationSettings>) => {
    setData((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        ...updates,
      },
    }));
  }, []);

  const requestNotifications = useCallback(async () => {
    const perm = await requestNotificationPermission();
    setNotificationPermission(perm);
    if (perm === 'granted') {
      showToast('Browser notifications enabled!', 'success');
    } else if (perm === 'denied') {
      showToast('Browser alerts blocked. Using in-app banner fallback.', 'warning');
    } else {
      showToast('Notifications unavailable. In-app banners are active.', 'info');
    }
    return perm;
  }, [showToast]);

  const triggerTestNotification = useCallback(async () => {
    const lead = data.notifications.leadMinutes;
    const sampleSlot = nextClassInfo?.slot ?? activeSlots[0];
    const subjectName = sampleSlot?.subjectName ?? 'DBMS';
    const type: ClassType = sampleSlot?.type ?? 'Theory';
    const room = sampleSlot?.room ?? 'Room 204';
    const body = `${subjectName} ${type} starts in ${lead} minutes in ${room}.`;

    setActiveAlert({
      id: createId('test_alert'),
      slotId: sampleSlot?.id ?? 'demo',
      subjectName,
      type,
      startTime: sampleSlot?.startTime ?? '10:00',
      endTime: sampleSlot?.endTime ?? '11:00',
      room,
      faculty: sampleSlot?.faculty,
      minutesLeft: lead,
      date: getTodayKey(),
      isTest: true,
    });

    const pushed = await showBrowserNotification(
      `${subjectName} (${type}) starts in ${lead} min`,
      body,
      `attendly-test-${Date.now()}`
    );

    showToast(
      pushed
        ? 'Sent browser push & in-app test alert!'
        : 'Showing in-app alert banner fallback.',
      'success'
    );
  }, [activeSlots, data.notifications.leadMinutes, nextClassInfo?.slot, showToast]);

  // Import / Export / Utilities
  const importPayload = useCallback(
    (payload: ExportPayload, mode: 'replace' | 'merge-profile') => {
      if (payload.schema === 'attendly-backup' && payload.data) {
        const imported = payload.data;
        if (mode === 'replace') {
          setData({
            ...createInitialData(),
            ...imported,
            hasCompletedOnboarding: true,
          });
          showToast('Full backup restored successfully.', 'success');
          return;
        }
        // Merge imported profiles into existing
        setData((prev) => {
          const newProfileIds = new Map<string, string>();
          const newSlotIds = new Map<string, string>();
          const addedProfiles: Profile[] = imported.profiles.map((p) => {
            const freshId = createId('prof');
            newProfileIds.set(p.id, freshId);
            return { ...p, id: freshId };
          });
          const addedSlots: TimetableSlot[] = (imported.slots || []).map((s) => {
            const freshSlotId = createId('slot');
            newSlotIds.set(s.id, freshSlotId);
            return {
              ...s,
              id: freshSlotId,
              profileId: newProfileIds.get(s.profileId) ?? addedProfiles[0].id,
            };
          });
          const addedRecords: AttendanceRecord[] = (imported.records || []).map((r) => {
            const mappedPid = newProfileIds.get(r.profileId) ?? addedProfiles[0].id;
            const mappedSlotId = r.isExtra
              ? createId('extra')
              : (newSlotIds.get(r.slotId) ?? r.slotId);
            return {
              ...r,
              profileId: mappedPid,
              slotId: mappedSlotId,
              id: `${mappedPid}__${r.date}__${mappedSlotId}`,
            };
          });
          return {
            ...prev,
            hasCompletedOnboarding: true,
            activeProfileId: addedProfiles[0]?.id ?? prev.activeProfileId,
            profiles: [...prev.profiles, ...addedProfiles],
            slots: [...prev.slots, ...addedSlots],
            records: [...prev.records, ...addedRecords],
          };
        });
        showToast('Imported backup as new profile(s).', 'success');
      } else if (payload.schema === 'attendly-timetable' && payload.timetable) {
        const { profile, slots } = payload.timetable;
        if (mode === 'replace') {
          const newSlots: TimetableSlot[] = slots.map((s) => ({
            ...s,
            id: createId('slot'),
            profileId: activeProfile.id,
          }));
          setData((prev) => ({
            ...prev,
            slots: [
              ...prev.slots.filter((s) => s.profileId !== activeProfile.id),
              ...newSlots,
            ],
          }));
          showToast(`Replaced current timetable with ${newSlots.length} slots.`, 'success');
        } else {
          const newProfile: Profile = {
            id: createId('prof'),
            department: profile.department || 'Shared Department',
            year: profile.year || 'TE (3rd Year)',
            division: profile.division || 'A',
            batch: profile.batch || 'B1',
            semester: profile.semester,
            createdAt: new Date().toISOString(),
          };
          const newSlots: TimetableSlot[] = slots.map((s) => ({
            ...s,
            id: createId('slot'),
            profileId: newProfile.id,
          }));
          setData((prev) => ({
            ...prev,
            activeProfileId: newProfile.id,
            profiles: [...prev.profiles, newProfile],
            slots: [...prev.slots, ...newSlots],
          }));
          showToast(
            `Imported shared timetable: ${newProfile.department} (${newSlots.length} slots).`,
            'success'
          );
        }
      }
    },
    [activeProfile.id, showToast]
  );

  const seedSampleAttendanceForActive = useCallback(() => {
    const generated = generateSampleAttendance(activeProfile.id, activeSlots);
    if (generated.length === 0) {
      showToast('Add timetable slots first before generating sample logs.', 'warning');
      return;
    }
    setData((prev) => ({
      ...prev,
      records: [
        ...prev.records.filter((r) => r.profileId !== activeProfile.id),
        ...generated,
      ],
    }));
    showToast(`Loaded ${generated.length} sample attendance records.`, 'success');
  }, [activeProfile.id, activeSlots, showToast]);

  const clearActiveAttendance = useCallback(() => {
    setData((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.profileId !== activeProfile.id),
    }));
    showToast('Cleared attendance logs for this profile.', 'info');
  }, [activeProfile.id, showToast]);

  const factoryReset = useCallback(() => {
    setActiveAlert(null);
    setData(createInitialData());
    showToast('All data reset.', 'info');
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      activeProfile,
      activeSlots,
      activeRecords,
      activeAlert,
      dismissAlert,
      notificationPermission,
      nextClassInfo,
      toasts,
      dismissToast,
      showToast,
      resolvedTheme,
      setTheme,
      toggleThemeQuick,
      completeOnboarding,
      reopenOnboarding,
      switchProfile,
      createProfile,
      updateProfile,
      deleteProfile,
      addSlot,
      updateSlot,
      deleteSlot,
      duplicateSlot,
      applyTemplateToActive,
      clearDaySlots,
      markAttendance,
      markDayBulk,
      addExtraClass,
      updateExtraClass,
      deleteExtraClass,
      setExtraClassStatus,
      updateNotificationSettings,
      requestNotifications,
      triggerTestNotification,
      importPayload,
      seedSampleAttendanceForActive,
      clearActiveAttendance,
      factoryReset,
    }),
    [
      data,
      activeProfile,
      activeSlots,
      activeRecords,
      activeAlert,
      dismissAlert,
      notificationPermission,
      nextClassInfo,
      toasts,
      dismissToast,
      showToast,
      resolvedTheme,
      setTheme,
      toggleThemeQuick,
      completeOnboarding,
      reopenOnboarding,
      switchProfile,
      createProfile,
      updateProfile,
      deleteProfile,
      addSlot,
      updateSlot,
      deleteSlot,
      duplicateSlot,
      applyTemplateToActive,
      clearDaySlots,
      markAttendance,
      markDayBulk,
      addExtraClass,
      updateExtraClass,
      deleteExtraClass,
      setExtraClassStatus,
      updateNotificationSettings,
      requestNotifications,
      triggerTestNotification,
      importPayload,
      seedSampleAttendanceForActive,
      clearActiveAttendance,
      factoryReset,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
