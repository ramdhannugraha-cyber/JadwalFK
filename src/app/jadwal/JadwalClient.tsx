'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  ChevronRight, 
  Download, 
  Plus, 
  User, 
  MapPin, 
  Clock, 
  BookOpen, 
  X, 
  Building2,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';
import type { 
  ScheduleWithRelations, 
  Room, 
  Semester, 
  DayOfWeek,
  Lecturer
} from '@/types';
import { DAYS, DAY_LABELS } from '@/types';
import * as XLSX from 'xlsx';

interface JadwalClientProps {
  initialSchedules: ScheduleWithRelations[];
  rooms: Room[];
  semesters: Semester[];
  whitelists?: { courseCode1: string; courseCode2: string }[];
  lecturers: Lecturer[];
}

// Custom Time Slots: 07:00 to 19:00
const MATRIX_TIME_SLOTS = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'
];

// Check if room allows combining classes of the same course
function roomAllowsSameCourseCombining(roomName: string, roomType: string): boolean {
  const lower = roomName.toLowerCase();
  
  // Tutorial and Skills Labs are strictly 1 class per room
  const isTutorial = lower.includes('tutorial') || lower.includes('tutor') || lower.includes('rt');
  const isSkillsLab = lower.includes('skills lab') || lower.includes("skill's lab") || lower.includes('sl');
  
  if (isTutorial || isSkillsLab) {
    return false;
  }
  
  return roomType === 'RUANG_KULIAH' || roomType === 'LABORATORIUM' || lower.includes('auditorium');
}

// Sort rooms by priority order: Ruang Kuliah, Ruang Tutorial, Skills Lab, Laboratorium, Lab Kom, Auditorium
function getRoomSortOrder(name: string): number {
  const lower = name.toLowerCase();
  if (lower.includes('ruang kuliah') || lower.includes('r. kuliah') || lower.includes('rk')) return 1;
  if (lower.includes('ruang tutorial') || lower.includes('r. tutorial') || lower.includes('rt')) return 2;
  if (lower.includes('skills lab') || lower.includes("skill's lab") || lower.includes('sl')) return 3;
  if (lower.includes('laboratorium komputer') || lower.includes('lab kom') || lower.includes('lab. kom')) return 5;
  if (lower.includes('laboratorium') || lower.includes('lab')) return 4;
  if (lower.includes('auditorium')) return 6;
  return 7;
}

function ScheduleListView({ schedules, emptyMessage }: { schedules: ScheduleWithRelations[], emptyMessage: string }) {
  if (schedules.length === 0) {
    return (
      <div className="bg-white p-12 rounded-xl border border-outline-variant/50 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-surface-variant rounded-full flex items-center justify-center mb-4">
          <BookOpen className="text-on-surface-variant w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-on-surface mb-1">Tidak Ada Jadwal</h3>
        <p className="text-sm text-on-surface-variant">{emptyMessage}</p>
      </div>
    );
  }

  // Sort schedules by Day then Time
  const sortedSchedules = [...schedules].sort((a, b) => {
    const dayOrder = { SENIN: 1, SELASA: 2, RABU: 3, KAMIS: 4, JUMAT: 5 };
    if (dayOrder[a.day] !== dayOrder[b.day]) return dayOrder[a.day] - dayOrder[b.day];
    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <div className="bg-white rounded-xl border border-outline-variant/50 shadow-sm overflow-hidden">
      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant/30 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              <th className="px-6 py-4">Hari</th>
              <th className="px-6 py-4">Waktu</th>
              <th className="px-6 py-4">Mata Kuliah</th>
              <th className="px-6 py-4">Kelas</th>
              <th className="px-6 py-4">Ruangan</th>
              <th className="px-6 py-4">Dosen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {sortedSchedules.map(s => (
              <tr key={s.id} className="hover:bg-surface-variant/20 transition-colors">
                <td className="px-6 py-4">
                  <span className="font-bold text-sm text-on-surface">{DAY_LABELS[s.day]}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm font-semibold text-primary">{s.startTime} - {s.endTime}</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-on-surface">{s.course?.name}</span>
                    <span className="text-xs text-on-surface-variant">{s.course?.code}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center justify-center bg-primary-container text-on-primary-container px-2.5 py-1 rounded-md text-xs font-bold">
                    {s.classGroup}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    {s.scheduleRooms?.map(sr => (
                      <span key={sr.id} className="text-xs font-semibold text-on-surface-variant flex items-center gap-1">
                        <MapPin size={12} className="text-primary" /> {sr.room?.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    {s.scheduleLecturers?.map(sl => (
                      <span key={sl.id} className="text-xs font-medium text-on-surface-variant">
                        {sl.lecturer?.fullName}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden flex flex-col divide-y divide-outline-variant/30">
        {sortedSchedules.map(s => (
          <div key={s.id} className="p-4 flex flex-col gap-3 hover:bg-surface-variant/10 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block px-2 py-0.5 bg-surface-variant text-on-surface-variant text-[10px] font-bold uppercase tracking-wider rounded mb-1">{DAY_LABELS[s.day]}</span>
                <h4 className="font-bold text-sm text-on-surface leading-tight">{s.course?.name}</h4>
                <p className="text-xs text-on-surface-variant mt-0.5">{s.course?.code}</p>
              </div>
              <span className="inline-flex items-center justify-center bg-primary-container text-on-primary-container px-2 py-1 rounded-md text-[10px] font-bold shrink-0">
                Kelas {s.classGroup}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">Waktu</span>
                <span className="font-bold text-primary">{s.startTime} - {s.endTime}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">Ruangan</span>
                <div className="flex flex-col gap-0.5">
                  {s.scheduleRooms?.map(sr => (
                    <span key={sr.id} className="font-semibold text-on-surface flex items-center gap-1">
                      <MapPin size={10} className="text-primary shrink-0" /> <span className="truncate">{sr.room?.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1 mt-1 pt-2 border-t border-outline-variant/30">
              <span className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">Dosen Pengajar</span>
              <div className="flex flex-col gap-0.5">
                {s.scheduleLecturers?.map(sl => (
                  <span key={sl.id} className="font-medium text-xs text-on-surface flex items-center gap-1">
                    <User size={10} className="text-on-surface-variant shrink-0" /> {sl.lecturer?.fullName}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function JadwalClient({ 
  initialSchedules, 
  rooms, 
  semesters,
  whitelists = [],
  lecturers = []
}: JadwalClientProps) {
  const [selectedSemester, setSelectedSemester] = useState<string>(
    semesters.length > 0 ? semesters[0].id : ''
  );
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('SENIN');
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('ALL');
  const [selectedSchedules, setSelectedSchedules] = useState<ScheduleWithRelations[] | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  
  type ViewMode = 'MATRIX' | 'LECTURER' | 'CLASS';
  const [viewMode, setViewMode] = useState<ViewMode>('MATRIX');
  const [selectedLecturerId, setSelectedLecturerId] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('');

  const uniqueClasses = useMemo(() => {
    if (!selectedSemester) return [];
    const classes = new Set<string>();
    initialSchedules.forEach(s => {
      if (s.semesterId === selectedSemester && s.classGroup) {
        classes.add(s.classGroup);
      }
    });
    return Array.from(classes).sort();
  }, [initialSchedules, selectedSemester]);

  React.useEffect(() => {
    // Determine default day based on current date
    const dayIndex = new Date().getDay();
    const dayMap: Record<number, DayOfWeek> = {
      1: 'SENIN', 2: 'SELASA', 3: 'RABU', 4: 'KAMIS', 5: 'JUMAT'
    };
    setSelectedDay(dayMap[dayIndex] || 'SENIN');

    // Real-time clock setup
    setCurrentTime(new Date());
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formattedTime = useMemo(() => {
    if (!currentTime) return '';
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(currentTime).replace(/\./g, ':');
  }, [currentTime]);

  // Filter schedules by day & semester
  const filteredSchedules = useMemo(() => {
    return initialSchedules.filter(s => 
      s.day === selectedDay && 
      s.semesterId === selectedSemester
    );
  }, [initialSchedules, selectedDay, selectedSemester]);

  // Sort & Filter Rooms according to requirements
  const sortedRooms = useMemo(() => {
    let result = [...rooms];
    if (roomTypeFilter !== 'ALL') {
      result = result.filter(r => {
        const order = getRoomSortOrder(r.name);
        if (roomTypeFilter === 'RUANG_KULIAH') return order === 1;
        if (roomTypeFilter === 'RUANG_TUTORIAL') return order === 2;
        if (roomTypeFilter === 'SKILLS_LAB') return order === 3;
        if (roomTypeFilter === 'LABORATORIUM') return order === 4;
        if (roomTypeFilter === 'LAB_KOM') return order === 5;
        if (roomTypeFilter === 'AUDITORIUM') return order === 6;
        return true;
      });
    }
    return result.sort((a, b) => {
      const orderA = getRoomSortOrder(a.name);
      const orderB = getRoomSortOrder(b.name);
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name);
    });
  }, [rooms, roomTypeFilter]);

  // Get schedules starting in a specific cell
  const getSchedulesForCell = (timeSlot: string, roomId: string) => {
    const slotHour = parseInt(timeSlot.split(':')[0]);
    return filteredSchedules.filter((s) => {
      const startHour = parseInt(s.startTime.split(':')[0]);
      const startMin = parseInt(s.startTime.split(':')[1] || '0');
      const endHour = parseInt(s.endTime.split(':')[0]);
      const endMin = parseInt(s.endTime.split(':')[1] || '0');

      const slotStart = slotHour * 60;
      const schedStart = startHour * 60 + startMin;
      const schedEnd = endHour * 60 + endMin;

      const isInRoom = s.scheduleRooms.some((sr) => sr.roomId === roomId);
      return isInRoom && slotStart >= schedStart && slotStart < schedEnd;
    });
  };

  const isFirstSlot = (schedule: ScheduleWithRelations, timeSlot: string) => {
    const slotHour = parseInt(timeSlot.split(':')[0]);
    const startHour = parseInt(schedule.startTime.split(':')[0]);
    return slotHour === startHour;
  };

  const getSpan = (schedule: ScheduleWithRelations) => {
    const startHour = parseInt(schedule.startTime.split(':')[0]);
    const endHour = parseInt(schedule.endTime.split(':')[0]);
    return Math.max(1, endHour - startHour);
  };

  // Export Matrix to Excel
  const handleExportExcel = () => {
    if (!selectedSemester) return;
    const sem = semesters.find(s => s.id === selectedSemester);
    const semName = sem ? sem.name.replace(/\s+/g, '_') : 'Semester';

    const matrixData: any[] = [];
    
    MATRIX_TIME_SLOTS.forEach(time => {
      const row: any = { Waktu: time };
      sortedRooms.forEach(room => {
        const cellSchedules = filteredSchedules.filter(s => {
          const startHour = parseInt(s.startTime.split(':')[0]);
          const endHour = parseInt(s.endTime.split(':')[0]);
          const slotHour = parseInt(time.split(':')[0]);
          const isInRoom = s.scheduleRooms.some(sr => sr.roomId === room.id);
          return isInRoom && slotHour >= startHour && slotHour < endHour;
        });

        if (cellSchedules.length > 0) {
          row[room.name] = cellSchedules.map(s => `${s.course.name} (Kelas ${s.classGroup})`).join(', ');
        } else {
          row[room.name] = '-';
        }
      });
      matrixData.push(row);
    });

    const worksheet = XLSX.utils.json_to_sheet(matrixData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Matriks_Ruangan');
    
    XLSX.writeFile(workbook, `Matriks_Ruangan_${semName}_${selectedDay}.xlsx`);
    toast.success('Matriks ruangan berhasil diekspor ke Excel!');
  };

  // Get color styles for categories
  const getCategoryStyles = (category: string) => {
    switch (category) {
      case 'PKKA21':
        return 'bg-primary-fixed text-on-primary-fixed border-primary';
      case 'PKL':
        return 'bg-tertiary-fixed text-on-tertiary-fixed-variant border-tertiary';
      case 'PKPS':
        return 'bg-secondary-fixed text-on-secondary-fixed-variant border-secondary';
      case 'PJK':
        return 'bg-error-container text-on-error-container border-error';
      default:
        return 'bg-slate-100 text-slate-750 border-slate-400';
    }
  };

  // Calculate dynamic utilization stats
  const totalSlotsCount = MATRIX_TIME_SLOTS.length * rooms.length;
  const bookedSlotsCount = useMemo(() => {
    let count = 0;
    MATRIX_TIME_SLOTS.forEach(time => {
      rooms.forEach(room => {
        const booked = filteredSchedules.some(s => {
          const startHour = parseInt(s.startTime.split(':')[0]);
          const endHour = parseInt(s.endTime.split(':')[0]);
          const slotHour = parseInt(time.split(':')[0]);
          const isInRoom = s.scheduleRooms.some(sr => sr.roomId === room.id);
          return isInRoom && slotHour >= startHour && slotHour < endHour;
        });
        if (booked) count++;
      });
    });
    return count;
  }, [filteredSchedules, rooms]);

  const utilizationPercentage = totalSlotsCount > 0 
    ? Math.round((bookedSlotsCount / totalSlotsCount) * 100) 
    : 0;

  // Compact Row Height for better grid readability (in pixels)
  const cellRowHeight = 90;

  return (
    <div className="w-full space-y-6 pb-12">
      
      {/* Breadcrumbs & Header Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 w-full">
          <div>
            {/* Removed breadcrumb for public view */}
            
            <div className="flex items-center gap-4 flex-wrap">
              <h2 className="font-plus-jakarta text-3xl font-extrabold text-on-surface tracking-tight">Jadwal Perkuliahan</h2>
              {formattedTime && (
                <div className="flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 rounded-full border border-primary/20">
                  <Clock size={16} />
                  <span className="text-sm font-bold tracking-wide">{formattedTime}</span>
                </div>
              )}
            </div>
            <p className="text-on-surface-variant text-sm mt-2">Sistem Matriks Manajemen Ruangan Akademik FK UPI</p>
          </div>

          <div className="flex flex-col gap-3 md:items-end w-full md:w-auto">
            <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-outline-variant shadow-sm w-full md:w-auto overflow-x-auto">
              <button 
                onClick={() => setViewMode('MATRIX')}
                className={`flex-1 md:flex-none px-3 py-2 md:py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${viewMode === 'MATRIX' ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:bg-surface-variant/50'}`}
              >
                Matriks Ruangan
              </button>
              <button 
                onClick={() => setViewMode('LECTURER')}
                className={`flex-1 md:flex-none px-3 py-2 md:py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${viewMode === 'LECTURER' ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:bg-surface-variant/50'}`}
              >
                Jadwal Dosen
              </button>
              <button 
                onClick={() => setViewMode('CLASS')}
                className={`flex-1 md:flex-none px-3 py-2 md:py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${viewMode === 'CLASS' ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:bg-surface-variant/50'}`}
              >
                Jadwal Angkatan
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <select 
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="h-11 bg-white border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto min-w-[160px] cursor-pointer"
              >
                {semesters.map(s => {
                  const displayName = s.name.includes(s.year) ? s.name : `${s.name} (${s.year})`;
                  return (
                    <option key={s.id} value={s.id}>{displayName}</option>
                  );
                })}
              </select>

              {viewMode === 'MATRIX' && (
                <select 
                  value={roomTypeFilter}
                  onChange={(e) => setRoomTypeFilter(e.target.value)}
                  className="h-11 bg-white border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto min-w-[160px] cursor-pointer"
                >
                  <option value="ALL">All Room Types</option>
                  <option value="RUANG_KULIAH">Lecture Room</option>
                  <option value="RUANG_TUTORIAL">Tutorial Room</option>
                  <option value="SKILLS_LAB">Skills Lab</option>
                  <option value="LABORATORIUM">Laboratory</option>
                  <option value="LAB_KOM">Computer Lab</option>
                  <option value="AUDITORIUM">Auditorium</option>
                </select>
              )}

              {viewMode === 'LECTURER' && (
                <select 
                  value={selectedLecturerId}
                  onChange={(e) => setSelectedLecturerId(e.target.value)}
                  className="h-11 bg-white border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto min-w-[200px] cursor-pointer"
                >
                <option value="">Pilih Dosen...</option>
                {lecturers.map(l => (
                  <option key={l.id} value={l.id}>{l.fullName}</option>
                ))}
              </select>
            )}

            {viewMode === 'CLASS' && (
              <select 
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="h-11 bg-white border border-outline-variant rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto min-w-[200px] cursor-pointer"
              >
                <option value="">Pilih Angkatan/Kelas...</option>
                {uniqueClasses.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}

            {viewMode === 'MATRIX' && (
              <button 
                onClick={handleExportExcel}
                className="flex items-center justify-center gap-2 px-5 h-11 bg-white border border-outline-variant text-primary rounded-lg text-xs font-bold hover:bg-surface-container-low transition-all active:scale-95 cursor-pointer shadow-sm w-full sm:w-auto"
              >
                <Download size={14} className="shrink-0" />
                <span>Export Matrix</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Day Tab Switcher */}
      {viewMode === 'MATRIX' && (
        <div className="w-full overflow-x-auto pb-2 -mb-2">
          <div className="bg-white p-1 rounded-xl border border-outline-variant/30 shadow-sm inline-flex min-w-max">
            {DAYS.map(day => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-6 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedDay === day 
                    ? 'bg-primary-container text-on-primary-container shadow-sm' 
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                {DAY_LABELS[day]}
              </button>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'MATRIX' ? (
        <div className="bg-white rounded-xl border border-outline-variant/50 shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left table-fixed">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/30">
                <th className="sticky left-0 z-20 bg-surface-container-low px-4 py-3 border-r border-outline-variant/30 w-[80px] text-center font-bold text-[10px] text-on-surface-variant uppercase tracking-wider bg-surface-container-low">
                  Time
                </th>
                {sortedRooms.map(room => (
                  <th key={room.id} className="px-4 py-3 border-r border-outline-variant/30 w-[140px] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap" title={`${room.name} (${room.floor})`}>
                    <h4 className="font-plus-jakarta text-[11px] font-bold text-on-surface leading-tight truncate">{room.name}</h4>
                    <span className="text-[9px] font-bold text-on-surface-variant leading-none mt-0.5 block truncate">{room.floor}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {MATRIX_TIME_SLOTS.map(timeSlot => (
                <tr key={timeSlot} style={{ height: `${cellRowHeight}px` }}>
                  {/* Time Row Label */}
                  <td className="sticky left-0 z-10 bg-white px-4 py-2 border-r border-outline-variant/30 text-center font-bold text-xs text-on-surface-variant tracking-wider bg-surface-container-lowest">
                    {timeSlot}
                  </td>
                  
                  {/* Room Cells */}
                  {sortedRooms.map(room => {
                    const cellSchedules = getSchedulesForCell(timeSlot, room.id);
                    const startingSchedules = cellSchedules.filter(s => isFirstSlot(s, timeSlot));

                    return (
                      <td 
                        key={`${timeSlot}-${room.id}`} 
                        className="p-1 border-r border-outline-variant/30 relative group h-full hover:bg-surface-container-low/40 transition-colors"
                      >
                        {startingSchedules.length > 0 ? (
                          (() => {
                            if (startingSchedules.length > 1) {
                              const span = Math.max(...startingSchedules.map(getSpan));
                              const firstSched = startingSchedules[0];
                              const isSameCourse = startingSchedules.every(s => {
                                if (s.course.name === firstSched.course.name || s.course.code === firstSched.course.code) return true;
                                return whitelists.some(w => 
                                  (w.courseCode1 === s.course.code && w.courseCode2 === firstSched.course.code) ||
                                  (w.courseCode2 === s.course.code && w.courseCode1 === firstSched.course.code)
                                );
                              });

                              if (isSameCourse) {
                                // Combined lecture classes (Not a conflict!)
                                const catColor = getCategoryStyles(firstSched.course.category);
                                const classGroups = startingSchedules.map(s => s.classGroup).sort().join(', ');
                                
                                // Get unique lecturers
                                const uniqueLecturersMap = new Map();
                                startingSchedules.forEach(s => {
                                  s.scheduleLecturers.forEach(sl => {
                                    uniqueLecturersMap.set(sl.lecturer.id, sl.lecturer);
                                  });
                                });
                                const uniqueLecturers = Array.from(uniqueLecturersMap.values());

                                return (
                                  <div 
                                    onClick={() => { setSelectedSchedules(startingSchedules); setSelectedRoom(room); }}
                                    className={`absolute inset-1 ${catColor} p-2 rounded border-l-4 shadow-sm flex flex-col justify-between cursor-pointer hover:scale-[1.01] transition-transform z-10`}
                                    style={{
                                      height: span > 1 ? `calc(${span * cellRowHeight}px - 8px + ${(span - 1) * 1}px)` : `calc(${cellRowHeight}px - 8px)`
                                    }}
                                  >
                                    <div className="overflow-hidden">
                                      <div className="text-[8px] font-bold uppercase tracking-wider opacity-90 leading-none truncate">
                                        {firstSched.course.category} • Combined ({startingSchedules.length} Classes)
                                      </div>
                                      <div className="font-bold text-[10px] leading-tight mt-1 line-clamp-2" title={firstSched.course.name}>
                                        {firstSched.course.name}
                                      </div>
                                      <div className="text-[8px] text-slate-500 font-bold mt-0.5 truncate">
                                        Classes: {classGroups}
                                      </div>
                                    </div>
                                    <div className="text-[8px] opacity-85 flex items-center gap-1 font-semibold leading-none truncate mt-1">
                                      <User size={9} className="shrink-0" />
                                      <span className="truncate">
                                        {uniqueLecturers.map(l => l.fullName.split(' ')[0]).join(', ')}
                                      </span>
                                    </div>
                                  </div>
                                );
                              } else {
                                // Real Schedule Conflict!
                                return (
                                  <div 
                                    onClick={() => { setSelectedSchedules(startingSchedules); setSelectedRoom(room); }}
                                    className="absolute inset-1 bg-error-container text-on-error-container p-2 rounded border-l-4 border-error shadow-sm flex flex-col justify-between cursor-pointer hover:scale-[1.01] transition-transform z-10"
                                    style={{
                                      height: span > 1 ? `calc(${span * cellRowHeight}px - 8px + ${(span - 1) * 1}px)` : `calc(${cellRowHeight}px - 8px)`
                                    }}
                                  >
                                    <div>
                                      <div className="text-[8px] font-bold uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                        <AlertTriangle size={8} /> Conflict!
                                      </div>
                                      <div className="font-bold text-[10px] leading-tight line-clamp-2">
                                        {startingSchedules.length} Overlapping
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                            }

                            const sched = startingSchedules[0];
                            const span = getSpan(sched);
                            const catColor = getCategoryStyles(sched.course.category);

                            return (
                              <div 
                                onClick={() => { setSelectedSchedules([sched]); setSelectedRoom(room); }}
                                className={`absolute inset-1 ${catColor} p-2 rounded border-l-4 shadow-sm flex flex-col justify-between cursor-pointer hover:scale-[1.01] transition-transform z-10`}
                                style={{
                                  height: span > 1 ? `calc(${span * cellRowHeight}px - 8px + ${(span - 1) * 1}px)` : `calc(${cellRowHeight}px - 8px)`
                                }}
                              >
                                <div className="overflow-hidden">
                                  <div className="text-[8px] font-bold uppercase tracking-wider opacity-90 leading-none truncate">
                                    {sched.course.category} • {sched.classGroup}
                                  </div>
                                  <div className="font-bold text-[10px] leading-tight mt-1 line-clamp-2" title={sched.course.name}>
                                    {sched.course.name}
                                  </div>
                                </div>
                                <div className="text-[8px] opacity-85 flex items-center gap-1 font-semibold leading-none truncate mt-1">
                                  <User size={9} className="shrink-0" />
                                  <span className="truncate">
                                    {sched.scheduleLecturers.map(sl => sl.lecturer.fullName.split(' ')[0]).join(', ')}
                                  </span>
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          // Empty Cell Add Action Link (Removed for public view)
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-10 transition-opacity bg-primary-container/5">
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Matrix Legend Footer */}
        <footer className="p-4 bg-surface border-t border-outline-variant/30 flex justify-between items-center shrink-0 flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">PKKA21</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-tertiary"></span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">PKL</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">PKPS</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-error"></span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">PJK</span>
            </div>
          </div>

          <div className="text-xs font-semibold text-on-surface-variant">
            Showing all <strong>{rooms.length}</strong> Rooms (Sorted: Lecture Room, Tutorial, Skills, Lab, Lab Kom, Audit)
          </div>
        </footer>
      </div>
      ) : viewMode === 'LECTURER' ? (
        <ScheduleListView 
          schedules={selectedLecturerId ? initialSchedules.filter(s => s.semesterId === selectedSemester && s.scheduleLecturers?.some(sl => sl.lecturerId === selectedLecturerId)) : []} 
          emptyMessage={selectedLecturerId ? "Tidak ada jadwal untuk dosen ini di semester terpilih." : "Silakan pilih nama dosen dari dropdown di atas untuk melihat jadwalnya."} 
        />
      ) : (
        <ScheduleListView 
          schedules={selectedClass ? initialSchedules.filter(s => s.semesterId === selectedSemester && s.classGroup === selectedClass) : []} 
          emptyMessage={selectedClass ? "Tidak ada jadwal untuk angkatan/kelas ini di semester terpilih." : "Silakan pilih angkatan/kelas dari dropdown di atas untuk melihat jadwalnya."} 
        />
      )}

      {/* Quick Stats Bento Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-outline-variant/30 shadow-sm flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 bg-primary-container/10 text-primary rounded-xl flex items-center justify-center border border-primary/10">
            <Building2 size={28} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">Total Rooms</div>
            <div className="font-plus-jakarta text-2xl font-bold text-on-surface">{rooms.length} Rooms</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-outline-variant/30 shadow-sm flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 bg-tertiary/10 text-tertiary rounded-xl flex items-center justify-center border border-tertiary/10">
            <CheckCircle size={28} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">Today's Utilization</div>
            <div className="font-plus-jakarta text-2xl font-bold text-on-surface">{utilizationPercentage}%</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-outline-variant/30 shadow-sm flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 bg-secondary/10 text-secondary rounded-xl flex items-center justify-center border border-secondary/10">
            <BookOpen size={28} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">Total Active Bookings</div>
            <div className="font-plus-jakarta text-2xl font-bold text-on-surface">{filteredSchedules.length} Bookings</div>
          </div>
        </div>
      </div>

      {/* Detail Booking Popup Modal */}
      {selectedSchedules && selectedSchedules.length > 0 && (() => {
        const firstSched = selectedSchedules[0];
        const isCombined = selectedSchedules.length > 1;
        const isSameCourse = selectedSchedules.every(s => {
          if (s.course.name === firstSched.course.name || s.course.code === firstSched.course.code) return true;
          return whitelists.some(w => 
            (w.courseCode1 === s.course.code && w.courseCode2 === firstSched.course.code) ||
            (w.courseCode2 === s.course.code && w.courseCode1 === firstSched.course.code)
          );
        });
        const roomName = selectedRoom?.name || 'Unknown Room';
        const roomType = selectedRoom?.type || '';
        const allowsCombining = roomAllowsSameCourseCombining(roomName, roomType);

        const isRealConflict = isCombined && !isSameCourse;
        const isSafeCombined = isCombined && isSameCourse;
        const uniqueCourseNames = Array.from(new Set(selectedSchedules.map(s => s.course.name)));
        const isMultiCourseCombined = isSafeCombined && uniqueCourseNames.length > 1;

        return (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <main className={`relative w-full bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-300 ${
              isMultiCourseCombined ? 'max-w-[840px]' : 'max-w-[480px]'
            }`}>
              
              {/* Header */}
              <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white/80 backdrop-blur-md z-10">
                <h1 className={`text-base font-bold uppercase tracking-wider flex items-center gap-2 ${
                  isRealConflict ? 'text-red-650' : 'text-[#005396]'
                }`}>
                  {isRealConflict && <AlertTriangle size={18} />}
                  {isRealConflict 
                    ? 'BENTROK JADWAL TERDETEKSI' 
                    : isSafeCombined 
                      ? 'JADWAL KULIAH GABUNGAN' 
                      : 'DETAIL JADWAL RUANGAN'}
                </h1>
                <button 
                  onClick={() => { setSelectedSchedules(null); setSelectedRoom(null); }}
                  className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-400 focus:outline-none cursor-pointer"
                >
                  <X size={18} />
                </button>
              </header>

              {/* Modal Content */}
              <div className="p-6 space-y-6">
                
                {/* Summary Info Bar (For Cases 2 & 3) */}
                {!isRealConflict && (
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#eff4ff] p-4 rounded-xl border border-slate-200/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#005396] shadow-sm shrink-0">
                        <Clock size={18} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Waktu & Hari</p>
                        <p className="text-sm font-bold text-[#121c2a] mt-1">{firstSched.day}, {firstSched.startTime} – {firstSched.endTime}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#005396] shadow-sm shrink-0">
                        <MapPin size={18} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Ruang Kuliah Gabungan</p>
                        <p className="text-sm font-bold text-[#121c2a] mt-1">{roomName}</p>
                      </div>
                    </div>
                  </section>
                )}

                {isRealConflict ? (
                  /* Case 1: Real Conflict View */
                  <div className="space-y-4">
                    <p className="text-xs text-red-650 font-semibold bg-red-50 p-3 rounded-lg border border-red-100">
                      Terdapat jadwal bentrok di ruangan <strong>{roomName}</strong> pada jam <strong>{firstSched.startTime} - {firstSched.endTime}</strong>:
                    </p>
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                      {selectedSchedules.map((s) => (
                        <div key={s.id} className="p-3 bg-red-50/40 border border-red-200/60 rounded-lg space-y-1">
                          <span className="text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 bg-red-100 text-red-650 rounded">
                            {s.course.category} • Kelas {s.classGroup}
                          </span>
                          <h4 className="font-bold text-xs text-[#121c2a] mt-1">{s.course.name}</h4>
                          <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1.5">
                            <User size={10} />
                            {s.scheduleLecturers.map(sl => sl.lecturer.fullName).join(', ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : isSafeCombined ? (
                  /* Case 2: Combined Classes View (Not a conflict!) */
                  <div className="space-y-6">
                    {isMultiCourseCombined ? (
                      /* Multi Course Side-by-Side Columns */
                      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                        {/* Vertical Divider */}
                        <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-slate-200 -translate-x-1/2"></div>
                        
                        {uniqueCourseNames.map((courseName, idx) => {
                          const courseSchedules = selectedSchedules.filter(s => s.course.name === courseName);
                          const courseFirst = courseSchedules[0];
                          
                          return (
                            <article key={courseName} className={`space-y-4 ${idx > 0 ? 'md:pl-6' : ''}`}>
                              <div className="space-y-1">
                                <span className="inline-block px-2 py-[2px] bg-[#d5e3ff] text-[#001b3b] text-[10px] font-bold rounded border border-blue-200/40">
                                  {courseFirst.course.category}
                                </span>
                                <h2 className="text-sm font-bold text-[#121c2a] leading-tight">{courseName}</h2>
                                <p className="text-slate-500 text-xs flex items-center gap-1.5">
                                  Kode: <span className="font-mono text-[#005396] font-semibold">{courseFirst.course.code}</span>
                                  <span className="text-slate-300">•</span> 
                                  SKS: <span className="font-semibold">{courseFirst.course.sks} SKS</span>
                                </p>
                              </div>

                              <div className="space-y-2 pt-2">
                                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dosen Pengajar Per Kelas</h3>
                                <ul className="space-y-2">
                                  {courseSchedules.map(s => (
                                    <li key={s.id} className="flex items-start gap-1.5 text-xs">
                                      <span className="text-[#005396] font-bold shrink-0">Kelas {s.classGroup}:</span>
                                      <span className="text-slate-550 leading-snug">
                                        {s.scheduleLecturers.map(sl => `${sl.lecturer.fullName} (${sl.lecturer.code})`).join(', ') || 'Belum Ada Dosen'}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </article>
                          );
                        })}
                      </section>
                    ) : (
                      /* Single Course Standard Combined View */
                      <article className="space-y-4">
                        <div className="space-y-1">
                          <span className="inline-block px-2 py-[2px] bg-[#d5e3ff] text-[#001b3b] text-[10px] font-bold rounded border border-blue-200/40">
                            {firstSched.course.category}
                          </span>
                          <h2 className="text-base font-bold text-[#121c2a] leading-tight">{firstSched.course.name}</h2>
                          <p className="text-slate-500 text-xs flex items-center gap-1.5">
                            Kode: <span className="font-mono text-[#005396] font-semibold">{firstSched.course.code}</span>
                            <span className="text-slate-300">•</span> 
                            SKS: <span className="font-semibold">{firstSched.course.sks} SKS</span>
                          </p>
                        </div>

                        <div className="space-y-2 pt-2">
                          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dosen Pengajar Per Kelas</h3>
                          <ul className="space-y-2">
                            {selectedSchedules.map(s => (
                              <li key={s.id} className="flex items-start gap-1.5 text-xs">
                                <span className="text-[#005396] font-bold shrink-0">Kelas {s.classGroup}:</span>
                                <span className="text-slate-550 leading-snug">
                                  {s.scheduleLecturers.map(sl => `${sl.lecturer.fullName} (${sl.lecturer.code})`).join(', ') || 'Belum Ada Dosen'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </article>
                    )}

                    {/* AI Insight Box */}
                    <section className="bg-slate-50 border border-blue-100 p-4 rounded-xl flex gap-3 items-start">
                      <div className="text-[#005396] mt-0.5 shrink-0">
                        <Sparkles size={16} className="text-[#005396]" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-bold text-[#005396] text-xs flex items-center gap-1.5">Analisis Asisten AI</h4>
                        <p className="text-slate-500 text-xs leading-relaxed">
                          Jadwal kelas {isMultiCourseCombined ? 'gabungan lintas mata kuliah' : 'paralel mata kuliah'} ini dijadwalkan di sini. Ini merupakan <strong>pemesanan ruangan gabungan/fleksibel</strong> yang aman karena konfigurasi ini telah diatur agar dapat saling berbagi ruangan. 😊
                        </p>
                      </div>
                    </section>
                  </div>
                ) : (
                  /* Case 3: Standard Single Class View */
                  <div className="space-y-6">
                    <article className="space-y-4">
                      <div className="space-y-1">
                        <span className="inline-block px-2 py-[2px] bg-[#d5e3ff] text-[#001b3b] text-[10px] font-bold rounded border border-blue-200/40">
                          {firstSched.course.category}
                        </span>
                        <h2 className="text-base font-bold text-[#121c2a] leading-tight">{firstSched.course.name}</h2>
                        <p className="text-slate-500 text-xs flex items-center gap-1.5">
                          Kode: <span className="font-mono text-[#005396] font-semibold">{firstSched.course.code}</span>
                          <span className="text-slate-300">•</span> 
                          SKS: <span className="font-semibold">{firstSched.course.sks} SKS</span>
                          <span className="text-slate-300">•</span> 
                          Kelas: <span className="font-semibold">{firstSched.classGroup}</span>
                        </p>
                      </div>

                      <div className="space-y-2 pt-2">
                        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dosen Pengajar</h3>
                        <ul className="space-y-1.5 text-xs text-slate-650">
                          {firstSched.scheduleLecturers.map(sl => (
                            <li key={sl.lecturerId} className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                              {sl.lecturer.fullName} ({sl.lecturer.code})
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  </div>
                )}

              </div>

              {/* Footer */}
              <footer className="p-6 pt-0 flex justify-end">
                <button 
                  onClick={() => { setSelectedSchedules(null); setSelectedRoom(null); }}
                  className="bg-[#005396] hover:bg-[#0f6cbd] text-white font-bold px-6 py-2.5 rounded-lg transition-all active:scale-[0.98] shadow-sm flex items-center gap-2 group text-xs cursor-pointer"
                >
                  Tutup Detail
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </footer>
            </main>
          </div>
        );
      })()}

    </div>
  );
}
