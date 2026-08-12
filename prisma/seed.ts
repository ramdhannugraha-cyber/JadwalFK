import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ============ 1. Seed Admin User ============
  console.log('👤 Creating admin user...');
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 12);
  await prisma.user.upsert({
    where: { email: process.env.ADMIN_EMAIL || 'admin@fk.upi.edu' },
    update: {},
    create: {
      email: process.env.ADMIN_EMAIL || 'admin@fk.upi.edu',
      name: 'Administrator FK UPI',
      passwordHash,
      role: 'ADMIN',
    },
  });

  const fs = require('fs');
  const path = require('path');

  // ============ 2. Seed Rooms ============
  console.log('🏢 Seeding rooms...');
  const roomsJsonPath = path.join('D:', 'Website', 'Aplikasi', 'JADWAL RUANGAN FK', 'parser', 'rooms.json');
  const roomsData = JSON.parse(fs.readFileSync(roomsJsonPath, 'utf8'));
  
  for (const r of roomsData) {
    let type = 'RUANG_KULIAH';
    if (r['Jenis Ruangan'].includes('Lab') || r['Jenis Ruangan'].includes('Mini Hospital')) type = 'LABORATORIUM';
    if (r['Jenis Ruangan'].includes('Auditorium')) type = 'RUANG_KULIAH';
    
    await prisma.room.upsert({
      where: { name: r.Nama },
      update: {},
      create: {
        name: r.Nama,
        type: type,
        floor: r.Lantai,
        building: r.Gedung,
      },
    });
  }

  // ============ 3. Seed Lecturers ============
  console.log('👨‍⚕️ Seeding lecturers...');
  const dosenJsonPath = path.join('D:', 'Website', 'Aplikasi', 'JADWAL RUANGAN FK', 'parser', 'dosen.json');
  const dosenData = JSON.parse(fs.readFileSync(dosenJsonPath, 'utf8'));

  for (const l of dosenData) {
    if (!l['__EMPTY_3'] || l['__EMPTY_3'] === 'KODE DOSEN') continue;
    
    await prisma.lecturer.upsert({
      where: { code: l['__EMPTY_3'].toString() },
      update: {
        fullName: l['__EMPTY_2'],
        homebase: l['__EMPTY_1'] || '-',
      },
      create: {
        code: l['__EMPTY_3'].toString(),
        fullName: l['__EMPTY_2'],
        homebase: l['__EMPTY_1'] || '-',
      },
    });
  }

  // ============ 4. Seed Courses ============
  console.log('📚 Seeding courses...');
  const courses = [
    // PKKA21
    { code: 'KU100', name: 'PENDIDIKAN AGAMA ISLAM', sks: 2, semester: 1, category: 'PKKA21' as const },
    { code: 'KU105', name: 'PENDIDIKAN KEWARGANEGARAAN', sks: 2, semester: 1, category: 'PKKA21' as const },
    { code: 'KU108', name: 'OLAHRAGA DAN KEBUGARAN', sks: 2, semester: 1, category: 'PKKA21' as const },
    { code: 'KU110', name: 'PENDIDIKAN PANCASILA', sks: 2, semester: 1, category: 'PKKA21' as const },
    { code: 'KU106', name: 'PENDIDIKAN BAHASA INDONESIA', sks: 2, semester: 1, category: 'PKKA21' as const },
    { code: 'DK300', name: 'LANDASAN PENDIDIKAN', sks: 2, semester: 2, category: 'PKKA21' as const },
    { code: 'MD112', name: 'FISIOLOGI OLAHRAGA DAN LATIHAN', sks: 3, semester: 3, category: 'PKKA21' as const },
    // PKL
    { code: 'LN806', name: 'LITERASI ARTIFICIAL INTELLIGENCE', sks: 3, semester: 3, category: 'PKL' as const },
    { code: 'KM459', name: 'PENDIDIKAN ANTI KORUPSI', sks: 4, semester: 3, category: 'PKL' as const },
    // PKPS - Blok Core
    { code: 'MD100', name: 'FUNDAMENTAL BIOMEDICAL SCIENCE I (FBS I)', sks: 4, semester: 1, category: 'PKPS' as const },
    { code: 'MD101', name: 'FUNDAMENTAL BIOMEDICAL SCIENCE II (FBS II)', sks: 4, semester: 1, category: 'PKPS' as const },
    { code: 'MD102', name: 'CHARACTER AND PROFESSIONAL DEVELOPMENT PROGRAM (CPDP) I', sks: 4, semester: 1, category: 'PKPS' as const },
    { code: 'MD200', name: 'MEDICAL SKILL PROGRAM (MSP) I', sks: 4, semester: 1, category: 'PKPS' as const },
    { code: 'MD111', name: 'ENGLISH FOR MEDICAL PURPOSES', sks: 3, semester: 1, category: 'PKPS' as const },
    { code: 'MD103', name: 'FUNDAMENTAL BIOMEDICAL SCIENCE III (FBS III)', sks: 4, semester: 2, category: 'PKPS' as const },
    { code: 'MD104', name: 'FUNDAMENTAL BIOMEDICAL SCIENCE IV (FBS IV)', sks: 4, semester: 2, category: 'PKPS' as const },
    { code: 'MD105', name: 'CHARACTER AND PROFESSIONAL DEVELOPMENT PROGRAM (CPDP) II', sks: 4, semester: 2, category: 'PKPS' as const },
    { code: 'MD201', name: 'MEDICAL SKILL PROGRAM (MSP) II', sks: 4, semester: 2, category: 'PKPS' as const },
    { code: 'MD300', name: 'HEMATO IMMUNOLOGY SYSTEM (HIS)', sks: 4, semester: 3, category: 'PKPS' as const },
    { code: 'MD106', name: 'CHARACTER AND PROFESSIONAL DEVELOPMENT PROGRAM (CPDP) III', sks: 4, semester: 3, category: 'PKPS' as const },
    { code: 'MD202', name: 'MEDICAL SKILL PROGRAM (MSP) III', sks: 4, semester: 3, category: 'PKPS' as const },
    { code: 'MD301', name: 'DERMATO MUSCULOSKELETAL SYSTEM (DMS)', sks: 4, semester: 3, category: 'PKPS' as const },
    { code: 'MD310', name: 'BASIC SPORT MEDICINE', sks: 4, semester: 4, category: 'PKPS' as const },
    { code: 'MD203', name: 'MEDICAL SKILL PROGRAM (MSP) IV', sks: 4, semester: 4, category: 'PKPS' as const },
    { code: 'MD302', name: 'ENDOCRINE AND METABOLIC SYSTEM (EMS)', sks: 4, semester: 4, category: 'PKPS' as const },
    { code: 'MD306', name: 'GASTROINTESTINAL SYSTEM (GIS)', sks: 4, semester: 4, category: 'PKPS' as const },
    { code: 'MD107', name: 'CHARACTER AND PROFESSIONAL DEVELOPMENT PROGRAM (CPDP) IV', sks: 4, semester: 5, category: 'PKPS' as const },
    { code: 'MD108', name: 'CHARACTER AND PROFESSIONAL DEVELOPMENT PROGRAM (CPDP) V', sks: 4, semester: 5, category: 'PKPS' as const },
    { code: 'MD205', name: 'MEDICAL SKILL PROGRAM (MSP) VI', sks: 4, semester: 5, category: 'PKPS' as const },
    { code: 'MD304', name: 'CARDIOVASCULAR SYSTEM (CVS)', sks: 4, semester: 5, category: 'PKPS' as const },
    { code: 'MD305', name: 'RESPIRATORY SYSTEM (RS)', sks: 4, semester: 5, category: 'PKPS' as const },
    { code: 'MD204', name: 'MEDICAL SKILL PROGRAM (MSP) V', sks: 4, semester: 6, category: 'PKPS' as const },
    { code: 'MD308', name: 'TROPICAL MEDICINE (TM)', sks: 4, semester: 6, category: 'PKPS' as const },
    { code: 'MD311', name: 'ADVANCE SPORT MEDICINE (ASM)', sks: 4, semester: 6, category: 'PKPS' as const },
    { code: 'MD315', name: 'Neuropsikiatri dan Sistem Indra Khusus', sks: 6, semester: 6, category: 'PKPS' as const },
    { code: 'MD309', name: 'REPRODUCTIVE SYSTEM (RPS)', sks: 4, semester: 7, category: 'PKPS' as const },
    { code: 'MD206', name: 'MEDICAL SKILL PROGRAM (MSP) VII', sks: 4, semester: 7, category: 'PKPS' as const },
    { code: 'MD307', name: 'GENITOURINARY SYSTEM (GUS)', sks: 4, semester: 7, category: 'PKPS' as const },
    { code: 'MD322', name: 'CARDIOVASCULAR SYSTEM (CVS)', sks: 4, semester: 5, category: 'PKPS' as const },
    { code: 'MD213', name: 'MEDICAL SKILL PROGRAM (MSP) VII', sks: 4, semester: 7, category: 'PKPS' as const },
    // PJK
    { code: 'PT503', name: 'KEWIRAUSAHAAN', sks: 3, semester: 4, category: 'PJK' as const },
  ];

  for (const course of courses) {
    await prisma.course.upsert({
      where: { code: course.code },
      update: {},
      create: course,
    });
  }

  // ============ 5. Seed Block Whitelist ============
  console.log('✅ Seeding block whitelist...');
  const whitelists = [
    { courseCode1: 'MD100', courseCode2: 'MD101', description: 'FBS I & FBS II (Semester 1) - boleh beririsan di hari, jam, dan ruangan yang sama' },
    { courseCode1: 'MD301', courseCode2: 'MD300', description: 'DMS & HIS (Semester 3) - boleh beririsan di hari, jam, dan ruangan yang sama' },
    { courseCode1: 'MD304', courseCode2: 'MD305', description: 'CVS & RS (Semester 5) - boleh beririsan di hari, jam, dan ruangan yang sama' },
    { courseCode1: 'MD307', courseCode2: 'MD309', description: 'GUS & RPS (Semester 7) - boleh beririsan di hari, jam, dan ruangan yang sama' },
  ];

  for (const wl of whitelists) {
    await prisma.blockWhitelist.upsert({
      where: {
        courseCode1_courseCode2: {
          courseCode1: wl.courseCode1,
          courseCode2: wl.courseCode2,
        },
      },
      update: {},
      create: wl,
    });
  }

  // ============ 6. Seed Semester ============
  console.log('📅 Seeding semester...');
  await prisma.semester.upsert({
    where: { name: 'Ganjil 2026/2027' },
    update: {},
    create: {
      name: 'Ganjil 2026/2027',
      year: '2026/2027',
      type: 'GANJIL',
      isActive: true,
      isPublished: true,
    },
  });

  const activeSemester = await prisma.semester.findFirst({ where: { isActive: true } });

  // ============ 7. Seed Schedules ============
  console.log('🗓️ Seeding schedules from markdown parser...');
  const schedulesJsonPath = path.join('D:', 'Website', 'Aplikasi', 'JADWAL RUANGAN FK', 'parser', 'schedules.json');
  
  if (fs.existsSync(schedulesJsonPath) && activeSemester) {
    const schedulesData = JSON.parse(fs.readFileSync(schedulesJsonPath, 'utf8'));
    
    // Helper to find room ID by fuzzy name
    const allRooms = await prisma.room.findMany();
    const findRoomIds = (roomNames: string[]) => {
      const ids: string[] = [];
      for (const rName of roomNames) {
        // e.g. "Ruang Tutorial 1", "Lab Act", "Ruang Kuliah 1"
        // Try exact match first
        let match = allRooms.find(r => r.name.toLowerCase() === rName.toLowerCase());
        if (!match) {
          // Try includes
          match = allRooms.find(r => rName.toLowerCase().includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(rName.toLowerCase()));
        }
        if (match) ids.push(match.id);
      }
      return [...new Set(ids)];
    };

    // Clear existing schedules for this semester to avoid duplicates during re-seeding
    await prisma.schedule.deleteMany({
      where: { semesterId: activeSemester.id }
    });

    for (const s of schedulesData) {
      if (!s.courseName || !s.day || !s.startTime || !s.endTime) continue;

      // Ensure course exists
      await prisma.course.upsert({
        where: { code: s.courseCode },
        update: {},
        create: {
          code: s.courseCode,
          name: s.courseName,
          sks: s.sks,
          semester: s.semester,
          category: 'PKPS'
        }
      });

      // Find lecturer IDs
      const lecturerIds: string[] = [];
      for (const lCode of s.lecturerCodes) {
        const lecturer = await prisma.lecturer.findUnique({ where: { code: lCode } });
        if (lecturer) lecturerIds.push(lecturer.id);
      }
      
      const roomIds = findRoomIds(s.roomNames);

      // Map Day string to Enum
      const dayEnumMap: Record<string, any> = {
        'SENIN': 'SENIN', 'SELASA': 'SELASA', 'RABU': 'RABU', 'KAMIS': 'KAMIS', 'JUMAT': 'JUMAT'
      };
      const dayEnum = dayEnumMap[s.day] || 'SENIN';

      await prisma.schedule.create({
        data: {
          course: { connect: { code: s.courseCode } },
          semester: { connect: { id: activeSemester.id } },
          classGroup: s.classGroup || 'A',
          day: dayEnum,
          startTime: s.startTime,
          endTime: s.endTime,
          scheduleRooms: {
            create: roomIds.map(roomId => ({
              roomId
            }))
          },
          scheduleLecturers: {
            create: lecturerIds.map(lecturerId => ({
              lecturerId
            }))
          }
        }
      });
    }
  } else {
    console.log('⚠️ schedules.json not found or no active semester. Skipping schedule seeding.');
  }

  console.log('✅ Seeding completed!');
  console.log('📊 Summary:');
  console.log(`   - Users: ${await prisma.user.count()}`);
  console.log(`   - Rooms: ${await prisma.room.count()}`);
  console.log(`   - Lecturers: ${await prisma.lecturer.count()}`);
  console.log(`   - Courses: ${await prisma.course.count()}`);
  console.log(`   - Semesters: ${await prisma.semester.count()}`);
  console.log(`   - Block Whitelists: ${await prisma.blockWhitelist.count()}`);
  console.log(`   - Schedules: ${await prisma.schedule.count()}`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
