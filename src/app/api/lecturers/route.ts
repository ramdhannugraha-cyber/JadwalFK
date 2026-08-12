import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const lecturers = await prisma.lecturer.findMany({
      orderBy: { code: 'asc' },
    });
    return NextResponse.json(lecturers);
  } catch (error) {
    console.error('Error fetching lecturers:', error);
    return NextResponse.json({ error: 'Gagal mengambil data dosen' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const lecturer = await prisma.lecturer.create({
      data: {
        code: data.code,
        fullName: data.fullName,
        homebase: data.homebase,
      },
    });
    return NextResponse.json(lecturer, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating lecturer:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Kode dosen sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal menambah dosen' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();
    const lecturer = await prisma.lecturer.update({
      where: { id: data.id },
      data: {
        code: data.code,
        fullName: data.fullName,
        homebase: data.homebase,
      },
    });
    return NextResponse.json(lecturer);
  } catch (error: unknown) {
    console.error('Error updating lecturer:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Kode dosen sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal mengupdate dosen' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID wajib diisi' }, { status: 400 });
    }
    await prisma.lecturer.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting lecturer:', error);
    return NextResponse.json({ error: 'Gagal menghapus dosen' }, { status: 500 });
  }
}
