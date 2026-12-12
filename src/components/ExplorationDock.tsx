import { useState } from 'react';
import { GlassButton, GlassCard, GlassSegmented } from '@zakisheriff/liquid-glass';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Flag,
  Footprints,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Sunrise,
  Sunset,
  Truck,
  Zap,
} from 'lucide-react';
import {
  ExplorationMode,
  GUJARAT_LANDMARKS,
  GUJARAT_MISSIONS,
  GraphicsPreset,
  GujaratLandmark,
  GujaratMission,
  TimeOfDay,
  WeatherMode,
} from '../world/gujaratGeography';
import { VirtualControlsState } from './GujaratWorldCanvas';

interface ExplorationDockProps {
  mode: ExplorationMode;
  onModeChange: (mode: ExplorationMode) => void;
  timeOfDay: TimeOfDay;
  onTimeChange: (tod: TimeOfDay) => void;
  weather: WeatherMode;
  onWeatherChange: (weather: WeatherMode) => void;
  graphics: GraphicsPreset;
  onGraphicsChange: (preset: GraphicsPreset) => void;
  selectedLandmarkId: string;
  activeMissionId: string | null;
  onStartMission: (mission: GujaratMission) => void;
  onTeleport: (landmark: GujaratLandmark) => void;
  onSaveProgress: () => void;
  onResetOrbit: () => void;
  hudCollapsed: boolean;
  onToggleHud: () => void;
  virtualControlsRef: React.RefObject<VirtualControlsState>;
}

const MODES: ExplorationMode[] = ['character', 'bike', 'auto', 'car', 'motor'];
const TIMES: TimeOfDay[] = ['dawn', 'day', 'sunset', 'night'];
const WEATHERS: WeatherMode[] = ['clear', 'monsoon', 'mist'];
const GRAPHICS: GraphicsPreset[] = ['high', 'medium', 'low'];

export function ExplorationDock({
  mode,
  onModeChange,
  timeOfDay,
  onTimeChange,
  weather,
  onWeatherChange,
  graphics,
  onGraphicsChange,
  selectedLandmarkId,
  activeMissionId,
  onStartMission,
  onTeleport,
  onSaveProgress,
  onResetOrbit,
  hudCollapsed,
  onToggleHud,
  virtualControlsRef,
}: ExplorationDockProps) {
  const [jumpTargetId, setJumpTargetId] = useState(selectedLandmarkId);

  const setVirtual = (key: keyof VirtualControlsState, active: boolean) => {
    if (virtualControlsRef.current) {
      virtualControlsRef.current[key] = active;
    }
  };

  const handleJump = () => {
    const lm = GUJARAT_LANDMARKS.find((l) => l.id === jumpTargetId) ?? GUJARAT_LANDMARKS[0];
    onTeleport(lm);
  };

  const holdProps = (key: keyof VirtualControlsState) => ({
    onPointerDown: () => setVirtual(key, true),
    onPointerUp: () => setVirtual(key, false),
    onPointerLeave: () => setVirtual(key, false),
    onPointerCancel: () => setVirtual(key, false),
  });

  const nextMission =
    GUJARAT_MISSIONS.find((m) => m.id !== activeMissionId) ?? GUJARAT_MISSIONS[0];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3">
      {/* Compact Touch D-pad on mobile/narrow viewports */}
      {!hudCollapsed && (
        <div className="pointer-events-auto flex items-center gap-2 sm:hidden">
          <button
            type="button"
            aria-label="Turn Left"
            {...holdProps('left')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-slate-100 active:bg-sky-600/75"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Move Forward"
            {...holdProps('forward')}
            className="flex h-10 w-12 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-slate-100 active:bg-sky-600/75"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Move Backward"
            {...holdProps('backward')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-slate-100 active:bg-sky-600/75"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Turn Right"
            {...holdProps('right')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-slate-100 active:bg-sky-600/75"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Boost Speed"
            {...holdProps('boost')}
            className="flex h-10 items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/20 px-3 text-xs font-semibold text-amber-200 active:bg-amber-500/45"
          >
            <Zap className="h-3.5 w-3.5" />
            Boost
          </button>
        </div>
      )}

      {hudCollapsed ? (
        <div className="pointer-events-auto">
          <GlassButton
            size="sm"
            variant="glass"
            intensity={2}
            onClick={onToggleHud}
            aria-label="Show exploration controls"
            icon={<ChevronUp className="h-4 w-4" />}
          >
            <span className="whitespace-nowrap text-xs font-medium">Controls (H)</span>
          </GlassButton>
        </div>
      ) : (
        <div className="pointer-events-auto max-w-[97vw]">
          <GlassCard padding="10px 14px" radius="22px" intensity={2}>
            <div className="flex flex-col items-center gap-2">
              {/* Row 1: Character & Vehicles + Fast Travel + Mission + Utility */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <GlassSegmented
                  size="sm"
                  intensity={2}
                  aria-label="Player mode and vehicle"
                  value={MODES.indexOf(mode)}
                  onChange={(idx) => onModeChange(MODES[idx] ?? 'character')}
                  options={[
                    { label: 'Foot', icon: <Footprints className="h-3.5 w-3.5" /> },
                    { label: 'Bike', icon: <Bike className="h-3.5 w-3.5" /> },
                    { label: 'Auto', icon: <Zap className="h-3.5 w-3.5" /> },
                    { label: 'Car', icon: <Car className="h-3.5 w-3.5" /> },
                    { label: '4x4', icon: <Truck className="h-3.5 w-3.5" /> },
                  ]}
                />

                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Jump to Gujarat landmark"
                    value={jumpTargetId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setJumpTargetId(id);
                      const lm = GUJARAT_LANDMARKS.find((l) => l.id === id);
                      if (lm) onTeleport(lm);
                    }}
                    className="h-9 max-w-[180px] rounded-xl border border-white/20 bg-slate-950/70 px-2.5 text-xs font-medium text-slate-100 outline-none focus:border-sky-400"
                  >
                    {GUJARAT_LANDMARKS.map((lm) => (
                      <option key={lm.id} value={lm.id} className="bg-slate-900 text-slate-100">
                        {lm.city} — {lm.name}
                      </option>
                    ))}
                  </select>

                  <GlassButton
                    size="sm"
                    variant="tinted-filled"
                    tint="#0284c7"
                    intensity={2}
                    onClick={handleJump}
                    aria-label="Teleport to selected landmark"
                    icon={<Compass className="h-3.5 w-3.5" />}
                  >
                    <span className="whitespace-nowrap text-xs">Go</span>
                  </GlassButton>
                </div>

                <GlassButton
                  size="sm"
                  variant="tinted"
                  tint="#d97706"
                  intensity={2}
                  onClick={() => onStartMission(nextMission)}
                  aria-label="Start Gujarat courier mission"
                  icon={<Flag className="h-3.5 w-3.5" />}
                >
                  <span className="whitespace-nowrap text-xs">
                    {activeMissionId ? 'Next Mission' : 'Start Mission'}
                  </span>
                </GlassButton>
              </div>

              {/* Row 2: Time of Day + Monsoon Weather + Graphics Preset + Save / Reset / Hide */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <GlassSegmented
                  size="sm"
                  intensity={2}
                  aria-label="Time of day"
                  value={TIMES.indexOf(timeOfDay)}
                  onChange={(idx) => onTimeChange(TIMES[idx] ?? 'day')}
                  options={[
                    { label: 'Dawn', icon: <Sunrise className="h-3.5 w-3.5" /> },
                    { label: 'Day', icon: <Sun className="h-3.5 w-3.5" /> },
                    { label: 'Sunset', icon: <Sunset className="h-3.5 w-3.5" /> },
                    { label: 'Night', icon: <Moon className="h-3.5 w-3.5" /> },
                  ]}
                />

                <GlassSegmented
                  size="sm"
                  intensity={2}
                  aria-label="Weather mode"
                  value={WEATHERS.indexOf(weather)}
                  onChange={(idx) => onWeatherChange(WEATHERS[idx] ?? 'clear')}
                  options={[
                    { label: 'Clear' },
                    { label: 'Monsoon', icon: <CloudRain className="h-3.5 w-3.5" /> },
                    { label: 'Mist' },
                  ]}
                />

                <GlassSegmented
                  size="sm"
                  intensity={2}
                  aria-label="Graphics quality preset"
                  value={GRAPHICS.indexOf(graphics)}
                  onChange={(idx) => onGraphicsChange(GRAPHICS[idx] ?? 'high')}
                  options={[{ label: 'High' }, { label: 'Med' }, { label: 'Low' }]}
                />

                <div className="flex items-center gap-1">
                  <GlassButton
                    size="sm"
                    variant="clear"
                    intensity={2}
                    onClick={onSaveProgress}
                    aria-label="Save progress"
                    icon={<Save className="h-3.5 w-3.5" />}
                  />
                  <GlassButton
                    size="sm"
                    variant="clear"
                    intensity={2}
                    onClick={onResetOrbit}
                    aria-label="Reset chase camera"
                    icon={<RotateCcw className="h-3.5 w-3.5" />}
                  />
                  <GlassButton
                    size="sm"
                    variant="clear"
                    intensity={2}
                    onClick={onToggleHud}
                    aria-label="Hide HUD (H)"
                    icon={<ChevronDown className="h-4 w-4" />}
                  />
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
