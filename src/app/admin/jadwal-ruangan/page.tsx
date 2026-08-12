import { prisma } from '@/lib/prisma';
import JadwalRuanganClient from './JadwalRuanganClient';

export const dynamic = 'force-dynamic';

export default async function JadwalRuanganPage() {
  const semesters = await prisma.semester.findMany({
    orderBy: { name: 'asc' },
  });

  const rooms = await prisma.room.findMany({
    orderBy: { name: 'asc' },
  });

  const schedules = await prisma.schedule.findMany({
    include: {
      course: true,
      semester: true,
      scheduleRooms: { include: { room: true } },
      scheduleLecturers: { include: { lecturer: true } },
    },
  });

  const whitelists = await prisma.blockWhitelist.findMany();

  return (
    <JadwalRuanganClient
      initialSchedules={JSON.parse(JSON.stringify(schedules))}
      rooms={JSON.parse(JSON.stringify(rooms))}
      semesters={JSON.parse(JSON.stringify(semesters))}
      whitelists={JSON.parse(JSON.stringify(whitelists))}
    />
  );
}
