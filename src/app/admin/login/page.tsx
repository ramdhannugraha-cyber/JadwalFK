'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('Login berhasil!');
        router.push('/admin/dashboard');
        router.refresh();
      } else {
        toast.error(data.error || 'Login gagal');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background">
      
      {/* Decorative Blur Blobs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-tertiary/10 rounded-full blur-3xl"></div>
      
      <div className="relative z-10 w-full max-w-md p-6">
        <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-outline-variant/30 p-8 flex flex-col gap-6">
          
          {/* Header */}
          <div className="text-center flex flex-col gap-1">
            <h1 className="font-plus-jakarta text-3xl font-extrabold text-primary tracking-tight">Smart Scheduling</h1>
            <h2 className="font-plus-jakarta text-lg font-bold text-on-surface">FK UPI</h2>
            <p className="text-xs text-on-surface-variant font-bold uppercase tracking-wider mt-1">Masuk ke panel admin</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            
            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase text-on-surface-variant tracking-wider px-1">Email</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Mail size={16} />
                </span>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@fk.upi.edu" 
                  required 
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-xs font-semibold text-on-surface"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase text-on-surface-variant tracking-wider px-1">Password</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Lock size={16} />
                </span>
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" 
                  required 
                  className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-xs font-semibold text-on-surface"
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-primary text-white py-3 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-200 hover:scale-[1.02] active:scale-95 transition-all duration-300 mt-4 cursor-pointer flex justify-center items-center"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Masuk'
              )}
            </button>

          </form>

          {/* Footer Back Link */}
          <div className="text-center">
            <Link 
              href="/" 
              className="text-xs font-bold text-on-surface-variant hover:text-primary transition-colors uppercase tracking-wider"
            >
              Kembali ke Beranda
            </Link>
          </div>

        </div>
      </div>
      
    </main>
  );
}
