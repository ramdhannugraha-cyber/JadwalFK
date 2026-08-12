import { prisma } from '@/lib/prisma';
import CariRuanganClient from './CariRuanganClient';

export const dynamic = 'force-dynamic';

export default async function CariRuanganPage() {
  const semesters = await prisma.semester.findMany({
    orderBy: { name: 'asc' },
  });

  const rooms = await prisma.room.findMany({
    include: {
      scheduleRooms: {
        include: {
          schedule: {
            include: {
              course: true,
              scheduleLecturers: {
                include: {
                  lecturer: true,
                }
              }
            }
          }
        }
      }
    },
    orderBy: { name: 'asc' },
  });

  return (
    <CariRuanganClient 
      initialSemesters={JSON.parse(JSON.stringify(semesters))}
      initialRooms={JSON.parse(JSON.stringify(rooms))}
    />
  );
}
