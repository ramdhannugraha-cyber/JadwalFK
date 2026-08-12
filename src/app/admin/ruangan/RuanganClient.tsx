'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, Search, X, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { Room } from '@/types';

export default function RuanganClient({ initialRooms }: { initialRooms: Room[] }) {
  const [rooms, setRooms] = useState<Room[]>(initialRooms);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    type: 'RUANG_KULIAH',
    floor: '',
    building: 'Gedung Fakultas Kedokteran UPI',
    capacity: '',
  });

  const filteredRooms = rooms.filter(room => 
    room.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenModal = (room?: Room) => {
    if (room) {
      setEditingRoom(room);
      setFormData({
        name: room.name,
        type: room.type,
        floor: room.floor,
        building: room.building,
        capacity: room.capacity ? room.capacity.toString() : '',
      });
    } else {
      setEditingRoom(null);
      setFormData({
        name: '',
        type: 'RUANG_KULIAH',
        floor: '',
        building: 'Gedung Fakultas Kedokteran UPI',
        capacity: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const method = editingRoom ? 'PUT' : 'POST';
      const body = editingRoom ? { id: editingRoom.id, ...formData } : formData;

      const res = await fetch('/api/rooms', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        if (editingRoom) {
          setRooms(rooms.map(r => r.id === editingRoom.id ? data : r));
          toast.success('Ruangan berhasil diupdate');
        } else {
          setRooms([...rooms, data]);
          toast.success('Ruangan berhasil ditambahkan');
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
    if (!confirm(`Yakin ingin menghapus ruangan ${name}?`)) return;

    try {
      const res = await fetch(`/api/rooms?id=${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (res.ok) {
        setRooms(rooms.filter(r => r.id !== id));
        toast.success('Ruangan berhasil dihapus');
      } else {
        toast.error(data.error || 'Gagal menghapus ruangan');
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
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Master Ruangan</h1>
          <p className="text-slate-500 mt-1">Kelola data ruangan kuliah, tutorial, laboratorium, dan kapasitas kelas.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()} 
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm shadow-blue-600/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus size={16} /> Tambah Ruangan Baru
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
              placeholder="Cari nama ruangan..." 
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
                <th className="p-4">Nama Ruangan</th>
                <th className="p-4">Jenis</th>
                <th className="p-4">Lantai</th>
                <th className="p-4">Kapasitas</th>
                <th className="p-4 w-28 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400">
                    <Building2 size={40} className="mx-auto mb-3 opacity-20 text-blue-500" />
                    <p className="text-sm font-semibold text-slate-500">Tidak ada data ruangan ditemukan</p>
                  </td>
                </tr>
              ) : (
                filteredRooms.map((room, idx) => (
                  <tr key={room.id} className="hover:bg-slate-50/70 transition-colors border-b border-slate-100 group">
                    <td className="p-4 text-slate-500 text-sm text-center font-medium">{idx + 1}</td>
                    <td className="p-4 font-bold text-slate-800 text-sm">{room.name}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${
                        room.type === 'RUANG_KULIAH' 
                          ? 'bg-blue-50 text-blue-700 border-blue-100' 
                          : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }`}>
                        {room.type === 'RUANG_KULIAH' ? 'Ruang Kuliah / Tutor' : 'Laboratorium / Skills'}
                      </span>
                    </td>
                    <td className="p-4 text-slate-650 text-sm font-semibold">{room.floor}</td>
                    <td className="p-4 text-slate-600 text-sm font-medium">{room.capacity ? `${room.capacity} orang` : '-'}</td>
                    <td className="p-4">
                      <div className="flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                        <button 
                          onClick={() => handleOpenModal(room)} 
                          className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-md transition-colors cursor-pointer border border-blue-100 shadow-sm"
                          title="Edit Ruangan"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(room.id, room.name)} 
                          className="p-1.5 text-red-600 bg-red-50 hover:bg-red-600 hover:text-white rounded-md transition-colors cursor-pointer border border-red-100 shadow-sm"
                          title="Hapus Ruangan"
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
                {editingRoom ? 'Edit Data Ruangan' : 'Tambah Ruangan Baru'}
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
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nama Ruangan</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  placeholder="Contoh: R. Kuliah 03 atau Skills Lab 01"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Jenis Ruangan</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold cursor-pointer"
                >
                  <option value="RUANG_KULIAH">Ruang Kuliah / Tutorial</option>
                  <option value="LABORATORIUM">Laboratorium / Skill's Lab</option>
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Lantai</label>
                  <input 
                    type="text" 
                    value={formData.floor}
                    onChange={e => setFormData({...formData, floor: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                    placeholder="Contoh: Lantai 3"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kapasitas (Orang)</label>
                  <input 
                    type="number" 
                    value={formData.capacity}
                    onChange={e => setFormData({...formData, capacity: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                    placeholder="Contoh: 40"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nama Gedung</label>
                <input 
                  type="text" 
                  value={formData.building}
                  onChange={e => setFormData({...formData, building: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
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
