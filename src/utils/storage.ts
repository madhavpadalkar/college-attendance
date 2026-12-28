import type { AppData, ExportPayload, Profile, TimetableSlot } from '../types/attendance';
import { createId } from '../data/templates';

export const STORAGE_KEY = 'attendly_app_data_v1';

export function createInitialData(): AppData {
  const defaultProfileId = createId('prof');
  return {
    version: 1,
    hasCompletedOnboarding: false,
    activeProfileId: defaultProfileId,
    profiles: [
      {
        id: defaultProfileId,
        studentName: '',
        department: 'Computer Engineering',
        year: 'TE (3rd Year)',
        division: 'A',
        batch: 'B1',
        semester: 'Sem 5',
        createdAt: new Date().toISOString(),
      },
    ],
    slots: [],
    records: [],
    notifications: {
      enabled: true,
      leadMinutes: 5,
      soundEnabled: false,
    },
    theme: 'system',
    sentNotifications: {},
  };
}

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') return createInitialData();

    const fallback = createInitialData();
    const profiles = Array.isArray(parsed.profiles) && parsed.profiles.length > 0
      ? parsed.profiles
      : fallback.profiles;

    const activeProfileId = profiles.some((p) => p.id === parsed.activeProfileId)
      ? (parsed.activeProfileId as string)
      : profiles[0].id;

    return {
      version: 1,
      hasCompletedOnboarding: Boolean(parsed.hasCompletedOnboarding),
      activeProfileId,
      profiles,
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      records: Array.isArray(parsed.records) ? parsed.records : [],
      notifications: {
        enabled: parsed.notifications?.enabled ?? true,
        leadMinutes:
          typeof parsed.notifications?.leadMinutes === 'number'
            ? Math.min(60, Math.max(1, parsed.notifications.leadMinutes))
            : 5,
        soundEnabled: parsed.notifications?.soundEnabled ?? false,
      },
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : 'system',
      sentNotifications:
        parsed.sentNotifications && typeof parsed.sentNotifications === 'object'
          ? parsed.sentNotifications
          : {},
    };
  } catch {
    return createInitialData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to persist attendance data to localStorage:', err);
  }
}

export function downloadJson(filename: string, payload: ExportPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildFullBackupPayload(data: AppData): ExportPayload {
  return {
    schema: 'attendly-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function buildTimetableExportPayload(
  profile: Profile,
  slots: TimetableSlot[]
): ExportPayload {
  return {
    schema: 'attendly-timetable',
    version: 1,
    exportedAt: new Date().toISOString(),
    timetable: {
      profile: {
        department: profile.department,
        year: profile.year,
        division: profile.division,
        batch: profile.batch,
        semester: profile.semester,
      },
      slots: slots.map(({ id: _id, profileId: _pid, ...rest }) => rest),
    },
  };
}

export function parseImportedJson(rawText: string): ExportPayload {
  const parsed = JSON.parse(rawText) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }
  const obj = parsed as Partial<ExportPayload>;
  if (obj.schema === 'attendly-backup' && obj.data && Array.isArray(obj.data.profiles)) {
    return obj as ExportPayload;
  }
  if (obj.schema === 'attendly-timetable' && obj.timetable && Array.isArray(obj.timetable.slots)) {
    return obj as ExportPayload;
  }
  throw new Error('Unrecognized backup format. Export a JSON file from Attendly and try again.');
}
