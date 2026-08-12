'use client';

import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle, AlertTriangle, FileType2, Loader2, Sparkles, X, ChevronRight, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Semester } from '@/types';

interface SmartImportAIProps {
  semesters: Semester[];
  onImportSuccess: () => void;
}

export default function SmartImportAI({ semesters, onImportSuccess }: SmartImportAIProps) {
  const [selectedSemester, setSelectedSemester] = useState<string>(semesters.length > 0 ? semesters[0].id : '');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'valid' | 'invalid'>('valid');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return toast.error('Pilih file terlebih dahulu');
    if (!selectedSemester) return toast.error('Pilih semester tujuan');

    setIsAnalyzing(true);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('semesterId', selectedSemester);

    try {
      const res = await fetch('/api/schedules/ai-import', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Terjadi kesalahan saat parsing file');
      }

      setResult(data);
      if (data.conflicts.length > 0) {
        setActiveTab('invalid');
      } else {
        setActiveTab('valid');
      }
      toast.success(`Berhasil memproses file! Ditemukan ${data.valid.length} jadwal valid dan ${data.conflicts.length} jadwal bentrok.`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveValid = async () => {
    if (!result || result.valid.length === 0) {
      return toast.error('Tidak ada jadwal valid yang bisa disimpan');
    }

    setIsSaving(true);
    try {
      // Loop over the valid schedules and hit the batch execute endpoint
      // We haven't created the batch execute endpoint specifically for AI yet, but we will.
      const res = await fetch('/api/schedules/ai-batch-execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: result.valid, semesterId: selectedSemester })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Gagal menyimpan batch jadwal');
      }
      
      toast.success('Jadwal berhasil disimpan!');
      setResult(null);
      setFile(null);
      onImportSuccess();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-gradient-to-r from-blue-600 to-[#005396] rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Sparkles size={120} />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
            <Sparkles size={24} className="text-blue-200" />
            Smart Import AI
          </h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            Unggah dokumen jadwal (PDF, Excel, Word). Asisten AI akan secara otomatis membaca teks, memetakan ke database, dan mendeteksi bentrok jadwal sebelum disimpan.
          </p>
        </div>
      </div>

      {!result && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="max-w-xs">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Semester Tujuan</label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:outline-none focus:border-blue-500"
            >
              {semesters.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.year})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Unggah File Jadwal</label>
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                isDragging ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50'
              }`}
            >
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.xlsx,.xls,.csv,.doc,.docx" />
              
              {file ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-sm">
                    <FileType2 size={32} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">{file.name}</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mb-4">
                    <UploadCloud size={32} />
                  </div>
                  <p className="text-sm font-bold text-slate-700 mb-1">Klik atau seret file ke area ini</p>
                  <p className="text-xs text-slate-400">Mendukung PDF, Excel (XLSX/CSV), dan Word</p>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              onClick={handleAnalyze}
              disabled={!file || isAnalyzing}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all active:scale-95 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isAnalyzing ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {isAnalyzing ? 'AI Sedang Menganalisis...' : 'Mulai Analisis AI'}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-300">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Hasil Analisis AI</h3>
              <p className="text-sm text-slate-500 mt-1">
                Berhasil mengekstrak {result.totalExtracted} jadwal. {result.mapped} berhasil dipetakan ke database.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => { setResult(null); setFile(null); }}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors"
              >
                Upload Ulang
              </button>
              <button
                onClick={handleSaveValid}
                disabled={isSaving || result.valid.length === 0}
                className="px-5 py-2 bg-[#005396] hover:bg-[#00407a] text-white rounded-lg text-xs font-bold transition-all shadow-sm shadow-blue-900/20 active:scale-95 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Simpan Jadwal Valid ({result.valid.length})
              </button>
            </div>
          </div>

          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab('valid')}
              className={`flex-1 py-4 text-sm font-bold border-b-2 flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'valid' ? 'border-emerald-500 text-emerald-700 bg-emerald-50/50' : 'border-transparent text-slate-500 hover:bg-slate-50'
              }`}
            >
              <CheckCircle size={18} className={activeTab === 'valid' ? 'text-emerald-500' : ''} />
              Jadwal Valid Siap Simpan ({result.valid.length})
            </button>
            <button
              onClick={() => setActiveTab('invalid')}
              className={`flex-1 py-4 text-sm font-bold border-b-2 flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'invalid' ? 'border-red-500 text-red-700 bg-red-50/50' : 'border-transparent text-slate-500 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle size={18} className={activeTab === 'invalid' ? 'text-red-500' : ''} />
              Terdeteksi Bentrok ({result.conflicts.length})
            </button>
          </div>

          <div className="p-0 max-h-[500px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Mata Kuliah & Kelas</th>
                  <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Waktu</th>
                  <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Ruangan</th>
                  <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {(activeTab === 'valid' ? result.valid : result.conflicts).map((item: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-800">{item.courseName}</div>
                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{item.courseCode}</span>
                        <span>Kelas {item.classGroup}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-700">{item.day}</div>
                      <div className="text-xs text-slate-500 mt-1">{item.startTime} - {item.endTime}</div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-wrap gap-1">
                        {item.roomNames.map((rn: string) => (
                          <span key={rn} className="px-2 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded border border-blue-100">
                            {rn}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-6 max-w-[250px]">
                      {activeTab === 'valid' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                          <CheckCircle size={12} /> Valid
                        </span>
                      ) : (
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                            <AlertTriangle size={12} /> Bentrok
                          </span>
                          <p className="text-[10px] text-red-600 font-semibold leading-tight line-clamp-2" title={item.conflictMessage}>
                            {item.conflictMessage}
                          </p>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                
                {(activeTab === 'valid' && result.valid.length === 0) && (
                  <tr><td colSpan={4} className="py-12 text-center text-slate-400 font-medium">Tidak ada jadwal valid</td></tr>
                )}
                {(activeTab === 'invalid' && result.conflicts.length === 0) && (
                  <tr><td colSpan={4} className="py-12 text-center text-slate-400 font-medium">Luar biasa! Tidak ada jadwal yang bentrok.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          
          {result.notFoundErrors && result.notFoundErrors.length > 0 && (
            <div className="p-6 bg-amber-50 border-t border-amber-200">
              <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                <AlertTriangle size={14} /> Peringatan: Data Tidak Ditemukan
              </h4>
              <ul className="list-disc pl-5 text-[11px] text-amber-700 space-y-1">
                {result.notFoundErrors.map((err: string, i: number) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
