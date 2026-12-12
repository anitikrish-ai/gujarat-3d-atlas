import { useMemo } from 'react';
import {
  GUJARAT_COAST_WORLD,
  GUJARAT_LANDMARKS,
  GUJARAT_MISSIONS,
  GujaratLandmark,
  HIGHWAY_CORRIDORS_LATLNG,
  WORLD_DEPTH,
  WORLD_WIDTH,
  latLngToWorld,
} from '../world/gujaratGeography';

interface GujaratMinimapProps {
  playerX: number;
  playerZ: number;
  headingDeg: number;
  nearestLandmarkId: string;
  activeMissionId: string | null;
  policeBlips: Array<{ x: number; z: number }>;
  onSelectLandmark: (landmark: GujaratLandmark) => void;
}

const SVG_W = 192;
const SVG_H = 156;
const PAD_X = 12;
const PAD_Y = 10;

function toSvg(wx: number, wz: number): [number, number] {
  const nx = (wx + WORLD_WIDTH * 0.5) / WORLD_WIDTH;
  const nz = (wz + WORLD_DEPTH * 0.5) / WORLD_DEPTH;
  const sx = PAD_X + nx * (SVG_W - PAD_X * 2);
  const sy = PAD_Y + nz * (SVG_H - PAD_Y * 2);
  return [sx, sy];
}

export function GujaratMinimap({
  playerX,
  playerZ,
  headingDeg,
  nearestLandmarkId,
  activeMissionId,
  policeBlips,
  onSelectLandmark,
}: GujaratMinimapProps) {
  const coastPath = useMemo(() => {
    return (
      GUJARAT_COAST_WORLD.map(([wx, wz], idx) => {
        const [sx, sy] = toSvg(wx, wz);
        return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const highwayPaths = useMemo(() => {
    return HIGHWAY_CORRIDORS_LATLNG.map((corridor) =>
      corridor
        .map(([lat, lng], idx) => {
          const [wx, wz] = latLngToWorld(lat, lng);
          const [sx, sy] = toSvg(wx, wz);
          return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
        })
        .join(' ')
    );
  }, []);

  const landmarkPoints = useMemo(() => {
    return GUJARAT_LANDMARKS.map((lm) => {
      const [wx, wz] = latLngToWorld(lm.lat, lm.lng);
      const [sx, sy] = toSvg(wx, wz);
      return { lm, sx, sy };
    });
  }, []);

  const missionTargetId = useMemo(() => {
    if (!activeMissionId) return null;
    return GUJARAT_MISSIONS.find((m) => m.id === activeMissionId)?.targetLandmarkId ?? null;
  }, [activeMissionId]);

  const [px, py] = toSvg(playerX, playerZ);

  return (
    <div
      className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/90 p-2 shadow-xl"
      aria-label="Gujarat Radar Minimap"
    >
      <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-medium tracking-wider uppercase text-slate-300">
        <span>Gujarat Radar</span>
        <span className="font-mono text-sky-300">Click dot to jump</span>
      </div>

      <svg
        width={SVG_W}
        height={SVG_H}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="block rounded-xl bg-sky-950/65"
      >
        <path
          d={coastPath}
          fill="rgba(30, 58, 47, 0.8)"
          stroke="rgba(125, 211, 252, 0.55)"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />

        {highwayPaths.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke="rgba(251, 191, 36, 0.38)"
            strokeWidth={0.8}
            strokeLinecap="round"
          />
        ))}

        {landmarkPoints.map(({ lm, sx, sy }) => {
          const isTarget = lm.id === missionTargetId;
          const active = lm.id === nearestLandmarkId;
          return (
            <g
              key={lm.id}
              onClick={() => onSelectLandmark(lm)}
              className="cursor-pointer"
            >
              <title>{`${lm.name} (${lm.city})`}</title>
              {isTarget && (
                <circle
                  cx={sx}
                  cy={sy}
                  r={6.5}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={1.4}
                />
              )}
              <circle
                cx={sx}
                cy={sy}
                r={isTarget ? 3.8 : active ? 3.4 : 2.3}
                fill={isTarget ? '#facc15' : active ? '#38bdf8' : '#f8fafc'}
                stroke="#0f172a"
                strokeWidth={0.8}
              />
              <circle cx={sx} cy={sy} r={7} fill="transparent" />
            </g>
          );
        })}

        {/* Active Police Pursuit Patrol Blips */}
        {policeBlips.map((b, i) => {
          const [bx, by] = toSvg(b.x, b.z);
          return (
            <circle
              key={i}
              cx={bx}
              cy={by}
              r={2.8}
              fill={i % 2 === 0 ? '#ef4444' : '#3b82f6'}
              stroke="#ffffff"
              strokeWidth={0.7}
            />
          );
        })}

        {/* Player heading marker */}
        <g transform={`translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${headingDeg})`}>
          <polygon
            points="0,-5.5 3.6,4 0,2.2 -3.6,4"
            fill="#fb923c"
            stroke="#ffffff"
            strokeWidth={0.9}
          />
        </g>
      </svg>
    </div>
  );
}
