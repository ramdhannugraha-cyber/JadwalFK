import { prisma } from './prisma';
import type { ConflictResult, ConflictDetail, ScheduleFormData, MoveScheduleData } from '@/types';

/**
 * Mengecek apakah dua rentang waktu beririsan.
 * Dua slot overlap jika: start1 < end2 AND end1 > start2
 */
function timesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  return start1 < end2 && end1 > start2;
}

/**
 * Mengecek apakah pasangan MK ada di whitelist (bidirectional).
 * Pasangan whitelist = MK yang boleh berada di ruangan & jam yang sama.
 */
async function isWhitelisted(courseCode1: string, courseCode2: string): Promise<boolean> {
  const whitelist = await prisma.blockWhitelist.findFirst({
    where: {
      OR: [
        { courseCode1: courseCode1, courseCode2: courseCode2 },
        { courseCode1: courseCode2, courseCode2: courseCode1 },
      ],
    },
  });
  return whitelist !== null;
}

/**
 * Checks if a room allows multiple class groups of the same course to be scheduled at the same time.
 * Returns false for Tutorial Rooms and Skills Labs.
 */
export function roomAllowsSameCourseCombining(roomName: string, roomType: string): boolean {
  const lower = roomName.toLowerCase();
  
  // Tutorial and Skills Labs are strictly 1 class per room
  const isTutorial = lower.includes('tutorial') || lower.includes('tutor') || lower.includes('rt');
  const isSkillsLab = lower.includes('skills lab') || lower.includes("skill's lab") || lower.includes('sl');
  
  if (isTutorial || isSkillsLab) {
    return false;
  }
  
  // Allowed types: Ruang Kuliah, Laboratorium, or Auditorium
  return roomType === 'RUANG_KULIAH' || roomType === 'LABORATORIUM' || lower.includes('auditorium');
}

/**
 * Validasi jadwal baru atau yang diupdate terhadap jadwal eksisting.
 * Mengecek:
 * 1. Bentrok Ruangan — 1 ruangan tidak boleh dipakai 2 MK di jam sama (kecuali MK sama di ruang kuliah/lab/auditorium)
 * 2. Bentrok Dosen — 1 dosen tidak boleh mengajar 2 MK berbeda di jam sama
 * 3. Pengecualian Block Whitelist — pasangan MK tertentu boleh overlap
 */
export async function validateSchedule(
  data: ScheduleFormData,
  excludeScheduleId?: string,
  allowConflictCourseId?: string,
  excludeCourseId?: string
): Promise<ConflictResult> {
  const conflicts: ConflictDetail[] = [];

  // Ambil course code dari courseId
  const course = await prisma.course.findUnique({
    where: { id: data.courseId },
  });

  if (!course) {
    return {
      isValid: false,
      conflicts: [{
        type: 'ROOM_CONFLICT',
        message: 'Mata kuliah tidak ditemukan',
        existingScheduleId: '',
        existingCourseName: '',
        existingClassGroup: '',
        detail: `Course ID ${data.courseId} tidak ditemukan di database`,
      }],
    };
  }

  // Ambil semua jadwal di hari & semester yang sama, kecuali jadwal yang sedang di-edit
  const existingSchedules = await prisma.schedule.findMany({
    where: {
      day: data.day,
      semesterId: data.semesterId,
      ...(excludeScheduleId ? { NOT: { id: excludeScheduleId } } : {}),
      ...(excludeCourseId ? { NOT: { courseId: excludeCourseId } } : {}),
    },
    include: {
      course: true,
      scheduleRooms: { include: { room: true } },
      scheduleLecturers: { include: { lecturer: true } },
    },
  });

  for (const existing of existingSchedules) {
    // Jika diizinkan bentrok dengan matkul spesifik ini, lewati
    if (allowConflictCourseId && existing.courseId === allowConflictCourseId) {
      continue;
    }

    // Cek apakah waktu beririsan
    if (!timesOverlap(data.startTime, data.endTime, existing.startTime, existing.endTime)) {
      continue; // Tidak beririsan, aman
    }

    // ── VALIDASI 1: Bentrok Ruangan ──
    const existingRoomIds = existing.scheduleRooms.map(sr => sr.roomId);
    const overlappingRoomIds = data.roomIds.filter(id => existingRoomIds.includes(id));

    if (overlappingRoomIds.length > 0) {
      const isSameCourse = course.name === existing.course.name || course.code === existing.course.code;
      let hasConflict = false;
      const conflictingRoomNames: string[] = [];

      for (const roomId of overlappingRoomIds) {
        const roomRelation = existing.scheduleRooms.find(sr => sr.roomId === roomId);
        const room = roomRelation?.room;

        if (room) {
          if (isSameCourse) {
            // Same course sharing rooms is always safe/flexible!
            continue;
          }

          // Check whitelist
          const whitelisted = await isWhitelisted(course.code, existing.course.code);
          if (!whitelisted) {
            hasConflict = true;
            conflictingRoomNames.push(room.name);
          }
        }
      }

      if (hasConflict && conflictingRoomNames.length > 0) {
        conflicts.push({
          type: 'ROOM_CONFLICT',
          message: `Bentrok Ruangan: Ruangan ${conflictingRoomNames.join(', ')} sudah terpakai untuk mata kuliah "${existing.course.name}" (Kelas ${existing.classGroup}) pada hari ${existing.day} pukul ${existing.startTime} - ${existing.endTime}.`,
          existingScheduleId: existing.id,
          existingCourseName: existing.course.name,
          existingClassGroup: existing.classGroup,
          detail: `${conflictingRoomNames.join(', ')} sudah dipakai oleh ${existing.course.code} - ${existing.course.name} (Kelas ${existing.classGroup}) pukul ${existing.startTime}-${existing.endTime}`,
        });
      }
    }

    // ── VALIDASI 2: Bentrok Dosen ──
    const existingLecturerIds = existing.scheduleLecturers.map(sl => sl.lecturerId);
    const overlappingLecturerIds = data.lecturerIds.filter(id => existingLecturerIds.includes(id));

    if (overlappingLecturerIds.length > 0) {
      // Dosen yang sama di MK berbeda = bentrok (kecuali MK sama, kelas beda = OK jika team teaching)
      if (course.code !== existing.course.code) {
        const overlappingLecturerNames = existing.scheduleLecturers
          .filter(sl => overlappingLecturerIds.includes(sl.lecturerId))
          .map(sl => sl.lecturer.fullName);

        conflicts.push({
          type: 'LECTURER_CONFLICT',
          message: `Bentrok Dosen: Dosen ${overlappingLecturerNames.join(', ')} sudah terjadwal mengajar mata kuliah "${existing.course.name}" (Kelas ${existing.classGroup}) pada hari ${existing.day} pukul ${existing.startTime} - ${existing.endTime}.`,
          existingScheduleId: existing.id,
          existingCourseName: existing.course.name,
          existingClassGroup: existing.classGroup,
          detail: `${overlappingLecturerNames.join(', ')} sudah mengajar ${existing.course.code} - ${existing.course.name} (Kelas ${existing.classGroup}) pukul ${existing.startTime}-${existing.endTime}`,
        });
      }
    }
  }

  return {
    isValid: conflicts.length === 0,
    conflicts,
  };
}

/**
 * Validasi saat drag & drop (move jadwal ke slot baru).
 */
export async function validateMove(data: MoveScheduleData): Promise<ConflictResult> {
  // Ambil jadwal yang ada
  const schedule = await prisma.schedule.findUnique({
    where: { id: data.scheduleId },
    include: {
      scheduleLecturers: true,
    },
  });

  if (!schedule) {
    return {
      isValid: false,
      conflicts: [{
        type: 'ROOM_CONFLICT',
        message: 'Jadwal tidak ditemukan',
        existingScheduleId: '',
        existingCourseName: '',
        existingClassGroup: '',
        detail: `Schedule ID ${data.scheduleId} tidak ditemukan`,
      }],
    };
  }

  // Gunakan validateSchedule dengan data baru
  return validateSchedule(
    {
      day: data.newDay,
      startTime: data.newStartTime,
      endTime: data.newEndTime,
      classGroup: schedule.classGroup,
      courseId: schedule.courseId,
      semesterId: schedule.semesterId,
      roomIds: data.newRoomIds,
      lecturerIds: schedule.scheduleLecturers.map(sl => sl.lecturerId),
    },
    data.scheduleId // Exclude jadwal ini sendiri
  );
}

/**
 * Cari ruangan yang tersedia di slot waktu tertentu.
 */
export async function findAvailableRooms(
  day: string,
  startTime: string,
  endTime: string,
  semesterId: string,
  roomType?: string
) {
  // Ambil semua ruangan
  const allRooms = await prisma.room.findMany({
    where: roomType ? { type: roomType as 'RUANG_KULIAH' | 'LABORATORIUM' } : {},
    orderBy: { name: 'asc' },
  });

  // Ambil jadwal yang beririsan di slot waktu tersebut
  const occupiedSchedules = await prisma.schedule.findMany({
    where: {
      day: day as 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT',
      semesterId,
    },
    include: {
      course: true,
      scheduleRooms: { include: { room: true } },
      scheduleLecturers: { include: { lecturer: true } },
    },
  });

  // Filter jadwal yang waktunya beririsan
  const overlappingSchedules = occupiedSchedules.filter(s =>
    timesOverlap(startTime, endTime, s.startTime, s.endTime)
  );

  // Kumpulkan room IDs yang sudah terpakai
  const occupiedRoomIds = new Set<string>();
  const occupiedDetails: { room: typeof allRooms[0]; schedule: typeof overlappingSchedules[0] }[] = [];

  for (const schedule of overlappingSchedules) {
    for (const sr of schedule.scheduleRooms) {
      occupiedRoomIds.add(sr.roomId);
      const room = allRooms.find(r => r.id === sr.roomId);
      if (room) {
        occupiedDetails.push({ room, schedule });
      }
    }
  }

  // Pisahkan ruangan tersedia dan terpakai
  const available = allRooms.filter(r => !occupiedRoomIds.has(r.id));

  return { available, occupied: occupiedDetails };
}
