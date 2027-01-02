import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const BGM_SRC = '/assets/aistudio/Blade_and_Flute_4ad0bdad.mp3';
const STORAGE_KEY = 'nhan_gian_ky_bgm_muted';
const DEFAULT_VOLUME = 0.35;

export const BackgroundMusic: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = DEFAULT_VOLUME;
    audio.muted = muted;

    if (muted) {
      audio.pause();
      return;
    }

    const tryPlay = () => {
      if (!audioRef.current || audioRef.current.muted) return;
      const p = audioRef.current.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Browser blocked autoplay before user gesture; handled by unlock listeners below.
        });
      }
    };

    tryPlay();

    const unlock = () => {
      tryPlay();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [muted]);

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = nextMuted;
    if (nextMuted) {
      audio.pause();
    } else {
      audio.volume = DEFAULT_VOLUME;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // ignore
        });
      }
    }
  };

  return (
    <>
      <audio ref={audioRef} src={BGM_SRC} loop preload="auto" />
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Bật nhạc nền' : 'Tắt nhạc nền'}
        aria-pressed={muted}
        title={muted ? 'Bật nhạc nền' : 'Tắt nhạc nền'}
        className="fixed bottom-[68px] lg:bottom-4 right-3 z-50 inline-flex items-center justify-center w-9 h-9 rounded-[3px] bg-paper-card/90 hover:bg-paper-muted text-ink-950 border border-paper-line shadow-[0_2px_8px_rgba(36,31,24,0.14)] backdrop-blur-sm transition-colors cursor-pointer"
      >
        {muted ? (
          <VolumeX className="w-4 h-4 text-ink-800" />
        ) : (
          <Volume2 className="w-4 h-4 text-gold" />
        )}
      </button>
    </>
  );
};
