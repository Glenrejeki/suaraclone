// hooks/useVoiceNavigation.js
// Khusus TUNANETRA - voice command yang mengeksekusi aksi nyata
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const COMMANDS = {
  // Navigasi
  'buka beranda': () => '/student/dashboard',
  'buka dashboard': () => '/student/dashboard',
  'buka tugas': () => '/student/tasks',
  'buka modul': () => '/student/modules',
  'buka materi': () => '/student/modules',
  'buka tanya ai': () => '/student/playground',
  'buka kolaborasi': () => '/student/collaboration',
  'buka profil': () => '/profile',
  'kembali': () => 'BACK',

  // Aksi UI
  'klik tombol pertama': () => 'CLICK_FIRST_BUTTON',
  'klik tombol kirim': () => 'CLICK_SUBMIT',
  'gulir ke bawah': () => 'SCROLL_DOWN',
  'gulir ke atas': () => 'SCROLL_UP',
  'baca halaman': () => 'READ_PAGE',
  'stop': () => 'STOP_SPEECH',
  'berhenti': () => 'STOP_SPEECH',
};

export function useVoiceNavigation() {
  const { profile } = useAuthStore();
  const navigate = useNavigate();
  const [isActive, setIsActive] = useState(false);
  const [lastCommand, setLastCommand] = useState('');
  const recognitionRef = useRef(null);
  const isTunanetra = profile?.disability_type === 'tunanetra';

  const speak = useCallback((text) => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID';
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }, []);

  const executeCommand = useCallback((transcript) => {
    const lower = transcript.toLowerCase().trim();
    setLastCommand(lower);

    // Cari command yang cocok
    for (const [phrase, action] of Object.entries(COMMANDS)) {
      if (lower.includes(phrase)) {
        const result = action();

        if (result === 'BACK') {
          window.history.back();
          speak('Kembali ke halaman sebelumnya');
          return true;
        }

        if (result === 'READ_PAGE') {
          const main = document.querySelector('main') || document.body;
          const texts = Array.from(main.querySelectorAll('h1,h2,h3,p,button,label,li'))
            .map(el => el.innerText?.trim())
            .filter(Boolean).join('. ');
          speak(texts);
          return true;
        }

        if (result === 'STOP_SPEECH') {
          window.speechSynthesis.cancel();
          return true;
        }

        if (result === 'SCROLL_DOWN') {
          window.scrollBy({ top: 300, behavior: 'smooth' });
          speak('Gulir ke bawah');
          return true;
        }

        if (result === 'SCROLL_UP') {
          window.scrollBy({ top: -300, behavior: 'smooth' });
          speak('Gulir ke atas');
          return true;
        }

        if (result === 'CLICK_FIRST_BUTTON') {
          const btn = document.querySelector('main button:not([disabled])');
          if (btn) { btn.click(); speak('Tombol diklik'); }
          return true;
        }

        if (result === 'CLICK_SUBMIT') {
          const btn = document.querySelector('button[type="submit"], button.submit-btn');
          if (btn) { btn.click(); speak('Formulir dikirim'); }
          return true;
        }

        // Navigasi path
        if (result.startsWith('/')) {
          navigate(result);
          speak(`Membuka halaman ${phrase}`);
          return true;
        }
      }
    }

    // Tidak ada command yang cocok
    speak(`Perintah tidak dikenal: ${lower}. Ucapkan "baca halaman" untuk mendengar daftar perintah.`);
    return false;
  }, [navigate, speak]);

  const startVoiceNav = useCallback(() => {
    if (!isTunanetra) return;
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      speak('Browser tidak mendukung perintah suara');
      return;
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.lang = 'id-ID';
    recognition.continuous = true; // terus mendengarkan
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsActive(true);
      speak('Siap menerima perintah');
    };

    recognition.onresult = (e) => {
      const transcript = e.results[e.results.length - 1][0].transcript;
      executeCommand(transcript);
    };

    recognition.onerror = () => setIsActive(false);
    recognition.onend = () => {
      // Auto restart agar terus mendengarkan
      if (isActive) {
        try { recognition.start(); } catch (_) {}
      }
    };

    recognition.start();
  }, [isTunanetra, speak, executeCommand, isActive]);

  const stopVoiceNav = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsActive(false);
    window.speechSynthesis.cancel();
  }, []);

  // Keyboard shortcut: Alt+V untuk toggle voice nav
  useEffect(() => {
    if (!isTunanetra) return;
    const handler = (e) => {
      if (e.altKey && e.key === 'v') {
        isActive ? stopVoiceNav() : startVoiceNav();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isTunanetra, isActive, startVoiceNav, stopVoiceNav]);

  return { isActive, lastCommand, startVoiceNav, stopVoiceNav, speak };
}