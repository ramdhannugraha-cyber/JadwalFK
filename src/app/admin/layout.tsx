'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Calendar, 
  Building2, 
  Users, 
  BookOpen, 
  Search, 
  Eye, 
  LogOut, 
  Menu, 
  X, 
  Settings, 
  ShieldCheck, 
  HelpCircle, 
  Bell, 
  HeartPulse,
  Grid
} from 'lucide-react';
import { Toaster } from 'sonner';
import './admin.css';

interface User {
  name: string;
  role: string;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoUrl, setLogoUrl] = useState<string>('/logo-fk-upi.png');
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const checkLogo = async () => {
      try {
        const res = await fetch('/logo-fk-upi.png', { method: 'HEAD' });
        if (res.ok) {
          setLogoUrl('/logo-fk-upi.png?t=' + Date.now());
        } else {
          setLogoUrl('https://upload.wikimedia.org/wikipedia/commons/d/d7/Logo_Universitas_Pendidikan_Indonesia.svg');
        }
      } catch {
        setLogoUrl('https://upload.wikimedia.org/wikipedia/commons/d/d7/Logo_Universitas_Pendidikan_Indonesia.svg');
      }
    };
    checkLogo();

    const handleLogoUpdate = () => checkLogo();
    window.addEventListener('logo-updated', handleLogoUpdate);
    return () => window.removeEventListener('logo-updated', handleLogoUpdate);
  }, []);

  useEffect(() => {
    // Check session
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/session');
        const data = await res.json();
        
        if (!data.user && !pathname.includes('/login')) {
          router.push('/admin/login');
        } else {
          setUser(data.user);
        }
      } catch (error) {
        if (!pathname.includes('/login')) {
          router.push('/admin/login');
        }
      } finally {
        setLoading(false);
      }
    };
    
    checkSession();
  }, [pathname, router]);

  const handleLogout = async () => {
    await fetch('/api/auth/signout', { method: 'POST' });
    router.push('/admin/login');
  };

  // Don't show sidebar for login page
  if (pathname.includes('/login')) {
    return <>{children}</>;
  }

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-background text-on-surface">Loading...</div>;
  }

  const navItems = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/jadwal', label: 'Kelola Jadwal', icon: Calendar },
    { href: '/admin/jadwal-ruangan', label: 'Matriks Ruangan', icon: Grid },
    { href: '/admin/ruangan', label: 'Kelola Ruangan', icon: Building2 },
    { href: '/admin/dosen', label: 'Kelola Dosen', icon: Users },
    { href: '/admin/kurikulum', label: 'Kelola Kurikulum', icon: BookOpen },
    { href: '/admin/cari-ruangan', label: 'Cari Ruangan', icon: Search },
    { href: '/admin/settings', label: 'Pengaturan', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-background text-on-surface font-sans">
      
      {/* Sidebar Navigation */}
      <aside className={`w-[280px] bg-surface-container-low border-r border-outline-variant flex flex-col h-screen sticky top-0 z-50 p-6 gap-2 transition-all duration-300 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:-ml-[280px]'
      } fixed md:static`}>
        
        {/* Logo Section */}
        <div className="flex items-center gap-4 px-2 py-3 mb-6 shrink-0">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-on-primary shadow-sm">
            <HeartPulse size={22} />
          </div>
          <div>
            <h1 className="font-plus-jakarta text-lg font-bold text-primary leading-tight">FK UPI</h1>
            <p className="text-[11px] text-on-surface-variant font-semibold tracking-wide leading-none mt-0.5">Academic Portal</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href} 
                className={`flex items-center gap-4 px-4 py-3 text-sm font-semibold rounded-lg transition-all ${
                  isActive 
                    ? 'bg-primary-container text-on-primary-container shadow-sm' 
                    : 'text-on-surface-variant hover:bg-surface-variant hover:translate-x-1'
                }`}
              >
                <Icon size={18} className="shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        
        {/* Profile & Footer actions inside Sidebar */}
        <div className="mt-auto pt-4 border-t border-outline-variant flex flex-col gap-3 shrink-0 bg-surface-container-low pb-2">
          {/* Profile badge moved to sidebar */}
          <div className="flex items-center gap-3 px-3 py-2.5 bg-surface-container rounded-lg border border-outline-variant/30">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center font-bold text-white text-sm shrink-0 shadow-sm">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-on-surface text-sm leading-tight truncate">{user?.name || 'User'}</p>
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold mt-1 truncate">{user?.role || 'Admin'}</p>
            </div>
          </div>

          <button 
            onClick={handleLogout} 
            className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-error hover:bg-error-container/50 hover:text-error transition-all cursor-pointer w-full border border-error/20 bg-error/5"
          >
            <LogOut size={16} className="shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* Top Header Navigation */}
        <header className="h-[72px] flex items-center justify-between px-10 w-full sticky top-0 z-40 bg-surface-container-lowest/80 backdrop-blur-md border-b border-outline-variant shadow-sm shrink-0">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)} 
              className="p-2 text-on-surface-variant hover:bg-surface-variant rounded-full transition-colors cursor-pointer"
            >
              <Menu size={20} />
            </button>
            <span className="font-plus-jakarta text-lg font-bold text-primary hidden sm:inline">
              Faculty of Medicine UPI
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Notification Badge */}
            <div className="relative cursor-pointer group">
              <span className="p-2 text-on-surface-variant hover:bg-surface-container rounded-full block transition-colors">
                <Bell size={20} />
              </span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full border border-white"></span>
            </div>
          </div>
        </header>

        {/* Page Content canvas */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 w-full flex flex-col">
          <div className="flex-1">
            {children}
          </div>
          <footer className="mt-10 border-t border-slate-200 pt-6 text-center shrink-0">
            <p className="text-sm font-semibold text-slate-400">Development by Ramdhan Nugraha</p>
          </footer>
        </main>
      </div>
      
      <Toaster position="top-right" richColors theme="light" />
    </div>
  );
}
