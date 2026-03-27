// components/GestureCamera.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { useGestureCamera, GESTURE_MAP } from '../hooks/Usegesturecamera';

const GestureCamera = () => {
  const { profile } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const {
    videoRef,
    canvasRef,
    isActive,
    isLoading,
    error,
    detectedGesture,
    startCamera,
    stopCamera,
  } = useGestureCamera();

  // ── Logic Navigasi & Kontrol ─────────────────────────────
  useEffect(() => {
    const handleCommand = (e) => {
      const { action } = e.detail;

      switch (action) {
        case 'scroll_up':
          // Jempol ke atas -> Scroll layar ke atas
          window.scrollBy({ top: -500, behavior: 'smooth' });
          break;
        case 'scroll_down':
          // Jempol ke bawah -> Scroll layar ke bawah
          window.scrollBy({ top: 500, behavior: 'smooth' });
          break;
        case 'nav_home':
          navigate('/student/dashboard');
          break;
        case 'nav_tasks':
          navigate('/student/tasks');
          break;
        case 'nav_modules':
          navigate('/student/modules');
          break;
        case 'nav_collab':
          navigate('/student/collaboration');
          break;
        case 'nav_playground':
          navigate('/student/playground');
          break;
        case 'back':
          window.history.back();
          break;
        default:
          break;
      }
    };

    window.addEventListener('gesture:command', handleCommand);
    return () => window.removeEventListener('gesture:command', handleCommand);
  }, [navigate]);

  useEffect(() => {
    const handleToggle = () => {
      setOpen(prev => {
        const next = !prev;
        if (!next) stopCamera();
        return next;
      });
    };
    window.addEventListener('gesture:toggle', handleToggle);
    return () => window.removeEventListener('gesture:toggle', handleToggle);
  }, [stopCamera]);

  useEffect(() => {
    if (open && !isActive && !isLoading) startCamera();
  }, [open, isActive, isLoading, startCamera]);

  if (profile?.disability_type !== 'tunawicara') return null;

  return (
    <>
      {/* Toast Feedback */}
      <AnimatePresence>
        {detectedGesture && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-6 py-4 bg-white border-2 border-indigo-200 rounded-2xl shadow-2xl"
          >
            <span className="text-4xl">{detectedGesture.emoji}</span>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aksi Gesture</p>
              <p className="text-lg font-black text-slate-900">{detectedGesture.label}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-24 right-6 z-[190] bg-white border border-slate-100 rounded-3xl shadow-2xl overflow-hidden w-80"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-indigo-600 text-white font-bold">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-xs">Kamera Gesture</span>
              </div>
              <button onClick={() => { stopCamera(); setOpen(false); }} className="hover:rotate-90 transition-transform">✕</button>
            </div>

            {/*
               Container dengan aspect-ratio agar tidak gepeng.
               Video 4:3 (640x480) maka h = w * 3/4.
               Jika w = 320px (w-80), h = 240px.
            */}
            <div className="relative bg-slate-900 w-full" style={{ aspectRatio: '4/3' }}>
              <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover opacity-0" playsInline muted />
              <canvas
                ref={canvasRef}
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />

              {isLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/50 backdrop-blur-sm">
                   <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
                   <p className="text-white text-[10px] font-black uppercase tracking-widest">Menyiapkan AI...</p>
                </div>
              )}

              {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-900">
                  <span className="text-2xl mb-2">⚠️</span>
                  <p className="text-white text-[10px] font-bold">{error}</p>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar">
              <p className="col-span-2 text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Panduan Navigasi</p>
              {Object.entries(GESTURE_MAP).map(([key, val]) => (
                <div key={key} className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-100 text-[9px] font-bold text-slate-600">
                  <span className="text-base">{val.emoji}</span> {val.label}
                </div>
              ))}
            </div>

            <div className="px-4 py-3 border-t border-slate-100 bg-white">
              <p className="text-[10px] font-bold text-slate-400 text-center italic">Tip: Gerakkan tangan dengan stabil</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default GestureCamera;
