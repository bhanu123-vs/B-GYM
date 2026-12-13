import React from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, ExternalLink, ShieldAlert, Wind } from 'lucide-react';
import { Exercise } from '../types';

interface TechniqueAnalysisPanelProps {
  exercise: Exercise;
}

export const TechniqueAnalysisPanel: React.FC<TechniqueAnalysisPanelProps> = ({ exercise }) => {
  return (
    <div className="space-y-5">
      {/* Layer C Annotated 3-Phase Movement Sequence */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h4 className="text-sm font-semibold text-slate-100">
            Layer C — Movement & Biomechanics Breakdown
          </h4>
          <span className="text-xs text-slate-400">{exercise.jointActions}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
            <div className="text-xs font-semibold text-cyan-400 mb-1">01. Starting Setup</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {exercise.startingPosition[0] || 'Establish stable joint alignment and braced core.'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
            <div className="text-xs font-semibold text-amber-400 mb-1">02. Eccentric Control</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Lower smoothly over 2–3 seconds under tension while maintaining joint tracking and neutral spine posture.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
            <div className="text-xs font-semibold text-emerald-400 mb-1">03. Concentric Drive</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {exercise.execution[exercise.execution.length - 1] || 'Drive smoothly through the target muscle arc.'}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800/80 bg-[#0B0F16] p-3 text-xs text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-100">Movement Mechanics: </span>
          {exercise.movementMechanics}
        </div>
      </div>

      {/* Starting Position & Execution Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-3">
          <h4 className="text-sm font-semibold text-slate-100">Starting Position</h4>
          <ul className="space-y-2">
            {exercise.startingPosition.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                <span className="font-mono text-cyan-400 font-semibold mt-0.5">0{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-3">
          <h4 className="text-sm font-semibold text-slate-100">Step-by-Step Execution</h4>
          <ul className="space-y-2">
            {exercise.execution.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 border-t border-slate-800/80 flex items-start gap-2 text-xs text-slate-300">
            <Wind className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-100">Breathing: </span>
              {exercise.breathing}
            </div>
          </div>
        </div>
      </div>

      {/* Common Mistakes & Safety */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Common Beginner Mistakes</h4>
          </div>
          <ul className="space-y-1.5">
            {exercise.commonMistakes.map((m, i) => (
              <li key={i} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2">
                <span className="text-amber-400">•</span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-red-400">
            <ShieldAlert className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Safety Considerations</h4>
          </div>
          <ul className="space-y-1.5">
            {exercise.safetyConsiderations.map((s, i) => (
              <li key={i} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2">
                <span className="text-red-400">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Scientific Classification: Anatomy vs Research vs Coaching + Citations */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-3">
        <div className="flex items-center gap-2 text-cyan-400">
          <BookOpen className="h-4 w-4" />
          <h4 className="text-sm font-semibold">Exercise Science Evidence & Sources</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
            <div className="font-semibold text-slate-100 mb-1">Established Anatomical Fact</div>
            <p className="text-slate-400 leading-relaxed">{exercise.anatomicalFacts}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
            <div className="font-semibold text-slate-100 mb-1">Research-Supported Finding</div>
            <p className="text-slate-400 leading-relaxed">{exercise.researchNotes}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
            <div className="font-semibold text-slate-100 mb-1">Practical Coaching Cues</div>
            <ul className="text-slate-400 space-y-1">
              {exercise.coachingCues.map((c, idx) => (
                <li key={idx}>• {c}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <span className="text-slate-500">References:</span>
          {exercise.citations.map((cit, i) => (
            <a
              key={i}
              href={cit.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 underline-offset-2 hover:underline"
            >
              <span>{cit.source}: {cit.title}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
