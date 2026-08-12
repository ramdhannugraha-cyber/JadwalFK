import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const courses = await prisma.course.findMany({
      orderBy: [{ semester: 'asc' }, { code: 'asc' }],
    });
    return NextResponse.json(courses);
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json({ error: 'Gagal mengambil data mata kuliah' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const course = await prisma.course.create({
      data: {
        code: data.code,
        name: data.name,
        sks: parseInt(data.sks),
        semester: parseInt(data.semester),
        category: data.category,
      },
    });
    return NextResponse.json(course, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating course:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Kode mata kuliah sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal menambah mata kuliah' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();
    const course = await prisma.course.update({
      where: { id: data.id },
      data: {
        code: data.code,
        name: data.name,
        sks: parseInt(data.sks),
        semester: parseInt(data.semester),
        category: data.category,
      },
    });
    return NextResponse.json(course);
  } catch (error: unknown) {
    console.error('Error updating course:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Kode mata kuliah sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal mengupdate mata kuliah' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID wajib diisi' }, { status: 400 });
    }
    await prisma.course.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json({ error: 'Gagal menghapus mata kuliah' }, { status: 500 });
  }
}
