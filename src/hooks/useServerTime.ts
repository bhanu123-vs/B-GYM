import { useCallback, useEffect, useState } from 'react';
import { WeekdayName } from '../types';

export interface ServerClockState {
  utcMs: number;
  istDateIso: string; // YYYY-MM-DD in Asia/Kolkata
  istFormattedDate: string; // e.g., Sunday, 13 Dec 2026
  istFormattedTime: string; // HH:mm:ss
  weekday: WeekdayName;
  timezone: 'Asia/Kolkata';
  syncStatus: 'synced' | 'offline-fallback' | 'syncing';
  lastSyncedUtcIso: string | null;
}

const IST_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const IST_TIME_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const IST_DISPLAY_DATE_FMT = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const IST_WEEKDAY_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  weekday: 'long',
});

const LAST_SYNC_OFFSET_KEY = 'bgym_last_server_offset_ms';
const LAST_SYNC_ISO_KEY = 'bgym_last_server_sync_iso';

function buildClockSnapshot(
  offsetMs: number,
  syncStatus: ServerClockState['syncStatus'],
  lastSyncedUtcIso: string | null
): ServerClockState {
  const nowMs = Date.now() + offsetMs;
  const dt = new Date(nowMs);
  const istDateIso = IST_DATE_FMT.format(dt);
  const weekday = IST_WEEKDAY_FMT.format(dt) as WeekdayName;

  return {
    utcMs: nowMs,
    istDateIso,
    istFormattedDate: IST_DISPLAY_DATE_FMT.format(dt),
    istFormattedTime: IST_TIME_FMT.format(dt),
    weekday,
    timezone: 'Asia/Kolkata',
    syncStatus,
    lastSyncedUtcIso,
  };
}

export function getIstDateOffsetIso(baseUtcMs: number, deltaDays: number): {
  dateIso: string;
  weekday: WeekdayName;
} {
  const target = new Date(baseUtcMs + deltaDays * 86_400_000);
  return {
    dateIso: IST_DATE_FMT.format(target),
    weekday: IST_WEEKDAY_FMT.format(target) as WeekdayName,
  };
}

export function useServerTime() {
  const savedOffset = Number(localStorage.getItem(LAST_SYNC_OFFSET_KEY) || '0');
  const savedSyncIso = localStorage.getItem(LAST_SYNC_ISO_KEY);

  const [offsetMs, setOffsetMs] = useState<number>(Number.isFinite(savedOffset) ? savedOffset : 0);
  const [syncStatus, setSyncStatus] = useState<ServerClockState['syncStatus']>('syncing');
  const [lastSyncedUtcIso, setLastSyncedUtcIso] = useState<string | null>(savedSyncIso);
  const [clock, setClock] = useState<ServerClockState>(() =>
    buildClockSnapshot(Number.isFinite(savedOffset) ? savedOffset : 0, 'syncing', savedSyncIso)
  );

  const syncWithServer = useCallback(async () => {
    try {
      const t0 = Date.now();
      const res = await fetch('/api/time', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { utcTimestampMs: number; utcIso: string };
      const t1 = Date.now();
      const latencyHalf = Math.round((t1 - t0) / 2);
      const computedOffset = data.utcTimestampMs + latencyHalf - t1;

      setOffsetMs(computedOffset);
      setSyncStatus('synced');
      setLastSyncedUtcIso(data.utcIso);
      localStorage.setItem(LAST_SYNC_OFFSET_KEY, String(computedOffset));
      localStorage.setItem(LAST_SYNC_ISO_KEY, data.utcIso);
      setClock(buildClockSnapshot(computedOffset, 'synced', data.utcIso));
    } catch {
      setSyncStatus('offline-fallback');
      setClock((prev) => ({
        ...prev,
        syncStatus: 'offline-fallback',
      }));
    }
  }, []);

  useEffect(() => {
    void syncWithServer();
    const resyncInterval = window.setInterval(() => {
      void syncWithServer();
    }, 60_000);
    return () => clearInterval(resyncInterval);
  }, [syncWithServer]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setClock(buildClockSnapshot(offsetMs, syncStatus, lastSyncedUtcIso));
    }, 1000);
    return () => clearInterval(tick);
  }, [offsetMs, syncStatus, lastSyncedUtcIso]);

  return { clock, resync: syncWithServer };
}
