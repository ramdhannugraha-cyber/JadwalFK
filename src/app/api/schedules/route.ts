import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSchedule } from '@/lib/conflict-engine';
import type { ScheduleFormData } from '@/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const semesterId = searchParams.get('semesterId');
    const day = searchParams.get('day');

    const schedules = await prisma.schedule.findMany({
      where: {
        ...(semesterId ? { semesterId } : {}),
        ...(day ? { day: day as 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' } : {}),
      },
      include: {
        course: true,
        semester: true,
        scheduleRooms: { include: { room: true } },
        scheduleLecturers: { include: { lecturer: true } },
      },
      orderBy: [{ day: 'asc' }, { startTime: 'asc' }],
    });

    return NextResponse.json(schedules);
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return NextResponse.json({ error: 'Gagal mengambil data jadwal' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data: ScheduleFormData = await request.json();

    // Validate against conflicts
    const validation = await validateSchedule(data);
    if (!validation.isValid) {
      return NextResponse.json(
        { error: 'Jadwal bentrok!', conflicts: validation.conflicts },
        { status: 409 }
      );
    }

    // Create schedule with relations
    const schedule = await prisma.schedule.create({
      data: {
        day: data.day,
        startTime: data.startTime,
        endTime: data.endTime,
        classGroup: data.classGroup,
        courseId: data.courseId,
        semesterId: data.semesterId,
        scheduleRooms: {
          create: data.roomIds.map(roomId => ({ roomId })),
        },
        scheduleLecturers: {
          create: data.lecturerIds.map(lecturerId => ({ lecturerId })),
        },
      },
      include: {
        course: true,
        semester: true,
        scheduleRooms: { include: { room: true } },
        scheduleLecturers: { include: { lecturer: true } },
      },
    });

    return NextResponse.json(schedule, { status: 201 });
  } catch (error) {
    console.error('Error creating schedule:', error);
    return NextResponse.json({ error: 'Gagal menambah jadwal: ' + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();
    const { id, ...formData } = data;

    // Validate against conflicts (exclude self)
    const validation = await validateSchedule(formData as ScheduleFormData, id);
    if (!validation.isValid) {
      return NextResponse.json(
        { error: 'Jadwal bentrok!', conflicts: validation.conflicts },
        { status: 409 }
      );
    }

    // Delete old relations
    await prisma.scheduleRoom.deleteMany({ where: { scheduleId: id } });
    await prisma.scheduleLecturer.deleteMany({ where: { scheduleId: id } });

    // Update schedule with new relations
    const schedule = await prisma.schedule.update({
      where: { id },
      data: {
        day: formData.day,
        startTime: formData.startTime,
        endTime: formData.endTime,
        classGroup: formData.classGroup,
        courseId: formData.courseId,
        semesterId: formData.semesterId,
        scheduleRooms: {
          create: formData.roomIds.map((roomId: string) => ({ roomId })),
        },
        scheduleLecturers: {
          create: formData.lecturerIds.map((lecturerId: string) => ({ lecturerId })),
        },
      },
      include: {
        course: true,
        semester: true,
        scheduleRooms: { include: { room: true } },
        scheduleLecturers: { include: { lecturer: true } },
      },
    });

    return NextResponse.json(schedule);
  } catch (error) {
    console.error('Error updating schedule:', error);
    return NextResponse.json({ error: 'Gagal mengupdate jadwal: ' + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID wajib diisi' }, { status: 400 });
    }
    await prisma.schedule.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting schedule:', error);
    return NextResponse.json({ error: 'Gagal menghapus jadwal' }, { status: 500 });
  }
}
