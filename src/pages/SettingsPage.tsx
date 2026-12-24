import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Dumbbell,
  RefreshCw,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EquipmentId, UserProfile } from '../types';
import { EQUIPMENT_LABELS } from '../data/exercises';
import { ALL_EQUIPMENT_IDS } from '../services/storageService';
import { ServerClockState } from '../hooks/useServerTime';

interface SettingsPageProps {
  clock: ServerClockState;
  profile: UserProfile;
  onResyncClock: () => Promise<void>;
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onResetLocalData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  clock,
  profile,
  onResyncClock,
  onSaveProfile,
  onResetLocalData,
}) => {
  const [equipment, setEquipment] = useState<EquipmentId[]>(profile.equipment);
  const [defaultRestSec, setDefaultRestSec] = useState<number>(profile.defaultRestSec);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(profile.soundEnabled);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setEquipment(profile.equipment);
    setDefaultRestSec(profile.defaultRestSec);
    setSoundEnabled(profile.soundEnabled);
  }, [profile]);

  const toggleEquip = (id: EquipmentId) => {
    setEquipment((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      await onSaveProfile({
        ...profile,
        equipment: equipment.includes('bodyweight') ? equipment : [...equipment, 'bodyweight'],
        defaultRestSec,
        soundEnabled,
      });
      setSavedMsg('Settings saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Gym Environment &amp; Preferences
          </div>
          <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
            Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure your available gym equipment, rest timer defaults, audio cues, and server clock synchronization.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-4 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-300">
          {savedMsg}
        </div>
      )}

      {/* Available Gym Equipment Checklist */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-cyan-400" />
              Available Gym Equipment
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Used to flag equipment readiness and prioritize compatible alternatives when switching exercises.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEquipment([...ALL_EQUIPMENT_IDS])}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
          >
            Select All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {ALL_EQUIPMENT_IDS.map((id) => {
            const active = equipment.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleEquip(id)}
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-cyan-500/50 bg-cyan-500/10 text-slate-100'
                    : 'border-slate-800 bg-[#090D13] text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>{EQUIPMENT_LABELS[id]}</span>
                {active && <Check className="h-4 w-4 text-cyan-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Timer & Audio */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-100">Rest Timer &amp; Sound</h2>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Default Rest Interval</span>
              <span className="font-bold text-cyan-400 tabular-nums">{defaultRestSec}s</span>
            </div>
            <input
              type="range"
              min={30}
              max={240}
              step={15}
              value={defaultRestSec}
              onChange={(e) => setDefaultRestSec(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D13] px-4 py-3 text-xs cursor-pointer"
          >
            <span className="flex items-center gap-2 font-medium text-slate-200">
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
              Rest Timer Completion Chime
            </span>
            <span className={soundEnabled ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
              {soundEnabled ? 'Enabled' : 'Muted'}
            </span>
          </button>
        </div>

        {/* Server Time & Reset */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-400" />
              Server Time &amp; Asia/Kolkata Sync
            </h2>
            <button
              type="button"
              onClick={() => void onResyncClock()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090D13] hover:border-cyan-500/40 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
              Re-sync
            </button>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-400">Current IST Clock</span>
              <span className="font-mono font-bold text-slate-100">
                {clock.istFormattedDate} · {clock.istFormattedTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Timezone</span>
              <span className="text-slate-200">{clock.timezone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Sync Status</span>
              <span
                className={
                  clock.syncStatus === 'synced'
                    ? 'text-emerald-400 font-medium'
                    : 'text-amber-400 font-medium'
                }
              >
                {clock.syncStatus === 'synced'
                  ? 'Live UTC Server Sync'
                  : 'Using Last Successful Sync'}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-400">Clear local browser workout cache</div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Local Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetLocalData();
                    setConfirmReset(false);
                    setSavedMsg('Local workout cache cleared.');
                  }}
                  className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
