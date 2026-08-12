import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const semesters = await prisma.semester.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(semesters);
  } catch (error) {
    console.error('Error fetching semesters:', error);
    return NextResponse.json({ error: 'Gagal mengambil data semester' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const semester = await prisma.semester.create({
      data: {
        name: data.name,
        year: data.year,
        type: data.type,
        isActive: data.isActive || false,
        isPublished: data.isPublished || false,
      },
    });
    return NextResponse.json(semester, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating semester:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Nama semester sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal menambah semester' }, { status: 500 });
  }
}
