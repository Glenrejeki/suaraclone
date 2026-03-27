// components/AACPanel.jsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';

/**
 * Panel AAC (Augmentative & Alternative Communication) global.
 * Hanya tampil untuk siswa tunawicara.
 * Panel ini sekarang dipicu dari Sidebar atau Toolbar Aksesibilitas agar lebih rapi.
 */

const DEFAULT_SYMBOLS = [
  // Kebutuhan Dasar
  { label: 'Tolong', icon: '🙏', color: '#EF4444' },
  { label: 'Terima Kasih', icon: '😊', color: '#10B981' },
  { label: 'Iya', icon: '✅', color: '#22C55E' },
  { label: 'Tidak', icon: '❌', color: '#EF4444' },
  { label: 'Tidak Tahu', icon: '🤷', color: '#F59E0B' },
  { label: 'Ulangi', icon: '🔁', color: '#6366F1' },
  // Perasaan
  { label: 'Senang', icon: '😄', color: '#F59E0B' },
  { label: 'Sedih', icon: '😢', color: '#60A5FA' },
  { label: 'Bingung', icon: '😕', color: '#A855F7' },
  { label: 'Lelah', icon: '😴', color: '#94A3B8' },
  // Belajar
  { label: 'Paham', icon: '💡', color: '#F59E0B' },
  { label: 'Belum Paham', icon: '❓', color: '#EF4444' },
  { label: 'Bantu Aku', icon: '🆘', color: '#EF4444' },
  { label: 'Sudah Selesai', icon: '🏁', color: '#10B981' },
  // Komunikasi kelas
  { label: 'Izin Keluar', icon: '🚪', color: '#F59E0B' },
  { label: 'Mau Bertanya', icon: '✋', color: '#6366F1' },
];

const AACPanel = () => {
  const { profile } = useAuthStore();
  const [visible, setVisible] = useState(false);
  const [customText, setCustomText] = useState('');
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const handleToggle = (e) => {
       if (e.detail?.panel === 'aac') {
         setVisible(prev => e.detail.forceState ?? !prev);
       }
    };
    window.addEventListener('aac:toggle', handleToggle);
    return () => window.removeEventListener('aac:toggle', handleToggle);
  }, []);

  if (profile?.disability_type !== 'tunawicara') return null;

  const sendMessage = (text) => {
    window.dispatchEvent(new CustomEvent('aac:send', { detail: { text } }));
    setHistory(prev => [text, ...prev].slice(0, 10));
  };

  const handleCustomSend = () => {
    if (!customText.trim()) return;
    sendMessage(customText.trim());
    setCustomText('');
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, x: 20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.9, x: 20 }}
          id="aac-panel-global"
          className="fixed bottom-24 right-6 z-[190] flex flex-col bg-white border border-slate-100 rounded-3xl shadow-2xl w-80 max-h-[70vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50 bg-indigo-600 text-white">
            <div>
              <p className="text-sm font-black">Panel Komunikasi</p>
              <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">AAC Lengkap</p>
            </div>
            <button
              onClick={() => setVisible(false)}
              className="w-8 h-8 rounded-xl bg-white/20 text-white flex items-center justify-center hover:bg-white/30 transition-all"
            >
              ✕
            </button>
          </div>

          {/* Symbol Grid */}
          <div className="flex-1 overflow-y-auto p-4 grid grid-cols-4 gap-2 bg-slate-50/50">
            {DEFAULT_SYMBOLS.map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s.label)}
                className="flex flex-col items-center gap-1 p-2 rounded-2xl bg-white border-2 border-transparent hover:border-indigo-400 hover:shadow-md transition-all group"
                title={s.label}
              >
                <span className="text-2xl group-hover:scale-110 transition-transform">{s.icon}</span>
                <span className="text-[9px] font-black text-slate-500 text-center leading-tight">{s.label}</span>
              </button>
            ))}
          </div>

          {/* Custom Input */}
          <div className="px-4 pb-4 pt-4 border-t border-slate-100 bg-white">
            <div className="flex gap-2">
              <input
                type="text"
                value={customText}
                onChange={e => setCustomText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCustomSend()}
                placeholder="Ketik pesan..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
              />
              <button
                onClick={handleCustomSend}
                disabled={!customText.trim()}
                className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center disabled:opacity-50 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                </svg>
              </button>
            </div>

            {/* Quick History */}
            {history.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {history.slice(0, 5).map((h, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(h)}
                    className="px-2 py-1 bg-slate-50 text-slate-500 rounded-lg text-[9px] font-bold hover:bg-indigo-50 hover:text-indigo-600 transition-all border border-slate-100"
                  >
                    {h}
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AACPanel;