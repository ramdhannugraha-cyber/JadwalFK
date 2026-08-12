import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('logo') as File;

    if (!file) {
      return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadPath = path.join(process.cwd(), 'public', 'logo-fk-upi.png');
    
    fs.writeFileSync(uploadPath, buffer);

    return NextResponse.json({ success: true, url: '/logo-fk-upi.png?t=' + Date.now() });
  } catch (error: any) {
    console.error('Logo upload error:', error);
    return NextResponse.json({ error: 'Gagal mengunggah logo' }, { status: 500 });
  }
}
