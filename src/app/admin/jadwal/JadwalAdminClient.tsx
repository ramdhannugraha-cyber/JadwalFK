'use client';

import { useState } from 'react';
import { Plus, Trash2, AlertTriangle, Key, Clock, Users, MapPin, Download, List, Calendar as CalendarIcon, Save, RefreshCw, Sparkles } from 'lucide-react';
import Select from 'react-select';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import SmartImportAI from '@/components/admin/jadwal/SmartImportAI';
import { DAYS, TIME_SLOTS, ScheduleWithRelations, Room, Semester, Lecturer, Course, DayOfWeek } from '@/types';

interface JadwalAdminClientProps {
  initialSchedules: ScheduleWithRelations[];
  semesters: Semester[];
  rooms: Room[];
  lecturers: Lecturer[];
  courses: Course[];
}

export default function JadwalAdminClient({ 
  initialSchedules, semesters, rooms, lecturers, courses 
}: JadwalAdminClientProps) {
  const [schedules, setSchedules] = useState<ScheduleWithRelations[]>(initialSchedules);
  const [selectedSemester, setSelectedSemester] = useState<string>(semesters.length > 0 ? semesters[0].id : '');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('SENIN');
  const [activeTab, setActiveTab] = useState<'create' | 'view' | 'edit' | 'smart-import'>('view');
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearPassword, setClearPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [classSemester, setClassSemester] = useState<number>(1);

  // Batch Form State
  const defaultClasses = ['A', 'B', 'C', 'D', 'E', 'F'].map(c => ({
    name: `KED-1${c}`, isActive: false, lecturerIds: [] as string[], roomIds: [] as string[]
  }));
  const defaultSessions = [
    { isActive: true, day: 'SENIN' as DayOfWeek, startTime: '07:00', duration: 2 },
    { isActive: false, day: 'SELASA' as DayOfWeek, startTime: '07:00', duration: 2 },
    { isActive: false, day: 'RABU' as DayOfWeek, startTime: '07:00', duration: 2 },
  ];

  const [batchFormData, setBatchFormData] = useState({
    courseId: '',
    allowConflictCourseId: '',
    classes: JSON.parse(JSON.stringify(defaultClasses)),
    sessions: JSON.parse(JSON.stringify(defaultSessions))
  });

  const activeSemesterSchedules = schedules.filter(s => s.semesterId === selectedSemester);
  const currentDaySchedules = activeSemesterSchedules.filter(s => s.day === selectedDay);

  // Options for react-select
  const courseOptions = courses.map(c => ({ value: c.id, label: `Sem ${c.semester} - ${c.code} - ${c.name}` }));
  const roomOptions = rooms.map(r => ({ value: r.id, label: `${r.name} (${r.type === 'RUANG_KULIAH' ? 'Kuliah/Tutor' : 'Lab/Skills'})` }));
  const lecturerOptions = lecturers.map(l => ({ value: l.id, label: `${l.code} - ${l.fullName}` }));
  const conflictOptions = Array.from(new Set(activeSemesterSchedules.map(s => s.courseId))).map(cId => {
    const crs = courses.find(c => c.id === cId);
    return crs ? { value: cId, label: `Bentrok khusus dengan: ${crs.name}` } : null;
  }).filter(Boolean) as {value: string, label: string}[];

  const handleClassChange = (index: number, field: string, value: any) => {
    const newClasses = [...batchFormData.classes];
    newClasses[index][field] = value;
    setBatchFormData({ ...batchFormData, classes: newClasses });
  };

  const handleSessionChange = (index: number, field: string, value: any) => {
    const newSessions = [...batchFormData.sessions];
    newSessions[index][field] = value;
    setBatchFormData({ ...batchFormData, sessions: newSessions });
  };

  const handleStartEdit = (courseId: string) => {
    const courseSchedules = schedules.filter(s => s.courseId === courseId && s.semesterId === selectedSemester);
    if (courseSchedules.length === 0) return;

    const courseFirst = courseSchedules[0];

    const classSemMatch = courseFirst.classGroup.match(/KED-(\d+)/);
    const semNumber = classSemMatch ? parseInt(classSemMatch[1], 10) : 1;
    setClassSemester(semNumber);

    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const populatedClasses = letters.map(letter => {
      const className = `KED-${semNumber}${letter}`;
      const classScheds = courseSchedules.filter(s => s.classGroup === className);
      const isActive = classScheds.length > 0;
      
      const lecturerIds = isActive 
        ? Array.from(new Set(classScheds.flatMap(s => s.scheduleLecturers.map(sl => sl.lecturerId))))
        : [];
      const roomIds = isActive
        ? Array.from(new Set(classScheds.flatMap(s => s.scheduleRooms.map(sr => sr.roomId))))
        : [];

      return {
        name: className,
        isActive,
        lecturerIds,
        roomIds
      };
    });

    const sessionMap = new Map<string, { day: DayOfWeek; startTime: string; duration: number }>();
    courseSchedules.forEach(s => {
      const [sh, sm] = s.startTime.split(':').map(Number);
      const [eh, em] = s.endTime.split(':').map(Number);
      const durationHours = eh - sh;
      const key = `${s.day}-${s.startTime}`;
      sessionMap.set(key, {
        day: s.day,
        startTime: s.startTime,
        duration: durationHours || 2
      });
    });

    const extractedSessions = Array.from(sessionMap.values());
    const populatedSessions = defaultSessions.map((ds, idx) => {
      const ext = extractedSessions[idx];
      if (ext) {
        return {
          isActive: true,
          day: ext.day,
          startTime: ext.startTime,
          duration: ext.duration
        };
      }
      return {
        isActive: false,
        day: ds.day,
        startTime: ds.startTime,
        duration: ds.duration
      };
    });

    if (extractedSessions.length > defaultSessions.length) {
      for (let i = defaultSessions.length; i < extractedSessions.length; i++) {
        populatedSessions.push({
          isActive: true,
          day: extractedSessions[i].day,
          startTime: extractedSessions[i].startTime,
          duration: extractedSessions[i].duration
        });
      }
    }

    setEditingCourseId(courseId);
    setBatchFormData({
      courseId: courseId,
      allowConflictCourseId: '',
      classes: populatedClasses,
      sessions: populatedSessions
    });

    setActiveTab('create');
    toast.info(`Formulir diisi dengan jadwal ${courseFirst.course.name}`);
  };

  const handleResetForm = () => {
    setConflicts([]);
    setClassSemester(1);
    setEditingCourseId(null);
    setBatchFormData({
      courseId: '',
      allowConflictCourseId: '',
      classes: JSON.parse(JSON.stringify(defaultClasses)),
      sessions: JSON.parse(JSON.stringify(defaultSessions))
    });
    toast.success('Formulir berhasil dikosongkan');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setConflicts([]);

    const activeClasses = batchFormData.classes.filter((c: any) => c.isActive);
    const activeSessions = batchFormData.sessions.filter((s: any) => s.isActive);

    if (!batchFormData.courseId) {
      toast.error('Pilih Mata Kuliah Utama');
      setLoading(false); return;
    }
    if (activeClasses.length === 0) {
      toast.error('Pilih minimal 1 Kelas');
      setLoading(false); return;
    }
    if (activeSessions.length === 0) {
      toast.error('Pilih minimal 1 Sesi Waktu');
      setLoading(false); return;
    }

    for (const c of activeClasses) {
      if (c.roomIds.length === 0) {
        toast.error(`Pilih minimal 1 ruangan untuk Kelas ${c.name}`);
        setLoading(false); return;
      }
      if (c.roomIds.length > 3) {
        toast.error(`Maksimal 3 ruangan untuk Kelas ${c.name}`);
        setLoading(false); return;
      }
      if (c.lecturerIds.length === 0) {
        toast.error(`Pilih minimal 1 dosen untuk Kelas ${c.name}`);
        setLoading(false); return;
      }
      if (c.lecturerIds.length > 2) {
        toast.error(`Maksimal 2 dosen untuk Kelas ${c.name}`);
        setLoading(false); return;
      }
    }

    function calculateEndTime(startTime: string, durationHours: number): string {
      const [h, m] = startTime.split(':').map(Number);
      const endH = h + durationHours;
      return `${endH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    }

    try {
      const body = {
        courseId: batchFormData.courseId,
        semesterId: selectedSemester,
        allowConflictCourseId: batchFormData.allowConflictCourseId,
        classes: activeClasses.map((c: any) => ({
          name: c.name,
          lecturerIds: c.lecturerIds,
          roomIds: c.roomIds
        })),
        sessions: activeSessions.map((s: any) => ({
          day: s.day,
          startTime: s.startTime,
          duration: Number(s.duration)
        }))
      };

      const method = editingCourseId ? 'PUT' : 'POST';
      const res = await fetch('/api/schedules/batch', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(editingCourseId ? 'Jadwal kuliah berhasil diperbarui' : `${data.count} jadwal berhasil dibuat`);
        window.location.reload();
      } else {
        if (data.conflicts) {
          setConflicts(data.conflicts);
          toast.error('Terjadi bentrok jadwal! Periksa panel notifikasi merah.');
        } else {
          toast.error(data.error || 'Terjadi kesalahan');
        }
      }
    } catch (error) {
      toast.error('Gagal menghubungi server');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (activeSemesterSchedules.length === 0) {
      toast.error('Tidak ada jadwal untuk diekspor pada semester ini');
      return;
    }

    const sem = semesters.find(s => s.id === selectedSemester);
    const semName = sem ? sem.name.replace(/\s+/g, '_') : 'Semester';

    const dataToExport = activeSemesterSchedules.map((s, index) => ({
      'No': index + 1,
      'Hari': s.day,
      'Jam Mulai': s.startTime,
      'Jam Selesai': s.endTime,
      'Kode MK': s.course.code,
      'Mata Kuliah': s.course.name,
      'Kelas': s.classGroup,
      'Dosen': s.scheduleLecturers.map(sl => sl.lecturer.fullName).join(', '),
      'Ruangan': s.scheduleRooms.map(sr => sr.room.name).join(', ')
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Jadwal Perkuliahan');

    // Auto-adjust column width
    const maxLens = Object.keys(dataToExport[0] || {}).map(key => {
      const lens = dataToExport.map(x => String((x as any)[key] || '').length);
      return { wch: Math.max(...lens, key.length) + 3 };
    });
    worksheet['!cols'] = maxLens;

    XLSX.writeFile(workbook, `Jadwal_Perkuliahan_${semName}.xlsx`);
    toast.success('Jadwal berhasil diekspor ke Excel!');
  };

  const handleClearAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/schedules/clear', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ semesterId: selectedSemester, password: clearPassword })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Berhasil menghapus ${data.count} jadwal!`);
        setShowClearModal(false);
        setClearPassword('');
        setSchedules(schedules.filter(s => s.semesterId !== selectedSemester));
        window.location.reload();
      } else {
        toast.error(data.error || 'Gagal menghapus jadwal');
      }
    } catch (err) {
      toast.error('Kesalahan jaringan');
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus jadwal ini?')) return;
    try {
      const res = await fetch(`/api/schedules?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSchedules(schedules.filter(s => s.id !== id));
        toast.success('Jadwal berhasil dihapus');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Gagal menghapus jadwal');
      }
    } catch (error) {
      toast.error('Gagal menghubungi server');
    }
  };

  // Custom react-select styles for premium look
  const selectStyles = {
    control: (base: any, state: any) => ({
      ...base,
      border: state.isFocused ? '1px solid #3b82f6' : '1px solid #cbd5e1',
      boxShadow: state.isFocused ? '0 0 0 1px #3b82f6' : 'none',
      borderRadius: '0.5rem',
      backgroundColor: '#ffffff',
      fontSize: '0.875rem',
      padding: '2px',
      '&:hover': {
        border: '1px solid #94a3b8'
      }
    }),
    option: (base: any, state: any) => ({
      ...base,
      fontSize: '0.875rem',
      backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#f1f5f9' : '#ffffff',
      color: state.isSelected ? '#ffffff' : '#334155',
    }),
    multiValue: (base: any) => ({
      ...base,
      backgroundColor: '#eff6ff',
      borderRadius: '0.375rem',
      border: '1px solid #dbeafe'
    }),
    multiValueLabel: (base: any) => ({
      ...base,
      color: '#1e40af',
      fontSize: '0.75rem',
      fontWeight: '600'
    }),
  };

  return (
    <div className="w-full flex flex-col min-h-screen pb-16 bg-slate-50/50">
      
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Kelola Jadwal Kuliah</h1>
          <p className="text-slate-500 mt-1">Buat, kosongkan, dan tinjau seluruh jadwal kuliah massal dalam satu panel terpadu.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-4 py-2.5 bg-white border border-slate-200 rounded-lg shadow-sm text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[220px] text-sm cursor-pointer"
          >
            {semesters.map(s => {
              const displayName = s.name.includes(s.year) ? s.name : `${s.name} (${s.year})`;
              return (
                <option key={s.id} value={s.id}>{displayName}</option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Tabs Switcher - Clean Underline Style */}
      <div className="flex border-b border-outline-variant mb-6 w-full shrink-0">
        <button
          onClick={() => setActiveTab('view')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'view'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-primary'
          }`}
        >
          <List size={16} /> Daftar Jadwal Aktif
        </button>
        <button
          onClick={() => {
            setActiveTab('create');
            setEditingCourseId(null);
            setBatchFormData({
              courseId: '',
              allowConflictCourseId: '',
              classes: JSON.parse(JSON.stringify(defaultClasses)),
              sessions: JSON.parse(JSON.stringify(defaultSessions))
            });
          }}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'create' && !editingCourseId
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-primary'
          }`}
          disabled={!selectedSemester}
        >
          <Plus size={16} /> Buat Jadwal Baru
        </button>
        <button
          onClick={() => setActiveTab('edit')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'edit' || (activeTab === 'create' && editingCourseId)
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-primary'
          }`}
          disabled={!selectedSemester}
        >
          <RefreshCw size={16} /> Edit Jadwal
        </button>
        <button
          onClick={() => setActiveTab('smart-import')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'smart-import'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-on-surface-variant hover:text-blue-600'
          }`}
          disabled={!selectedSemester}
        >
          <Sparkles size={16} /> Smart Import (AI)
        </button>
      </div>

      {/* Main Content Area based on Tab */}
      {activeTab === 'view' ? (
        /* ============ TAB VIEW: VIEW & EXPORT SCHEDULES ============ */
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-outline-variant shadow-[0px_4px_20px_rgba(0,0,0,0.04)] p-4 flex flex-wrap items-center justify-between gap-6">
            <div className="flex gap-6 overflow-x-auto border-b border-outline-variant w-full sm:w-auto">
              {DAYS.map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`py-3 px-1 font-bold text-xs transition-all border-b-2 cursor-pointer ${
                    selectedDay === day
                      ? 'border-primary text-primary'
                      : 'border-transparent text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button 
                onClick={handleExportExcel} 
                className="flex items-center gap-2 px-4 py-2 bg-white border border-outline-variant text-on-surface-variant hover:bg-surface-variant rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                disabled={!selectedSemester || activeSemesterSchedules.length === 0}
              >
                <Download size={14} /> Export Excel
              </button>
              <button 
                onClick={() => setShowClearModal(true)} 
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-red-650 hover:bg-red-50 rounded-lg text-sm font-bold transition-all shadow-sm cursor-pointer"
                disabled={!selectedSemester}
              >
                <Trash2 size={16} /> Kosongkan Jadwal
              </button>
            </div>
          </div>

          {!selectedSemester ? (
            <div className="bg-white rounded-2xl border border-slate-200 border-dashed py-20 text-center text-slate-400 shadow-sm">
              <CalendarIcon size={48} className="mx-auto mb-4 opacity-30 text-blue-500" />
              <h3 className="text-lg font-bold text-slate-700 mb-1">Semester Belum Terpilih</h3>
              <p className="text-sm text-slate-500">Pilih semester aktif di pojok kanan atas untuk melihat jadwal</p>
            </div>
          ) : currentDaySchedules.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 py-20 text-center text-slate-400 shadow-sm">
              <CalendarIcon size={48} className="mx-auto mb-4 opacity-20" />
              <h3 className="text-lg font-bold text-slate-600 mb-1">Belum Ada Jadwal</h3>
              <p className="text-sm text-slate-500">Belum ada jadwal kuliah yang terdaftar pada hari {selectedDay}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {currentDaySchedules.map((schedule) => (
                <div key={schedule.id} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all group relative flex flex-col">
                  
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleDelete(schedule.id)} 
                      className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-colors border border-red-100 shadow-sm"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <span className="flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">
                      <Clock size={13} />
                      {schedule.startTime} - {schedule.endTime}
                    </span>
                    <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-100">
                      Kelas {schedule.classGroup}
                    </span>
                  </div>
                  
                  <h3 className="font-bold text-slate-800 text-base leading-snug mb-1 pr-8">
                    {schedule.course.name}
                  </h3>
                  <div className="text-xs font-semibold text-slate-400 mb-4 tracking-wide">
                    {schedule.course.code}
                  </div>
                  
                  <div className="mt-auto space-y-2.5 pt-4 border-t border-slate-100">
                    <div className="flex items-start gap-2.5">
                      <MapPin size={15} className="text-slate-400 mt-0.5 shrink-0" />
                      <div className="text-xs text-slate-700 font-bold leading-normal">
                        {schedule.scheduleRooms.map(sr => sr.room.name).join(', ')}
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Users size={15} className="text-slate-400 mt-0.5 shrink-0" />
                      <div className="text-xs text-slate-600 font-medium leading-relaxed">
                        {schedule.scheduleLecturers.map(sl => sl.lecturer.fullName).join(', ')}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'edit' ? (
        /* ============ TAB EDIT: CHOOSE COURSE TO EDIT ============ */
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Pilih Mata Kuliah yang Ingin Diedit</h3>
            {Array.from(new Set(activeSemesterSchedules.map(s => s.courseId))).length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada jadwal yang di-input pada semester ini.</p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-2">
                {Array.from(new Set(activeSemesterSchedules.map(s => s.courseId))).map(courseId => {
                  const course = courses.find(c => c.id === courseId);
                  if (!course) return null;
                  const schedCount = activeSemesterSchedules.filter(s => s.courseId === courseId).length;
                  
                  return (
                    <div key={courseId} className="py-3.5 flex items-center justify-between group">
                      <div>
                        <div className="font-bold text-sm text-slate-800">{course.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{course.code} • {schedCount} Sesi Terjadwal</div>
                      </div>
                      <button
                        onClick={() => handleStartEdit(courseId)}
                        className="px-4 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-xs font-bold transition-all border border-blue-100 shadow-sm cursor-pointer"
                      >
                        Edit Jadwal
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ============ TAB CREATE: FULL-PAGE SPACIOUS SCHEDULING FORM ============ */
        <div className="space-y-6">
          {editingCourseId && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex justify-between items-center shadow-sm">
              <div>
                <p className="text-sm font-bold text-[#005396]">Mode Edit Jadwal Aktif</p>
                <p className="text-xs text-slate-500 mt-0.5">Anda sedang mengedit jadwal untuk mata kuliah: <strong>{courses.find(c => c.id === editingCourseId)?.name}</strong>. Menyimpan data akan menimpa jadwal lama.</p>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setEditingCourseId(null);
                  handleResetForm();
                }}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-55 text-xs font-bold text-slate-600 border border-slate-200 rounded-lg cursor-pointer transition-all shadow-sm"
              >
                Batal Edit
              </button>
            </div>
          )}
          {conflicts.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 text-red-700 font-bold mb-3">
                <AlertTriangle size={20} /> Bentrok Penjadwalan Terdeteksi!
              </div>
              <ul className="list-disc pl-5 text-sm text-red-600 space-y-1.5 font-semibold">
                {conflicts.map((c, i) => (
                  <li key={i}>{c.message}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-slate-200 p-8 rounded-2xl shadow-sm">
            
            {/* Step 1: Mata Kuliah */}
            <div className="border-b border-slate-100 pb-6">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">1</span>
                <h3 className="text-lg font-bold text-slate-800">Mata Kuliah & Pengecualian Bentrok</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih Mata Kuliah</label>
                  <Select
                    options={courseOptions}
                    styles={selectStyles}
                    placeholder="Cari & pilih mata kuliah utama..."
                    onChange={(val: any) => setBatchFormData({...batchFormData, courseId: val?.value || ''})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Izinkan Bentrok Khusus (Opsional)</label>
                  <Select
                    options={conflictOptions}
                    styles={selectStyles}
                    placeholder="Contoh: Izinkan bertumpuk dengan FBS I..."
                    isClearable
                    onChange={(val: any) => setBatchFormData({...batchFormData, allowConflictCourseId: val?.value || ''})}
                  />
                  <p className="text-[10px] text-slate-400 mt-1.5 font-medium">Bermanfaat jika MK bersangkutan merupakan kelas paralel yang digabung di satu ruangan besar.</p>
                </div>
              </div>
            </div>

            {/* Step 2: Kelas & Ruangan */}
            <div className="border-b border-slate-100 pb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">2</span>
                  <h3 className="text-lg font-bold text-slate-800">Konfigurasi Kelas & Ruang Praktek</h3>
                </div>
                <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">Dosen Maks 2 • Ruangan Maks 3</span>
              </div>

              {/* Angkatan Semester Selector */}
              <div className="mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Pilih Semester Kelas (Angkatan) untuk Format Nama: KED-(SEMESTER+A/B/C/D/E)
                </label>
                <div className="flex gap-2 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(semNum => (
                    <button
                      key={semNum}
                      type="button"
                      onClick={() => {
                        setClassSemester(semNum);
                        // Update the names in batchFormData.classes dynamically!
                        const newClasses = batchFormData.classes.map((c: any, idx: number) => {
                          const letter = ['A', 'B', 'C', 'D', 'E', 'F'][idx];
                          return {
                            ...c,
                            name: `KED-${semNum}${letter}`
                          };
                        });
                        setBatchFormData({ ...batchFormData, classes: newClasses });
                      }}
                      className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
                        classSemester === semNum
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-50'
                      }`}
                    >
                      Semester {semNum}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="space-y-4">
                {batchFormData.classes.map((c: any, i: number) => (
                  <div 
                    key={c.name}
                    className={`flex flex-col xl:flex-row gap-5 p-5 rounded-2xl border transition-all duration-200 ${
                      c.isActive 
                        ? 'border-blue-200 bg-blue-50/20 shadow-sm' 
                        : 'border-slate-100 bg-slate-50/40 opacity-60'
                    }`}
                  >
                    {/* Checkbox & Class Name */}
                    <label className="flex items-center gap-3 xl:w-36 shrink-0 cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={c.isActive}
                        onChange={e => handleClassChange(i, 'isActive', e.target.checked)}
                        className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                      />
                      <span className="font-bold text-slate-800 text-base">Kelas {c.name}</span>
                    </label>
                    
                    {/* Room and Lecturer dropdowns */}
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className={!c.isActive ? 'pointer-events-none opacity-50' : ''}>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Ruangan (Pilih 1 s/d 3 Ruangan)</label>
                        <Select
                          isMulti
                          options={roomOptions}
                          styles={selectStyles}
                          placeholder="Pilih ruangan..."
                          value={roomOptions.filter(opt => c.roomIds.includes(opt.value))}
                          onChange={(vals: any) => {
                            if (vals.length <= 3) {
                              handleClassChange(i, 'roomIds', vals.map((v:any) => v.value));
                            } else {
                              toast.warning('Maksimal 3 ruangan untuk 1 kelas');
                            }
                          }}
                        />
                      </div>
                      <div className={!c.isActive ? 'pointer-events-none opacity-50' : ''}>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Dosen Pengampu (Pilih 1 s/d 2 Dosen)</label>
                        <Select
                          isMulti
                          options={lecturerOptions}
                          styles={selectStyles}
                          placeholder="Pilih dosen..."
                          value={lecturerOptions.filter(opt => c.lecturerIds.includes(opt.value))}
                          onChange={(vals: any) => {
                            if (vals.length <= 2) {
                              handleClassChange(i, 'lecturerIds', vals.map((v:any) => v.value));
                            } else {
                              toast.warning('Maksimal 2 dosen pengampu');
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3: Waktu */}
            <div className="pb-4">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">3</span>
                <h3 className="text-lg font-bold text-slate-800">Sesi Waktu Perkuliahan</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {batchFormData.sessions.map((sess: any, i: number) => (
                  <div 
                    key={i} 
                    className={`p-5 rounded-2xl border transition-all ${
                      sess.isActive 
                        ? 'border-blue-200 bg-blue-50/20 shadow-sm' 
                        : 'border-slate-100 bg-slate-50/40 opacity-70'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 mb-4 cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={sess.isActive}
                        onChange={e => handleSessionChange(i, 'isActive', e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                      />
                      <span className="font-bold text-slate-700 text-sm">Jadwalkan Sesi {i+1}</span>
                    </label>
                    
                    <div className={`space-y-4 ${!sess.isActive ? 'opacity-40 pointer-events-none' : ''}`}>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Hari</label>
                        <select 
                          value={sess.day}
                          onChange={e => handleSessionChange(i, 'day', e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Jam Mulai</label>
                          <select 
                            value={sess.startTime}
                            onChange={e => handleSessionChange(i, 'startTime', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Durasi Kelas</label>
                          <select 
                            value={sess.duration}
                            onChange={e => handleSessionChange(i, 'duration', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="1">1 Jam</option>
                            <option value="2">2 Jam</option>
                            <option value="3">3 Jam</option>
                            <option value="4">4 Jam</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Form Actions */}
            <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
              <button 
                type="button" 
                onClick={handleResetForm}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all text-sm"
              >
                <RefreshCw size={15} /> Kosongkan Form
              </button>
              <div className="flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setActiveTab('view')}
                  className="px-6 py-2.5 rounded-lg border border-slate-200 text-slate-600 bg-white font-bold hover:bg-slate-50 transition-colors text-sm"
                >
                  Kembali
                </button>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="bg-blue-600 text-white px-8 py-2.5 rounded-lg font-bold hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all flex items-center gap-2 text-sm cursor-pointer"
                >
                  <Save size={15} /> {loading ? 'Memproses...' : editingCourseId ? 'Simpan Perubahan Jadwal' : 'Generate Jadwal'}
                </button>
              </div>
            </div>

          </form>
        </div>
      )}

      {activeTab === 'smart-import' && (
        <div className="bg-white rounded-xl border border-outline-variant shadow-sm p-6">
          <SmartImportAI 
            semesters={semesters} 
            onImportSuccess={() => window.location.reload()} 
          />
        </div>
      )}

      {/* Clear Modal Confirmation (Always floating modal for protection) */}
      {showClearModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleClearAll} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-6 border border-slate-150 animate-in zoom-in duration-200">
            <h2 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2"><AlertTriangle size={20} className="text-red-500"/> Kosongkan Jadwal Semester</h2>
            <p className="text-xs text-slate-500 mb-5 leading-relaxed font-medium">Aksi ini akan menghapus **SEMUA** jadwal yang terdaftar pada semester ini secara permanen. Masukkan password admin Anda untuk konfirmasi keamanan.</p>
            <div className="mb-6">
              <input 
                type="password" 
                value={clearPassword} 
                onChange={e => setClearPassword(e.target.value)} 
                required 
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium" 
                placeholder="Masukkan Password Admin" 
              />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowClearModal(false)} className="px-4 py-2 text-slate-650 font-bold hover:bg-slate-50 rounded-lg text-sm">Batal</button>
              <button type="submit" disabled={loading} className="bg-red-600 text-white px-5 py-2 rounded-lg font-bold hover:bg-red-700 shadow-sm shadow-red-600/20 text-sm">Hapus Semua</button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
