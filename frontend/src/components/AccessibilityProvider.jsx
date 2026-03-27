// components/AccessibilityProvider.jsx
import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useVoice } from '../hooks/useVoice';

/**
 * Letakkan komponen ini sebagai wrapper di App.jsx.
 * Tidak mengubah tampilan apapun — hanya menambah behavior.
 */
const AccessibilityProvider = ({ children }) => {
  const { profile } = useAuthStore();
  const { speak } = useVoice();
  const disability = profile?.disability_type;

  // ── 1. Apply data-disability attribute ke root ──────────────────
  useEffect(() => {
    const root = document.documentElement;
    if (disability) {
      root.setAttribute('data-disability', disability);
    } else {
      root.removeAttribute('data-disability');
    }
    return () => root.removeAttribute('data-disability');
  }, [disability]);

  // ── 2. TUNANETRA: Inject keyboard shortcut hint sekali ──────────
  useEffect(() => {
    if (disability !== 'tunanetra') return;
    const timer = setTimeout(() => {
      speak('Mode tunanetra aktif. Tekan Alt R untuk membaca halaman. Alt S untuk berhenti.');
    }, 1500);
    return () => clearTimeout(timer);
  }, [disability, speak]);

  // ── 3. TUNANETRA: Global mouse-hover TTS ───────────────────────
  useEffect(() => {
    if (disability !== 'tunanetra') return;

    let debounce;
    const handleMouseOver = (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        const el = e.target;
        const text =
          el.getAttribute('aria-label') ||
          el.getAttribute('title') ||
          (el.tagName === 'BUTTON' ? el.innerText?.trim() : null);
        if (text) speak(text);
      }, 400);
    };

    document.addEventListener('mouseover', handleMouseOver);
    return () => {
      document.removeEventListener('mouseover', handleMouseOver);
      clearTimeout(debounce);
    };
  }, [disability, speak]);

  // ── 4. TUNARUNGU: Inject style untuk semua video ───────────────
  useEffect(() => {
    if (disability !== 'tunarungu') return;
    // Pastikan setiap video/audio ada caption
    const videos = document.querySelectorAll('video');
    videos.forEach(v => {
      v.setAttribute('controls', true);
      if (!v.hasAttribute('aria-label')) {
        v.setAttribute('aria-label', 'Video pembelajaran');
      }
    });
  }, [disability]);

  // ── 5. TUNAWICARA: Skip voice instruction ─────────────────────
  // (nothing global needed; handled per-component)

  return children;
};

export default AccessibilityProvider;