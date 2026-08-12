import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
});

export const metadata: Metadata = {
  title: 'Smart Scheduling FK UPI',
  description: 'Sistem Manajemen Jadwal Perkuliahan Cerdas - Fakultas Kedokteran UPI',
};

import AIAssistant from '@/components/AIAssistant';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${inter.variable} ${plusJakartaSans.variable} font-sans`}>
        {children}
        <AIAssistant />
        <Toaster position="top-right" richColors theme="light" />
      </body>
    </html>
  );
}
