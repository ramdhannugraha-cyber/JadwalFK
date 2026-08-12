import { prisma } from '@/lib/prisma';
import KurikulumClient from './KurikulumClient';

export const dynamic = 'force-dynamic';

export default async function KurikulumPage() {
  const courses = await prisma.course.findMany({
    orderBy: [{ semester: 'asc' }, { code: 'asc' }],
  });

  return <KurikulumClient initialCourses={courses as any} />;
}
