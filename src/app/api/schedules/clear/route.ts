import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function DELETE(request: Request) {
  try {
    const { semesterId, password } = await request.json();

    if (!semesterId || !password) {
      return NextResponse.json({ error: 'Semester ID dan password wajib diisi' }, { status: 400 });
    }

    // Get session
    const cookie = request.headers.get('cookie') || '';
    const sessionMatch = cookie.match(/session=([^;]+)/);
    if (!sessionMatch) {
      return NextResponse.json({ error: 'Sesi tidak ditemukan, harap login ulang' }, { status: 401 });
    }

    let session;
    try {
      session = JSON.parse(decodeURIComponent(sessionMatch[1]));
    } catch (e) {
      return NextResponse.json({ error: 'Sesi tidak valid' }, { status: 401 });
    }

    // Verify user password
    const user = await prisma.user.findUnique({ where: { email: session.email } });
    if (!user) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan' }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Password salah' }, { status: 401 });
    }

    // Delete schedules
    const deleted = await prisma.schedule.deleteMany({
      where: { semesterId },
    });

    return NextResponse.json({ success: true, count: deleted.count });
  } catch (error) {
    console.error('Error clearing schedules:', error);
    return NextResponse.json({ error: 'Gagal menghapus jadwal' }, { status: 500 });
  }
}
