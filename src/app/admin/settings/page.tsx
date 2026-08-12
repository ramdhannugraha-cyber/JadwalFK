'use client';

import React, { useState, useEffect } from 'react';
import { Upload, RefreshCw, Check, Image as ImageIcon, Settings } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const [logoUrl, setLogoUrl] = useState<string>('/logo-fk-upi.png');
  const [uploading, setUploading] = useState(false);
  const [logoExists, setLogoExists] = useState(false);

  // Check if custom logo exists on mount
  useEffect(() => {
    const checkLogo = async () => {
      try {
        const res = await fetch('/logo-fk-upi.png', { method: 'HEAD' });
        if (res.ok) {
          setLogoExists(true);
          setLogoUrl('/logo-fk-upi.png?t=' + Date.now());
        } else {
          setLogoExists(false);
          // Default UPI logo URL
          setLogoUrl('https://upload.wikimedia.org/wikipedia/commons/d/d7/Logo_Universitas_Pendidikan_Indonesia.svg');
        }
      } catch {
        setLogoExists(false);
        setLogoUrl('https://upload.wikimedia.org/wikipedia/commons/d/d7/Logo_Universitas_Pendidikan_Indonesia.svg');
      }
    };
    checkLogo();
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    if (!file.type.startsWith('image/')) {
      toast.error('File harus berupa gambar (PNG, JPG, SVG)');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('logo', file);

    try {
      const res = await fetch('/api/settings/logo', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah logo');
      }

      setLogoUrl(data.url);
      setLogoExists(true);
      toast.success('Logo FK UPI berhasil diperbarui!');
      
      // Dispatch custom event to update sidebar logo in real time
      window.dispatchEvent(new Event('logo-updated'));
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Terjadi kesalahan saat mengunggah.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-1 mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">Pengaturan Sistem</h1>
        <p className="text-sm text-slate-500">
          Sesuaikan logo fakultas, visualisasi warna, dan periksa detail status engine Smart Scheduling.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Logo Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
              <ImageIcon size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Logo Fakultas / Institusi</h3>
              <p className="text-xs text-slate-400 font-medium">Ubah logo yang tampil di Sidebar dan Halaman Publik</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 p-5 bg-slate-50/50 border border-slate-200 rounded-xl">
            {/* Logo Preview */}
            <div className="w-24 h-24 rounded-xl bg-white border border-slate-250 flex items-center justify-center p-3 shrink-0 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt="Logo Preview"
                className="max-w-full max-h-full object-contain"
                onError={() => {
                  setLogoUrl('https://upload.wikimedia.org/wikipedia/commons/d/d7/Logo_Universitas_Pendidikan_Indonesia.svg');
                }}
              />
            </div>

            <div className="flex-1 flex flex-col gap-3 w-full">
              <div className="text-xs font-bold text-slate-500">
                <span className="font-bold text-slate-700">Status:</span>{' '}
                {logoExists ? (
                  <span className="text-emerald-700 font-bold inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-100 rounded">
                    <Check size={12} /> Logo Kustom Aktif
                  </span>
                ) : (
                  <span className="text-amber-700 font-bold inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-100 rounded">
                    Logo Default (UPI)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold py-2.5 px-4 flex items-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/10 transition-colors">
                  {uploading ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  {uploading ? 'Mengunggah...' : 'Unggah Logo Baru'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal font-medium">
                Disarankan menggunakan file PNG transparan berukuran persegi (min. 200x200px) untuk hasil visual terbaik.
              </p>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-6">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
              <Settings size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Informasi Aplikasi</h3>
              <p className="text-xs text-slate-400 font-medium">Informasi rincian engine dan status backend</p>
            </div>
          </div>

          <div className="space-y-4 text-sm flex-1 flex flex-col justify-center">
            <div className="flex justify-between py-2.5 border-b border-slate-100 font-medium">
              <span className="text-slate-500">Nama Aplikasi</span>
              <span className="font-bold text-slate-800">Smart Scheduling FK UPI</span>
            </div>
            <div className="flex justify-between py-2.5 border-b border-slate-100 font-medium">
              <span className="text-slate-500">Versi</span>
              <span className="font-bold text-slate-800">1.0.0 (Premium Rebuild)</span>
            </div>
            <div className="flex justify-between py-2.5 border-b border-slate-100 font-medium">
              <span className="text-slate-500">Database Engine</span>
              <span className="font-bold text-slate-800">SQLite (prisma-client)</span>
            </div>
            <div className="flex justify-between py-2.5 font-medium">
              <span className="text-slate-500">AI Model Active</span>
              <span className="font-bold text-blue-600">Gemini 2.5 Flash</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
