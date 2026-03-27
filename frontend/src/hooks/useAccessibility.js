// hooks/useAccessibility.js
import { useEffect, useCallback, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useVoice } from './useVoice';

export function useAccessibility() {
  const { profile } = useAuthStore();
  const { speak, startListening } = useVoice();
  const disability = profile?.disability_type || 'tidak_ada';

  const isTunanetra = disability === 'tunanetra';
  const isTunarungu = disability === 'tunarungu';
  const isTunawicara = disability === 'tunawicara';

  // ─── TUNANETRA: Auto-announce saat halaman mount ───
  const announceToScreen = useCallback((text) => {
    if (!isTunanetra) return;
    speak(text);
  }, [isTunanetra, speak]);

  // ─── TUNANETRA: Keyboard navigation ───
  useEffect(() => {
    if (!isTunanetra) return;

    const handleKeyDown = (e) => {
      // Alt + R: baca ulang halaman
      if (e.altKey && e.key === 'r') {
        const main = document.querySelector('main');
        if (main) {
          const texts = Array.from(main.querySelectorAll('h1,h2,h3,p,button,label'))
            .map(el => el.innerText?.trim())
            .filter(Boolean)
            .join('. ');
          speak(texts);
        }
      }
      // Alt + S: stop
      if (e.altKey && e.key === 's') {
        window.speechSynthesis.cancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTunanetra, speak]);

  // ─── TUNANETRA: Focus announces element label ───
  useEffect(() => {
    if (!isTunanetra) return;

    const handleFocus = (e) => {
      const el = e.target;
      const label =
        el.getAttribute('aria-label') ||
        el.getAttribute('placeholder') ||
        el.innerText?.trim() ||
        el.value;
      if (label) speak(label);
    };

    document.addEventListener('focusin', handleFocus);
    return () => document.removeEventListener('focusin', handleFocus);
  }, [isTunanetra, speak]);

  // ─── TUNARUNGU: Visual flash notifikasi ───
  const flashNotify = useCallback((message, color = '#4F46E5') => {
    if (!isTunarungu) return;

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: fixed;
      top: 0; left: 0; right: 0;
      background: ${color};
      color: white;
      text-align: center;
      padding: 12px 16px;
      font-weight: 900;
      font-size: 15px;
      z-index: 99999;
      letter-spacing: 0.05em;
      animation: slideDown 0.3s ease;
    `;
    banner.textContent = message;
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 3000);
  }, [isTunarungu]);

  // ─── TUNARUNGU: Vibration feedback ───
  const vibrate = useCallback((pattern = [200]) => {
    if (!isTunarungu) return;
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  }, [isTunarungu]);

  // ─── TUNAWICARA: AAC quick-send helper ───
  const sendAAC = useCallback((text, onSend) => {
    if (!isTunawicara) return;
    if (onSend) onSend(text);
  }, [isTunawicara]);

  return {
    disability,
    isTunanetra,
    isTunarungu,
    isTunawicara,
    announceToScreen,
    flashNotify,
    vibrate,
    sendAAC,
  };
}