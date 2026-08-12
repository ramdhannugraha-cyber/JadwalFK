'use client';

import { Building2, Users, BookOpen, Calendar, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface Stats {
  rooms: number;
  lecturers: number;
  courses: number;
  schedules: number;
  semesters: number;
}

interface ChartItem {
  name: string;
  Jumlah: number;
}

export default function DashboardClient({ 
  initialStats, 
  chartData 
}: { 
  initialStats: Stats;
  chartData: ChartItem[];
}) {
  const statCards = [
    { label: "Today's Classes", value: initialStats.schedules, icon: Calendar, bg: 'bg-primary-fixed', text: 'text-primary', badge: '+2 from yesterday' },
    { label: 'Available Rooms', value: initialStats.rooms, icon: Building2, bg: 'bg-secondary-fixed', text: 'text-secondary', badge: '65% Capacity' },
    { label: 'Active Lecturers', value: initialStats.lecturers, icon: Users, bg: 'bg-tertiary-fixed/30', text: 'text-tertiary', badge: 'On-Site' },
    { label: 'Courses Tracked', value: initialStats.courses, icon: BookOpen, bg: 'bg-error-container/30', text: 'text-error', badge: 'Peak Hour' },
  ];

  return (
    <div className="w-full space-y-6">
      
      {/* Hero Welcome Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-plus-jakarta text-3xl font-bold text-primary tracking-tight">Academic Overview</h1>
          <p className="text-on-surface-variant font-medium mt-1">Here's the academic overview for the Faculty of Medicine today.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div 
              key={idx} 
              className="bg-white p-6 rounded-xl border border-outline-variant shadow-[0px_4px_20px_rgba(0,0,0,0.04)] hover:shadow-md transition-all group flex flex-col justify-between"
            >
              <div className="flex justify-between items-start mb-6">
                <div className={`w-12 h-12 rounded-lg ${stat.bg} ${stat.text} flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors`}>
                  <Icon size={24} />
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                  {stat.badge}
                </span>
              </div>
              <div>
                <p className="text-on-surface-variant font-medium text-sm">{stat.label}</p>
                <h3 className="font-plus-jakarta text-3xl font-bold mt-1 text-on-surface">{stat.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main two-column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        
        {/* Left Column: Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-outline-variant shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex flex-col min-h-[380px]">
          <div className="border-b border-outline-variant pb-4 mb-6">
            <h2 className="font-plus-jakarta text-lg font-bold text-on-surface">Schedule Workload Distribution</h2>
            <p className="text-on-surface-variant text-xs font-semibold mt-0.5">Real-time status of ongoing and weekly medical lectures.</p>
          </div>
          
          <div className="flex-1 w-full h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6eeff" />
                <XAxis 
                  dataKey="name" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#717783', fontSize: 11, fontWeight: 'bold' }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#717783', fontSize: 11 }} 
                />
                <Tooltip 
                  cursor={{ fill: '#eff4ff' }}
                  contentStyle={{ 
                    background: '#ffffff', 
                    border: '1px solid #c1c7d3', 
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    color: '#121c2a'
                  }} 
                />
                <Bar 
                  dataKey="Jumlah" 
                  fill="#005396" 
                  radius={[4, 4, 0, 0]} 
                  maxBarSize={45} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Actions & Utilization */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          {/* Quick Actions Card */}
          <div className="bg-white p-6 rounded-xl border border-outline-variant shadow-[0px_4px_20px_rgba(0,0,0,0.04)]">
            <h3 className="font-plus-jakarta text-base font-bold text-on-surface mb-4 pb-3 border-b border-outline-variant">Quick Actions</h3>
            <div className="space-y-3">
              <Link href="/admin/jadwal" className="flex items-center gap-3 px-4 py-3 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-variant hover:translate-x-1 transition-all font-semibold text-xs">
                <Calendar size={16} className="text-primary" />
                <span>Manage Schedule</span>
              </Link>
              <Link href="/admin/cari-ruangan" className="flex items-center gap-3 px-4 py-3 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-variant hover:translate-x-1 transition-all font-semibold text-xs">
                <Building2 size={16} className="text-secondary" />
                <span>Search Available Rooms</span>
              </Link>
              <Link href="/jadwal" target="_blank" className="flex items-center gap-3 px-4 py-3 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-variant hover:translate-x-1 transition-all font-semibold text-xs">
                <BookOpen size={16} className="text-tertiary" />
                <span>Open Public Schedule</span>
              </Link>
            </div>
          </div>

          {/* Room Utilization Stats */}
          <div className="bg-primary text-on-primary rounded-xl p-6 shadow-lg shadow-primary/10 overflow-hidden relative flex-1 flex flex-col justify-between min-h-[160px]">
            <div className="absolute -right-8 -bottom-8 opacity-10 text-white">
              <Building2 size={120} />
            </div>
            <div>
              <h3 className="font-plus-jakarta text-base font-bold mb-1">Room Utilization</h3>
              <p className="text-xs opacity-85">Current week average active spaces</p>
            </div>
            <div className="mt-4">
              <div className="flex items-end gap-2 mb-2">
                <span className="text-3xl font-extrabold leading-none">84%</span>
                <span className="text-[11px] opacity-85 font-semibold mb-0.5">+4.2% vs last month</span>
              </div>
              <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: '84%' }}></div>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
