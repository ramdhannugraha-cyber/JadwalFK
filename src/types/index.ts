// ============ Enums (mirror Prisma) ============

export type RoomType = 'RUANG_KULIAH' | 'LABORATORIUM';
export type CourseCategory = 'PKKA21' | 'PKL' | 'PKPS' | 'PJK';
export type DayOfWeek = 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT';
export type SemesterType = 'GANJIL' | 'GENAP';
export type Role = 'ADMIN' | 'SUPER_ADMIN';

// ============ Database Models ============

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  floor: string;
  building: string;
  capacity: number | null;
}

export interface Lecturer {
  id: string;
  code: string;
  fullName: string;
  homebase: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  sks: number;
  semester: number;
  category: CourseCategory;
}

export interface Semester {
  id: string;
  name: string;
  year: string;
  type: SemesterType;
  isActive: boolean;
  isPublished: boolean;
}

export interface Schedule {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  classGroup: string;
  courseId: string;
  semesterId: string;
  course?: Course;
  semester?: Semester;
  scheduleRooms?: ScheduleRoom[];
  scheduleLecturers?: ScheduleLecturer[];
}

export interface ScheduleRoom {
  id: string;
  scheduleId: string;
  roomId: string;
  room?: Room;
}

export interface ScheduleLecturer {
  id: string;
  scheduleId: string;
  lecturerId: string;
  lecturer?: Lecturer;
}

export interface BlockWhitelist {
  id: string;
  courseCode1: string;
  courseCode2: string;
  description: string | null;
}

// ============ API Types ============

export interface ScheduleWithRelations extends Schedule {
  course: Course;
  semester: Semester;
  scheduleRooms: (ScheduleRoom & { room: Room })[];
  scheduleLecturers: (ScheduleLecturer & { lecturer: Lecturer })[];
}

export interface ConflictResult {
  isValid: boolean;
  conflicts: ConflictDetail[];
}

export interface ConflictDetail {
  type: 'ROOM_CONFLICT' | 'LECTURER_CONFLICT';
  message: string;
  existingScheduleId: string;
  existingCourseName: string;
  existingClassGroup: string;
  detail: string;
}

export interface ScheduleFormData {
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  classGroup: string;
  courseId: string;
  semesterId: string;
  roomIds: string[];
  lecturerIds: string[];
}

export interface MoveScheduleData {
  scheduleId: string;
  newDay: DayOfWeek;
  newStartTime: string;
  newEndTime: string;
  newRoomIds: string[];
}

export interface RoomSuggestionQuery {
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  roomType?: RoomType;
}

export interface RoomSuggestionResult {
  available: Room[];
  occupied: {
    room: Room;
    schedule: ScheduleWithRelations;
  }[];
}

// ============ UI Types ============

export interface TimetableSlot {
  day: DayOfWeek;
  hour: number;
  roomId: string;
}

export interface ScheduleCard {
  id: string;
  courseCode: string;
  courseName: string;
  classGroup: string;
  lecturerNames: string[];
  roomNames: string[];
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  semester: number;
  colorClass: string;
}

// ============ Constants ============

export const DAYS: DayOfWeek[] = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
};

export const TIME_SLOTS = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00',
];

export const SEMESTER_COLORS: Record<number, string> = {
  1: 'semester-1',
  2: 'semester-2',
  3: 'semester-3',
  4: 'semester-4',
  5: 'semester-5',
  6: 'semester-6',
  7: 'semester-7',
  8: 'semester-8',
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  RUANG_KULIAH: 'Ruang Kuliah',
  LABORATORIUM: 'Laboratorium / Skill\'s Lab',
};

export const CATEGORY_LABELS: Record<CourseCategory, string> = {
  PKKA21: 'Pendidikan Karakter & Keterampilan Abad 21',
  PKL: 'Penguatan Kompetensi Lanjutan',
  PKPS: 'Pengembangan Keahlian Program Studi',
  PJK: 'Pengembangan Jiwa Kewirausahaan',
};
