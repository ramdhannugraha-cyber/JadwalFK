import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(rooms);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    return NextResponse.json({ error: 'Gagal mengambil data ruangan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const room = await prisma.room.create({
      data: {
        name: data.name,
        type: data.type,
        floor: data.floor,
        building: data.building,
        capacity: data.capacity ? parseInt(data.capacity) : null,
      },
    });
    return NextResponse.json(room, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating room:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Nama ruangan sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal menambah ruangan' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();
    const room = await prisma.room.update({
      where: { id: data.id },
      data: {
        name: data.name,
        type: data.type,
        floor: data.floor,
        building: data.building,
        capacity: data.capacity ? parseInt(data.capacity) : null,
      },
    });
    return NextResponse.json(room);
  } catch (error: unknown) {
    console.error('Error updating room:', error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Nama ruangan sudah ada' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Gagal mengupdate ruangan' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID wajib diisi' }, { status: 400 });
    }
    await prisma.room.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting room:', error);
    return NextResponse.json({ error: 'Gagal menghapus ruangan' }, { status: 500 });
  }
}
