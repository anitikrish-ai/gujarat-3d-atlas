import * as THREE from 'three';
import {
  GUJARAT_LANDMARKS,
  GujaratLandmark,
  latLngToWorld,
  getTerrainHeight,
} from './gujaratGeography';
import { ProceduralTextureSet } from './proceduralTextures';

export interface AnimatedTurbineRotor {
  rotor: THREE.Object3D;
  speed: number;
}

export interface LandmarkWorldHandles {
  group: THREE.Group;
  rotors: AnimatedTurbineRotor[];
  beacons: THREE.Mesh[];
  glowMats: THREE.MeshStandardMaterial[];
  sandstoneMats: THREE.MeshStandardMaterial[];
}

function addPart(
  parent: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildStatueOfUnity(glowMats: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.74 });
  const bronze = new THREE.MeshPhysicalMaterial({
    color: 0x996034,
    roughness: 0.3,
    metalness: 0.8,
    clearcoat: 0.45,
  });
  const darkBronze = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.42,
    metalness: 0.7,
  });
  const floodlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
  });
  glowMats.push(floodlightMat);

  // Stepped lotus island plinth & viewing gallery
  addPart(g, new THREE.CylinderGeometry(8.2, 9.6, 1.4, 16), concrete, 0, 0.7, 0);
  addPart(g, new THREE.CylinderGeometry(6.8, 7.6, 1.4, 16), concrete, 0, 2.0, 0);
  addPart(g, new THREE.BoxGeometry(5.6, 3.8, 5.6), concrete, 0, 4.4, 0);
  addPart(g, new THREE.BoxGeometry(6.1, 0.35, 6.1), floodlightMat, 0, 6.2, 0);

  // Legs & Dhoti lower torso
  addPart(g, new THREE.CylinderGeometry(1.45, 1.8, 8.8, 12), bronze, 0, 10.6, 0);
  // Upper torso & folded shawl
  addPart(g, new THREE.CylinderGeometry(1.95, 1.45, 6.4, 12), bronze, 0, 17.8, 0);
  addPart(g, new THREE.BoxGeometry(4.5, 5.4, 2.4), darkBronze, 0, 17.5, 0.22);
  // Shoulders & Arms
  addPart(g, new THREE.CylinderGeometry(0.55, 0.5, 5.8, 8), bronze, -2.45, 17.2, 0, 0, 0, 0.08);
  addPart(g, new THREE.CylinderGeometry(0.55, 0.5, 5.8, 8), bronze, 2.45, 17.2, 0, 0, 0, -0.08);
  // Head
  addPart(g, new THREE.SphereGeometry(1.38, 16, 14), bronze, 0, 22.4, 0);

  // Sardar Sarovar concrete dam wall + glowing spillway crest
  addPart(g, new THREE.BoxGeometry(24, 5.0, 3.2), concrete, 16, 2.5, -8, 0, 0.35, 0);
  for (let i = -3; i <= 3; i++) {
    addPart(g, new THREE.BoxGeometry(0.85, 5.4, 3.6), darkBronze, 16 + i * 3.1, 2.7, -8 + i * 1.1, 0, 0.35, 0);
  }
  return g;
}

function buildSabarmatiRiverfront(glowMats: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.82 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.55 });
  const warmGlow = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.1,
  });
  glowMats.push(warmGlow);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.3,
    clearcoat: 1.0,
  });

  // Atal Bridge deck + twin steel truss arches + illuminated ribbon rail
  addPart(g, new THREE.BoxGeometry(20, 0.65, 3.4), deckMat, 0, 2.2, 0);
  addPart(g, new THREE.BoxGeometry(19.6, 0.16, 3.55), warmGlow, 0, 2.0, 0);
  addPart(g, new THREE.TorusGeometry(6.4, 0.28, 10, 28, Math.PI), steel, -2.5, 2.2, 1.55);
  addPart(g, new THREE.TorusGeometry(6.4, 0.28, 10, 28, Math.PI), accent, 2.5, 2.2, -1.55);

  // Twin riverfront glass towers with crown beacons
  addPart(g, new THREE.BoxGeometry(3.5, 11.0, 3.5), glass, -12, 5.5, -4);
  addPart(g, new THREE.BoxGeometry(3.7, 0.35, 3.7), warmGlow, -12, 10.9, -4);
  addPart(g, new THREE.BoxGeometry(3.1, 8.6, 3.1), steel, 12, 4.3, 4);
  addPart(g, new THREE.BoxGeometry(3.3, 0.35, 3.3), warmGlow, 12, 8.5, 4);

  // Riverfront promenade slabs
  addPart(g, new THREE.BoxGeometry(30, 0.6, 2.6), deckMat, 0, 0.3, -9);
  addPart(g, new THREE.BoxGeometry(30, 0.6, 2.6), deckMat, 0, 0.3, 9);
  return g;
}

function buildWhiteRannTentCity(glowMats: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const thatch = new THREE.MeshStandardMaterial({ color: 0xc28e50, roughness: 0.9 });
  const terracotta = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
  });
  glowMats.push(lanternMat);

  const offsets: Array<[number, number, number]> = [
    [0, 0, 1.35],
    [-6.5, 3.5, 1.0],
    [6.5, 3.2, 1.0],
    [-5.5, -5.2, 0.95],
    [5.8, -5.0, 1.05],
  ];
  for (const [ox, oz, s] of offsets) {
    addPart(g, new THREE.CylinderGeometry(1.9 * s, 2.0 * s, 2.1 * s, 14), whiteWall, ox, 1.05 * s, oz);
    addPart(g, new THREE.ConeGeometry(2.35 * s, 1.85 * s, 14), thatch, ox, 2.95 * s, oz);
    addPart(g, new THREE.CylinderGeometry(2.05 * s, 2.05 * s, 0.24 * s, 14), terracotta, ox, 0.4 * s, oz);
    addPart(g, new THREE.CylinderGeometry(1.96 * s, 1.96 * s, 0.14 * s, 14), lanternMat, ox, 1.95 * s, oz);
  }
  addPart(g, new THREE.BoxGeometry(0.6, 4.5, 0.6), terracotta, -3.2, 2.25, 8.5);
  addPart(g, new THREE.BoxGeometry(0.6, 4.5, 0.6), terracotta, 3.2, 2.25, 8.5);
  addPart(g, new THREE.BoxGeometry(7.6, 0.9, 0.8), whiteWall, 0, 4.6, 8.5);
  addPart(g, new THREE.BoxGeometry(7.0, 0.2, 0.9), lanternMat, 0, 4.1, 8.5);
  return g;
}

function buildTempleComplex(
  stoneColor: number,
  flagColor: number,
  withKund: boolean,
  textures: ProceduralTextureSet,
  glowMats: THREE.MeshStandardMaterial[],
  sandstoneMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    color: stoneColor,
    map: textures.sandstoneAlbedo,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.28,
    roughness: 0.75,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    map: textures.sandstoneAlbedo,
    roughness: 0.62,
  });
  sandstoneMats.push(stone, trim);
  const goldFinial = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.18,
    metalness: 0.92,
    clearcoat: 0.8,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: flagColor,
    emissive: flagColor,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
  });
  glowMats.push(lampGlow);

  // Double stepped Jagati plinth
  addPart(g, new THREE.BoxGeometry(12.2, 0.9, 10.2), trim, 0, 0.45, 0);
  addPart(g, new THREE.BoxGeometry(11.0, 1.2, 9.0), stone, 0, 1.3, 0);

  // Sabhamandapa pillared hall + Torana entrance pillars
  addPart(g, new THREE.BoxGeometry(4.6, 3.0, 4.4), trim, -2.4, 3.3, 0);
  addPart(g, new THREE.ConeGeometry(2.9, 2.3, 8), stone, -2.4, 5.9, 0, 0, Math.PI / 8, 0);
  addPart(g, new THREE.CylinderGeometry(0.22, 0.26, 3.6, 8), stone, -5.8, 3.2, -1.6);
  addPart(g, new THREE.CylinderGeometry(0.22, 0.26, 3.6, 8), stone, -5.8, 3.2, 1.6);
  addPart(g, new THREE.BoxGeometry(0.55, 0.45, 3.8), trim, -5.8, 5.1, 0);

  // Tall stepped Nagara Shikhara spire + golden Kalasha finial
  addPart(g, new THREE.BoxGeometry(4.2, 3.8, 4.2), stone, 2.4, 3.7, 0);
  addPart(g, new THREE.ConeGeometry(2.7, 6.4, 4), stone, 2.4, 8.6, 0, 0, Math.PI / 4, 0);
  addPart(g, new THREE.SphereGeometry(0.45, 10, 8), goldFinial, 2.4, 11.7, 0);
  addPart(g, new THREE.CylinderGeometry(0.08, 0.1, 2.8, 6), goldFinial, 2.4, 12.9, 0);
  addPart(g, new THREE.BoxGeometry(1.5, 0.58, 0.08), flagMat, 3.15, 13.8, 0);

  // Warm ceremonial brass lamps flanking sanctum
  addPart(g, new THREE.SphereGeometry(0.22, 8, 6), lampGlow, -5.8, 5.5, -1.6);
  addPart(g, new THREE.SphereGeometry(0.22, 8, 6), lampGlow, -5.8, 5.5, 1.6);

  if (withKund) {
    const water = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.12,
      clearcoat: 0.95,
    });
    addPart(g, new THREE.BoxGeometry(9.4, 0.6, 9.4), trim, -11.0, 0.3, 0);
    addPart(g, new THREE.BoxGeometry(8.2, 0.9, 8.2), stone, -11.0, 0.5, 0);
    addPart(g, new THREE.BoxGeometry(6.6, 1.0, 6.6), water, -11.0, 0.55, 0);
  }
  return g;
}

function buildRaniKiVav(
  textures: ProceduralTextureSet,
  sandstoneMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xc89d6c,
    map: textures.sandstoneAlbedo,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.28,
    roughness: 0.78,
  });
  sandstoneMats.push(sandstone);
  const darkShade = new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.88 });
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.12,
    clearcoat: 0.9,
  });

  addPart(g, new THREE.BoxGeometry(14.5, 1.0, 8.4), sandstone, 0, 0.5, 0);
  addPart(g, new THREE.BoxGeometry(11.8, 1.3, 6.4), darkShade, 0, 1.1, 0);
  addPart(g, new THREE.BoxGeometry(8.8, 1.5, 4.8), sandstone, -1.2, 1.6, 0);
  for (let i = -1; i <= 1; i++) {
    addPart(g, new THREE.BoxGeometry(1.2, 3.4, 5.4), sandstone, i * 3.8, 2.2, 0);
  }
  addPart(g, new THREE.BoxGeometry(3.4, 1.75, 3.5), water, 3.8, 1.12, 0);
  return g;
}

function buildHillCitadel(): THREE.Group {
  const g = new THREE.Group();
  const basalt = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52 });
  const banner = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 });

  addPart(g, new THREE.BoxGeometry(10.5, 2.6, 8.5), basalt, 0, 1.3, 0);
  addPart(g, new THREE.CylinderGeometry(1.4, 1.65, 4.8, 8), basalt, -4.6, 2.4, -3.6);
  addPart(g, new THREE.CylinderGeometry(1.4, 1.65, 4.8, 8), basalt, 4.6, 2.4, 3.6);
  addPart(g, new THREE.SphereGeometry(2.2, 14, 12), domeMat, 0, 3.5, 0);
  addPart(g, new THREE.ConeGeometry(0.9, 2.4, 8), banner, 0, 5.8, 0);
  return g;
}

function buildSuratDiamondHub(glowMats: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.06,
    metalness: 0.4,
    clearcoat: 1.0,
    reflectivity: 0.95,
  });
  const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
  const atriumGlow = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.2,
  });
  glowMats.push(atriumGlow);

  for (let i = -1; i <= 1; i++) {
    const h = i === 0 ? 12 : 8.6;
    addPart(g, new THREE.CylinderGeometry(1.9, 2.5, h, 6), glass, i * 4.6, h * 0.5, 0);
    addPart(g, new THREE.CylinderGeometry(2.05, 2.05, 0.28, 6), atriumGlow, i * 4.6, h - 0.5, 0);
    addPart(g, new THREE.ConeGeometry(1.9, 2.5, 6), steel, i * 4.6, h + 1.25, 0);
  }
  addPart(g, new THREE.BoxGeometry(17, 0.6, 3.3), steel, 0, 1.8, 8);
  addPart(g, new THREE.CylinderGeometry(0.35, 0.5, 9.0, 8), steel, 0, 4.5, 8);
  return g;
}

function buildWindPark(rotorsOut: AnimatedTurbineRotor[]): THREE.Group {
  const g = new THREE.Group();
  const whiteSteel = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.5 });
  const solarBlue = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.12,
    metalness: 0.65,
    clearcoat: 0.95,
  });

  const positions: Array<[number, number, number]> = [
    [-6, -4, 1.1],
    [0, 0, 1.25],
    [6, 4, 1.05],
  ];

  positions.forEach(([tx, tz, speed], idx) => {
    addPart(g, new THREE.CylinderGeometry(0.28, 0.5, 9.8, 10), whiteSteel, tx, 4.9, tz);
    addPart(g, new THREE.BoxGeometry(0.85, 0.85, 1.7), whiteSteel, tx, 9.9, tz);

    const rotorPivot = new THREE.Group();
    rotorPivot.position.set(tx, 9.9, tz + 0.95);
    for (let b = 0; b < 3; b++) {
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.z = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.3, 0.1), whiteSteel);
      blade.position.y = 2.15;
      blade.castShadow = true;
      bladeGroup.add(blade);
      rotorPivot.add(bladeGroup);
    }
    g.add(rotorPivot);
    rotorsOut.push({ rotor: rotorPivot, speed: speed + idx * 0.25 });
  });

  for (let row = -1; row <= 1; row++) {
    addPart(g, new THREE.BoxGeometry(9.5, 0.15, 2.3), solarBlue, 0, 0.72, 6 + row * 2.8, 0.35, 0, 0);
  }
  return g;
}

function buildSaputaraPlateau(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const timber = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const roof = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.12,
    clearcoat: 0.9,
  });

  addPart(g, new THREE.CylinderGeometry(6.8, 6.8, 0.4, 20), lakeMat, 0, 0.2, 0);
  addPart(g, new THREE.BoxGeometry(4.2, 2.2, 3.2), timber, -8.5, 1.1, -3);
  addPart(g, new THREE.ConeGeometry(3.2, 2.0, 4), roof, -8.5, 3.2, -3, 0, Math.PI / 4, 0);
  addPart(g, new THREE.BoxGeometry(3.5, 3.4, 3.5), timber, 8.2, 1.7, 3.5);
  addPart(g, new THREE.ConeGeometry(2.6, 2.2, 6), roof, 8.2, 4.5, 3.5);
  return g;
}

function buildLandmarkArchitecture(
  lm: GujaratLandmark,
  rotorsOut: AnimatedTurbineRotor[],
  textures: ProceduralTextureSet,
  glowMats: THREE.MeshStandardMaterial[],
  sandstoneMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  switch (lm.id) {
    case 'statue_of_unity':
      return buildStatueOfUnity(glowMats);
    case 'sabarmati':
      return buildSabarmatiRiverfront(glowMats);
    case 'white_rann':
      return buildWhiteRannTentCity(glowMats);
    case 'modhera':
      return buildTempleComplex(0xd6a874, 0xf59e0b, true, textures, glowMats, sandstoneMats);
    case 'dwarka':
      return buildTempleComplex(0xf1e8d6, 0xf97316, false, textures, glowMats, sandstoneMats);
    case 'somnath':
      return buildTempleComplex(0xe7d6bc, 0xea580c, false, textures, glowMats, sandstoneMats);
    case 'rani_ki_vav':
      return buildRaniKiVav(textures, sandstoneMats);
    case 'gir':
    case 'pavagadh':
      return buildHillCitadel();
    case 'surat':
      return buildSuratDiamondHub(glowMats);
    case 'mandvi_wind':
      return buildWindPark(rotorsOut);
    case 'saputara':
    default:
      return buildSaputaraPlateau(textures);
  }
}

export function buildAllGujaratLandmarks(
  textures: ProceduralTextureSet
): LandmarkWorldHandles {
  const group = new THREE.Group();
  group.name = 'gujarat-landmarks-root';
  const rotors: AnimatedTurbineRotor[] = [];
  const beacons: THREE.Mesh[] = [];
  const glowMats: THREE.MeshStandardMaterial[] = [];
  const sandstoneMats: THREE.MeshStandardMaterial[] = [];

  const ringGeo = new THREE.RingGeometry(10.5, 11.4, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  });

  for (const lm of GUJARAT_LANDMARKS) {
    const [wx, wz] = latLngToWorld(lm.lat, lm.lng);
    const wy = getTerrainHeight(wx, wz);

    const model = buildLandmarkArchitecture(lm, rotors, textures, glowMats, sandstoneMats);
    model.position.set(wx, wy - 0.12, wz);
    group.add(model);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(wx, wy + 0.35, wz);
    group.add(ring);
    beacons.push(ring);
  }

  return { group, rotors, beacons, glowMats, sandstoneMats };
}
