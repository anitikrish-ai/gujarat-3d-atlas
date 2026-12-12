import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GujaratWorldCanvas,
  GujaratWorldHandle,
  VirtualControlsState,
  WorldTelemetry,
} from './components/GujaratWorldCanvas';
import { GujaratMinimap } from './components/GujaratMinimap';
import { ExplorationDock } from './components/ExplorationDock';
import {
  ExplorationMode,
  GUJARAT_LANDMARKS,
  GUJARAT_MISSIONS,
  GraphicsPreset,
  GujaratLandmark,
  GujaratMission,
  TimeOfDay,
  WeatherMode,
  latLngToWorld,
} from './world/gujaratGeography';

const SAVE_STORAGE_KEY = 'gujarat_open_world_save_v1';

interface SavedWorldState {
  x: number;
  z: number;
  mode: ExplorationMode;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  graphics: GraphicsPreset;
  cashInr: number;
  completedMissionIds: string[];
}

function loadSavedState(): SavedWorldState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedWorldState>;
    if (typeof parsed.x !== 'number' || typeof parsed.z !== 'number') return null;
    return {
      x: parsed.x,
      z: parsed.z,
      mode: parsed.mode ?? 'bike',
      timeOfDay: parsed.timeOfDay ?? 'day',
      weather: parsed.weather ?? 'clear',
      graphics: parsed.graphics ?? 'high',
      cashInr: typeof parsed.cashInr === 'number' ? parsed.cashInr : 500,
      completedMissionIds: Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds
        : [],
    };
  } catch {
    return null;
  }
}

const START_LM = GUJARAT_LANDMARKS[0];
const [START_X, START_Z] = latLngToWorld(START_LM.lat, START_LM.lng);

export default function App() {
  const savedInitial = useMemo(() => loadSavedState(), []);
  const worldRef = useRef<GujaratWorldHandle>(null);
  const virtualControlsRef = useRef<VirtualControlsState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
  });

  const [mode, setMode] = useState<ExplorationMode>(savedInitial?.mode ?? 'bike');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(savedInitial?.timeOfDay ?? 'day');
  const [weather, setWeather] = useState<WeatherMode>(savedInitial?.weather ?? 'clear');
  const [graphics, setGraphics] = useState<GraphicsPreset>(savedInitial?.graphics ?? 'high');
  const [cashInr, setCashInr] = useState<number>(savedInitial?.cashInr ?? 500);
  const [completedMissionIds, setCompletedMissionIds] = useState<string[]>(
    savedInitial?.completedMissionIds ?? []
  );
  const [activeMission, setActiveMission] = useState<GujaratMission | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);

  const [telemetry, setTelemetry] = useState<WorldTelemetry>({
    x: savedInitial?.x ?? START_X + START_LM.spawnOffset[0],
    z: savedInitial?.z ?? START_Z + START_LM.spawnOffset[1],
    lat: START_LM.lat,
    lng: START_LM.lng,
    altitude: 68,
    speedKmh: 0,
    headingDeg: 20,
    region: START_LM.region,
    nearestLandmark: START_LM,
    nearestDistanceKm: 1.2,
    onHighway: true,
    nearbyPrompt: null,
    wantedLevel: 0,
    policeBlips: [],
    activeMissionId: null,
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const handleSaveProgress = useCallback(() => {
    const payload: SavedWorldState = {
      x: telemetry.x,
      z: telemetry.z,
      mode,
      timeOfDay,
      weather,
      graphics,
      cashInr,
      completedMissionIds,
    };
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      showToast('Progress saved locally');
    } catch {
      showToast('Unable to save progress');
    }
  }, [telemetry.x, telemetry.z, mode, timeOfDay, weather, graphics, cashInr, completedMissionIds, showToast]);

  const handleTeleport = useCallback((lm: GujaratLandmark) => {
    worldRef.current?.teleportTo(lm.lat, lm.lng, lm.spawnOffset);
  }, []);

  const handleResetOrbit = useCallback(() => {
    worldRef.current?.resetCameraOrbit();
  }, []);

  const handleStartMission = useCallback((mission: GujaratMission) => {
    const startLm = GUJARAT_LANDMARKS.find((l) => l.id === mission.startLandmarkId);
    if (startLm) {
      worldRef.current?.teleportTo(startLm.lat, startLm.lng, startLm.spawnOffset);
    }
    worldRef.current?.startMission(mission);
  }, []);

  const handleMissionCompleted = useCallback(
    (mission: GujaratMission) => {
      setActiveMission(null);
      setCashInr((prev) => {
        const nextCash = prev + mission.rewardInr;
        try {
          localStorage.setItem(
            SAVE_STORAGE_KEY,
            JSON.stringify({
              x: telemetry.x,
              z: telemetry.z,
              mode,
              timeOfDay,
              weather,
              graphics,
              cashInr: nextCash,
              completedMissionIds: Array.from(new Set([...completedMissionIds, mission.id])),
            })
          );
        } catch {
          // ignore storage quota errors
        }
        return nextCash;
      });
      setCompletedMissionIds((prev) =>
        prev.includes(mission.id) ? prev : [...prev, mission.id]
      );
      showToast(`Mission Complete: ${mission.title} (+₹${mission.rewardInr})`);
    },
    [telemetry.x, telemetry.z, mode, timeOfDay, weather, graphics, completedMissionIds, showToast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyH') {
        setHudCollapsed((prev) => !prev);
      } else if (e.code === 'Digit1') {
        setMode('character');
      } else if (e.code === 'Digit2') {
        setMode('bike');
      } else if (e.code === 'Digit3') {
        setMode('auto');
      } else if (e.code === 'Digit4') {
        setMode('car');
      } else if (e.code === 'Digit5') {
        setMode('motor');
      } else if (e.code === 'KeyR') {
        worldRef.current?.resetCameraOrbit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const modeLabel =
    mode === 'character'
      ? 'On Foot'
      : mode === 'bike'
        ? 'Motorbike'
        : mode === 'auto'
          ? 'Auto-Rickshaw'
          : mode === 'car'
            ? 'City Car'
            : '4x4 SUV';

  const activeTargetLm = activeMission
    ? GUJARAT_LANDMARKS.find((l) => l.id === activeMission.targetLandmarkId)
    : null;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-950 text-slate-100">
      <GujaratWorldCanvas
        ref={worldRef}
        mode={mode}
        onModeChange={setMode}
        timeOfDay={timeOfDay}
        weather={weather}
        graphics={graphics}
        initialPos={savedInitial ? { x: savedInitial.x, z: savedInitial.z } : null}
        virtualControlsRef={virtualControlsRef}
        onTelemetry={setTelemetry}
        onMissionStarted={setActiveMission}
        onMissionCompleted={handleMissionCompleted}
        onStatusToast={showToast}
      />

      {/* Minimal Top-Left Unboxed Telemetry & GTA-Style Cash / Wanted Readout */}
      {!hudCollapsed && (
        <header className="pointer-events-none fixed left-4 top-4 z-20 max-w-[66vw] select-none drop-shadow-[0_2px_8px_rgba(2,6,23,0.88)]">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h1 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              Gujarat Open World
            </h1>
            <span className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
              ₹{cashInr.toLocaleString('en-IN')}
            </span>
            {telemetry.wantedLevel > 0 && (
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                ★ Police Pursuit
              </span>
            )}
          </div>

          <p className="mt-0.5 font-mono text-[11px] font-medium text-slate-200/95 tabular-nums sm:text-xs">
            <span>{telemetry.region}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>
              {telemetry.lat.toFixed(2)}°N, {telemetry.lng.toFixed(2)}°E
            </span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>{modeLabel}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>{telemetry.speedKmh} km/h</span>
            <span className="hidden sm:inline">
              <span className="mx-1.5 text-slate-400">·</span>
              <span>{telemetry.altitude}m alt</span>
            </span>
          </p>

          <p className="mt-0.5 text-xs text-sky-200/95">
            Near {telemetry.nearestLandmark.name} ({telemetry.nearestDistanceKm} km)
            {telemetry.onHighway ? ' · Highway' : ''}
          </p>

          {activeMission && activeTargetLm && (
            <p className="mt-1 text-xs font-semibold text-amber-300">
              Objective: {activeMission.title} — Head to {activeTargetLm.city} (Gold Beacon)
            </p>
          )}
        </header>
      )}

      {/* Top-Right Compact Radar Minimap */}
      {!hudCollapsed && (
        <aside className="fixed right-4 top-4 z-20 hidden sm:block">
          <GujaratMinimap
            playerX={telemetry.x}
            playerZ={telemetry.z}
            headingDeg={telemetry.headingDeg}
            nearestLandmarkId={telemetry.nearestLandmark.id}
            activeMissionId={activeMission?.id ?? null}
            policeBlips={telemetry.policeBlips}
            onSelectLandmark={handleTeleport}
          />
        </aside>
      )}

      {/* Contextual Action / Toast Banner (non-intrusive above dock) */}
      {(telemetry.nearbyPrompt || toastMsg) && !hudCollapsed && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-20 flex flex-col items-center gap-1.5 px-4 text-center">
          {toastMsg && (
            <div className="rounded-xl border border-amber-400/35 bg-slate-950/92 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
              {toastMsg}
            </div>
          )}
          {telemetry.nearbyPrompt && (
            <button
              type="button"
              onClick={() => {
                if (telemetry.nearbyPrompt?.startsWith('[F]')) {
                  worldRef.current?.triggerVehicleToggle();
                } else {
                  worldRef.current?.triggerInteract();
                }
              }}
              className="pointer-events-auto rounded-xl border border-sky-400/40 bg-slate-950/92 px-4 py-1.5 text-xs font-semibold text-sky-200 shadow-lg hover:bg-slate-900"
            >
              {telemetry.nearbyPrompt}
            </button>
          )}
        </div>
      )}

      {/* Subtle Bottom-Left Controls Hint */}
      {!hudCollapsed && (
        <div className="pointer-events-none fixed bottom-4 left-4 z-20 hidden select-none text-[11px] font-medium text-slate-200/80 drop-shadow-[0_1px_4px_rgba(2,6,23,0.9)] xl:block">
          WASD Move · Space Jump/Brake · Shift Boost · E Interact · F Enter/Exit · 1-5 Vehicles · H Hide HUD
        </div>
      )}

      {/* Unified Collapsible Liquid Glass Dock */}
      <ExplorationDock
        mode={mode}
        onModeChange={setMode}
        timeOfDay={timeOfDay}
        onTimeChange={setTimeOfDay}
        weather={weather}
        onWeatherChange={setWeather}
        graphics={graphics}
        onGraphicsChange={setGraphics}
        selectedLandmarkId={telemetry.nearestLandmark.id}
        activeMissionId={activeMission?.id ?? null}
        onStartMission={handleStartMission}
        onTeleport={handleTeleport}
        onSaveProgress={handleSaveProgress}
        onResetOrbit={handleResetOrbit}
        hudCollapsed={hudCollapsed}
        onToggleHud={() => setHudCollapsed((prev) => !prev)}
        virtualControlsRef={virtualControlsRef}
      />
    </main>
  );
}
