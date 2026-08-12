import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSchedule } from '@/lib/conflict-engine';

export async function POST(req: NextRequest) {
  try {
    const { items, semesterId } = await req.json();

    if (!items || !Array.isArray(items) || !semesterId) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    const dbRooms = await prisma.room.findMany();
    const dbCourses = await prisma.course.findMany();

    const createdSchedules = [];

    // Gunakan transaksi interaktif agar semua jadwal AI masuk bersamaan
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const roomIds = item.roomNames.map((rn: string) => dbRooms.find(r => r.name === rn)?.id).filter(Boolean) as string[];
        const courseId = dbCourses.find(c => c.code === item.courseCode)?.id;

        if (!courseId || roomIds.length === 0) continue;

        // Double check conflict dalam transaksi
        const conflict = await validateSchedule({
          day: item.day,
          startTime: item.startTime,
          endTime: item.endTime,
          roomIds: roomIds,
          lecturerIds: item.lecturerIds || [],
          semesterId: semesterId,
          courseId: courseId,
          classGroup: item.classGroup
        });

        // Jika bentrok, kita lempar error supaya transaksi dibatalkan
        if (!conflict.isValid) {
          throw new Error(`Gagal menyimpan: Terdeteksi bentrok pada ${item.courseName} (${item.classGroup}). ${conflict.conflicts[0].message}`);
        }

        const schedule = await tx.schedule.create({
          data: {
            semesterId,
            courseId,
            day: item.day,
            startTime: item.startTime,
            endTime: item.endTime,
            classGroup: item.classGroup,
            scheduleRooms: {
              create: roomIds.map(roomId => ({ roomId }))
            },
            scheduleLecturers: {
              create: (item.lecturerIds || []).map((lecturerId: string) => ({ lecturerId }))
            }
          }
        });
        createdSchedules.push(schedule);
      }
    }, {
      maxWait: 15000,
      timeout: 30000
    });

    return NextResponse.json({ success: true, count: createdSchedules.length });

  } catch (error: any) {
    console.error('Batch AI Execute Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
