import { prisma } from '@/lib/prisma';
import DosenClient from './DosenClient';

export const dynamic = 'force-dynamic';

export default async function DosenPage() {
  const lecturers = await prisma.lecturer.findMany({
    orderBy: { code: 'asc' },
  });

  return <DosenClient initialLecturers={lecturers} />;
}
