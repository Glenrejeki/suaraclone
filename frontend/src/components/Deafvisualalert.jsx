// components/DeafVisualAlert.jsx
// Fitur TUNARUNGU yang benar-benar berguna:
// 1. Subtitle real-time dari Web Speech API (speech-to-text)
// 2. Visual alert kuat saat ada interaksi penting
// 3. Indikator visual animasi untuk semua feedback
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';

const DeafVisualAlert = () => {
  const { profile } = useAuthStore();
  const [subtitleActive, setSubtitleActive] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [alerts, setAlerts] = useState([]);
  const recognitionRef = useRef(null);
  const alertIdRef = useRef(0);

  const isTunarungu = profile?.disability_type === 'tunarungu';
  if (!isTunarungu) return null;

  // ── Tambah alert visual ────────────────────────────────────
  const addAlert = useCallback((message, type = 'info') => {
    const id = ++alertIdRef.current;
    const colors = {
      info:    { bg: '#6366F1', border: '#4F46E5' },
      success: { bg: '#22C55E', border: '#16A34A' },
      warning: { bg: '#F59E0B', border: '#D97706' },
      error:   { bg: '#EF4444', border: '#DC2626' },
    };
    setAlerts(prev => [...prev, { id, message, ...colors[type] }]);

    // Efek flash layar penuh
    const flash = document.createElement('div');
    flash.style.cssText = `
      position:fixed;inset:0;background:${colors[type].bg};opacity:0.3;
      z-index:99999;pointer-events:none;
      animation: deafFlash 0.5s ease-out forwards;
    `;
    if (!document.getElementById('deaf-flash-style')) {
      const s = document.createElement('style');
      s.id = 'deaf-flash-style';
      s.textContent = `@keyframes deafFlash { 0%{opacity:0.3} 100%{opacity:0} }`;
      document.head.appendChild(s);
    }
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 500);

    if ('vibrate' in navigator) navigator.vibrate([150, 100, 150]);
    setTimeout(() => setAlerts(prev => prev.filter(a => a.id !== id)), 4000);
  }, []);

  // ── Real-time Subtitle (Speech-to-Text) ───────────────────
  const startSubtitle = useCallback(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      addAlert('Browser Anda tidak mendukung Speech Recognition', 'error');
      return;
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setSubtitleActive(true);
      addAlert('Subtitle aktif - Mendengarkan...', 'success');
    };

    recognition.onresult = (e) => {
      let text = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
      }
      setSubtitle(text);
    };

    recognition.onerror = (e) => {
      console.error('SR Error:', e.error);
      if (e.error === 'not-allowed') {
        addAlert('Izin mikrofon ditolak!', 'error');
        setSubtitleActive(false);
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current && subtitleActive) {
        try { recognition.start(); } catch (_) {}
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
    }
  }, [subtitleActive, addAlert]);

  const stopSubtitle = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setSubtitleActive(false);
    setSubtitle('');
    addAlert('Subtitle dinonaktifkan', 'info');
  }, [addAlert]);

  // ── Listen untuk event global ─────────────────────────────
  useEffect(() => {
    const handleNotify = (e) => {
      addAlert(e.detail?.message || 'Ada notifikasi baru', e.detail?.type || 'info');
    };

    const handleToggleSubtitle = () => {
      setSubtitleActive(prev => {
        if (prev) {
          stopSubtitle();
          return false;
        } else {
          startSubtitle();
          return true;
        }
      });
    };

    const handleTestFlash = () => {
      addAlert('Tes Notifikasi Visual Berhasil!', 'success');
    };

    window.addEventListener('deaf:notify', handleNotify);
    window.addEventListener('deaf:toggle-subtitle', handleToggleSubtitle);
    window.addEventListener('deaf:test-flash', handleTestFlash);

    return () => {
      window.removeEventListener('deaf:notify', handleNotify);
      window.removeEventListener('deaf:toggle-subtitle', handleToggleSubtitle);
      window.removeEventListener('deaf:test-flash', handleTestFlash);
    };
  }, [addAlert, startSubtitle, stopSubtitle]);

  return (
    <>
      {/* ── Visual Alert Stack (pojok kanan atas) ────────────── */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-xs">
        <AnimatePresence>
          {alerts.map(alert => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              className="flex items-center gap-3 px-4 py-3 rounded-2xl text-white shadow-2xl border-l-4 text-sm font-bold"
              style={{ backgroundColor: alert.bg, borderColor: alert.border }}
            >
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <span className="text-xl">🔔</span>
              </div>
              <span>{alert.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ── Real-time Subtitle Bar (bawah layar) ─────────────── */}
      <AnimatePresence>
        {subtitleActive && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[9990] max-w-2xl w-[90vw]"
          >
            <div className="bg-slate-900/95 backdrop-blur-md rounded-3xl px-6 py-5 border-2 border-indigo-500 shadow-2xl shadow-indigo-500/20">
              <div className="flex items-center gap-3 mb-3 border-b border-white/10 pb-2">
                <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-500/50" />
                <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em]">
                  Subtitle Real-time Aktif
                </span>
                <button
                  onClick={stopSubtitle}
                  className="ml-auto w-6 h-6 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 text-white transition-all"
                >✕</button>
              </div>
              <p className="text-white font-bold text-lg min-h-[28px] leading-relaxed">
                {subtitle || (
                  <span className="text-white/30 italic animate-pulse">Mendengarkan suara guru atau sekitar...</span>
                )}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default DeafVisualAlert;
