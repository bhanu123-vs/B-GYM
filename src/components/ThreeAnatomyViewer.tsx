import React, { useId, useMemo, useState } from 'react';
import { Eye, Layers, RotateCcw } from 'lucide-react';
import { AnatomyRegionKey } from '../types';
import { ANATOMY_REGIONS } from '../data/anatomyMetadata';

export type CameraPreset = 'auto' | 'front' | 'back' | 'both';

interface ThreeAnatomyViewerProps {
  primaryMuscles: AnatomyRegionKey[];
  secondaryMuscles: AnatomyRegionKey[];
  selectedRegion?: AnatomyRegionKey | null;
  onSelectRegion?: (region: AnatomyRegionKey) => void;
  heightClass?: string;
  compact?: boolean;
}

interface RegionShape {
  region: AnatomyRegionKey;
  paths: string[];
}

const BACK_HEAVY_REGIONS: AnatomyRegionKey[] = [
  'lats',
  'rhomboids_mid_back',
  'upper_traps',
  'erector_spinae',
  'posterior_delt',
  'triceps_long',
  'triceps_lateral',
  'triceps_medial',
  'forearm_extensors',
  'glutes',
  'hamstrings',
  'calves',
];

const FRONT_ONLY_REGIONS: AnatomyRegionKey[] = [
  'upper_chest',
  'mid_lower_chest',
  'anterior_delt',
  'biceps_short',
  'biceps_long',
  'brachialis',
  'forearm_flexors',
  'rectus_abdominis',
  'obliques',
  'quadriceps',
];

// Precision SVG anatomical contours aligned to anatomy_front_figure_1797174699730.jpg (300 x 400)
const FRONT_MUSCLE_PATHS: RegionShape[] = [
  {
    region: 'upper_traps',
    paths: [
      'M138 64 C132 69 121 73 112 75 C120 79 131 78 139 73 Z',
      'M162 64 C168 69 179 73 188 75 C180 79 169 78 161 73 Z',
    ],
  },
  {
    region: 'upper_chest',
    paths: [
      'M148 80 C134 79 119 81 111 86 C115 92 128 93 148 90 Z',
      'M152 80 C166 79 181 81 189 86 C185 92 172 93 152 90 Z',
    ],
  },
  {
    region: 'mid_lower_chest',
    paths: [
      'M148 90 C128 92 115 92 112 99 C112 111 124 117 140 116 C146 115 149 106 148 90 Z',
      'M152 90 C172 92 185 92 188 99 C188 111 176 117 160 116 C154 115 151 106 152 90 Z',
    ],
  },
  {
    region: 'anterior_delt',
    paths: [
      'M114 78 C105 80 99 88 99 98 C104 102 111 100 114 91 Z',
      'M186 78 C195 80 201 88 201 98 C196 102 189 100 186 91 Z',
    ],
  },
  {
    region: 'lateral_delt',
    paths: [
      'M105 78 C95 81 91 91 93 103 C97 104 100 97 101 88 Z',
      'M195 78 C205 81 209 91 207 103 C203 104 200 97 199 88 Z',
    ],
  },
  {
    region: 'biceps_short',
    paths: [
      'M105 103 C101 115 95 129 89 140 C94 142 101 131 106 116 Z',
      'M195 103 C199 115 205 129 211 140 C206 142 199 131 194 116 Z',
    ],
  },
  {
    region: 'biceps_long',
    paths: [
      'M97 103 C91 114 85 128 83 139 C87 142 93 131 98 116 Z',
      'M203 103 C209 114 215 128 217 139 C213 142 207 131 202 116 Z',
    ],
  },
  {
    region: 'brachialis',
    paths: [
      'M84 126 C79 134 76 144 79 150 C84 149 87 139 88 131 Z',
      'M216 126 C221 134 224 144 221 150 C216 149 213 139 212 131 Z',
    ],
  },
  {
    region: 'forearm_flexors',
    paths: [
      'M84 146 C77 158 70 176 66 193 C72 195 81 178 88 159 Z',
      'M216 146 C223 158 230 176 234 193 C228 195 219 178 212 159 Z',
    ],
  },
  {
    region: 'rectus_abdominis',
    paths: [
      'M133 117 C144 115 156 115 167 117 C168 142 167 166 164 181 C154 183 146 183 136 181 C133 166 132 142 133 117 Z',
    ],
  },
  {
    region: 'obliques',
    paths: [
      'M117 118 C122 135 126 158 131 180 C123 178 119 162 116 140 Z',
      'M183 118 C178 135 174 158 169 180 C177 178 181 162 184 140 Z',
    ],
  },
  {
    region: 'quadriceps',
    paths: [
      'M111 221 C106 244 111 271 124 287 C135 289 144 268 147 236 C145 224 127 219 111 221 Z',
      'M189 221 C194 244 189 271 176 287 C165 289 156 268 153 236 C155 224 173 219 189 221 Z',
    ],
  },
  {
    region: 'calves',
    paths: [
      'M115 304 C110 322 114 342 124 352 C133 347 137 325 135 305 Z',
      'M185 304 C190 322 186 342 176 352 C167 347 163 325 165 305 Z',
    ],
  },
];

// Precision SVG anatomical contours aligned to anatomy_back_figure_1797174700388.jpg (300 x 400)
const BACK_MUSCLE_PATHS: RegionShape[] = [
  {
    region: 'upper_traps',
    paths: [
      'M138 54 C133 65 117 72 108 75 C122 83 136 92 150 96 C164 92 178 83 192 75 C183 72 167 65 162 54 C155 58 145 58 138 54 Z',
    ],
  },
  {
    region: 'posterior_delt',
    paths: [
      'M112 75 C101 77 95 86 96 99 C104 101 112 96 116 85 Z',
      'M188 75 C199 77 205 86 204 99 C196 101 188 96 184 85 Z',
    ],
  },
  {
    region: 'lateral_delt',
    paths: [
      'M99 77 C91 81 88 92 91 103 C95 103 97 95 98 86 Z',
      'M201 77 C209 81 212 92 209 103 C205 103 203 95 202 86 Z',
    ],
  },
  {
    region: 'rhomboids_mid_back',
    paths: [
      'M126 84 C122 98 124 116 146 128 L149 95 Z',
      'M174 84 C178 98 176 116 154 128 L151 95 Z',
    ],
  },
  {
    region: 'lats',
    paths: [
      'M112 102 C108 119 115 144 127 167 C137 165 144 148 146 127 C132 117 121 108 112 102 Z',
      'M188 102 C192 119 185 144 173 167 C163 165 156 148 154 127 C168 117 179 108 188 102 Z',
    ],
  },
  {
    region: 'erector_spinae',
    paths: [
      'M136 128 C134 146 135 163 138 176 L149 176 L149 130 Z',
      'M164 128 C166 146 165 163 162 176 L151 176 L151 130 Z',
    ],
  },
  {
    region: 'triceps_long',
    paths: [
      'M103 102 C98 115 92 129 88 141 C93 142 99 131 104 116 Z',
      'M197 102 C202 115 208 129 212 141 C207 142 201 131 196 116 Z',
    ],
  },
  {
    region: 'triceps_lateral',
    paths: [
      'M95 101 C89 112 83 127 81 138 C85 139 91 128 96 114 Z',
      'M205 101 C211 112 217 127 219 138 C215 139 209 128 204 114 Z',
    ],
  },
  {
    region: 'triceps_medial',
    paths: [
      'M87 130 C82 138 79 147 82 152 C87 151 90 142 91 134 Z',
      'M213 130 C218 138 221 147 218 152 C213 151 210 142 209 134 Z',
    ],
  },
  {
    region: 'forearm_extensors',
    paths: [
      'M83 149 C76 162 69 179 65 196 C71 197 80 180 87 161 Z',
      'M217 149 C224 162 231 179 235 196 C229 197 220 180 213 161 Z',
    ],
  },
  {
    region: 'glutes',
    paths: [
      'M111 180 C108 197 111 218 126 225 C140 226 149 214 149 182 Z',
      'M189 180 C192 197 189 218 174 225 C160 226 151 214 151 182 Z',
    ],
  },
  {
    region: 'hamstrings',
    paths: [
      'M111 226 C107 248 111 273 123 287 C134 288 143 268 146 233 Z',
      'M189 226 C193 248 189 273 177 287 C166 288 157 268 154 233 Z',
    ],
  },
  {
    region: 'calves',
    paths: [
      'M113 295 C107 315 111 339 124 352 C134 343 138 317 135 296 Z',
      'M187 295 C193 315 189 339 176 352 C166 343 162 317 165 296 Z',
    ],
  },
];

interface AnatomicalFigurePanelProps {
  side: 'front' | 'back';
  label: string;
  imageSrc: string;
  regions: RegionShape[];
  primarySet: Set<AnatomyRegionKey>;
  secondarySet: Set<AnatomyRegionKey>;
  selectedRegion: AnatomyRegionKey | null;
  hoveredRegion: AnatomyRegionKey | null;
  isolationMode: boolean;
  showSecondary: boolean;
  onHover: (region: AnatomyRegionKey | null) => void;
  onSelect?: (region: AnatomyRegionKey) => void;
}

const AnatomicalFigurePanel: React.FC<AnatomicalFigurePanelProps> = ({
  side,
  label,
  imageSrc,
  regions,
  primarySet,
  secondarySet,
  selectedRegion,
  hoveredRegion,
  isolationMode,
  showSecondary,
  onHover,
  onSelect,
}) => {
  const reactId = useId().replace(/:/g, '');
  const maskId = `isolate-mask-${side}-${reactId}`;

  const isActiveRegion = (region: AnatomyRegionKey) =>
    selectedRegion === region ||
    primarySet.has(region) ||
    (showSecondary && secondarySet.has(region));

  return (
    <div className="relative h-full flex flex-col items-center justify-center">
      <div className="relative h-full max-h-full aspect-[3/4] mx-auto select-none">
        {/* Realistic Striated Silver-Grey Human Ecorche Base */}
        <img
          src={imageSrc}
          alt={`${label} anatomical muscle figure`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain pointer-events-none"
        />

        {/* Isolation Dimming Overlay (dims non-active muscles cleanly) */}
        {isolationMode && (
          <svg
            viewBox="0 0 300 400"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <mask id={maskId}>
                <rect x="0" y="0" width="300" height="400" fill="white" />
                {regions
                  .filter((r) => isActiveRegion(r.region))
                  .flatMap((r) =>
                    r.paths.map((d, idx) => (
                      <path key={`${r.region}-m-${idx}`} d={d} fill="black" />
                    ))
                  )}
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width="300"
              height="400"
              fill="#0C1118"
              fillOpacity="0.72"
              mask={`url(#${maskId})`}
            />
          </svg>
        )}

        {/* Striation-Preserving Green Muscle Tint Layer (multiply preserves muscle fiber striations) */}
        <svg
          viewBox="0 0 300 400"
          preserveAspectRatio="none"
          style={{ mixBlendMode: 'multiply' }}
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {regions.map((item) => {
            const isSel = selectedRegion === item.region;
            const isPrim = primarySet.has(item.region);
            const isSec = showSecondary && secondarySet.has(item.region);
            const isHover = hoveredRegion === item.region;
            if (!isSel && !isPrim && !isSec && !isHover) return null;

            const fill = isSel
              ? '#4ade80'
              : isPrim
              ? '#22c55e'
              : isSec
              ? '#34d399'
              : '#38bdf8';
            const opacity = isSel ? 0.95 : isPrim ? 0.9 : isSec ? 0.56 : 0.4;

            return item.paths.map((d, idx) => (
              <path
                key={`${item.region}-mul-${idx}`}
                d={d}
                fill={fill}
                fillOpacity={opacity}
              />
            ));
          })}
        </svg>

        {/* Soft Luminous Green Glow + Interactive Hit Targets */}
        <svg
          viewBox="0 0 300 400"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {regions.map((item) => {
            const isSel = selectedRegion === item.region;
            const isPrim = primarySet.has(item.region);
            const isSec = showSecondary && secondarySet.has(item.region);
            const isHover = hoveredRegion === item.region;

            const fill = isSel
              ? '#4ade80'
              : isPrim
              ? '#22c55e'
              : isSec
              ? '#34d399'
              : isHover
              ? '#38bdf8'
              : '#000000';
            const fillOpacity = isSel
              ? 0.24
              : isPrim
              ? 0.18
              : isSec
              ? 0.1
              : isHover
              ? 0.16
              : 0;
            const stroke = isSel
              ? '#86efac'
              : isHover
              ? '#4ade80'
              : isPrim
              ? '#22c55e'
              : 'transparent';
            const strokeOpacity = isSel ? 0.85 : isHover ? 0.7 : isPrim ? 0.35 : 0;

            return item.paths.map((d, idx) => (
              <path
                key={`${item.region}-hit-${idx}`}
                d={d}
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={stroke}
                strokeWidth={isSel || isHover ? 1.5 : 0.8}
                strokeOpacity={strokeOpacity}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => onHover(item.region)}
                onMouseLeave={() => onHover(null)}
                onClick={() => onSelect?.(item.region)}
              />
            ));
          })}
        </svg>

        <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-[#0D1219]/85 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400 border border-slate-800">
          {label}
        </div>
      </div>
    </div>
  );
};

export const ThreeAnatomyViewer: React.FC<ThreeAnatomyViewerProps> = ({
  primaryMuscles,
  secondaryMuscles,
  selectedRegion = null,
  onSelectRegion,
  heightClass = 'h-[420px]',
  compact = false,
}) => {
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('auto');
  const [isolationMode, setIsolationMode] = useState<boolean>(false);
  const [showSecondary, setShowSecondary] = useState<boolean>(true);
  const [hoveredRegion, setHoveredRegion] = useState<AnatomyRegionKey | null>(null);

  const primarySet = useMemo(() => new Set(primaryMuscles), [primaryMuscles]);
  const secondarySet = useMemo(() => new Set(secondaryMuscles), [secondaryMuscles]);

  const resolvedView: 'front' | 'back' | 'both' = useMemo(() => {
    if (cameraPreset !== 'auto') return cameraPreset;
    const allTargets = [...primaryMuscles, ...(selectedRegion ? [selectedRegion] : [])];
    if (allTargets.length === 0) return 'both';
    const hasFront = allTargets.some((r) => FRONT_ONLY_REGIONS.includes(r));
    const hasBack = allTargets.some((r) => BACK_HEAVY_REGIONS.includes(r));
    if (hasFront && hasBack) return 'both';
    if (hasBack && !hasFront) return 'back';
    return 'front';
  }, [cameraPreset, primaryMuscles, selectedRegion]);

  const activeHoverInfo = hoveredRegion ? ANATOMY_REGIONS[hoveredRegion] : null;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0C1118] flex flex-col ${heightClass}`}
    >
      {/* Top Bar Legend & Tooltip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0D1219]/90 px-3 py-2 text-xs z-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-slate-200">Human Muscle Anatomy</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-green-400 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-green-500" />
            Primary Target
          </span>
          {showSecondary && (
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Secondary
            </span>
          )}
        </div>

        {activeHoverInfo ? (
          <div className="text-[11px] font-medium text-green-300 truncate">
            {activeHoverInfo.name} · <span className="text-slate-400">{activeHoverInfo.muscleGroup}</span>
          </div>
        ) : (
          <div className="text-[11px] text-slate-500 hidden sm:block">
            Click any muscle region to inspect
          </div>
        )}
      </div>

      {/* Realistic Anatomical Figures Viewport */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center gap-3 sm:gap-6 px-3 pt-2 pb-14">
        {(resolvedView === 'front' || resolvedView === 'both') && (
          <AnatomicalFigurePanel
            side="front"
            label="Anterior (Front)"
            imageSrc="/src/assets/images/anatomy_front_figure_1797174699730.jpg"
            regions={FRONT_MUSCLE_PATHS}
            primarySet={primarySet}
            secondarySet={secondarySet}
            selectedRegion={selectedRegion}
            hoveredRegion={hoveredRegion}
            isolationMode={isolationMode}
            showSecondary={showSecondary}
            onHover={setHoveredRegion}
            onSelect={onSelectRegion}
          />
        )}
        {(resolvedView === 'back' || resolvedView === 'both') && (
          <AnatomicalFigurePanel
            side="back"
            label="Posterior (Back)"
            imageSrc="/src/assets/images/anatomy_back_figure_1797174700388.jpg"
            regions={BACK_MUSCLE_PATHS}
            primarySet={primarySet}
            secondarySet={secondarySet}
            selectedRegion={selectedRegion}
            hoveredRegion={hoveredRegion}
            isolationMode={isolationMode}
            showSecondary={showSecondary}
            onHover={setHoveredRegion}
            onSelect={onSelectRegion}
          />
        )}
      </div>

      {/* Bottom Control Dock */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 w-[94%] max-w-[680px]">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0D1219]/95 px-2.5 py-1.5 text-xs">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'auto', label: 'Focus' },
                { id: 'front', label: 'Front' },
                { id: 'back', label: 'Back' },
                { id: 'both', label: 'Both' },
              ] as { id: CameraPreset; label: string }[]
            ).map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => setCameraPreset(view.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraPreset === view.id
                    ? 'bg-green-500/20 text-green-300 border border-green-500/40'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-transparent'
                }`}
              >
                {view.label}
              </button>
            ))}
          </div>

          {!compact && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowSecondary((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSecondary
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Secondary
              </button>
              <button
                type="button"
                onClick={() => setIsolationMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isolationMode
                    ? 'bg-green-500/20 text-green-300 border border-green-500/40'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Isolate
              </button>
              <button
                type="button"
                onClick={() => setCameraPreset('auto')}
                aria-label="Reset anatomy view"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
