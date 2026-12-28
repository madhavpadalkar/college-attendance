export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DAY_FULL_LABELS: Record<DayOfWeek, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

export type ClassType = 'Theory' | 'Practical';

export type AttendanceStatus = 'present' | 'absent' | 'cancelled';

export type ThemeMode = 'light' | 'dark' | 'system';

export type NavTab = 'today' | 'timetable' | 'analytics' | 'settings';

export type AnalyticsRange = 'daily' | 'weekly' | 'monthly' | 'overall';

export interface Profile {
  id: string;
  studentName?: string;
  department: string;
  year: string;
  division: string;
  batch: string;
  semester?: string;
  createdAt: string;
}

export interface TimetableSlot {
  id: string;
  profileId: string;
  day: DayOfWeek;
  subjectName: string;
  subjectCode?: string;
  type: ClassType;
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  faculty?: string;
  room?: string;
  batch?: string; // e.g., "All" or "B1"
}

export interface AttendanceRecord {
  id: string; // `${profileId}__${date}__${slotId}`
  profileId: string;
  date: string; // YYYY-MM-DD
  slotId: string;
  subjectName: string;
  type: ClassType;
  status: AttendanceStatus;
  startTime: string;
  endTime: string;
  faculty?: string;
  room?: string;
  isExtra?: boolean;
  note?: string;
  markedAt: string;
}

export interface NotificationSettings {
  enabled: boolean;
  leadMinutes: number; // default 5
  soundEnabled: boolean;
}

export interface AppData {
  version: number;
  hasCompletedOnboarding: boolean;
  activeProfileId: string;
  profiles: Profile[];
  slots: TimetableSlot[];
  records: AttendanceRecord[];
  notifications: NotificationSettings;
  theme: ThemeMode;
  sentNotifications: Record<string, string>; // key: `${date}__${slotId}__${leadMinutes}`, value: ISO timestamp
}

export interface TimetableTemplate {
  id: string;
  name: string;
  department: string;
  year: string;
  division: string;
  batch: string;
  description: string;
  slots: Omit<TimetableSlot, 'id' | 'profileId'>[];
}

export interface InAppAlert {
  id: string;
  slotId: string;
  subjectName: string;
  type: ClassType;
  startTime: string;
  endTime: string;
  room?: string;
  faculty?: string;
  minutesLeft: number;
  date: string;
  isTest?: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
}

export interface ExportPayload {
  schema: 'attendly-backup' | 'attendly-timetable';
  version: number;
  exportedAt: string;
  data?: AppData;
  timetable?: {
    profile: Omit<Profile, 'id' | 'createdAt' | 'studentName'>;
    slots: Omit<TimetableSlot, 'id' | 'profileId'>[];
  };
}

export interface AttendanceBucket {
  present: number;
  absent: number;
  cancelled: number;
  total: number; // present + absent (cancelled excluded)
  percentage: number | null; // null when total === 0
  status: 'safe' | 'warning' | 'danger' | 'none';
  neededFor75: number; // classes to attend consecutively if < 75%
  canMiss75: number; // classes safe to miss if >= 75%
}

export interface SubjectAnalytics {
  subjectName: string;
  theory: AttendanceBucket;
  practical: AttendanceBucket;
  combined: AttendanceBucket;
}
