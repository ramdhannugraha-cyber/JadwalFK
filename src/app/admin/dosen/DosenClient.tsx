'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, Search, X, Users, BadgeInfo } from 'lucide-react';
import { toast } from 'sonner';
import { Lecturer } from '@/types';

export default function DosenClient({ initialLecturers }: { initialLecturers: Lecturer[] }) {
  const [lecturers, setLecturers] = useState<Lecturer[]>(initialLecturers);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingLecturer, setEditingLecturer] = useState<Lecturer | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    fullName: '',
    homebase: 'Kedokteran',
  });

  const filteredLecturers = lecturers.filter(lect => 
    lect.fullName.toLowerCase().includes(search.toLowerCase()) || 
    lect.code.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenModal = (lecturer?: Lecturer) => {
    if (lecturer) {
      setEditingLecturer(lecturer);
      setFormData({
        code: lecturer.code,
        fullName: lecturer.fullName,
        homebase: lecturer.homebase,
      });
    } else {
      setEditingLecturer(null);
      setFormData({
        code: '',
        fullName: '',
        homebase: 'Kedokteran',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const method = editingLecturer ? 'PUT' : 'POST';
      const body = editingLecturer ? { id: editingLecturer.id, ...formData } : formData;

      const res = await fetch('/api/lecturers', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        if (editingLecturer) {
          setLecturers(lecturers.map(l => l.id === editingLecturer.id ? data : l));
          toast.success('Dosen berhasil diupdate');
        } else {
          setLecturers([...lecturers, data]);
          toast.success('Dosen berhasil ditambahkan');
        }
        setShowModal(false);
      } else {
        toast.error(data.error || 'Terjadi kesalahan');
      }
    } catch (error) {
      toast.error('Gagal menghubungi server');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Yakin ingin menghapus dosen ${name}?`)) return;

    try {
      const res = await fetch(`/api/lecturers?id=${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (res.ok) {
        setLecturers(lecturers.filter(l => l.id !== id));
        toast.success('Dosen berhasil dihapus');
      } else {
        toast.error(data.error || 'Gagal menghapus dosen');
      }
    } catch (error) {
      toast.error('Gagal menghubungi server');
    }
  };

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Master Dosen</h1>
          <p className="text-slate-500 mt-1">Kelola data dosen pengampu, kode pengenal, beserta homebase departemen.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()} 
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm shadow-blue-600/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus size={16} /> Tambah Dosen Baru
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Cari kode atau nama dosen..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="p-4 w-16 text-center">No</th>
                <th className="p-4 w-36">Kode Dosen</th>
                <th className="p-4">Nama Lengkap</th>
                <th className="p-4">Homebase / Departemen</th>
                <th className="p-4 w-28 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredLecturers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-slate-400">
                    <Users size={40} className="mx-auto mb-3 opacity-20 text-blue-500" />
                    <p className="text-sm font-semibold text-slate-500">Tidak ada data dosen ditemukan</p>
                  </td>
                </tr>
              ) : (
                filteredLecturers.map((lect, idx) => (
                  <tr key={lect.id} className="hover:bg-slate-50/70 transition-colors border-b border-slate-100 group">
                    <td className="p-4 text-slate-500 text-sm text-center font-medium">{idx + 1}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {lect.code}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-800 text-sm">{lect.fullName}</td>
                    <td className="p-4 text-slate-600 text-sm font-semibold">{lect.homebase}</td>
                    <td className="p-4">
                      <div className="flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                        <button 
                          onClick={() => handleOpenModal(lect)} 
                          className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-md transition-colors cursor-pointer border border-blue-100 shadow-sm"
                          title="Edit Dosen"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(lect.id, lect.fullName)} 
                          className="p-1.5 text-red-600 bg-red-50 hover:bg-red-600 hover:text-white rounded-md transition-colors cursor-pointer border border-red-100 shadow-sm"
                          title="Hapus Dosen"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col border border-slate-150 animate-in zoom-in duration-200">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-bold text-slate-800">
                {editingLecturer ? 'Edit Data Dosen' : 'Tambah Dosen Baru'}
              </h2>
              <button 
                onClick={() => setShowModal(false)} 
                className="text-slate-400 hover:text-slate-700 bg-white p-1.5 rounded-md border shadow-sm cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kode Dosen</label>
                <input 
                  type="text" 
                  value={formData.code}
                  onChange={e => setFormData({...formData, code: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  placeholder="Contoh: DSN001"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nama Lengkap beserta Gelar</label>
                <input 
                  type="text" 
                  value={formData.fullName}
                  onChange={e => setFormData({...formData, fullName: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  placeholder="Contoh: Dr. dr. Budi Santoso, Sp.PD"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Homebase / Departemen</label>
                <input 
                  type="text" 
                  value={formData.homebase}
                  onChange={e => setFormData({...formData, homebase: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  placeholder="Contoh: Ilmu Penyakit Dalam"
                  required
                />
              </div>
              
              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-2">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="px-5 py-2 text-slate-600 bg-white border border-slate-200 rounded-lg text-sm font-bold hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all"
                >
                  {loading ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
