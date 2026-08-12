'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, Search, X, Filter, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import { Course } from '@/types';

export default function KurikulumClient({ initialCourses }: { initialCourses: Course[] }) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    sks: '2',
    semester: '1',
    category: 'PKPS',
  });

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.name.toLowerCase().includes(search.toLowerCase()) || 
                          course.code.toLowerCase().includes(search.toLowerCase());
    const matchesSemester = semesterFilter === 'all' || course.semester.toString() === semesterFilter;
    const matchesCategory = categoryFilter === 'all' || course.category === categoryFilter;
    return matchesSearch && matchesSemester && matchesCategory;
  });

  const handleOpenModal = (course?: Course) => {
    if (course) {
      setEditingCourse(course);
      setFormData({
        code: course.code,
        name: course.name,
        sks: course.sks.toString(),
        semester: course.semester.toString(),
        category: course.category,
      });
    } else {
      setEditingCourse(null);
      setFormData({
        code: '',
        name: '',
        sks: '2',
        semester: '1',
        category: 'PKPS',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const method = editingCourse ? 'PUT' : 'POST';
      const body = editingCourse ? { id: editingCourse.id, ...formData } : formData;

      const res = await fetch('/api/courses', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        if (editingCourse) {
          setCourses(courses.map(c => c.id === editingCourse.id ? data : c));
          toast.success('Mata kuliah berhasil diupdate');
        } else {
          setCourses([...courses, data]);
          toast.success('Mata kuliah berhasil ditambahkan');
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
    if (!confirm(`Yakin ingin menghapus mata kuliah ${name}?`)) return;

    try {
      const res = await fetch(`/api/courses?id=${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (res.ok) {
        setCourses(courses.filter(c => c.id !== id));
        toast.success('Mata kuliah berhasil dihapus');
      } else {
        toast.error(data.error || 'Gagal menghapus mata kuliah');
      }
    } catch (error) {
      toast.error('Gagal menghubungi server');
    }
  };

  const categoryLabels: Record<string, string> = {
    'PKKA21': 'Kompetensi Kedokteran (PKKA21)',
    'PKL': 'Keahlian Lainnya (PKL)',
    'PKPS': 'Keahlian Program Studi (PKPS)',
    'PJK': 'Pendidikan Jarak Jauh (PJK)'
  };

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Master Kurikulum</h1>
          <p className="text-slate-500 mt-1">Kelola data mata kuliah kurikulum, jumlah SKS, pengelompokan semester, dan blok kategori.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()} 
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm shadow-blue-600/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus size={16} /> Tambah MK Baru
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row items-center gap-4 bg-slate-50/50">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Cari nama atau kode mata kuliah..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <div className="relative w-full sm:w-[180px]">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                value={semesterFilter}
                onChange={e => setSemesterFilter(e.target.value)}
                className="w-full pl-10 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold cursor-pointer appearance-none"
              >
                <option value="all">Semua Semester</option>
                {[1,2,3,4,5,6,7,8].map(s => (
                  <option key={s} value={s.toString()}>Semester {s}</option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none font-medium">▼</div>
            </div>

            <div className="relative w-full sm:w-[240px]">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="w-full pl-10 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold cursor-pointer appearance-none truncate"
              >
                <option value="all">Semua Kategori</option>
                <option value="PKKA21">Kompetensi Kedokteran (PKKA21)</option>
                <option value="PKL">Keahlian Lainnya (PKL)</option>
                <option value="PKPS">Keahlian Program Studi (PKPS)</option>
                <option value="PJK">Pendidikan Jarak Jauh (PJK)</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none font-medium">▼</div>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="p-4 w-16 text-center">No</th>
                <th className="p-4 w-32">Kode MK</th>
                <th className="p-4">Nama Mata Kuliah</th>
                <th className="p-4 text-center w-20">SKS</th>
                <th className="p-4 text-center w-28">Semester</th>
                <th className="p-4">Kategori</th>
                <th className="p-4 w-28 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <BookOpen size={40} className="mx-auto mb-3 opacity-20 text-blue-500" />
                    <p className="text-sm font-semibold text-slate-500">Tidak ada data mata kuliah ditemukan</p>
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course, idx) => (
                  <tr key={course.id} className="hover:bg-slate-50/70 transition-colors border-b border-slate-100 group">
                    <td className="p-4 text-slate-500 text-sm text-center font-medium">{idx + 1}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {course.code}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-800 text-sm">{course.name}</td>
                    <td className="p-4 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-100 text-xs">
                        {course.sks}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100">
                        Smtr {course.semester}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${
                        course.category === 'PKKA21' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                          : course.category === 'PKPS'
                            ? 'bg-blue-50 text-blue-700 border-blue-100'
                            : course.category === 'PKL'
                              ? 'bg-purple-50 text-purple-700 border-purple-100'
                              : 'bg-amber-50 text-amber-700 border-amber-100'
                      }`}>
                        {categoryLabels[course.category] || course.category}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                        <button 
                          onClick={() => handleOpenModal(course)} 
                          className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-md transition-colors cursor-pointer border border-blue-100 shadow-sm"
                          title="Edit Mata Kuliah"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(course.id, course.name)} 
                          className="p-1.5 text-red-600 bg-red-50 hover:bg-red-600 hover:text-white rounded-md transition-colors cursor-pointer border border-red-100 shadow-sm"
                          title="Hapus Mata Kuliah"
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
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col border border-slate-150 animate-in zoom-in duration-200">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-bold text-slate-800">
                {editingCourse ? 'Edit Data Mata Kuliah' : 'Tambah Mata Kuliah Baru'}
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
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kode Mata Kuliah</label>
                <input 
                  type="text" 
                  value={formData.code}
                  onChange={e => setFormData({...formData, code: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  placeholder="Contoh: KU101"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nama Mata Kuliah</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  placeholder="Contoh: Anatomi Dasar"
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">SKS</label>
                  <input 
                    type="number" 
                    min="1" max="10"
                    value={formData.sks}
                    onChange={e => setFormData({...formData, sks: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Semester Target</label>
                  <select 
                    value={formData.semester}
                    onChange={e => setFormData({...formData, semester: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold cursor-pointer"
                  >
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kategori / Blok</label>
                <select 
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold cursor-pointer"
                >
                  <option value="PKKA21">Kompetensi Kedokteran (PKKA21)</option>
                  <option value="PKL">Keahlian Lainnya (PKL)</option>
                  <option value="PKPS">Keahlian Program Studi (PKPS)</option>
                  <option value="PJK">Pendidikan Jarak Jauh (PJK)</option>
                </select>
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
