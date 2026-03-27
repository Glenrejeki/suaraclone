// components/AccessibilityToolbar.jsx
import React, { useState, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';
import { useVoice } from '../hooks/useVoice';

const AccessibilityToolbar = () => {
  const { profile } = useAuthStore();
  const { speak } = useVoice();
  const [open, setOpen] = useState(false);

  const disability = profile?.disability_type;
  if (!disability || disability === 'tidak_ada' || disability === 'tunawicara') return null;

  const isTunanetra = disability === 'tunanetra';
  const isTunarungu = disability === 'tunarungu';

  const readPage = useCallback(() => {
    const main = document.querySelector('main') || document.body;
    const texts = Array.from(main.querySelectorAll('h1,h2,h3,p,button,label,li,td,th'))
      .map(el => el.innerText?.trim())
      .filter(t => t && t.length > 1)
      .slice(0, 40).join('. ');
    speak(texts || 'Tidak ada teks yang bisa dibaca.');
  }, [speak]);

  const toggleHighContrast = useCallback(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast-override');
    if (root.classList.contains('high-contrast-override')) {
      root.style.filter = 'invert(1) hue-rotate(180deg)';
    } else {
      root.style.filter = '';
    }
  }, []);

  const buttonBase = 'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all text-left w-full';
  const btnPrimary = `${buttonBase} bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white`;
  const btnSecondary = `${buttonBase} bg-slate-50 text-slate-600 hover:bg-slate-200`;

  return (
    <div className="fixed bottom-8 left-6 z-[200] flex flex-col items-start gap-2">
      {open && (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-2xl p-3 w-52 space-y-1 mb-2">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2 pb-1">Aksesibilitas</p>

          {isTunanetra && (
            <>
              <button onClick={readPage} className={btnPrimary}><span>🔊</span> Baca Halaman</button>
              <button onClick={() => window.speechSynthesis.cancel()} className={btnSecondary}><span>⏹</span> Stop Baca</button>
              <button onClick={toggleHighContrast} className={btnSecondary}><span>🌓</span> Kontras Tinggi</button>
            </>
          )}

          {isTunarungu && (
            <>
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('deaf:test-flash'))}
                className={btnPrimary}
              >
                <span>💡</span> Tes Flash Notif
              </button>
              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('deaf:toggle-subtitle'));
                  setOpen(false);
                }}
                className={btnSecondary}
              >
                <span>📝</span> Toggle Subtitle
              </button>
            </>
          )}
        </div>
      )}

      <button
        onClick={() => setOpen(o => !o)}
        className="w-11 h-11 rounded-2xl bg-white border border-slate-200 shadow-lg flex items-center justify-center text-lg hover:bg-indigo-600 hover:text-white transition-all"
      >
        ♿
      </button>
    </div>
  );
};

export default AccessibilityToolbar;
