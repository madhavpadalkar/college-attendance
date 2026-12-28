import type {
  AttendanceRecord,
  AttendanceStatus,
  TimetableSlot,
  TimetableTemplate,
} from '../types/attendance';
import { addDays, getDayOfWeekFromDate, getTodayKey } from '../utils/date';

export const DEPARTMENT_OPTIONS = [
  'Computer Engineering',
  'Information Technology',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electronics & Telecom',
  'Electrical Engineering',
  'AI & Data Science',
];

export const YEAR_OPTIONS = ['FE (1st Year)', 'SE (2nd Year)', 'TE (3rd Year)', 'BE (4th Year)'];
export const DIVISION_OPTIONS = ['A', 'B', 'C', 'D'];
export const BATCH_OPTIONS = ['B1', 'B2', 'B3', 'B4'];

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const TIMETABLE_TEMPLATES: TimetableTemplate[] = [
  {
    id: 'comp-te-a',
    name: 'Computer Engineering (TE - Div A)',
    department: 'Computer Engineering',
    year: 'TE (3rd Year)',
    division: 'A',
    batch: 'B1',
    description: 'DBMS, OS, Computer Networks, TOC & Software Engg with dedicated lab sessions.',
    slots: [
      // Monday
      { day: 'Mon', subjectName: 'DBMS', subjectCode: 'CS301', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Prof. Kulkarni', room: 'Room 204' },
      { day: 'Mon', subjectName: 'Operating Systems', subjectCode: 'CS302', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Dr. Deshmukh', room: 'Room 204' },
      { day: 'Mon', subjectName: 'Computer Networks', subjectCode: 'CS303', type: 'Theory', startTime: '11:15', endTime: '12:15', faculty: 'Prof. Sharma', room: 'Room 205' },
      { day: 'Mon', subjectName: 'DBMS', subjectCode: 'CS301L', type: 'Practical', startTime: '13:30', endTime: '15:30', faculty: 'Prof. Kulkarni', room: 'Lab 3', batch: 'B1' },
      // Tuesday
      { day: 'Tue', subjectName: 'Theory of Computation', subjectCode: 'CS304', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Joshi', room: 'Room 204' },
      { day: 'Tue', subjectName: 'Software Engineering', subjectCode: 'CS305', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Nair', room: 'Room 204' },
      { day: 'Tue', subjectName: 'Operating Systems', subjectCode: 'CS302L', type: 'Practical', startTime: '11:15', endTime: '13:15', faculty: 'Dr. Deshmukh', room: 'Lab 1', batch: 'B1' },
      { day: 'Tue', subjectName: 'DBMS', subjectCode: 'CS301', type: 'Theory', startTime: '14:15', endTime: '15:15', faculty: 'Prof. Kulkarni', room: 'Room 204' },
      // Wednesday
      { day: 'Wed', subjectName: 'Computer Networks', subjectCode: 'CS303', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Prof. Sharma', room: 'Room 205' },
      { day: 'Wed', subjectName: 'Theory of Computation', subjectCode: 'CS304', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Dr. Joshi', room: 'Room 204' },
      { day: 'Wed', subjectName: 'DBMS', subjectCode: 'CS301', type: 'Theory', startTime: '11:15', endTime: '12:15', faculty: 'Prof. Kulkarni', room: 'Room 204' },
      { day: 'Wed', subjectName: 'Computer Networks', subjectCode: 'CS303L', type: 'Practical', startTime: '13:30', endTime: '15:30', faculty: 'Prof. Sharma', room: 'Net Lab 2', batch: 'B1' },
      // Thursday
      { day: 'Thu', subjectName: 'Operating Systems', subjectCode: 'CS302', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Deshmukh', room: 'Room 204' },
      { day: 'Thu', subjectName: 'Software Engineering', subjectCode: 'CS305', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Nair', room: 'Room 204' },
      { day: 'Thu', subjectName: 'Computer Networks', subjectCode: 'CS303', type: 'Theory', startTime: '11:15', endTime: '12:15', faculty: 'Prof. Sharma', room: 'Room 205' },
      { day: 'Thu', subjectName: 'Web Technology', subjectCode: 'CS306L', type: 'Practical', startTime: '13:30', endTime: '15:30', faculty: 'Prof. Patil', room: 'Lab 4', batch: 'B1' },
      // Friday
      { day: 'Fri', subjectName: 'Theory of Computation', subjectCode: 'CS304', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Joshi', room: 'Room 204' },
      { day: 'Fri', subjectName: 'DBMS', subjectCode: 'CS301', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Kulkarni', room: 'Room 204' },
      { day: 'Fri', subjectName: 'Operating Systems', subjectCode: 'CS302', type: 'Theory', startTime: '11:15', endTime: '12:15', faculty: 'Dr. Deshmukh', room: 'Room 204' },
      { day: 'Fri', subjectName: 'Software Engineering', subjectCode: 'CS305L', type: 'Practical', startTime: '13:30', endTime: '15:30', faculty: 'Prof. Nair', room: 'Project Lab', batch: 'B1' },
      // Saturday
      { day: 'Sat', subjectName: 'Software Engineering', subjectCode: 'CS305', type: 'Theory', startTime: '09:30', endTime: '10:30', faculty: 'Prof. Nair', room: 'Room 204' },
      { day: 'Sat', subjectName: 'Theory of Computation', subjectCode: 'CS304', type: 'Theory', startTime: '10:30', endTime: '11:30', faculty: 'Dr. Joshi', room: 'Room 204' },
    ],
  },
  {
    id: 'mech-te-b',
    name: 'Mechanical Engineering (TE - Div B)',
    department: 'Mechanical Engineering',
    year: 'TE (3rd Year)',
    division: 'B',
    batch: 'B2',
    description: 'Thermodynamics, Fluid Mechanics, CAD/CAM, Heat Transfer & Machine Design labs.',
    slots: [
      { day: 'Mon', subjectName: 'Heat Transfer', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Pawar', room: 'M-102' },
      { day: 'Mon', subjectName: 'Fluid Mechanics', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Shinde', room: 'M-102' },
      { day: 'Mon', subjectName: 'CAD/CAM', type: 'Practical', startTime: '11:30', endTime: '13:30', faculty: 'Prof. More', room: 'CAD Lab', batch: 'B2' },
      { day: 'Tue', subjectName: 'Machine Design', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Bhosale', room: 'M-103' },
      { day: 'Tue', subjectName: 'Thermodynamics', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Gokhale', room: 'M-102' },
      { day: 'Tue', subjectName: 'Fluid Mechanics', type: 'Practical', startTime: '13:30', endTime: '15:30', faculty: 'Prof. Shinde', room: 'Hydraulics Lab', batch: 'B2' },
      { day: 'Wed', subjectName: 'Heat Transfer', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Pawar', room: 'M-102' },
      { day: 'Wed', subjectName: 'CAD/CAM', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. More', room: 'M-102' },
      { day: 'Wed', subjectName: 'Heat Transfer', type: 'Practical', startTime: '11:30', endTime: '13:30', faculty: 'Dr. Pawar', room: 'Thermal Lab', batch: 'B2' },
      { day: 'Thu', subjectName: 'Thermodynamics', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Prof. Gokhale', room: 'M-102' },
      { day: 'Thu', subjectName: 'Machine Design', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Dr. Bhosale', room: 'M-103' },
      { day: 'Fri', subjectName: 'Fluid Mechanics', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Prof. Shinde', room: 'M-102' },
      { day: 'Fri', subjectName: 'Machine Design', type: 'Practical', startTime: '11:15', endTime: '13:15', faculty: 'Dr. Bhosale', room: 'Drawing Hall', batch: 'B2' },
      { day: 'Sat', subjectName: 'CAD/CAM', type: 'Theory', startTime: '09:30', endTime: '10:30', faculty: 'Prof. More', room: 'M-102' },
    ],
  },
  {
    id: 'civil-se-a',
    name: 'Civil Engineering (SE - Div A)',
    department: 'Civil Engineering',
    year: 'SE (2nd Year)',
    division: 'A',
    batch: 'B1',
    description: 'Structural Analysis, Surveying, Geotechnical, Concrete Tech & field labs.',
    slots: [
      { day: 'Mon', subjectName: 'Structural Analysis', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Jadhav', room: 'C-201' },
      { day: 'Mon', subjectName: 'Surveying', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Kadam', room: 'C-201' },
      { day: 'Mon', subjectName: 'Surveying', type: 'Practical', startTime: '11:30', endTime: '13:30', faculty: 'Prof. Kadam', room: 'Field Ground', batch: 'B1' },
      { day: 'Tue', subjectName: 'Geotechnical Engg', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Prof. Rao', room: 'C-202' },
      { day: 'Tue', subjectName: 'Concrete Technology', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Dr. Iyer', room: 'C-201' },
      { day: 'Tue', subjectName: 'Concrete Technology', type: 'Practical', startTime: '13:30', endTime: '15:30', faculty: 'Dr. Iyer', room: 'Material Lab', batch: 'B1' },
      { day: 'Wed', subjectName: 'Structural Analysis', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Jadhav', room: 'C-201' },
      { day: 'Wed', subjectName: 'Geotechnical Engg', type: 'Practical', startTime: '11:15', endTime: '13:15', faculty: 'Prof. Rao', room: 'Soil Lab', batch: 'B1' },
      { day: 'Thu', subjectName: 'Concrete Technology', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Dr. Iyer', room: 'C-201' },
      { day: 'Thu', subjectName: 'Surveying', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Prof. Kadam', room: 'C-201' },
      { day: 'Fri', subjectName: 'Geotechnical Engg', type: 'Theory', startTime: '09:00', endTime: '10:00', faculty: 'Prof. Rao', room: 'C-202' },
      { day: 'Fri', subjectName: 'Structural Analysis', type: 'Theory', startTime: '10:00', endTime: '11:00', faculty: 'Dr. Jadhav', room: 'C-201' },
    ],
  },
  {
    id: 'blank',
    name: 'Blank Timetable',
    department: 'Computer Engineering',
    year: 'SE (2nd Year)',
    division: 'A',
    batch: 'B1',
    description: 'Start from an empty weekly schedule and add your own subjects & slots.',
    slots: [],
  },
];

export function instantiateTemplateSlots(
  templateId: string,
  profileId: string
): TimetableSlot[] {
  const template = TIMETABLE_TEMPLATES.find((t) => t.id === templateId);
  if (!template) return [];
  return template.slots.map((s) => ({
    ...s,
    id: createId('slot'),
    profileId,
  }));
}

/**
 * Generates deterministic 4-week attendance history for a profile's slots
 * so students can preview Daily/Weekly/Monthly analytics and 75% predictions.
 */
export function generateSampleAttendance(
  profileId: string,
  slots: TimetableSlot[]
): AttendanceRecord[] {
  if (slots.length === 0) return [];
  const todayKey = getTodayKey();
  const records: AttendanceRecord[] = [];

  // Assign varied attendance rates by subject index so UI shows Green, Yellow, and Red states
  const uniqueSubjects = Array.from(new Set(slots.map((s) => s.subjectName))).sort();
  const subjectRateMap = new Map<string, { theoryRate: number; practicalRate: number }>();

  uniqueSubjects.forEach((subj, idx) => {
    const presetRates = [
      { theoryRate: 0.88, practicalRate: 0.92 }, // Green
      { theoryRate: 0.72, practicalRate: 0.65 }, // Yellow Theory / Red Practical
      { theoryRate: 0.62, practicalRate: 0.80 }, // Red Theory / Green Practical
      { theoryRate: 0.82, practicalRate: 0.75 }, // Green
      { theoryRate: 0.73, practicalRate: 0.90 }, // Yellow / Green
      { theoryRate: 0.86, practicalRate: 0.71 }, // Green / Yellow
    ];
    subjectRateMap.set(subj, presetRates[idx % presetRates.length]);
  });

  // Simple deterministic hash
  const pseudoRand = (seed: string): number => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    return ((Math.abs(hash) % 1000) / 1000);
  };

  for (let offset = 28; offset >= 1; offset--) {
    const dateKey = addDays(todayKey, -offset);
    const dayOfWeek = getDayOfWeekFromDate(dateKey);
    if (!dayOfWeek) continue;

    const daySlots = slots.filter((s) => s.day === dayOfWeek);
    daySlots.forEach((slot) => {
      const r = pseudoRand(`${dateKey}_${slot.subjectName}_${slot.type}_${slot.startTime}`);
      const rates = subjectRateMap.get(slot.subjectName) ?? { theoryRate: 0.8, practicalRate: 0.8 };
      const targetRate = slot.type === 'Theory' ? rates.theoryRate : rates.practicalRate;

      let status: AttendanceStatus;
      if (r > 0.93) {
        status = 'cancelled';
      } else {
        const normalized = r / 0.93;
        status = normalized <= targetRate ? 'present' : 'absent';
      }

      records.push({
        id: `${profileId}__${dateKey}__${slot.id}`,
        profileId,
        date: dateKey,
        slotId: slot.id,
        subjectName: slot.subjectName,
        type: slot.type,
        status,
        startTime: slot.startTime,
        endTime: slot.endTime,
        faculty: slot.faculty,
        room: slot.room,
        markedAt: new Date().toISOString(),
      });
    });
  }

  return records;
}
