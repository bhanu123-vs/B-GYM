import React from 'react';
import { ArrowRight, Dumbbell, Layers, Sparkles } from 'lucide-react';
import { BGymLogo } from './BGymLogo';

interface WelcomeScreenProps {
  todayTitle: string;
  onEnter: () => void;
  onOpenAuth?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  todayTitle,
  onEnter,
  onOpenAuth,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090D] p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-slate-800 bg-[#0F141B] overflow-hidden shadow-2xl">
        <div className="relative h-60 sm:h-72 overflow-hidden">
          <img
            src="/src/assets/images/muscular_hero_bench_1797173508793.jpg"
            alt="Focused muscular athlete preparing to lift in B GYM"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F141B] via-[#0F141B]/55 to-transparent" />
          <div className="absolute top-5 left-5 sm:top-6 sm:left-6">
            <BGymLogo size="lg" />
          </div>
          <div className="absolute bottom-5 left-5 right-5 sm:bottom-6 sm:left-6 sm:right-6">
            <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              NO EXCUSES. JUST PROGRESS. · NO GUTS NO GLORY.
            </div>
            <h1 className="font-display-heading text-3xl sm:text-5xl font-bold tracking-tight text-slate-50 mt-1">
              Welcome to B GYM. Your next version starts today.
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <p className="text-sm text-slate-300 leading-relaxed">
            Every Rep Counts. Every Day Builds You. B GYM pairs your structured 6-day strength &amp; hypertrophy split with interactive 3D anatomy, biomechanical movement guides, live Asia/Kolkata session scheduling, and an AI Personal Trainer grounded in your real logs.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <Dumbbell className="h-4 w-4 text-cyan-400" />
              <div className="font-semibold text-slate-100">Today&apos;s Program Ready</div>
              <div className="text-slate-400">{todayTitle}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <Layers className="h-4 w-4 text-emerald-400" />
              <div className="font-semibold text-slate-100">3D Muscle Anatomy</div>
              <div className="text-slate-400">23 addressable muscle regions &amp; swaps</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <div className="font-semibold text-slate-100">AI Overload Coach</div>
              <div className="text-slate-400">Evidence-informed progression &amp; recovery</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800">
            <span className="text-xs text-slate-400">
              Train as a guest offline or create an account to sync across devices.
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#090D13] hover:border-cyan-500/50 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors cursor-pointer"
                >
                  Sign In / Create Account
                </button>
              )}
              <button
                type="button"
                onClick={onEnter}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-colors cursor-pointer"
              >
                Enter Gym Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
