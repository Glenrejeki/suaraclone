// hooks/useGestureCamera.js
import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';

export const GESTURE_MAP = {
  'one_finger':   { label: 'Ke Beranda',    emoji: '☝️', color: '#60A5FA', action: 'nav_home' },
  'two_fingers':  { label: 'Ke Tugas',      emoji: '✌️', color: '#A855F7', action: 'nav_tasks' },
  'three_fingers':{ label: 'Ke Materi',     emoji: '🤟', color: '#6366F1', action: 'nav_modules' },
  'four_fingers': { label: 'Ke Kolaborasi', emoji: '✋', color: '#F59E0B', action: 'nav_collab' },
  'five_fingers': { label: 'Ke Tanya AI',   emoji: '🖐️', color: '#10B981', action: 'nav_playground' },
      'zoom_in':      { label: 'Perbesar (Zoom In)', emoji: '🔍', color: '#22C55E', action: 'zoom_in' },
  'zoom_out':     { label: 'Perkecil (Zoom Out)', emoji: '🔎', color: '#EF4444', action: 'zoom_out' },
  'thumbs_up':    { label: 'Scroll Atas',   emoji: '👍', color: '#22C55E', action: 'scroll_up' },
  'thumbs_down':  { label: 'Scroll Bawah',  emoji: '👎', color: '#EF4444', action: 'scroll_down' },
  'fist':         { label: 'Kembali',       emoji: '✊', color: '#64748B', action: 'back' },
};

function detectGesture(landmarks) {
  if (!landmarks) return null;

  const getDist = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

  const thumbTip    = landmarks[4];
  const thumbIp     = landmarks[3];
  const thumbMcp    = landmarks[2];
  const indexTip    = landmarks[8];
  const indexDip    = landmarks[7];
  const indexMcp    = landmarks[5];
  const middleTip   = landmarks[12];
  const middleDip   = landmarks[11];
  const middleMcp   = landmarks[9];
  const ringTip     = landmarks[16];
  const ringDip     = landmarks[15];
  const ringMcp     = landmarks[13];
  const pinkyTip    = landmarks[20];
  const pinkyDip    = landmarks[19];
  const pinkyMcp    = landmarks[17];
  const wrist       = landmarks[0];

  // Logic improved: compare tip distance to wrist vs mcp distance to wrist
  const isUp = (tip, mcp) => getDist(tip, wrist) > getDist(mcp, wrist) * 1.2;

  const indexUp  = isUp(indexTip, indexMcp);
  const middleUp = isUp(middleTip, middleMcp);
  const ringUp   = isUp(ringTip, ringMcp);
  const pinkyUp  = isUp(pinkyTip, pinkyMcp);
  const thumbUp  = getDist(thumbTip, wrist) > getDist(thumbMcp, wrist) * 1.1;

  // ── PINCH DETECTION (Zoom) ──
  // Pinch is thumb tip close to index tip while other fingers are down
  const pinchDist = getDist(thumbTip, indexTip);
  if (!middleUp && !ringUp && !pinkyUp) {
    if (pinchDist < 0.05) return 'zoom_in';
    if (pinchDist > 0.15 && thumbUp && indexUp) return 'zoom_out';
  }

  // Count active fingers (excluding thumb for navigation triggers)
  const upFingers = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;

  // Navigation Logic
  if (upFingers === 1 && indexUp && !thumbUp) return 'one_finger';
  if (upFingers === 2 && indexUp && middleUp && !thumbUp) return 'two_fingers';
  if (upFingers === 3 && indexUp && middleUp && ringUp && !thumbUp) return 'three_fingers';
  if (upFingers === 4 && !thumbUp) return 'four_fingers';
  if (upFingers === 4 && thumbUp) return 'five_fingers';

  // Thumbs for scrolling
  if (thumbUp && upFingers === 0) return 'thumbs_up';
  if (!thumbUp && upFingers === 0 && thumbTip.y > wrist.y + 0.1) return 'thumbs_down';

  // Fist for back
  if (upFingers === 0 && !thumbUp && getDist(indexTip, wrist) < getDist(indexMcp, wrist)) return 'fist';

  return null;
}

export function useGestureCamera() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const handsRef = useRef(null);
  const cameraRef = useRef(null);
  const isActiveRef = useRef(false);
  const lastGestureRef = useRef(null);
  const gestureTimerRef = useRef(null);

  const [isActive, setIsActive] = useState(false);
  const [detectedGesture, setDetectedGesture] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const onGestureDetected = useCallback((gestureName) => {
    if (!gestureName) {
      lastGestureRef.current = null;
      return;
    }
    if (gestureName === lastGestureRef.current) return;

    clearTimeout(gestureTimerRef.current);
    gestureTimerRef.current = setTimeout(() => {
      lastGestureRef.current = gestureName;
      const gesture = GESTURE_MAP[gestureName];
      if (gesture) {
        setDetectedGesture({ name: gestureName, ...gesture });
        window.dispatchEvent(new CustomEvent('gesture:command', {
          detail: { action: gesture.action, label: gesture.label }
        }));
        setTimeout(() => setDetectedGesture(null), 1500);
      }
    }, 400);
  }, []);

  const loadMediaPipe = useCallback(async () => {
    if (window.Hands && window.Camera) return;
    const scripts = [
      'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
    ];
    const loadScript = (src) => new Promise((res, rej) => {
      if (document.querySelector(`script[src="${src}"]`)) return res();
      const s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    await Promise.all(scripts.map(loadScript));
  }, []);

  const startCamera = useCallback(async () => {
    if (isLoading || isActiveRef.current) return;
    setIsLoading(true); setError(null);

    try {
      await loadMediaPipe();
      const hands = new window.Hands({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` });

      // Complexity 1 for better finger detection as requested
      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6
      });

      hands.onResults((res) => {
        if (!canvasRef.current || !videoRef.current) return;
        const ctx = canvasRef.current.getContext('2d');

        if (canvasRef.current.width !== res.image.width) {
          canvasRef.current.width = res.image.width;
          canvasRef.current.height = res.image.height;
        }

        ctx.save();
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.drawImage(res.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

        if (res.multiHandLandmarks && res.multiHandLandmarks.length > 0) {
          const landmarks = res.multiHandLandmarks[0];
          window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, {color: '#6366F1', lineWidth: 4});
          window.drawLandmarks(ctx, landmarks, {color: '#FFFFFF', lineWidth: 2, radius: 3});
          onGestureDetected(detectGesture(landmarks));
        } else {
          onGestureDetected(null);
        }
        ctx.restore();
      });

      handsRef.current = hands;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: 30 } });
      if (videoRef.current) videoRef.current.srcObject = stream;

      cameraRef.current = new window.Camera(videoRef.current, {
        onFrame: async () => { if (isActiveRef.current && handsRef.current) await handsRef.current.send({ image: videoRef.current }); },
        width: 640, height: 480
      });

      isActiveRef.current = true;
      await cameraRef.current.start();
      setIsActive(true);
    } catch (err) {
      setError('Kamera Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  }, [loadMediaPipe, onGestureDetected, isLoading]);

  const stopCamera = useCallback(() => {
    isActiveRef.current = false;
    setIsActive(false);
    if (cameraRef.current) { cameraRef.current.stop(); cameraRef.current = null; }
    if (videoRef.current?.srcObject) { videoRef.current.srcObject.getTracks().forEach(t => t.stop()); videoRef.current.srcObject = null; }
    if (handsRef.current) { handsRef.current.close(); handsRef.current = null; }
    setDetectedGesture(null);
    lastGestureRef.current = null;
  }, []);

  return { videoRef, canvasRef, isActive, isLoading, error, detectedGesture, startCamera, stopCamera };
}
