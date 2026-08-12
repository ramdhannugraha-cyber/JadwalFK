import Link from 'next/link';
import { Calendar, Users, Building2, Shield, Zap, GripVertical, Search, ArrowRight, Sparkles } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="bg-[#f8f9ff] min-h-screen text-slate-800 font-sans relative overflow-x-hidden selection:bg-blue-100 selection:text-blue-800">
      
      {/* Dynamic Background Blobs */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(15,108,189,0.04)_0%,transparent_70%)] filter blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(15,108,189,0.03)_0%,transparent_70%)] filter blur-3xl"></div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-blue-100/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            
            {/* Logo and Branding */}
            <div className="flex items-center gap-3">
              <div className="bg-primary p-2.5 rounded-lg shadow-md shadow-blue-200">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-extrabold text-primary tracking-tight">Smart Scheduling</span>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              <Link href="#" className="text-slate-600 hover:text-primary font-bold text-xs transition-colors uppercase tracking-wider">Beranda</Link>
              <Link href="#" className="text-slate-600 hover:text-primary font-bold text-xs transition-colors uppercase tracking-wider">Panduan</Link>
              <Link href="#" className="text-slate-600 hover:text-primary font-bold text-xs transition-colors uppercase tracking-wider">Kontak</Link>
              <div className="h-6 w-[1px] bg-slate-200"></div>
              
              <Link 
                href="/admin/login" 
                className="flex items-center gap-2 text-slate-700 hover:text-primary font-extrabold text-xs uppercase tracking-wider transition-all group"
              >
                <Shield className="w-4 h-4 group-hover:scale-110 transition-transform" />
                Login Admin
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10">
        <section className="pt-20 pb-24 overflow-hidden">
          <div className="max-w-5xl mx-auto px-6 lg:px-8 text-center space-y-8">
            
            {/* Faculty Badge */}
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-50/80 border border-blue-100 text-primary text-xs font-bold uppercase tracking-wider shadow-sm">
              <Sparkles className="w-4 h-4 text-primary animate-pulse" />
              Fakultas Kedokteran Universitas Pendidikan Indonesia
            </div>

            {/* Main Headline */}
            <div className="space-y-4">
              <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight leading-none">
                Smart Scheduling<br/>
                <span className="text-primary mt-2 block">FK UPI</span>
              </h1>
              <p className="max-w-2xl mx-auto text-base md:text-lg text-slate-500 leading-relaxed pt-2">
                Sistem Manajemen Jadwal Perkuliahan Cerdas yang dirancang khusus untuk <span className="font-extrabold text-slate-800 border-b-2 border-primary/20 pb-0.5">Dosen & Mahasiswa</span> dalam memantau jadwal secara real-time.
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Link 
                href="/jadwal" 
                className="w-full sm:w-auto px-8 py-4 bg-primary text-white font-bold rounded-lg shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 group text-xs uppercase tracking-wider"
              >
                <Search className="w-4 h-4" />
                Lihat Jadwal Publik
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              
              <Link 
                href="/admin/login" 
                className="w-full sm:w-auto px-8 py-4 bg-white text-slate-700 font-bold rounded-lg border border-slate-200 hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider shadow-sm"
              >
                <Shield className="w-4 h-4" />
                Login Admin Portal
              </Link>
            </div>
          </div>
        </section>

        {/* Feature Cards section */}
        <section className="py-16 bg-white/50 border-t border-slate-100/60">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Feature 1 */}
              <div className="bg-blue-50/30 p-8 rounded-xl border border-blue-100/50 hover:shadow-md transition-all group flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 bg-blue-50 text-primary rounded-xl flex items-center justify-center mb-6 border border-blue-100 group-hover:scale-105 transition-transform">
                    <Shield className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">Bebas Bentrok Jadwal</h3>
                  <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                    Membantu dosen dan mahasiswa mendeteksi tumpang tindih (bentrok) waktu & ruangan secara instan, menjamin kelancaran aktivitas.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="bg-blue-50/30 p-8 rounded-xl border border-blue-100/50 hover:shadow-md transition-all group flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 bg-blue-50 text-primary rounded-xl flex items-center justify-center mb-6 border border-blue-100 group-hover:scale-105 transition-transform">
                    <Zap className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">Rekomendasi Cerdas</h3>
                  <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                    Memudahkan pencarian slot waktu dan ruangan kosong terbaik untuk keperluan kuliah pengganti atau kegiatan diskusi mahasiswa.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="bg-blue-50/30 p-8 rounded-xl border border-blue-100/50 hover:shadow-md transition-all group flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 bg-blue-50 text-primary rounded-xl flex items-center justify-center mb-6 border border-blue-100 group-hover:scale-105 transition-transform">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">Asisten AI Cura</h3>
                  <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                    Tanya Cura seputar jadwal harian, info ruangan kosong, atau potensi jadwal bentrok secara praktis via chat interaktif!
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Quick statistics row */}
        <section className="py-12 border-t border-slate-100/60">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <h4 className="font-plus-jakarta text-3xl font-extrabold text-primary">24</h4>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Total Ruangan</p>
              </div>
              <div className="border-x border-slate-150">
                <h4 className="font-plus-jakarta text-3xl font-extrabold text-primary">40+</h4>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Dosen Pengampu</p>
              </div>
              <div>
                <h4 className="font-plus-jakarta text-3xl font-extrabold text-primary">200+</h4>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Jadwal Kuliah</p>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-8">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center text-sm font-semibold text-slate-400">
          <p>Development by Ramdhan Nugraha</p>
        </div>
      </footer>

    </div>
  );
}
