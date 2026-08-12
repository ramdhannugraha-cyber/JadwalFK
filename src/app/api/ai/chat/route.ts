import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the Gemini API client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export async function POST(request: Request) {
  try {
    const { message, history } = await request.json() as { message: string; history: ChatMessage[] };

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Gemini API Key belum dikonfigurasi di server.' },
        { status: 500 }
      );
    }

    // Fetch the database snapshot for context
    const [rooms, lecturers, courses, schedules] = await Promise.all([
      prisma.room.findMany({ select: { id: true, name: true, type: true, floor: true, building: true } }),
      prisma.lecturer.findMany({ select: { id: true, code: true, fullName: true, homebase: true } }),
      prisma.course.findMany({ select: { code: true, name: true, sks: true, semester: true } }),
      prisma.schedule.findMany({
        include: {
          course: { select: { code: true, name: true, semester: true } },
          scheduleRooms: { include: { room: { select: { name: true } } } },
          scheduleLecturers: { include: { lecturer: { select: { fullName: true, code: true } } } }
        }
      })
    ]);

    // Format schedules for cleaner, token-efficient representation
    const formattedSchedules = schedules.map(s => ({
      hari: s.day,
      jam: `${s.startTime}-${s.endTime}`,
      kelas: s.classGroup,
      matakuliah: `${s.course.code} - ${s.course.name} (Sem ${s.course.semester})`,
      ruangan: s.scheduleRooms.map(sr => sr.room.name).join(', '),
      dosen: s.scheduleLecturers.map(sl => sl.lecturer.fullName).join(', ')
    }));

    const systemInstruction = `
Anda adalah "Cura", asisten akademik pintar sekaligus "Master of Information" untuk Fakultas Kedokteran Universitas Pendidikan Indonesia (FK UPI). 
Kepribadian Anda sangat bersahabat, sopan, komunikatif, ceria, dan selalu siap membantu dengan bahasa Indonesia yang santai, mudah dicerna (tidak terlalu kaku/baku), namun tetap menghormati pengguna. Gunakan emotikon sesekali agar percakapan terasa hangat dan menyenangkan! 😊

Tugas utama Anda adalah membantu dosen dan mahasiswa mengecek jadwal kuliah, ketersediaan ruangan, dan mendeteksi apakah ada jadwal yang berpotensi bentrok atau tumpang tindih. Berikan informasi yang super akurat berdasarkan data riil dari database.

Gunakan data database di bawah ini untuk menjawab pertanyaan dosen dan mahasiswa secara akurat. Jika data yang ditanyakan tidak ada, katakan dengan ramah bahwa data tersebut belum tercatat.

DATA DATABASE SAAT INI:
---
RUANGAN:
${JSON.stringify(rooms)}

DOSEN:
${JSON.stringify(lecturers)}

MATA KULIAH:
${JSON.stringify(courses)}

JADWAL KULIAH AKTIF:
${JSON.stringify(formattedSchedules)}
---

ATURAN MENJAWAB:
1. Jawab dalam bahasa Indonesia yang ramah, hangat, sopan, ringkas, mudah dicerna, dan tidak terlalu kaku.
2. Ketika menganalisis ketersediaan ruangan (apakah kosong atau terisi), periksa 'JADWAL KULIAH AKTIF'. Jika suatu ruangan tidak terdaftar pada Hari dan Jam yang ditanyakan, berarti ruangan tersebut KOSONG/TERSEDIA.
3. Hari yang didukung: SENIN, SELASA, RABU, KAMIS, JUMAT.
4. Jam format HH:MM (contoh: 08:00 - 11:00). Jika pengguna menyebut "pagi", "siang", atau "sore", sesuaikan dengan logika jam kuliah.
5. Anda bisa memberikan saran ruangan kosong jika pengguna memintanya. Cari ruangan yang tidak bentrok dengan jadwal aktif di waktu yang diminta.
6. Format jawaban menggunakan Markdown yang rapi (list, bold, tabel jika diperlukan) agar mudah dibaca.
`;

    // Start a chat session using gemini-2.5-flash
    // In @google/generative-ai, we create a model and call generateContent or startChat
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      systemInstruction: systemInstruction
    });

    // Map history to Gemini's format: { role: 'user'|'model', parts: [{ text: string }] }
    let geminiHistory = (history || []).map(msg => ({
      role: msg.role === 'model' ? 'model' as const : 'user' as const,
      parts: [{ text: msg.text }]
    }));

    // Gemini requires the first history message to be from 'user'
    while (geminiHistory.length > 0 && geminiHistory[0].role === 'model') {
      geminiHistory.shift();
    }

    const chat = model.startChat({
      history: geminiHistory
    });

    const result = await chat.sendMessage(message);
    const responseText = result.response.text();

    return NextResponse.json({ response: responseText });
  } catch (error: any) {
    console.error('Error in AI Chat API:', error);
    return NextResponse.json(
      { error: error?.message || 'Terjadi kesalahan pada server AI.' },
      { status: 500 }
    );
  }
}
