import { NextResponse } from 'next/server';
import { findAvailableRooms } from '@/lib/conflict-engine';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const day = searchParams.get('day');
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');
    const semesterId = searchParams.get('semesterId');
    const roomType = searchParams.get('roomType');

    if (!day || !startTime || !endTime || !semesterId) {
      return NextResponse.json(
        { error: 'Parameter day, startTime, endTime, dan semesterId wajib diisi' },
        { status: 400 }
      );
    }

    const result = await findAvailableRooms(
      day,
      startTime,
      endTime,
      semesterId,
      roomType || undefined
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error finding available rooms:', error);
    return NextResponse.json({ error: 'Gagal mencari ruangan' }, { status: 500 });
  }
}
