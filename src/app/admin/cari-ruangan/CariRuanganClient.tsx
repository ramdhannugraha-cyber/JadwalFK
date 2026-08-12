'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  Search, 
  MapPin, 
  Users, 
  Calendar, 
  Clock, 
  X, 
  Check, 
  Tv, 
  Wifi, 
  Grid, 
  List, 
  Eye, 
  Sparkles,
  Bookmark,
  CheckCircle,
  HelpCircle,
  XCircle,
  AlertCircle,
  ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';
import type { Room, Semester, DayOfWeek } from '@/types';
import { DAYS, DAY_LABELS, TIME_SLOTS } from '@/types';

interface CariRuanganClientProps {
  initialSemesters: Semester[];
  initialRooms: any[];
}

// Unsplash premium academic placeholder images mapped by room type/keywords
const getRoomImage = (roomName: string, roomType: string) => {
  const nameLower = roomName.toLowerCase();
  if (nameLower.includes('auditorium')) {
    return 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=600&auto=format&fit=crop';
  }
  if (roomType === 'LABORATORIUM' || nameLower.includes('lab') || nameLower.includes('skills')) {
    return 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=600&auto=format&fit=crop';
  }
  return 'https://images.unsplash.com/photo-1595113316349-9fa4ee24f884?q=80&w=600&auto=format&fit=crop';
};

function timesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  return start1 < end2 && end1 > start2;
}

export default function CariRuanganClient({ 
  initialSemesters = [], 
  initialRooms = [] 
}: CariRuanganClientProps) {
  const [selectedSemester, setSelectedSemester] = useState<string>(
    initialSemesters.length > 0 ? initialSemesters[0].id : ''
  );
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('SENIN');
  const [startTime, setStartTime] = useState<string>('08:00');
  const [endTime, setEndTime] = useState<string>('10:00');
  const [selectedBuildings, setSelectedBuildings] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [minCapacity, setMinCapacity] = useState<number>(10);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [statusTab, setStatusTab] = useState<'ALL' | 'AVAILABLE' | 'OCCUPIED'>('ALL');
  const [previewRoom, setPreviewRoom] = useState<any | null>(null);

  // Dynamic buildings and types extraction
  const buildings = useMemo(() => {
    return Array.from(new Set(initialRooms.map(r => r.building))).filter(Boolean);
  }, [initialRooms]);

  const types = useMemo(() => {
    return Array.from(new Set(initialRooms.map(r => r.type))).filter(Boolean);
  }, [initialRooms]);

  const maxCapacityLimit = useMemo(() => {
    const caps = initialRooms.map(r => r.capacity || 100);
    return caps.length > 0 ? Math.max(...caps) : 200;
  }, [initialRooms]);

  // Handle building checkbox toggle
  const toggleBuilding = (building: string) => {
    setSelectedBuildings(prev => 
      prev.includes(building) ? prev.filter(b => b !== building) : [...prev, building]
    );
  };

  // Handle type checkbox toggle
  const toggleType = (type: string) => {
    setSelectedTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedBuildings([]);
    setSelectedTypes([]);
    setMinCapacity(10);
    setStartTime('08:00');
    setEndTime('10:00');
    setSelectedDay('SENIN');
    toast.success('Filter pencarian berhasil diatur ulang.');
  };

  // Check availability and query schedules
  const processedRooms = useMemo(() => {
    return initialRooms.map(room => {
      // Find schedules matching active semester and day
      const roomSchedules = room.scheduleRooms
        .map((sr: any) => sr.schedule)
        .filter((s: any) => s && s.semesterId === selectedSemester && s.day === selectedDay);

      // Check if occupied at selected time range
      const overlapSchedule = roomSchedules.find((s: any) => 
        timesOverlap(startTime, endTime, s.startTime, s.endTime)
      );

      return {
        ...room,
        schedules: roomSchedules,
        isAvailable: !overlapSchedule,
        currentOverlap: overlapSchedule
      };
    });
  }, [initialRooms, selectedSemester, selectedDay, startTime, endTime]);

  // Apply filters
  const filteredRooms = useMemo(() => {
    return processedRooms.filter(room => {
      // Building filter
      if (selectedBuildings.length > 0 && !selectedBuildings.includes(room.building)) {
        return false;
      }
      // Type filter
      if (selectedTypes.length > 0 && !selectedTypes.includes(room.type)) {
        return false;
      }
      // Capacity filter
      if (room.capacity && room.capacity < minCapacity) {
        return false;
      }
      // Status Tab filter
      if (statusTab === 'AVAILABLE' && !room.isAvailable) {
        return false;
      }
      if (statusTab === 'OCCUPIED' && room.isAvailable) {
        return false;
      }
      return true;
    });
  }, [processedRooms, selectedBuildings, selectedTypes, minCapacity, statusTab]);

  return (
    <div className="w-full space-y-6 pb-12">
      
      {/* Header & View Mode Toggle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-on-surface-variant text-[11px] font-bold uppercase tracking-wider mb-2">
            <Link href="/admin/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
            <ChevronRight size={12} className="text-outline-variant" />
            <span className="text-outline">Manajemen Ruangan</span>
            <ChevronRight size={12} className="text-outline-variant" />
            <span className="text-primary font-bold">Cari Ruangan</span>
          </nav>
          
          <h2 className="font-plus-jakarta text-3xl font-extrabold text-on-surface tracking-tight">Cari Ruangan Akademik</h2>
          <p className="text-on-surface-variant text-sm mt-1">Cari dan periksa ketersediaan ruang kuliah atau laboratorium secara real-time.</p>
        </div>

        <div className="flex items-center gap-2 bg-surface-container-low p-1 rounded-xl border border-outline-variant/30">
          <button 
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-all cursor-pointer ${
              viewMode === 'grid' 
                ? 'bg-white shadow-sm text-primary' 
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <Grid size={16} />
          </button>
          <button 
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-all cursor-pointer ${
              viewMode === 'list' 
                ? 'bg-white shadow-sm text-primary' 
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <List size={16} />
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Sidebar Filters */}
        <aside className="w-full lg:w-72 shrink-0 space-y-6">
          
          {/* Main Filter Panel */}
          <div className="bg-white border border-outline-variant/30 rounded-xl p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase text-on-surface tracking-wider">Filter Pencarian</h3>
              <button 
                onClick={handleResetFilters}
                className="text-primary text-[11px] font-bold hover:underline"
              >
                Atur Ulang
              </button>
            </div>

            {/* Time Slot Selector */}
            <div className="space-y-4 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Semester Aktif</label>
                <select 
                  value={selectedSemester}
                  onChange={(e) => setSelectedSemester(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                >
                  {initialSemesters.map(s => {
                    const displayName = s.name.includes(s.year) ? s.name : `${s.name} (${s.year})`;
                    return (
                      <option key={s.id} value={s.id}>{displayName}</option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Hari</label>
                <select 
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
                  className="w-full px-3 py-2 bg-slate-50 border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                >
                  {DAYS.map(day => (
                    <option key={day} value={day}>{DAY_LABELS[day]}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Jam Mulai</label>
                  <select 
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                  >
                    {TIME_SLOTS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Jam Selesai</label>
                  <select 
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                  >
                    {TIME_SLOTS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Building Checkboxes */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Gedung / Wing</label>
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {buildings.map(building => (
                  <label key={building} className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant cursor-pointer hover:text-primary select-none">
                    <input 
                      type="checkbox"
                      checked={selectedBuildings.includes(building)}
                      onChange={() => toggleBuilding(building)}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                    <span>{building}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Room Type Checkboxes */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Jenis Ruangan</label>
              <div className="space-y-1.5">
                {types.map(type => (
                  <label key={type} className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant cursor-pointer hover:text-primary select-none">
                    <input 
                      type="checkbox"
                      checked={selectedTypes.includes(type)}
                      onChange={() => toggleType(type)}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                    <span>{type === 'RUANG_KULIAH' ? 'Ruang Kuliah' : 'Laboratorium'}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Capacity Slider */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Kapasitas Minimal</span>
                <span className="text-primary font-bold">{minCapacity} Kursi</span>
              </div>
              <input 
                type="range"
                min="5"
                max={maxCapacityLimit}
                value={minCapacity}
                onChange={(e) => setMinCapacity(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
          </div>
        </aside>

        {/* Results Area */}
        <div className="flex-1 space-y-6">
          
          {/* Status Tab Toggle */}
          <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-2 overflow-x-auto">
            <button 
              onClick={() => setStatusTab('ALL')}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                statusTab === 'ALL' 
                  ? 'border-primary text-primary' 
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Semua Ruangan ({processedRooms.length})
            </button>
            <button 
              onClick={() => setStatusTab('AVAILABLE')}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                statusTab === 'AVAILABLE' 
                  ? 'border-primary text-primary' 
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Tersedia Sekarang ({processedRooms.filter(r => r.isAvailable).length})
            </button>
            <button 
              onClick={() => setStatusTab('OCCUPIED')}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                statusTab === 'OCCUPIED' 
                  ? 'border-primary text-primary' 
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Sedang Terpakai ({processedRooms.filter(r => !r.isAvailable).length})
            </button>
          </div>

          {/* Cards/List Display */}
          {filteredRooms.length === 0 ? (
            <div className="bg-white border border-outline-variant/30 rounded-xl p-12 text-center shadow-sm">
              <AlertCircle className="mx-auto text-slate-300 mb-3 animate-pulse" size={48} />
              <h3 className="font-plus-jakarta text-sm font-bold text-on-surface">Ruangan tidak ditemukan</h3>
              <p className="text-xs text-on-surface-variant mt-1">Cobalah untuk menyesuaikan filter pencarian atau waktu Anda.</p>
            </div>
          ) : (
            <div className={
              viewMode === 'grid' 
                ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
                : "flex flex-col gap-4"
            }>
              {filteredRooms.map(room => (
                <div 
                  key={room.id}
                  className={`bg-white rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm hover:shadow-md transition-all group flex ${
                    viewMode === 'list' ? 'flex-row h-32' : 'flex-col'
                  }`}
                >
                  {/* Room Thumbnail Image */}
                  <div className={`relative overflow-hidden shrink-0 ${
                    viewMode === 'list' ? 'w-48 h-full' : 'h-40'
                  }`}>
                    <img 
                      src={getRoomImage(room.name, room.type)}
                      alt={room.name}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                    
                    {/* Floating Status Badge */}
                    <div className="absolute top-3 right-3">
                      {room.isAvailable ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                          Tersedia
                        </span>
                      ) : (
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="bg-amber-100 text-amber-800 text-[9px] font-bold px-2 py-0.5 rounded-full border border-amber-200">
                            Terpakai
                          </span>
                          <span className="bg-black/60 text-white text-[8px] px-1.5 py-0.5 rounded font-bold backdrop-blur-md">
                            Hingga {room.currentOverlap?.endTime}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Room Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-plus-jakarta text-xs font-bold text-on-surface truncate max-w-[150px] leading-tight" title={room.name}>
                            {room.name}
                          </h4>
                          <span className="text-[9px] font-bold text-on-surface-variant/80 uppercase tracking-wider">{room.floor}</span>
                        </div>
                        <button className="text-on-surface-variant hover:text-primary transition-colors cursor-pointer">
                          <Bookmark size={15} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 text-on-surface-variant text-[10px] font-bold mt-2">
                        <MapPin size={11} className="text-slate-400" />
                        <span className="truncate max-w-[170px]" title={room.building}>{room.building}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-3">
                      <div className="flex items-center gap-1 bg-surface-container-low px-2 py-0.5 rounded text-[10px] font-bold text-on-surface">
                        <Users size={11} className="text-primary" />
                        <span>Maks {room.capacity || 40} Orang</span>
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => setPreviewRoom(room)}
                          className="p-1.5 border border-outline-variant rounded-lg text-on-surface-variant hover:bg-slate-55 cursor-pointer active:scale-95 transition-all"
                          title="Pratinjau Jadwal"
                        >
                          <Eye size={13} />
                        </button>
                        
                        {room.isAvailable ? (
                          <Link 
                            href={`/admin/jadwal?roomId=${room.id}`}
                            className="px-3 py-1.5 bg-primary-container text-on-primary-container text-[10px] font-bold rounded-lg hover:brightness-105 active:scale-95 transition-all"
                          >
                            Pesan Ruangan
                          </Link>
                        ) : (
                          <span className="px-3 py-1.5 bg-slate-100 text-slate-400 text-[10px] font-bold rounded-lg cursor-not-allowed">
                            Terpakai
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Room Schedule Preview Modal */}
      {previewRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-outline-variant animate-in zoom-in duration-150">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-outline-variant/30 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-plus-jakarta text-sm font-bold text-on-surface">Pratinjau Jadwal: {previewRoom.name}</h3>
                <p className="text-[10px] font-semibold text-on-surface-variant mt-0.5">
                  Lantai {previewRoom.floor} • {previewRoom.building} • Hari Terpilih: {selectedDay}
                </p>
              </div>
              <button 
                onClick={() => setPreviewRoom(null)}
                className="p-1.5 hover:bg-surface-container-high rounded-full transition-colors text-slate-400 hover:text-slate-700 bg-white border border-slate-200 shadow-sm cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Body: Daily Timeline slots */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {(() => {
                // Generate a timeline showing current bookings or availability
                const dayBookings = previewRoom.schedules;
                
                // Map out representative hourly slots to show status
                const hourlySlots = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
                
                return hourlySlots.map(time => {
                  const slotHour = parseInt(time.split(':')[0]);
                  
                  // Find if slot is booked
                  const booking = dayBookings.find((s: any) => {
                    const startHour = parseInt(s.startTime.split(':')[0]);
                    const endHour = parseInt(s.endTime.split(':')[0]);
                    return slotHour >= startHour && slotHour < endHour;
                  });

                  return (
                    <div key={time} className="flex gap-4 border-b border-slate-100 pb-3 items-center">
                      <div className="w-16 font-bold text-xs text-slate-400 tracking-wider text-center shrink-0">
                        {time}
                      </div>
                      
                      {booking ? (
                        <div className="flex-1 bg-primary/5 border-l-4 border-primary p-2.5 rounded-r-lg flex flex-col justify-center">
                          <div className="text-xs font-bold text-primary">{booking.course.name}</div>
                          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
                            Kelas {booking.classGroup} • {booking.startTime} - {booking.endTime} • {booking.scheduleLecturers.map((sl: any) => sl.lecturer.fullName.split(' ')[0]).join(', ')}
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 bg-emerald-50/50 border-l-4 border-emerald-500 p-2.5 rounded-r-lg flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-700">Tersedia</span>
                          <Link 
                            href={`/admin/jadwal?roomId={previewRoom.id}`}
                            className="text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-full transition-colors"
                          >
                            Pesan
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button 
                onClick={() => setPreviewRoom(null)}
                className="px-5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-on-surface hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <Link 
                href="/admin/jadwal"
                className="px-5 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold shadow-sm hover:brightness-105 active:scale-95 transition-all"
              >
                Ke Panel Penjadwalan
              </Link>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
