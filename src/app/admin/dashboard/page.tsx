import { prisma } from '@/lib/prisma';
import DashboardClient from './DashboardClient';

// Server Component
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [
    roomsCount,
    lecturersCount,
    coursesCount,
    schedulesCount,
    semestersCount,
    scheduleGroups
  ] = await Promise.all([
    prisma.room.count(),
    prisma.lecturer.count(),
    prisma.course.count(),
    prisma.schedule.count(),
    prisma.semester.count(),
    prisma.schedule.groupBy({
      by: ['day'],
      _count: {
        id: true
      }
    })
  ]);

  const stats = {
    rooms: roomsCount,
    lecturers: lecturersCount,
    courses: coursesCount,
    schedules: schedulesCount,
    semesters: semestersCount,
  };

  const chartData = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'].map(day => {
    const group = scheduleGroups.find(g => g.day === day);
    return {
      name: day,
      Jumlah: group ? group._count.id : 0
    };
  });

  return <DashboardClient initialStats={stats} chartData={chartData} />;
}
