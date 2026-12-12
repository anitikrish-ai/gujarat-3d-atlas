export type ExplorationMode = 'character' | 'bike' | 'auto' | 'car' | 'motor';

export type TimeOfDay = 'dawn' | 'day' | 'sunset' | 'night';

export type WeatherMode = 'clear' | 'monsoon' | 'mist';

export type GraphicsPreset = 'high' | 'medium' | 'low';

export interface GujaratMission {
  id: string;
  title: string;
  giver: string;
  startLandmarkId: string;
  targetLandmarkId: string;
  rewardInr: number;
  brief: string;
}

export const GUJARAT_MISSIONS: GujaratMission[] = [
  {
    id: 'sabarmati_courier',
    title: 'Sabarmati Express Run',
    giver: 'Manek Chowk Chaiwala',
    startLandmarkId: 'sabarmati',
    targetLandmarkId: 'modhera',
    rewardInr: 750,
    brief: 'Deliver heritage brassware from Ahmedabad Riverfront to Modhera Sun Temple.',
  },
  {
    id: 'kutch_salt_sprint',
    title: 'White Rann Supply Run',
    giver: 'Dhordo Craft Lead',
    startLandmarkId: 'white_rann',
    targetLandmarkId: 'mandvi_wind',
    rewardInr: 900,
    brief: 'Transport solar telemetry gear across Kutch from Dhordo to Mandvi Wind Park.',
  },
  {
    id: 'gir_coastal_patrol',
    title: 'Saurashtra Coastal Drive',
    giver: 'Junagadh Ranger',
    startLandmarkId: 'gir',
    targetLandmarkId: 'somnath',
    rewardInr: 850,
    brief: 'Escort wildlife survey logs from Girnar Sanctuary down to Somnath Shore Temple.',
  },
];


export type BiomeType =
  | 'ocean'
  | 'beach'
  | 'rann'
  | 'kutch_arid'
  | 'plains'
  | 'forest'
  | 'mountain'
  | 'urban'
  | 'river';

export interface GujaratLandmark {
  id: string;
  name: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
  category: 'heritage' | 'nature' | 'city' | 'coast' | 'engineering';
  summary: string;
  spawnOffset: [number, number];
}

export interface CityHub {
  name: string;
  lat: number;
  lng: number;
  size: number;
}

export const WORLD_CENTER_LAT = 22.40;
export const WORLD_CENTER_LNG = 71.30;
export const LNG_SCALE = 175;
export const LAT_SCALE = 195;

export const WORLD_WIDTH = 1350;
export const WORLD_DEPTH = 1120;

export function latLngToWorld(lat: number, lng: number): [number, number] {
  const x = (lng - WORLD_CENTER_LNG) * LNG_SCALE;
  const z = -(lat - WORLD_CENTER_LAT) * LAT_SCALE;
  return [x, z];
}

export function worldToLatLng(x: number, z: number): { lat: number; lng: number } {
  const lng = x / LNG_SCALE + WORLD_CENTER_LNG;
  const lat = -z / LAT_SCALE + WORLD_CENTER_LAT;
  return { lat, lng };
}

/**
 * Ordered clockwise boundary of Gujarat [lat, lng] capturing:
 * - Kutch peninsula (Lakhpat -> Dhordo/Dholavira -> Santalpur)
 * - North Gujarat & Aravalli border (Tharad -> Ambaji -> Shamlaji)
 * - Eastern highlands (Dahod -> Kevadia -> Saputara -> Valsad)
 * - South coast & Gulf of Khambhat (Daman -> Surat -> Bharuch -> Khambhat -> Bhavnagar)
 * - Saurashtra peninsula (Diu -> Somnath -> Porbandar -> Dwarka -> Okha)
 * - Gulf of Kutch (Jamnagar -> Maliya/Surajbari -> Kandla -> Mundra -> Mandvi -> Koteshwar)
 */
export const GUJARAT_COAST_LATLNG: ReadonlyArray<readonly [number, number]> = [
  [23.82, 68.50], // Lakhpat / Kori Creek
  [24.08, 69.10], // Great Rann West
  [24.16, 69.85], // Kala Dungar / Khavda
  [24.04, 70.58], // Dholavira / Khadir
  [24.08, 71.22], // Santalpur / Suigam
  [24.58, 71.68], // Tharad / Vav
  [24.68, 72.35], // Dhanera / Banaskantha
  [24.42, 72.92], // Ambaji / Abu Road border
  [23.75, 73.42], // Shamlaji / Idar
  [23.15, 73.95], // Santrampur / Lunawada
  [22.84, 74.36], // Dahod eastern tip
  [22.25, 74.12], // Chhota Udaipur
  [21.84, 73.92], // Kevadia / Narmada eastern valley
  [21.25, 73.76], // Songadh / Vyara
  [20.56, 73.84], // Saputara / Dang highlands
  [20.20, 73.22], // Dharampur / Umargam east
  [20.16, 72.76], // Umargam coast
  [20.42, 72.83], // Daman / Valsad
  [20.92, 72.80], // Navsari coast
  [21.17, 72.64], // Surat / Hazira
  [21.68, 72.52], // Bharuch / Dahej
  [22.26, 72.62], // Khambhat head of Gulf
  [22.15, 72.24], // Dholera / Lothal coast
  [21.75, 72.18], // Bhavnagar / Ghogha
  [21.35, 72.02], // Alang / Talaja
  [21.02, 71.70], // Mahuva
  [20.72, 70.96], // Diu / Una
  [20.88, 70.38], // Somnath / Veraval
  [21.64, 69.60], // Porbandar
  [22.24, 68.96], // Dwarka
  [22.47, 69.06], // Okha tip
  [22.48, 69.72], // Jamnagar / Khambhalia coast
  [22.92, 70.72], // Maliya / Surajbari bridge head
  [23.02, 70.18], // Kandla / Gandhidham
  [22.82, 69.70], // Mundra
  [22.82, 69.34], // Mandvi
  [23.24, 68.62], // Naliya / Jakhau
  [23.68, 68.52], // Koteshwar
];

export const GUJARAT_COAST_WORLD: ReadonlyArray<readonly [number, number]> =
  GUJARAT_COAST_LATLNG.map(([lat, lng]) => latLngToWorld(lat, lng));

export const GUJARAT_LANDMARKS: GujaratLandmark[] = [
  {
    id: 'sabarmati',
    name: 'Sabarmati Riverfront & Atal Bridge',
    city: 'Ahmedabad',
    region: 'Central Gujarat',
    lat: 23.0225,
    lng: 72.5714,
    category: 'city',
    summary: 'Iconic pedestrian truss bridge, twin riverfront promenades, and walled-city skyline.',
    spawnOffset: [0, 18],
  },
  {
    id: 'statue_of_unity',
    name: 'Statue of Unity & Sardar Sarovar',
    city: 'Kevadia',
    region: 'Narmada Valley',
    lat: 21.838,
    lng: 73.7191,
    category: 'engineering',
    summary: 'World’s tallest bronze monument standing beside the Narmada River and Sardar Sarovar Dam.',
    spawnOffset: [-14, 18],
  },
  {
    id: 'white_rann',
    name: 'White Rann & Dhordo Tent City',
    city: 'Dhordo',
    region: 'Great Rann of Kutch',
    lat: 23.828,
    lng: 69.52,
    category: 'nature',
    summary: 'Endless luminous white salt flats dotted with circular mud Bhunga pavilions.',
    spawnOffset: [0, 16],
  },
  {
    id: 'modhera',
    name: 'Modhera Sun Temple',
    city: 'Modhera',
    region: 'North Gujarat',
    lat: 23.5835,
    lng: 72.133,
    category: 'heritage',
    summary: '11th-century Solanki sandstone temple aligned to the equinox beside Surya Kund step-tank.',
    spawnOffset: [0, 18],
  },
  {
    id: 'rani_ki_vav',
    name: 'Rani ki Vav Stepwell',
    city: 'Patan',
    region: 'North Gujarat',
    lat: 23.8589,
    lng: 72.1016,
    category: 'heritage',
    summary: 'UNESCO subterranean stepped pavilion carved seven terraces deep in sandstone.',
    spawnOffset: [16, 12],
  },
  {
    id: 'dwarka',
    name: 'Dwarkadhish Temple',
    city: 'Dwarka',
    region: 'Saurashtra Coast',
    lat: 22.2376,
    lng: 68.9674,
    category: 'coast',
    summary: 'Five-story limestone shikhara overlooking the confluence of Gomti Creek and Arabian Sea.',
    spawnOffset: [14, 10],
  },
  {
    id: 'somnath',
    name: 'Somnath Shore Temple',
    city: 'Veraval',
    region: 'Saurashtra Coast',
    lat: 20.888,
    lng: 70.4012,
    category: 'coast',
    summary: 'Chalukya stone temple rising directly above the crashing Arabian Sea seawall.',
    spawnOffset: [10, -14],
  },
  {
    id: 'gir',
    name: 'Girnar Peak & Gir Sanctuary',
    city: 'Junagadh',
    region: 'Saurashtra Highlands',
    lat: 21.525,
    lng: 70.528,
    category: 'nature',
    summary: 'Sacred basaltic peaks soaring above the last wild sanctuary of the Asiatic lion.',
    spawnOffset: [-16, 14],
  },
  {
    id: 'pavagadh',
    name: 'Champaner-Pavagadh Fort',
    city: 'Pavagadh',
    region: 'Central Gujarat',
    lat: 22.463,
    lng: 73.516,
    category: 'heritage',
    summary: 'Volcanic hill citadel crowned by fortification walls and Indo-Islamic domes.',
    spawnOffset: [-18, 12],
  },
  {
    id: 'surat',
    name: 'Surat Diamond Hub & Tapi Bridge',
    city: 'Surat',
    region: 'South Gujarat',
    lat: 21.1702,
    lng: 72.8311,
    category: 'city',
    summary: 'Faceted glass diamond towers and cable-stayed river crossing over the Tapi estuary.',
    spawnOffset: [-14, 16],
  },
  {
    id: 'mandvi_wind',
    name: 'Kutch Wind & Coastal Park',
    city: 'Mandvi',
    region: 'Kutch Coast',
    lat: 22.8328,
    lng: 69.3524,
    category: 'engineering',
    summary: 'Coastal renewable wind turbines, solar fields, and lighthouse along the Gulf of Kutch.',
    spawnOffset: [12, -14],
  },
  {
    id: 'saputara',
    name: 'Saputara Sahyadri Plateau',
    city: 'Saputara',
    region: 'Dang Highlands',
    lat: 20.5762,
    lng: 73.7484,
    category: 'nature',
    summary: 'Misty highland plateau, forest lake, and winding mountain roads in South Gujarat.',
    spawnOffset: [-14, -10],
  },
];

export const GUJARAT_CITIES: CityHub[] = [
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, size: 12 },
  { name: 'Gandhinagar', lat: 23.2156, lng: 72.6369, size: 8 },
  { name: 'Surat', lat: 21.1702, lng: 72.8311, size: 11 },
  { name: 'Vadodara', lat: 22.3072, lng: 73.1812, size: 9 },
  { name: 'Rajkot', lat: 22.3039, lng: 70.8022, size: 8 },
  { name: 'Bhavnagar', lat: 21.7645, lng: 72.1519, size: 6 },
  { name: 'Jamnagar', lat: 22.4707, lng: 70.0577, size: 7 },
  { name: 'Bhuj', lat: 23.242, lng: 69.6669, size: 6 },
];

export const RIVER_PATHS_LATLNG: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // Sabarmati River (Ambaji foothills -> Gandhinagar -> Ahmedabad -> Gulf of Khambhat)
  [
    [24.15, 72.82],
    [23.62, 72.76],
    [23.22, 72.65],
    [23.02, 72.57],
    [22.62, 72.42],
    [22.24, 72.48],
  ],
  // Narmada River (MP border -> Kevadia -> Bharuch -> Gulf of Khambhat)
  [
    [21.92, 74.12],
    [21.84, 73.72],
    [21.78, 73.32],
    [21.70, 72.98],
    [21.66, 72.54],
  ],
  // Tapi River (Songadh -> Surat -> Arabian Sea)
  [
    [21.25, 73.68],
    [21.24, 73.25],
    [21.19, 72.83],
    [21.12, 72.63],
  ],
  // Mahi River (Dahod/Kadana -> Anand -> Khambhat)
  [
    [23.25, 73.85],
    [22.65, 73.25],
    [22.36, 72.95],
    [22.24, 72.66],
  ],
];

export const HIGHWAY_CORRIDORS_LATLNG: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // Golden Corridor (North-South Expressway: Ambaji -> Mehsana -> Gandhinagar -> Ahmedabad -> Vadodara -> Bharuch -> Surat -> Saputara)
  [
    [24.32, 72.84],
    [23.85, 72.38],
    [23.58, 72.14],
    [23.22, 72.64],
    [23.02, 72.57],
    [22.31, 73.18],
    [21.70, 72.99],
    [21.17, 72.83],
    [20.72, 73.28],
    [20.58, 73.75],
  ],
  // Ahmedabad -> Vadodara -> Pavagadh -> Statue of Unity
  [
    [22.31, 73.18],
    [22.46, 73.52],
    [22.05, 73.62],
    [21.84, 73.72],
  ],
  // Saurashtra Loop (Ahmedabad -> Rajkot -> Junagadh -> Somnath -> Porbandar -> Dwarka -> Jamnagar -> Rajkot)
  [
    [23.02, 72.57],
    [22.65, 71.65],
    [22.30, 70.80],
    [21.53, 70.53],
    [20.89, 70.40],
    [21.64, 69.62],
    [22.24, 68.97],
    [22.47, 70.06],
    [22.30, 70.80],
  ],
  // Rajkot -> Bhavnagar coastal highway
  [
    [22.30, 70.80],
    [21.76, 72.15],
  ],
  // Kutch Corridor (Rajkot/Maliya -> Samakhiali -> Bhuj -> Dhordo / Mandvi)
  [
    [22.30, 70.80],
    [22.95, 70.72],
    [23.24, 69.67],
    [23.83, 69.52],
  ],
  [
    [23.24, 69.67],
    [22.83, 69.35],
  ],
  // Patan -> Modhera -> Ahmedabad
  [
    [23.86, 72.10],
    [23.58, 72.13],
    [23.02, 72.57],
  ],
];

// Fast deterministic 2D noise helpers for terrain relief
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function distSqToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

const RIVER_WORLD_PATHS = RIVER_PATHS_LATLNG.map((path) =>
  path.map(([lat, lng]) => latLngToWorld(lat, lng))
);

export const HIGHWAY_WORLD_PATHS = HIGHWAY_CORRIDORS_LATLNG.map((path) =>
  path.map(([lat, lng]) => latLngToWorld(lat, lng))
);

export function distanceToNearestCoast(x: number, z: number): { inside: boolean; dist: number } {
  const poly = GUJARAT_COAST_WORLD;
  let inside = false;
  let minSq = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];

    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;

    const dSq = distSqToSegment(x, z, xi, zi, xj, zj);
    if (dSq < minSq) minSq = dSq;
  }
  return { inside, dist: Math.sqrt(minSq) };
}

export function distanceToNearestRiver(x: number, z: number): number {
  let minSq = Infinity;
  for (const path of RIVER_WORLD_PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const dSq = distSqToSegment(
        x,
        z,
        path[i][0],
        path[i][1],
        path[i + 1][0],
        path[i + 1][1]
      );
      if (dSq < minSq) minSq = dSq;
    }
  }
  return Math.sqrt(minSq);
}

export function distanceToNearestHighway(x: number, z: number): number {
  let minSq = Infinity;
  for (const path of HIGHWAY_WORLD_PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const dSq = distSqToSegment(
        x,
        z,
        path[i][0],
        path[i][1],
        path[i + 1][0],
        path[i + 1][1]
      );
      if (dSq < minSq) minSq = dSq;
    }
  }
  return Math.sqrt(minSq);
}

function gaussianPeak(
  x: number,
  z: number,
  lat: number,
  lng: number,
  height: number,
  radius: number
): number {
  const [px, pz] = latLngToWorld(lat, lng);
  const dx = x - px;
  const dz = z - pz;
  const d2 = dx * dx + dz * dz;
  if (d2 > radius * radius * 6) return 0;
  return height * Math.exp(-d2 / (2 * radius * radius));
}

export function isInRannSaltBasin(lat: number, lng: number): number {
  // Great Rann of Kutch (luminous white salt flats)
  const greatRann =
    lat >= 23.68 && lat <= 24.18 && lng >= 69.05 && lng <= 71.05
      ? Math.min(1, Math.min(lat - 23.68, 24.18 - lat) * 6) *
        Math.min(1, Math.min(lng - 69.05, 71.05 - lng) * 4)
      : 0;
  // Little Rann of Kutch
  const littleRann =
    lat >= 23.08 && lat <= 23.58 && lng >= 70.75 && lng <= 71.58
      ? Math.min(1, Math.min(lat - 23.08, 23.58 - lat) * 6) *
        Math.min(1, Math.min(lng - 70.75, 71.58 - lng) * 4)
      : 0;
  return Math.max(greatRann, littleRann);
}

export function getTerrainHeight(x: number, z: number): number {
  const coast = distanceToNearestCoast(x, z);
  if (!coast.inside) {
    // Sea bed plunges gently below y = 0
    return Math.max(-9, -0.5 - coast.dist * 0.22);
  }

  const { lat, lng } = worldToLatLng(x, z);

  // Smooth coastal ramp from sea level (y = 0) to inland plains (~2.6)
  const coastalFactor = Math.min(1, coast.dist / 16);
  let h = 0.35 + coastalFactor * 2.2;

  // Rann of Kutch is ultra-flat just above sea level
  const rannFactor = isInRannSaltBasin(lat, lng);
  if (rannFactor > 0.01) {
    const flatSalt = 0.75 + fbm2D(x * 0.04, z * 0.04, 2) * 0.15;
    h = h * (1 - rannFactor * 0.85) + flatSalt * (rannFactor * 0.85);
  } else {
    // Rolling plains & gentle topography
    h += fbm2D(x * 0.012, z * 0.012, 4) * 2.4 * coastalFactor;
  }

  // Iconic Gujarat mountain ranges & hills
  h += gaussianPeak(x, z, 21.525, 70.528, 26, 22); // Girnar Peak (Junagadh)
  h += gaussianPeak(x, z, 21.18, 70.82, 8, 28); // Gir Forest hills
  h += gaussianPeak(x, z, 22.463, 73.516, 21, 16); // Pavagadh Volcanic Hill
  h += gaussianPeak(x, z, 24.33, 72.85, 22, 26); // Ambaji / Aravalli foothills
  h += gaussianPeak(x, z, 20.576, 73.748, 25, 28); // Saputara / Sahyadri plateau
  h += gaussianPeak(x, z, 21.84, 73.82, 13, 22); // Satpura / Kevadia hills
  h += gaussianPeak(x, z, 23.94, 69.82, 11, 14); // Kala Dungar in Kutch
  h += gaussianPeak(x, z, 22.02, 71.48, 6, 18); // Chotila / Saurashtra ridge

  // Flatten slightly around landmark plazas & cities for clean architectural grounding
  for (const lm of GUJARAT_LANDMARKS) {
    const [lx, lz] = latLngToWorld(lm.lat, lm.lng);
    const d2 = (x - lx) * (x - lx) + (z - lz) * (z - lz);
    if (d2 < 14 * 14 && lm.id !== 'gir' && lm.id !== 'pavagadh' && lm.id !== 'saputara') {
      const blend = Math.exp(-d2 / 55) * 0.45;
      h = h * (1 - blend) + Math.max(1.4, h) * blend;
    }
  }

  // Carve major river valleys (Sabarmati, Narmada, Tapi, Mahi)
  const riverDist = distanceToNearestRiver(x, z);
  if (riverDist < 6.5 && coastalFactor > 0.15) {
    const carve = Math.cos((riverDist / 6.5) * (Math.PI * 0.5));
    h -= carve * 2.1;
  }

  return Math.max(0.15, h);
}

export function getBiomeAt(x: number, z: number): BiomeType {
  const coast = distanceToNearestCoast(x, z);
  if (!coast.inside) return 'ocean';

  const { lat, lng } = worldToLatLng(x, z);
  const riverDist = distanceToNearestRiver(x, z);
  if (riverDist < 2.9 && coast.dist > 5) return 'river';

  const h = getTerrainHeight(x, z);
  if (coast.dist < 4.5 && h < 1.8) return 'beach';

  if (isInRannSaltBasin(lat, lng) > 0.32) return 'rann';

  if (h > 10.5) return 'mountain';

  // Gir forest & Dang forest zones
  const inGir =
    lat >= 20.98 && lat <= 21.42 && lng >= 70.38 && lng <= 71.16;
  const inDang =
    lat >= 20.42 && lat <= 21.05 && lng >= 73.32 && lng <= 73.88;
  if (inGir || inDang) return 'forest';

  // Check city urban pad
  for (const city of GUJARAT_CITIES) {
    const [cx, cz] = latLngToWorld(city.lat, city.lng);
    const d = Math.hypot(x - cx, z - cz);
    if (d < city.size * 1.15) return 'urban';
  }

  // Kutch arid zone
  if (lat >= 22.8 && lng <= 70.65) return 'kutch_arid';

  return 'plains';
}

export function getRegionLabelAt(lat: number, lng: number): string {
  if (isInRannSaltBasin(lat, lng) > 0.3) return 'Rann of Kutch';
  if (lat > 22.8 && lng < 70.7) return 'Kutch Peninsula';
  if (lat < 22.75 && lng < 72.18) return 'Saurashtra';
  if (lat > 23.35 && lng >= 71.2) return 'North Gujarat';
  if (lat < 21.55 && lng >= 72.6) return 'South Gujarat';
  return 'Central Gujarat';
}

export function findNearestLandmark(x: number, z: number): {
  landmark: GujaratLandmark;
  distanceUnits: number;
} {
  let best = GUJARAT_LANDMARKS[0];
  let bestSq = Infinity;
  for (const lm of GUJARAT_LANDMARKS) {
    const [lx, lz] = latLngToWorld(lm.lat, lm.lng);
    const dSq = (x - lx) * (x - lx) + (z - lz) * (z - lz);
    if (dSq < bestSq) {
      bestSq = dSq;
      best = lm;
    }
  }
  return { landmark: best, distanceUnits: Math.sqrt(bestSq) };
}
