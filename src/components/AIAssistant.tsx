'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Bot, Loader2, HeartPulse } from 'lucide-react';
import { toast } from 'sonner';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<ChatMessage[]>([
    { 
      role: 'model', 
      text: 'Halo! Saya **Cura**, asisten akademik pintar Fakultas Kedokteran UPI. Ada yang bisa saya bantu? Cura siap membantu Bapak/Ibu dosen dan teman-teman mahasiswa mengecek jadwal kuliah, mendeteksi potensi tumpang tindih (bentrok) jadwal, hingga mencarikan ruangan kosong. 😊' 
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isLoading]);

  const sendMessageToAPI = async (textToSend: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: history.slice(-10) // Send last 10 messages for context
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      setHistory((prev) => [...prev, { role: 'model', text: data.response }]);
    } catch (error: any) {
      console.error('Chat error:', error);
      toast.error(error.message || 'An error occurred while contacting the AI assistant.');
      setHistory((prev) => [
        ...prev,
        { role: 'model', text: 'Sorry, I am currently facing technical issues. Please try again later.' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isLoading) return;

    const userMessage = message;
    setMessage('');
    setHistory((prev) => [...prev, { role: 'user', text: userMessage }]);
    await sendMessageToAPI(userMessage);
  };

  const handleQuickAction = async (actionText: string) => {
    if (isLoading) return;
    setHistory((prev) => [...prev, { role: 'user', text: actionText }]);
    await sendMessageToAPI(actionText);
  };

  // Simple Markdown Formatter Helper
  const formatText = (text: string) => {
    return text.split('\n').map((line, idx) => {
      if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
        const cleanLine = line.replace(/^[-*]\s*/, '');
        return (
          <li key={idx} className="ml-4 list-disc text-xs my-1 text-on-surface">
            {parseInlineFormatting(cleanLine)}
          </li>
        );
      }
      return (
        <p key={idx} className="text-xs my-1 leading-relaxed text-on-surface">
          {parseInlineFormatting(line)}
        </p>
      );
    });
  };

  const parseInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index} className="font-extrabold text-primary">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div className="fixed bottom-24 right-10 z-50 flex flex-col items-end gap-4">
      {/* Chat Window */}
      {isOpen && (
        <div className="w-[360px] bg-white rounded-xl shadow-[0px_4px_25px_rgba(0,0,0,0.08)] border border-outline-variant/40 overflow-hidden flex flex-col transition-all duration-300 ease-in-out">
          
          {/* Header */}
          <div className="bg-primary-container p-4 flex justify-between items-center border-b border-outline-variant/20">
            <div className="flex items-center gap-2.5">
              <HeartPulse className="text-white" size={20} />
              <div>
                <h3 className="text-white font-bold text-sm leading-tight">Cura</h3>
                <span className="bg-white/20 text-white text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold block mt-0.5 w-max">
                  Asisten AI
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white transition-colors cursor-pointer bg-white/10 hover:bg-white/20 p-1.5 rounded-md"
            >
              <X size={15} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="h-80 overflow-y-auto p-4 flex flex-col gap-4 bg-surface-container-lowest">
            {history.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2 max-w-[85%] ${
                  msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                 {msg.role === 'model' && (
                  <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center shrink-0 border border-primary/10">
                    <HeartPulse className="text-white" size={13} />
                  </div>
                )}
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    msg.role === 'user'
                      ? 'bg-primary-container text-white rounded-tr-none'
                      : 'bg-surface-container-low text-on-surface rounded-tl-none border border-outline-variant/30'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p>{msg.text}</p>
                  ) : (
                    <div className="space-y-1">{formatText(msg.text)}</div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2 mr-auto max-w-[85%]">
                <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center shrink-0 border border-primary/10">
                  <HeartPulse className="text-white" size={13} />
                </div>
                <div className="p-3 bg-surface-container-low border border-outline-variant/30 rounded-xl rounded-tl-none flex items-center gap-2">
                  <Loader2 size={12} className="animate-spin text-primary" />
                  <span className="text-[10px] text-slate-400 font-bold">Cura sedang berpikir...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Action Chips */}
          <div className="px-4 py-2.5 flex flex-wrap gap-1.5 border-t border-outline-variant/10 bg-slate-50">
            <button 
              onClick={() => handleQuickAction('Cek bentrok jadwal kuliah semester aktif')}
              disabled={isLoading}
              className="px-2.5 py-1 bg-white hover:bg-primary-container/10 border border-outline-variant/40 text-primary text-[10px] font-bold rounded-full transition-colors cursor-pointer disabled:opacity-40"
            >
              Cek Bentrok
            </button>
            <button 
              onClick={() => handleQuickAction('Ruangan mana saja yang kosong saat ini?')}
              disabled={isLoading}
              className="px-2.5 py-1 bg-white hover:bg-primary-container/10 border border-outline-variant/40 text-primary text-[10px] font-bold rounded-full transition-colors cursor-pointer disabled:opacity-40"
            >
              Ketersediaan Ruangan
            </button>
            <button 
              onClick={() => handleQuickAction('Tampilkan FAQ dan panduan akademik fakultas')}
              disabled={isLoading}
              className="px-2.5 py-1 bg-white hover:bg-primary-container/10 border border-outline-variant/40 text-primary text-[10px] font-bold rounded-full transition-colors cursor-pointer disabled:opacity-40"
            >
              FAQ Fakultas
            </button>
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-outline-variant/10 bg-white">
            <form onSubmit={handleSendMessage} className="relative">
              <input 
                type="text"
                placeholder="Tanya Cura apa saja..." 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={isLoading}
                className="w-full pl-4 pr-10 py-2.5 bg-surface-container-low border-none rounded-lg text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
              />
              <button 
                type="submit"
                disabled={!message.trim() || isLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-primary hover:text-primary-container transition-colors disabled:opacity-30 cursor-pointer"
              >
                <Send size={15} />
              </button>
            </form>
          </div>

        </div>
      )}

      {/* Floating Trigger Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-primary-container text-white rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform active:scale-95 group relative cursor-pointer"
      >
        <span className="absolute inset-0 rounded-full bg-primary-container animate-ping opacity-20"></span>
        <Bot size={24} className="text-white relative z-10" />
      </button>
    </div>
  );
}
