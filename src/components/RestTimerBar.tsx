import React, { useEffect, useRef, useState } from 'react';
import { Bell, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';

interface RestTimerBarProps {
  defaultSeconds: number;
  soundEnabled: boolean;
  triggerKey: number; // Increment whenever a set is marked completed
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 crisp gentle athletic chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.4);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Audio playback blocked or unsupported
  }
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  defaultSeconds,
  soundEnabled,
  triggerKey,
}) => {
  const [duration, setDuration] = useState(defaultSeconds);
  const [remaining, setRemaining] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);
  const [completedAlert, setCompletedAlert] = useState(false);
  const chimePlayedRef = useRef(false);
  const lastTriggerRef = useRef(triggerKey);
  const prevDefaultSecondsRef = useRef(defaultSeconds);

  useEffect(() => {
    if (prevDefaultSecondsRef.current !== defaultSeconds) {
      prevDefaultSecondsRef.current = defaultSeconds;
      setDuration(defaultSeconds);
      if (!running && triggerKey === lastTriggerRef.current) {
        setRemaining(defaultSeconds);
        setCompletedAlert(false);
      }
    }
  }, [defaultSeconds, running, triggerKey]);

  useEffect(() => {
    if (triggerKey > 0 && triggerKey !== lastTriggerRef.current) {
      lastTriggerRef.current = triggerKey;
      setDuration(defaultSeconds);
      setRemaining(defaultSeconds);
      setRunning(true);
      setCompletedAlert(false);
      chimePlayedRef.current = false;
    }
  }, [triggerKey, defaultSeconds]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setCompletedAlert(true);
          if (soundEnabled && !chimePlayedRef.current) {
            chimePlayedRef.current = true;
            playChime();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, soundEnabled]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const pct = duration > 0 ? Math.max(0, Math.min(100, (remaining / duration) * 100)) : 0;

  return (
    <div
      className={`rounded-xl border px-4 py-3 transition-colors ${
        completedAlert
          ? 'border-emerald-500/50 bg-emerald-500/10'
          : 'border-slate-800 bg-[#0F141B]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="h-11 w-11 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3"
              />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke={completedAlert ? '#22C55E' : '#06B6D4'}
                strokeWidth="3"
                strokeDasharray={`${(pct * 97.4) / 100} 97.4`}
                strokeLinecap="round"
              />
            </svg>
            <Bell className={`h-3.5 w-3.5 absolute ${completedAlert ? 'text-emerald-400' : 'text-cyan-400'}`} />
          </div>

          <div>
            <div className="text-[11px] text-slate-400">
              {completedAlert ? 'Rest target reached — lift when ready' : 'Rest Timer (optional)'}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-50 tabular-nums leading-tight">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = Math.max(15, duration - 15);
              setDuration(next);
              setRemaining((r) => Math.max(0, r - 15));
            }}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Subtract 15 seconds"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const next = Math.min(300, duration + 15);
              setDuration(next);
              setRemaining((r) => r + 15);
              setCompletedAlert(false);
            }}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Add 15 seconds"
          >
            <Plus className="h-4 w-4" />
          </button>

          {running ? (
            <button
              type="button"
              onClick={() => setRunning(false)}
              className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (remaining === 0) setRemaining(duration);
                setCompletedAlert(false);
                chimePlayedRef.current = false;
                setRunning(true);
              }}
              className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              {remaining > 0 && remaining < duration ? 'Resume' : 'Start'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setCompletedAlert(false);
              setRemaining(duration);
            }}
            className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
