import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSchedule, roomAllowsSameCourseCombining } from '@/lib/conflict-engine';
import type { ScheduleFormData, DayOfWeek } from '@/types';

interface ClassData {
  name: string; // Class A, B, etc.
  lecturerIds: string[];
  roomIds: string[];
}

interface SessionData {
  day: DayOfWeek;
  startTime: string;
  duration: number;
}

interface BatchSchedulePayload {
  courseId: string;
  semesterId: string;
  allowConflictCourseId?: string;
  classes: ClassData[];
  sessions: SessionData[];
}

function calculateEndTime(startTime: string, durationHours: number): string {
  const [h, m] = startTime.split(':').map(Number);
  const endH = h + durationHours;
  return `${endH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function timesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  return start1 < end2 && end1 > start2;
}

export async function POST(request: Request) {
  try {
    const data: BatchSchedulePayload = await request.json();

    const { courseId, semesterId, allowConflictCourseId, classes, sessions } = data;

    if (!courseId || !semesterId || classes.length === 0 || sessions.length === 0) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    // Auto-create BlockWhitelist if allowConflictCourseId is provided
    if (allowConflictCourseId) {
      const c1 = await prisma.course.findUnique({ where: { id: courseId } });
      const c2 = await prisma.course.findUnique({ where: { id: allowConflictCourseId } });
      if (c1 && c2) {
        const sortedCodes = [c1.code, c2.code].sort();
        await prisma.blockWhitelist.upsert({
          where: {
            courseCode1_courseCode2: {
              courseCode1: sortedCodes[0],
              courseCode2: sortedCodes[1],
            }
          },
          update: {},
          create: {
            courseCode1: sortedCodes[0],
            courseCode2: sortedCodes[1],
            description: `Diizinkan otomatis saat membuat jadwal untuk ${c1.name} & ${c2.name}`
          }
        });
      }
    }

    // Generate all individual schedule payloads
    const schedulePayloads: ScheduleFormData[] = [];

    for (const cls of classes) {
      for (const sess of sessions) {
        schedulePayloads.push({
          day: sess.day,
          startTime: sess.startTime,
          endTime: calculateEndTime(sess.startTime, sess.duration),
          classGroup: cls.name,
          courseId,
          semesterId,
          roomIds: cls.roomIds,
          lecturerIds: cls.lecturerIds,
        });
      }
    }

    // 1. Validate against other payloads in the same batch first
    for (let i = 0; i < schedulePayloads.length; i++) {
      const p1 = schedulePayloads[i];
      for (let j = i + 1; j < schedulePayloads.length; j++) {
        const p2 = schedulePayloads[j];
        
        if (p1.day === p2.day && timesOverlap(p1.startTime, p1.endTime, p2.startTime, p2.endTime)) {
          // Check overlap rooms
          const overlappingRooms = p1.roomIds.filter(id => p2.roomIds.includes(id));
          if (overlappingRooms.length > 0) {
            const isSameCourse = p1.courseId === p2.courseId;
            if (!isSameCourse) {
              const conflictRooms = await prisma.room.findMany({
                where: { id: { in: overlappingRooms } }
              });
              return NextResponse.json(
                { 
                  error: `Jadwal bentrok internal batch pada kelas ${p1.classGroup} & ${p2.classGroup} di ruangan ${conflictRooms.map(r=>r.name).join(', ')}`
                },
                { status: 409 }
              );
            }
          }
          
          // Check overlap lecturers
          const overlappingLecturers = p1.lecturerIds.filter(id => p2.lecturerIds.includes(id));
          if (overlappingLecturers.length > 0 && p1.courseId !== p2.courseId) {
            const conflictLecturers = await prisma.lecturer.findMany({
              where: { id: { in: overlappingLecturers } }
            });
            return NextResponse.json(
              { 
                error: `Bentrok Dosen internal batch: Dosen ${conflictLecturers.map(l=>l.fullName).join(', ')} mengajar Kelas ${p1.classGroup} & ${p2.classGroup} pada jam yang sama.`
              },
              { status: 409 }
            );
          }
        }
      }
    }

    // 2. Validate against existing database schedules
    for (const payload of schedulePayloads) {
      const validation = await validateSchedule(payload, undefined, allowConflictCourseId);
      if (!validation.isValid) {
        return NextResponse.json(
          { error: `Jadwal bentrok pada kelas ${payload.classGroup} hari ${payload.day} jam ${payload.startTime}`, conflicts: validation.conflicts },
          { status: 409 }
        );
      }
    }

    // Insert all schedules in a transaction
    const createdSchedules = await prisma.$transaction(
      schedulePayloads.map(payload => 
        prisma.schedule.create({
          data: {
            day: payload.day,
            startTime: payload.startTime,
            endTime: payload.endTime,
            classGroup: payload.classGroup,
            courseId: payload.courseId,
            semesterId: payload.semesterId,
            scheduleRooms: {
              create: payload.roomIds.map(roomId => ({ roomId })),
            },
            scheduleLecturers: {
              create: payload.lecturerIds.map(lecturerId => ({ lecturerId })),
            },
          }
        })
      )
    );

    return NextResponse.json({ success: true, count: createdSchedules.length }, { status: 201 });
  } catch (error) {
    console.error('Error batch creating schedules:', error);
    return NextResponse.json({ error: 'Gagal menambah jadwal: ' + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data: BatchSchedulePayload = await request.json();

    const { courseId, semesterId, allowConflictCourseId, classes, sessions } = data;

    if (!courseId || !semesterId || classes.length === 0 || sessions.length === 0) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    // Auto-create BlockWhitelist if allowConflictCourseId is provided
    if (allowConflictCourseId) {
      const c1 = await prisma.course.findUnique({ where: { id: courseId } });
      const c2 = await prisma.course.findUnique({ where: { id: allowConflictCourseId } });
      if (c1 && c2) {
        const sortedCodes = [c1.code, c2.code].sort();
        await prisma.blockWhitelist.upsert({
          where: {
            courseCode1_courseCode2: {
              courseCode1: sortedCodes[0],
              courseCode2: sortedCodes[1],
            }
          },
          update: {},
          create: {
            courseCode1: sortedCodes[0],
            courseCode2: sortedCodes[1],
            description: `Diizinkan otomatis saat membuat jadwal untuk ${c1.name} & ${c2.name}`
          }
        });
      }
    }

    // Generate all individual schedule payloads
    const schedulePayloads: ScheduleFormData[] = [];

    for (const cls of classes) {
      for (const sess of sessions) {
        schedulePayloads.push({
          day: sess.day,
          startTime: sess.startTime,
          endTime: calculateEndTime(sess.startTime, sess.duration),
          classGroup: cls.name,
          courseId,
          semesterId,
          roomIds: cls.roomIds,
          lecturerIds: cls.lecturerIds,
        });
      }
    }

    // 1. Validate against other payloads in the same batch first
    for (let i = 0; i < schedulePayloads.length; i++) {
      const p1 = schedulePayloads[i];
      for (let j = i + 1; j < schedulePayloads.length; j++) {
        const p2 = schedulePayloads[j];
        
        if (p1.day === p2.day && timesOverlap(p1.startTime, p1.endTime, p2.startTime, p2.endTime)) {
          // Check overlap rooms
          const overlappingRooms = p1.roomIds.filter(id => p2.roomIds.includes(id));
          if (overlappingRooms.length > 0) {
            const isSameCourse = p1.courseId === p2.courseId;
            if (!isSameCourse) {
              const conflictRooms = await prisma.room.findMany({
                where: { id: { in: overlappingRooms } }
              });
              return NextResponse.json(
                { 
                  error: `Jadwal bentrok internal batch pada kelas ${p1.classGroup} & ${p2.classGroup} di ruangan ${conflictRooms.map(r=>r.name).join(', ')}`
                },
                { status: 409 }
              );
            }
          }
          
          // Check overlap lecturers
          const overlappingLecturers = p1.lecturerIds.filter(id => p2.lecturerIds.includes(id));
          if (overlappingLecturers.length > 0 && p1.courseId !== p2.courseId) {
            const conflictLecturers = await prisma.lecturer.findMany({
              where: { id: { in: overlappingLecturers } }
            });
            return NextResponse.json(
              { 
                error: `Bentrok Dosen internal batch: Dosen ${conflictLecturers.map(l=>l.fullName).join(', ')} mengajar Kelas ${p1.classGroup} & ${p2.classGroup} pada jam yang sama.`
              },
              { status: 409 }
            );
          }
        }
      }
    }

    // 2. Validate against existing database schedules (excluding the course we are updating)
    for (const payload of schedulePayloads) {
      const validation = await validateSchedule(payload, undefined, allowConflictCourseId, courseId);
      if (!validation.isValid) {
        return NextResponse.json(
          { error: `Jadwal bentrok pada kelas ${payload.classGroup} hari ${payload.day} jam ${payload.startTime}`, conflicts: validation.conflicts },
          { status: 409 }
        );
      }
    }

    // Run delete and insert inside a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Delete old schedules first
      await tx.schedule.deleteMany({
        where: {
          courseId,
          semesterId
        }
      });

      // Insert new schedules
      const created = [];
      for (const payload of schedulePayloads) {
        const item = await tx.schedule.create({
          data: {
            day: payload.day,
            startTime: payload.startTime,
            endTime: payload.endTime,
            classGroup: payload.classGroup,
            courseId: payload.courseId,
            semesterId: payload.semesterId,
            scheduleRooms: {
              create: payload.roomIds.map(roomId => ({ roomId })),
            },
            scheduleLecturers: {
              create: payload.lecturerIds.map(lecturerId => ({ lecturerId })),
            },
          }
        });
        created.push(item);
      }
      return created;
    });

    return NextResponse.json({ success: true, count: result.length }, { status: 200 });
  } catch (error) {
    console.error('Error batch updating schedules:', error);
    return NextResponse.json({ error: 'Gagal mengupdate jadwal: ' + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}
