import * as THREE from 'three';
import {
  ExplorationMode,
  GUJARAT_CITIES,
  GUJARAT_LANDMARKS,
  GUJARAT_MISSIONS,
  GujaratMission,
  HIGHWAY_CORRIDORS_LATLNG,
  getTerrainHeight,
  latLngToWorld,
} from './gujaratGeography';

export interface ParkedVehicle {
  id: string;
  mode: Exclude<ExplorationMode, 'character'>;
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  mesh: THREE.Group;
}

export interface InteractiveDoor {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  isOpen: boolean;
  angle: number;
  pivot: THREE.Group;
}

export interface MissionNpc {
  mission: GujaratMission;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
}

interface TrafficAgent {
  curve: THREE.CatmullRomCurve3;
  t: number;
  dir: 1 | -1;
  baseSpeed: number;
  currentSpeed: number;
  kind: 'auto' | 'car' | 'bike' | 'bus';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface NpcWalker {
  cx: number;
  cz: number;
  radius: number;
  angle: number;
  speed: number;
  color: number;
}

interface TrafficSignal {
  x: number;
  z: number;
  redMat: THREE.MeshBasicMaterial;
  amberMat: THREE.MeshBasicMaterial;
  greenMat: THREE.MeshBasicMaterial;
  phaseOffset: number;
}

interface PolicePatrol {
  mesh: THREE.Group;
  redBar: THREE.MeshBasicMaterial;
  blueBar: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  yaw: number;
  active: boolean;
}

export interface LivingWorldHandles {
  group: THREE.Group;
  parkedVehicles: ParkedVehicle[];
  doors: InteractiveDoor[];
  missionNpcs: MissionNpc[];
  missionBeacon: THREE.Mesh;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerSpeed: number,
    playerMode: ExplorationMode,
    wantedLevel: number,
    onCollisionHit: () => void
  ) => { policeBlips: Array<{ x: number; z: number }>; nearestPoliceDist: number };
}

function makeBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildCompactVehicleMesh(kind: 'auto' | 'car' | 'bike' | 'bus' | 'motor' | 'police'): THREE.Group {
  const g = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.55, clearcoat: 1.0 });
  const headGlow = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 1.4 });
  const tailGlow = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.3 });

  if (kind === 'auto') {
    const yellow = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.25, clearcoat: 0.8 });
    const green = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.4 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    makeBox(g, 1.35, 0.55, 1.8, green, 0, 0.55, 0.15);
    makeBox(g, 1.0, 0.65, 0.6, yellow, 0, 0.7, -0.8);
    makeBox(g, 1.38, 0.18, 1.9, roof, 0, 1.65, 0.1);
    makeBox(g, 0.24, 0.2, 0.08, headGlow, 0, 0.72, -1.12);
    makeBox(g, 0.2, 0.14, 0.06, tailGlow, -0.45, 0.65, 1.06);
    makeBox(g, 0.2, 0.14, 0.06, tailGlow, 0.45, 0.65, 1.06);
    makeBox(g, 0.25, 0.45, 0.45, wheelMat, 0, 0.25, -0.9);
    makeBox(g, 0.25, 0.5, 0.5, wheelMat, -0.65, 0.28, 0.7);
    makeBox(g, 0.25, 0.5, 0.5, wheelMat, 0.65, 0.28, 0.7);
  } else if (kind === 'bike') {
    const red = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.2, metalness: 0.5, clearcoat: 0.9 });
    makeBox(g, 0.35, 0.5, 1.4, red, 0, 0.72, 0);
    makeBox(g, 0.18, 0.16, 0.08, headGlow, 0, 0.85, -0.72);
    makeBox(g, 0.16, 0.12, 0.08, tailGlow, 0, 0.85, 0.72);
    makeBox(g, 0.22, 0.65, 0.65, wheelMat, 0, 0.35, -0.65);
    makeBox(g, 0.22, 0.65, 0.65, wheelMat, 0, 0.35, 0.65);
  } else if (kind === 'bus') {
    const redBus = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.3, clearcoat: 0.7 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.48 });
    makeBox(g, 2.3, 1.3, 7.2, redBus, 0, 1.0, 0);
    makeBox(g, 2.24, 0.9, 6.9, cream, 0, 2.05, 0);
    makeBox(g, 2.28, 0.6, 6.4, glassMat, 0, 2.05, 0);
    makeBox(g, 0.35, 0.2, 0.08, headGlow, -0.75, 0.72, -3.62);
    makeBox(g, 0.35, 0.2, 0.08, headGlow, 0.75, 0.72, -3.62);
    makeBox(g, 0.32, 0.22, 0.08, tailGlow, -0.78, 0.76, 3.62);
    makeBox(g, 0.32, 0.22, 0.08, tailGlow, 0.78, 0.76, 3.62);
    for (const zPos of [-2.3, 2.3]) {
      makeBox(g, 0.32, 0.75, 0.75, wheelMat, -1.08, 0.38, zPos);
      makeBox(g, 0.32, 0.75, 0.75, wheelMat, 1.08, 0.38, zPos);
    }
  } else if (kind === 'motor') {
    const amber = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.45, clearcoat: 0.9 });
    makeBox(g, 1.9, 0.7, 3.7, amber, 0, 0.75, 0);
    makeBox(g, 1.7, 0.6, 2.1, amber, 0, 1.4, 0.25);
    makeBox(g, 1.74, 0.45, 1.9, glassMat, 0, 1.38, 0.22);
    makeBox(g, 0.34, 0.18, 0.08, headGlow, -0.62, 0.82, -1.86);
    makeBox(g, 0.34, 0.18, 0.08, headGlow, 0.62, 0.82, -1.86);
    makeBox(g, 0.32, 0.18, 0.08, tailGlow, -0.64, 0.84, 1.86);
    makeBox(g, 0.32, 0.18, 0.08, tailGlow, 0.64, 0.84, 1.86);
    for (const zPos of [-1.2, 1.2]) {
      makeBox(g, 0.3, 0.72, 0.72, wheelMat, -0.92, 0.36, zPos);
      makeBox(g, 0.3, 0.72, 0.72, wheelMat, 0.92, 0.36, zPos);
    }
  } else {
    const paint =
      kind === 'police'
        ? new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.9 })
        : new THREE.MeshPhysicalMaterial({
            color: [0xe2e8f0, 0x38bdf8, 0x94a3b8, 0xfb923c][Math.floor(Math.random() * 4)],
            roughness: 0.2,
            metalness: 0.45,
            clearcoat: 0.92,
          });
    makeBox(g, 1.75, 0.56, 3.5, paint, 0, 0.64, 0);
    makeBox(g, 1.52, 0.52, 1.95, paint, 0, 1.15, 0.2);
    makeBox(g, 1.56, 0.4, 1.75, glassMat, 0, 1.14, 0.18);
    makeBox(g, 0.3, 0.14, 0.08, headGlow, -0.56, 0.68, -1.76);
    makeBox(g, 0.3, 0.14, 0.08, headGlow, 0.56, 0.68, -1.76);
    makeBox(g, 0.3, 0.14, 0.08, tailGlow, -0.58, 0.7, 1.76);
    makeBox(g, 0.3, 0.14, 0.08, tailGlow, 0.58, 0.7, 1.76);
    if (kind === 'police') {
      const blueStripe = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 });
      makeBox(g, 1.8, 0.2, 3.52, blueStripe, 0, 0.65, 0);
    }
    for (const zPos of [-1.1, 1.1]) {
      makeBox(g, 0.25, 0.62, 0.62, wheelMat, -0.84, 0.32, zPos);
      makeBox(g, 0.25, 0.62, 0.62, wheelMat, 0.84, 0.32, zPos);
    }
  }
  return g;
}

function buildEnterableChaiShop(
  x: number,
  y: number,
  z: number
): { group: THREE.Group; door: InteractiveDoor } {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
  const signMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
  });

  // Floor slab
  makeBox(g, 8.6, 0.3, 7.6, trimMat, 0, 0.15, 0);
  // Back wall, Left wall, Right wall, Roof
  makeBox(g, 8.6, 3.8, 0.35, wallMat, 0, 2.05, -3.6);
  makeBox(g, 0.35, 3.8, 7.6, wallMat, -4.1, 2.05, 0);
  makeBox(g, 0.35, 3.8, 7.6, wallMat, 4.1, 2.05, 0);
  makeBox(g, 9.0, 0.4, 8.2, trimMat, 0, 4.15, 0);
  // Front wall split leaving wide 2.6m doorway in center
  makeBox(g, 3.0, 3.8, 0.35, wallMat, -2.8, 2.05, 3.6);
  makeBox(g, 3.0, 3.8, 0.35, wallMat, 2.8, 2.05, 3.6);
  makeBox(g, 2.6, 0.9, 0.35, wallMat, 0, 3.5, 3.6);
  // Shop awning + illuminated board
  makeBox(g, 6.8, 0.7, 0.2, signMat, 0, 4.7, 3.8);

  // Interior Chai Counter + Kettle + Crates
  makeBox(g, 4.2, 1.05, 0.9, counterMat, 0, 0.8, -1.6);
  makeBox(g, 0.55, 0.65, 0.55, signMat, -1.0, 1.65, -1.6);
  makeBox(g, 1.2, 0.7, 0.8, counterMat, 2.6, 0.65, -2.2);

  // Warm interior point light (subtle, no shadow casting to preserve frame rate)
  const lamp = new THREE.PointLight(0xffcf87, 14, 15, 1.6);
  lamp.position.set(0, 3.4, -0.5);
  g.add(lamp);

  // Swinging hinged door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.3, 0.3, 3.6);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 });
  makeBox(doorPivot, 2.4, 2.8, 0.14, doorMat, 1.2, 1.4, 0);
  g.add(doorPivot);

  const door: InteractiveDoor = {
    id: 'sabarmati_chai_shop',
    label: 'Ahmedabad Chai & Courier Shop',
    x: x,
    y: y,
    z: z + 3.6,
    isOpen: false,
    angle: 0,
    pivot: doorPivot,
  };

  return { group: g, door };
}

function buildNpcAvatar(shirtColor: number): THREE.Group {
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.7 });
  makeBox(g, 0.45, 0.72, 0.25, pants, 0, 0.36, 0);
  makeBox(g, 0.54, 0.74, 0.3, shirt, 0, 1.08, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skin);
  head.position.set(0, 1.66, 0);
  head.castShadow = true;
  g.add(head);
  return g;
}

export function buildLivingGujaratWorld(): LivingWorldHandles {
  const group = new THREE.Group();
  group.name = 'gujarat-living-world';

  // 1. Enterable Ahmedabad Chai & Courier Shop near Sabarmati Riverfront start
  const startLm = GUJARAT_LANDMARKS[0];
  const [ahmX, ahmZ] = latLngToWorld(startLm.lat, startLm.lng);
  const shopX = ahmX + 10;
  const shopZ = ahmZ + 12;
  const shopY = getTerrainHeight(shopX, shopZ);
  const shop = buildEnterableChaiShop(shopX, shopY, shopZ);
  group.add(shop.group);
  const doors: InteractiveDoor[] = [shop.door];

  // 2. Mission Giver NPCs stationed at start landmarks
  const missionNpcs: MissionNpc[] = [];
  const npcColors = [0xf59e0b, 0x0ea5e9, 0x10b981];
  GUJARAT_MISSIONS.forEach((mission, idx) => {
    const lm = GUJARAT_LANDMARKS.find((l) => l.id === mission.startLandmarkId);
    if (!lm) return;
    const [lx, lz] = latLngToWorld(lm.lat, lm.lng);
    const nx = idx === 0 ? shopX : lx + 8;
    const nz = idx === 0 ? shopZ - 0.8 : lz + 8;
    const ny = getTerrainHeight(nx, nz);
    const mesh = buildNpcAvatar(npcColors[idx % npcColors.length]);
    mesh.position.set(nx, ny, nz);
    group.add(mesh);
    missionNpcs.push({ mission, x: nx, y: ny, z: nz, mesh });
  });

  // 3. Active Mission Target Beacon Ring (hidden until mission active)
  const beaconGeo = new THREE.CylinderGeometry(3.2, 3.2, 22, 18, 1, true);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const missionBeacon = new THREE.Mesh(beaconGeo, beaconMat);
  missionBeacon.visible = false;
  group.add(missionBeacon);

  // 4. Parked Drivable Vehicles across Gujarat Landmarks (so Foot explorers can press F to hop in!)
  const parkedVehicles: ParkedVehicle[] = [];
  const spawnSpecs: Array<{
    lmId: string;
    mode: Exclude<ExplorationMode, 'character'>;
    label: string;
    dx: number;
    dz: number;
    yaw: number;
  }> = [
    { lmId: 'sabarmati', mode: 'auto', label: 'CNG Auto-Rickshaw', dx: -8, dz: 14, yaw: 0.4 },
    { lmId: 'sabarmati', mode: 'car', label: 'Gujarat City Car', dx: -14, dz: 18, yaw: -0.2 },
    { lmId: 'white_rann', mode: 'motor', label: 'Kutch 4x4 SUV', dx: 8, dz: 12, yaw: 0.7 },
    { lmId: 'surat', mode: 'car', label: 'Surat Sedan', dx: -9, dz: 10, yaw: 1.1 },
    { lmId: 'statue_of_unity', mode: 'bike', label: 'Scrambler Motorbike', dx: -9, dz: 12, yaw: 0.2 },
    { lmId: 'dwarka', mode: 'auto', label: 'Dwarka Auto-Rickshaw', dx: 10, dz: 6, yaw: -0.8 },
    { lmId: 'somnath', mode: 'bike', label: 'Coastal Motorbike', dx: 6, dz: -9, yaw: 1.5 },
    { lmId: 'gir', mode: 'motor', label: 'Gir Safari 4x4', dx: -11, dz: 9, yaw: 0.3 },
  ];

  spawnSpecs.forEach((spec, idx) => {
    const lm = GUJARAT_LANDMARKS.find((l) => l.id === spec.lmId);
    if (!lm) return;
    const [lx, lz] = latLngToWorld(lm.lat, lm.lng);
    const px = lx + spec.dx;
    const pz = lz + spec.dz;
    const py = getTerrainHeight(px, pz);
    const mesh = buildCompactVehicleMesh(spec.mode);
    mesh.position.set(px, py, pz);
    mesh.rotation.y = spec.yaw;
    group.add(mesh);
    parkedVehicles.push({
      id: `parked_${idx}`,
      mode: spec.mode,
      label: spec.label,
      x: px,
      y: py,
      z: pz,
      yaw: spec.yaw,
      mesh,
    });
  });

  // 5. Left-Hand Gujarat Highway Traffic AI
  const highwayCurves = HIGHWAY_CORRIDORS_LATLNG.map((corridor) => {
    const pts = corridor.map(([lat, lng]) => {
      const [wx, wz] = latLngToWorld(lat, lng);
      return new THREE.Vector3(wx, getTerrainHeight(wx, wz) + 0.25, wz);
    });
    return new THREE.CatmullRomCurve3(pts);
  });

  const trafficAgents: TrafficAgent[] = [];
  const trafficKinds: Array<'auto' | 'car' | 'bike' | 'bus'> = ['auto', 'car', 'bike', 'car', 'bus'];

  for (let i = 0; i < 34; i++) {
    const curve = highwayCurves[i % highwayCurves.length];
    const kind = trafficKinds[i % trafficKinds.length];
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const baseSpeed = kind === 'bus' ? 14 : kind === 'auto' ? 16 : kind === 'bike' ? 23 : 21;
    const mesh = buildCompactVehicleMesh(kind);
    group.add(mesh);
    trafficAgents.push({
      curve,
      t: ((i * 0.137) % 1 + 1) % 1,
      dir,
      baseSpeed,
      currentSpeed: baseSpeed,
      kind,
      mesh,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
    });
  }

  // 6. Intersection Traffic Signal Poles at Top 4 Cities
  const signals: TrafficSignal[] = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

  GUJARAT_CITIES.slice(0, 4).forEach((city, idx) => {
    const [cx, cz] = latLngToWorld(city.lat, city.lng);
    const sx = cx + 2.4;
    const sz = cz + 2.4;
    const sy = getTerrainHeight(sx, sz);

    const poleGroup = new THREE.Group();
    poleGroup.position.set(sx, sy, sz);
    makeBox(poleGroup, 0.22, 4.2, 0.22, poleMat, 0, 2.1, 0);
    makeBox(poleGroup, 0.52, 1.4, 0.45, housingMat, 0, 4.1, 0);

    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0x3f3f46 });
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    makeBox(poleGroup, 0.26, 0.26, 0.5, redMat, 0, 4.5, 0);
    makeBox(poleGroup, 0.26, 0.26, 0.5, amberMat, 0, 4.1, 0);
    makeBox(poleGroup, 0.26, 0.26, 0.5, greenMat, 0, 3.7, 0);

    group.add(poleGroup);
    signals.push({ x: sx, z: sz, redMat, amberMat, greenMat, phaseOffset: idx * 3.5 });
  });

  // 7. Instanced Pedestrian NPCs walking in city centers
  const walkers: NpcWalker[] = [];
  const walkerPalette = [0xf59e0b, 0x0284c7, 0xe11d48, 0x10b981, 0xf8fafc, 0x7c3aed];
  for (const city of GUJARAT_CITIES) {
    const [cx, cz] = latLngToWorld(city.lat, city.lng);
    for (let i = 0; i < 8; i++) {
      walkers.push({
        cx,
        cz,
        radius: 5 + (i % 4) * 3.2,
        angle: (i / 8) * Math.PI * 2,
        speed: 0.14 + (i % 3) * 0.05,
        color: walkerPalette[(i + city.name.length) % walkerPalette.length],
      });
    }
  }

  const bodyGeo = new THREE.CylinderGeometry(0.24, 0.26, 1.35, 8);
  bodyGeo.translate(0, 0.68, 0);
  const headGeo = new THREE.SphereGeometry(0.18, 8, 6);
  headGeo.translate(0, 1.54, 0);

  const npcBodies = new THREE.InstancedMesh(
    bodyGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
    walkers.length
  );
  const npcHeads = new THREE.InstancedMesh(
    headGeo,
    new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.7 }),
    walkers.length
  );
  npcBodies.castShadow = true;

  const dummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  walkers.forEach((w, idx) => {
    wCol.setHex(w.color);
    npcBodies.setColorAt(idx, wCol);
  });
  if (npcBodies.instanceColor) npcBodies.instanceColor.needsUpdate = true;
  group.add(npcBodies, npcHeads);

  // 8. 2 Gujarat Police Patrol SUVs (spawned near player when WantedLevel >= 1)
  const patrols: PolicePatrol[] = [];
  for (let i = 0; i < 2; i++) {
    const mesh = buildCompactVehicleMesh('police');
    const redBar = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const blueBar = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    makeBox(mesh, 0.45, 0.16, 0.25, redBar, -0.25, 1.5, 0.1);
    makeBox(mesh, 0.45, 0.16, 0.25, blueBar, 0.25, 1.5, 0.1);
    mesh.visible = false;
    group.add(mesh);
    patrols.push({ mesh, redBar, blueBar, x: 0, y: 0, z: 0, yaw: 0, active: false });
  }

  // Pre-allocated scratch vectors for zero per-frame allocations
  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  let hitCooldown = 0;

  return {
    group,
    parkedVehicles,
    doors,
    missionNpcs,
    missionBeacon,
    update(
      dt,
      elapsed,
      playerX,
      playerY,
      playerZ,
      playerSpeed,
      playerMode,
      wantedLevel,
      onCollisionHit
    ) {
      if (hitCooldown > 0) hitCooldown -= dt;

      // Animate swinging interactive doors smoothly
      for (const d of doors) {
        const targetAngle = d.isOpen ? Math.PI * 0.55 : 0;
        d.angle = THREE.MathUtils.damp(d.angle, targetAngle, 9, dt);
        d.pivot.rotation.y = d.angle;
      }

      // Cycle intersection traffic signals
      for (const sig of signals) {
        const cycle = (elapsed + sig.phaseOffset) % 18;
        const isRed = cycle < 8;
        const isAmber = cycle >= 8 && cycle < 10.5;
        const isGreen = cycle >= 10.5;
        sig.redMat.color.setHex(isRed ? 0xef4444 : 0x3f3f46);
        sig.amberMat.color.setHex(isAmber ? 0xf59e0b : 0x3f3f46);
        sig.greenMat.color.setHex(isGreen ? 0x22c55e : 0x3f3f46);
      }

      // Update left-hand traffic AI along Gujarat highway splines
      for (const ag of trafficAgents) {
        ag.curve.getPointAt(ag.t, _pt);
        ag.curve.getTangentAt(ag.t, _tan);

        // Travel direction tangent
        const tx = _tan.x * ag.dir;
        const tz = _tan.z * ag.dir;
        const tLen = Math.hypot(tx, tz) || 1;
        const fx = tx / tLen;
        const fz = tz / tLen;

        // Indian LEFT-HAND LANE OFFSET relative to forward travel vector:
        // In XZ plane (+X East, +Z South), left-hand normal of (fx, fz) is (fz, -fx)
        const leftOffset = 0.72;
        const wx = _pt.x + fz * leftOffset;
        const wz = _pt.z - fx * leftOffset;
        const wy = Math.max(0.65, getTerrainHeight(wx, wz)) + 0.24;

        ag.x = wx;
        ag.y = wy;
        ag.z = wz;
        ag.yaw = Math.atan2(-fx, -fz);

        // Slow down if player is blocking lane directly nearby
        const distPlayer = Math.hypot(wx - playerX, wz - playerZ);
        let desiredSpeed = ag.baseSpeed;
        if (distPlayer < 9) {
          desiredSpeed = 0;
          if (
            distPlayer < 2.4 &&
            Math.abs(playerSpeed) > 10 &&
            playerMode !== 'character' &&
            hitCooldown <= 0
          ) {
            hitCooldown = 2.0;
            onCollisionHit();
          }
        }
        ag.currentSpeed = THREE.MathUtils.damp(ag.currentSpeed, desiredSpeed, 4.5, dt);

        const curveLen = ag.curve.getLength() || 100;
        ag.t = (ag.t + (ag.dir * ag.currentSpeed * dt) / curveLen) % 1;
        if (ag.t < 0) ag.t += 1;

        ag.mesh.position.set(wx, wy, wz);
        ag.mesh.rotation.y = ag.yaw;
      }

      // Update Pedestrian NPCs (only compute matrices cleanly)
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        w.angle += w.speed * dt;
        const wx = w.cx + Math.cos(w.angle) * w.radius;
        const wz = w.cz + Math.sin(w.angle) * w.radius;
        const wy = getTerrainHeight(wx, wz);
        const bob = Math.abs(Math.sin(elapsed * 5 + i)) * 0.06;

        dummy.position.set(wx, wy + bob, wz);
        dummy.rotation.set(0, -w.angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        npcBodies.setMatrixAt(i, dummy.matrix);
        npcHeads.setMatrixAt(i, dummy.matrix);
      }
      npcBodies.instanceMatrix.needsUpdate = true;
      npcHeads.instanceMatrix.needsUpdate = true;
      npcBodies.computeBoundingSphere();
      npcHeads.computeBoundingSphere();

      // Update Police Patrol Pursuit when WantedLevel >= 1
      const policeBlips: Array<{ x: number; z: number }> = [];
      let nearestPoliceDist = Infinity;
      const flash = Math.floor(elapsed * 8) % 2 === 0;

      patrols.forEach((p, idx) => {
        if (wantedLevel <= 0) {
          p.active = false;
          p.mesh.visible = false;
          return;
        }

        if (!p.active) {
          const spawnAngle = idx === 0 ? 0.6 : -2.2;
          p.x = playerX + Math.cos(spawnAngle) * 42;
          p.z = playerZ + Math.sin(spawnAngle) * 42;
          p.y = getTerrainHeight(p.x, p.z);
          p.active = true;
          p.mesh.visible = true;
        }

        const dx = playerX - p.x;
        const dz = playerZ - p.z;
        const dist = Math.hypot(dx, dz) || 1;
        nearestPoliceDist = Math.min(nearestPoliceDist, dist);

        // Chase player faster when far, hold flanking distance when close
        const chaseSpeed = dist > 8 ? 30 : 0;
        const nx = dx / dist;
        const nz = dz / dist;
        p.x += nx * chaseSpeed * dt;
        p.z += nz * chaseSpeed * dt;
        p.y = THREE.MathUtils.damp(p.y, Math.max(0.4, getTerrainHeight(p.x, p.z)), 12, dt);
        p.yaw = Math.atan2(-nx, -nz);

        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y = p.yaw;
        p.redBar.color.setHex(flash ? 0xff2222 : 0x3b0d0d);
        p.blueBar.color.setHex(!flash ? 0x3b82f6 : 0x0f172a);
        policeBlips.push({ x: p.x, z: p.z });
      });

      // Gentle pulse on mission beacon
      if (missionBeacon.visible) {
        const pulse = 1 + Math.sin(elapsed * 4) * 0.08;
        missionBeacon.scale.set(pulse, 1, pulse);
      }

      return { policeBlips, nearestPoliceDist };
    },
  };
}
