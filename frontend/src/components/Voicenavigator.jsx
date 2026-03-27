// components/VoiceNavigator.jsx
// Komponen voice command navigator untuk TUNANETRA
// Floating widget, tidak mengubah layout halaman manapun
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { useVoiceNavigation } from '../hooks/Usevoicenavigation';

// Daftar perintah yang tersedia
const COMMAND_LIST = [
  { cmd: '"Buka Beranda"',      desc: 'Ke halaman dashboard' },
  { cmd: '"Buka Tugas"',        desc: 'Ke halaman tugas' },
  { cmd: '"Buka Modul"',        desc: 'Ke halaman materi' },
  { cmd: '"Buka Tanya AI"',     desc: 'Ke halaman AI chat' },
  { cmd: '"Buka Kolaborasi"',   desc: 'Ke halaman grup' },
  { cmd: '"Buka Profil"',       desc: 'Ke halaman profil' },
  { cmd: '"Kembali"',           desc: 'Halaman sebelumnya' },
  { cmd: '"Baca Halaman"',      desc: 'Baca semua konten' },
  { cmd: '"Stop / Berhenti"',   desc: 'Hentikan suara' },
  { cmd: '"Gulir ke Bawah"',    desc: 'Scroll halaman' },
  { cmd: '"Gulir ke Atas"',     desc: 'Scroll ke atas' },
  { cmd: '"Klik Tombol Kirim"', desc: 'Submit formulir' },
];

const VoiceNavigator = () => {
  const { profile } = useAuthStore();
  const [showGuide, setShowGuide] = useState(false);

  const {
    isActive,
    lastCommand,
    startVoiceNav,
    stopVoiceNav,
  } = useVoiceNavigation();

  // Hanya muncul untuk tunanetra
  if (profile?.disability_type !== 'tunanetra') return null;

  return (
    <>
      {/* ── Status indicator (selalu tampil di atas layar) ───── */}
      <div
        className={`fixed top-0 left-0 right-0 z-[9998] transition-all duration-300 ${
          isActive ? 'h-1.5 bg-indigo-600' : 'h-0'
        }`}
        style={{ boxShadow: isActive ? '0 0 12px rgba(99,102,241,0.8)' : 'none' }}
      />

      {/* ── Last command toast ────────────────────────────────── */}
      <AnimatePresence>
        {lastCommand && isActive && (
          <motion.div
            key={lastCommand}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[9997] px-5 py-2 bg-slate-900 text-white rounded-full text-xs font-bold shadow-xl flex items-center gap-2"
          >
            <span className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse" />
            Perintah: "{lastCommand}"
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Guide Panel ───────────────────────────────────────── */}
      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="fixed bottom-24 left-6 z-[190] bg-white border border-slate-100 rounded-3xl shadow-2xl w-72 max-h-[60vh] overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
              <p className="text-sm font-black text-slate-900">Daftar Perintah Suara</p>
              <button
                onClick={() => setShowGuide(false)}
                className="w-7 h-7 rounded-lg bg-slate-50 text-slate-400 text-xs flex items-center justify-center"
              >✕</button>
            </div>
            <div className="overflow-y-auto p-4 space-y-2">
              {COMMAND_LIST.map((c, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <span className="text-xs font-black text-indigo-600">{c.cmd}</span>
                  <span className="text-[10px] font-bold text-slate-400 text-right ml-2">{c.desc}</span>
                </div>
              ))}
              <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100 mt-2">
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Shortcut</p>
                <p className="text-xs font-bold text-slate-600 mt-1">Alt + V = aktifkan/nonaktifkan</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── FAB Controls ─────────────────────────────────────── */}
      <div className="fixed bottom-8 left-20 z-[195] flex flex-col items-start gap-2">
        {/* Guide button */}
        <button
          onClick={() => setShowGuide(g => !g)}
          className="w-11 h-11 rounded-2xl bg-white border border-slate-200 shadow-lg flex items-center justify-center text-sm font-black text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all"
          title="Daftar perintah suara"
          aria-label="Lihat daftar perintah suara"
        >
          📋
        </button>

        {/* Toggle Voice Nav */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={isActive ? stopVoiceNav : startVoiceNav}
          className={`w-11 h-11 rounded-2xl shadow-lg flex items-center justify-center text-lg transition-all border relative ${
            isActive
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-200'
              : 'bg-white text-slate-500 border-slate-200'
          }`}
          title={isActive ? 'Nonaktifkan perintah suara' : 'Aktifkan perintah suara (Alt+V)'}
          aria-label="Toggle perintah suara untuk tunanetra"
        >
          🎤
          {isActive && (
            <>
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white animate-pulse" />
              {/* Ripple effect */}
              <span className="absolute inset-0 rounded-2xl bg-indigo-400 opacity-30 animate-ping" />
            </>
          )}
        </motion.button>
      </div>
    </>
  );
};

export default VoiceNavigator;