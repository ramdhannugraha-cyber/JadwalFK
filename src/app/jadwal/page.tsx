import { prisma } from '@/lib/prisma';
import JadwalClient from './JadwalClient';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export default async function JadwalPage() {
  const semesters = await prisma.semester.findMany({
    where: { isPublished: true },
    orderBy: { name: 'asc' },
  });

  const rooms = await prisma.room.findMany({
    orderBy: { name: 'asc' },
  });

  const lecturers = await prisma.lecturer.findMany({
    orderBy: { fullName: 'asc' },
  });

  const schedules = await prisma.schedule.findMany({
    where: { semester: { isPublished: true } },
    include: {
      course: true,
      semester: true,
      scheduleRooms: { include: { room: true } },
      scheduleLecturers: { include: { lecturer: true } },
    },
  });

  const whitelists = await prisma.blockWhitelist.findMany();

  const logoExists = fs.existsSync(path.join(process.cwd(), 'public', 'logo-fk-upi.png'));
  const logoUrl = logoExists ? '/logo-fk-upi.png' : 'https://upload.wikimedia.org/wikipedia/commons/d/d7/Logo_Universitas_Pendidikan_Indonesia.svg';

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col font-sans">
      
      {/* Top Navigation Bar - Matching Google Stitch Header */}
      <header className="h-[72px] w-full bg-surface-container-lowest/80 backdrop-blur-md border-b border-outline-variant shadow-sm flex items-center px-6 md:px-10 sticky top-0 z-50 shrink-0">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="back-link">
              <ArrowLeft size={16} />
              <span>Beranda</span>
            </Link>
            <div className="h-6 w-[1px] bg-outline-variant"></div>
            <span className="font-plus-jakarta text-lg font-bold text-primary">
              Faculty of Medicine UPI
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Logo FK UPI"
              className="w-9 h-9 object-contain shrink-0"
            />
            <h1 className="font-plus-jakarta text-sm font-bold text-on-surface-variant hidden md:block">Jadwal Kuliah Publik</h1>
          </div>
        </div>
      </header>

      {/* Main Page Content Canvas */}
      <main className="flex-1 w-full px-6 md:px-10 py-8 flex flex-col gap-6">
        <div className="border-b border-outline-variant pb-4 mb-4">
          <h2 className="font-plus-jakarta text-3xl font-extrabold text-primary tracking-tight">Academic Schedule</h2>
          <p className="text-on-surface-variant text-sm font-medium mt-1">Monitor medical faculty lecturing schedules and clinical rotations in real-time.</p>
        </div>

        <JadwalClient
          initialSchedules={JSON.parse(JSON.stringify(schedules))}
          rooms={JSON.parse(JSON.stringify(rooms))}
          semesters={JSON.parse(JSON.stringify(semesters))}
          whitelists={JSON.parse(JSON.stringify(whitelists))}
          lecturers={JSON.parse(JSON.stringify(lecturers))}
        />
      </main>
      
      {/* Simple Footer */}
      <footer className="w-full bg-surface-container-lowest border-t border-outline-variant py-6 px-10 mt-auto">
        <div className="w-full flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-on-surface-variant font-semibold">Development by Ramdhan Nugraha</p>
          <div className="flex items-center gap-6">
            <span className="text-xs text-on-surface-variant font-medium">Smart Scheduling Engine v1.0.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
