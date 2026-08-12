import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSchedule } from '@/lib/conflict-engine';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { Type } from '@google/genai';

export const maxDuration = 60; // Allow up to 60s for Vercel/Next.js function

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const semesterId = formData.get('semesterId') as string;

    if (!file) {
      return NextResponse.json({ error: 'Tidak ada file yang diunggah' }, { status: 400 });
    }
    if (!semesterId) {
      return NextResponse.json({ error: 'Semester tidak valid' }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Convert File to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Save to temp file because @google/genai currently prefers paths for file uploads
    const tempDir = os.tmpdir();
    const fileExtension = file.name.includes('.') ? file.name.split('.').pop() : 'tmp';
    const tempFilePath = path.join(tempDir, `${uuidv4()}.${fileExtension}`);
    
    fs.writeFileSync(tempFilePath, buffer);

    try {
      // @ts-ignore: @google/genai types might be slightly different in versions
      const uploadResult = await (ai.files.upload as any)({
        file: tempFilePath,
        mimeType: file.type || 'application/pdf',
      });

      // 2. Fetch reference data for validation
      const courses = await prisma.course.findMany({ select: { code: true, name: true, category: true, sks: true } });
      const rooms = await prisma.room.findMany({ select: { name: true, type: true } });
      const lecturers = await prisma.lecturer.findMany({ select: { code: true, fullName: true, id: true } });

      const courseNames = courses.map(c => `${c.code}: ${c.name}`).join('\n');
      const roomNames = rooms.map(r => r.name).join('\n');
      const lecturerNames = lecturers.map(l => `${l.code}: ${l.fullName}`).join('\n');

      // 3. Prompt Gemini to extract structured schedule data
      const prompt = `Anda adalah asisten data entry jadwal akademik yang teliti. 
Tugas Anda adalah mengekstrak jadwal perkuliahan dari dokumen terlampir ke dalam format JSON terstruktur.
Referensi Data Tersedia (Gunakan untuk mencocokkan Nama/Kode):
Daftar Mata Kuliah:
${courseNames}

Daftar Ruangan:
${roomNames}

Daftar Dosen:
${lecturerNames}

Ekstrak setiap jadwal pertemuan (termasuk jadwal gabungan jika ada beberapa kelas di satu ruangan yang sama pada waktu yang sama) ke dalam format berikut. Jika jadwal gabungan, buat 1 entri untuk masing-masing kelas. 
Format Waktu harus HH:MM (contoh 07:00, 13:00).
Hari harus menggunakan format bahasa indonesia huruf kapital (SENIN, SELASA, RABU, KAMIS, JUMAT, SABTU, MINGGU).
Pastikan kode dan nama mengikuti referensi data sebaik mungkin.
Abaikan baris yang tidak memuat info jadwal spesifik (seperti header tabel/kosong).

Berikan output JSON murni (array of objects).`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              { fileData: { fileUri: uploadResult.uri, mimeType: uploadResult.mimeType } },
              { text: prompt }
            ]
          }
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            description: "Daftar jadwal yang diekstrak",
            items: {
              type: Type.OBJECT,
              properties: {
                courseCode: { type: Type.STRING, description: "Kode Mata Kuliah yang sesuai referensi" },
                courseName: { type: Type.STRING, description: "Nama Mata Kuliah" },
                classGroup: { type: Type.STRING, description: "Grup Kelas, contoh: KED-1A atau A, B, C" },
                day: { type: Type.STRING, description: "Hari (SENIN/SELASA/dll)" },
                startTime: { type: Type.STRING, description: "Waktu mulai (HH:MM)" },
                endTime: { type: Type.STRING, description: "Waktu selesai (HH:MM)" },
                roomNames: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Daftar nama ruangan" },
                lecturerCodes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Daftar kode dosen pengampu (jika ada)" }
              },
              required: ["courseCode", "classGroup", "day", "startTime", "endTime", "roomNames"]
            }
          }
        }
      });

      const extractedDataText = response.text;
      if (!extractedDataText) throw new Error("Gagal mendapatkan respons teks dari Gemini");
      
      const parsedData = JSON.parse(extractedDataText);
      
      if (uploadResult.name) {
        await ai.files.delete({ name: uploadResult.name });
      }

      // 4. Validate and map the data to the internal format
      const mappedSchedules = [];
      const notFoundErrors = [];

      for (let i = 0; i < parsedData.length; i++) {
        const item = parsedData[i];
        
        // Find course
        const matchedCourse = courses.find(c => c.code === item.courseCode || c.name.toLowerCase().includes(item.courseName.toLowerCase()));
        if (!matchedCourse) {
          notFoundErrors.push(`Mata Kuliah tidak ditemukan: ${item.courseCode || ''} - ${item.courseName || ''}`);
          continue;
        }

        // Find rooms
        const matchedRooms = [];
        for (const rn of item.roomNames || []) {
          const matchedR = rooms.find(r => r.name.toLowerCase() === rn.toLowerCase() || rn.toLowerCase().includes(r.name.toLowerCase()));
          if (matchedR) matchedRooms.push(matchedR.name);
          else notFoundErrors.push(`Ruangan tidak ditemukan: ${rn}`);
        }

        // Find lecturers
        const matchedLecturers = [];
        if (item.lecturerCodes) {
          for (const lc of item.lecturerCodes) {
            const matchedL = lecturers.find(l => l.code === lc || l.fullName.toLowerCase().includes(lc.toLowerCase()));
            if (matchedL) matchedLecturers.push(matchedL.id);
            else notFoundErrors.push(`Dosen tidak ditemukan: ${lc}`);
          }
        }

        if (matchedRooms.length > 0) {
          mappedSchedules.push({
            tempId: `ai-${Date.now()}-${i}`,
            courseCode: matchedCourse.code,
            courseName: matchedCourse.name,
            classGroup: item.classGroup,
            day: item.day,
            startTime: item.startTime,
            endTime: item.endTime,
            roomNames: matchedRooms,
            lecturerIds: matchedLecturers
          });
        }
      }

      // 5. Run conflict check against existing schedules in database
      const validSchedules: any[] = [];
      const conflictSchedules: any[] = [];
      const dbRooms = await prisma.room.findMany();
      const dbCourses = await prisma.course.findMany();
      
      for (const item of mappedSchedules) {
        const roomIds = item.roomNames.map((rn: string) => dbRooms.find(r => r.name === rn)?.id).filter(Boolean) as string[];
        const courseId = dbCourses.find(c => c.code === item.courseCode)?.id as string;
        
        try {
          // Check for exact duplicate in database (bypass if already exists)
          const isDuplicate = await prisma.schedule.findFirst({
            where: {
              semesterId,
              courseId,
              classGroup: item.classGroup,
              day: item.day as any,
              startTime: item.startTime,
              endTime: item.endTime
            }
          });

          if (isDuplicate) {
            continue; // Bypass this schedule
          }

          // Verify against existing DB schedules
          const conflict = await validateSchedule({
            day: item.day as any,
            startTime: item.startTime,
            endTime: item.endTime,
            roomIds: roomIds,
            lecturerIds: item.lecturerIds,
            semesterId: semesterId,
            courseId: courseId,
            classGroup: item.classGroup
          });
          
          if (!conflict.isValid) {
            conflictSchedules.push({ ...item, conflictMessage: conflict.conflicts[0].message });
          } else {
            // Check self-conflicts within the mappedSchedules batch
            const selfConflictRoom = validSchedules.find(vs => 
              vs.day === item.day &&
              (
                (item.startTime >= vs.startTime && item.startTime < vs.endTime) ||
                (item.endTime > vs.startTime && item.endTime <= vs.endTime) ||
                (item.startTime <= vs.startTime && item.endTime >= vs.endTime)
              ) &&
              vs.roomNames.some((r: string) => item.roomNames.includes(r)) &&
              vs.courseCode !== item.courseCode
            );

            if (selfConflictRoom) {
              conflictSchedules.push({ ...item, conflictMessage: `Bentrok (File Internal): Ruangan terpakai oleh ${selfConflictRoom.courseName} (${selfConflictRoom.classGroup})` });
              continue;
            }

            validSchedules.push(item);
          }
        } catch (err: any) {
           conflictSchedules.push({ ...item, conflictMessage: err.message });
        }
      }

      return NextResponse.json({
        totalExtracted: parsedData.length,
        mapped: mappedSchedules.length,
        notFoundErrors: Array.from(new Set(notFoundErrors)),
        valid: validSchedules,
        conflicts: conflictSchedules
      });

    } finally {
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
    }
  } catch (error: any) {
    console.error('AI Import Error:', error);
    return NextResponse.json(
      { error: 'Gagal memproses file dengan AI: ' + error.message },
      { status: 500 }
    );
  }
}
