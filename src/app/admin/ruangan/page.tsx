import { prisma } from '@/lib/prisma';
import RuanganClient from './RuanganClient';

export const dynamic = 'force-dynamic';

export default async function RuanganPage() {
  const rooms = await prisma.room.findMany({
    orderBy: { name: 'asc' },
  });

  return <RuanganClient initialRooms={rooms as any} />;
}
