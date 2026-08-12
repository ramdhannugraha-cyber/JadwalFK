import { prisma } from '@/lib/prisma';
import JadwalAdminClient from './JadwalAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminJadwalPage() {
  const [semesters, rooms, lecturers, courses] = await Promise.all([
    prisma.semester.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.room.findMany({ orderBy: { name: 'asc' } }),
    prisma.lecturer.findMany({ orderBy: { fullName: 'asc' } }),
    prisma.course.findMany({ orderBy: [{ semester: 'asc' }, { code: 'asc' }] }),
  ]);

  const schedules = await prisma.schedule.findMany({
    include: {
      course: true,
      semester: true,
      scheduleRooms: { include: { room: true } },
      scheduleLecturers: { include: { lecturer: true } },
    },
  });

  return (
    <JadwalAdminClient 
      initialSchedules={JSON.parse(JSON.stringify(schedules))} 
      semesters={JSON.parse(JSON.stringify(semesters))}
      rooms={JSON.parse(JSON.stringify(rooms))}
      lecturers={JSON.parse(JSON.stringify(lecturers))}
      courses={JSON.parse(JSON.stringify(courses))}
    />
  );
}
