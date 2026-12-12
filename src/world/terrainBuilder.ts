import * as THREE from 'three';
import {
  WORLD_WIDTH,
  WORLD_DEPTH,
  GUJARAT_CITIES,
  RIVER_PATHS_LATLNG,
  HIGHWAY_CORRIDORS_LATLNG,
  latLngToWorld,
  getTerrainHeight,
  getBiomeAt,
  distanceToNearestCoast,
  fbm2D,
} from './gujaratGeography';
import { ProceduralTextureSet } from './proceduralTextures';

function createRibbonFromPoints(
  points: THREE.Vector3[],
  width: number,
  yOffset: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accumDist = 0;

  for (let i = 0; i < points.length; i++) {
    const curr = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];

    if (i > 0) {
      accumDist += curr.distanceTo(prev);
    }

    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;
    const half = width * 0.5;

    positions.push(
      curr.x + nx * half,
      curr.y + yOffset,
      curr.z + nz * half,
      curr.x - nx * half,
      curr.y + yOffset,
      curr.z - nz * half
    );
    uvs.push(accumDist * 0.06, 0, accumDist * 0.06, 1);

    if (i < points.length - 1) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface WorldTerrainHandles {
  group: THREE.Group;
  oceanMesh: THREE.Mesh;
  highwayMat: THREE.MeshPhysicalMaterial;
  terrainMat: THREE.MeshStandardMaterial;
  streetlightBulbMat: THREE.MeshStandardMaterial;
  towerMat: THREE.MeshStandardMaterial | null;
  polMat: THREE.MeshStandardMaterial | null;
  shaderTimeUniform: { value: number };
  wetnessUniform: { value: number };
}

export function buildGujaratWorldTerrain(
  isSoftwareGl: boolean,
  textures: ProceduralTextureSet
): WorldTerrainHandles {
  const group = new THREE.Group();
  group.name = 'gujarat-terrain-root';

  const shaderTimeUniform = { value: 0 };
  const wetnessUniform = { value: 0 };

  // 1. High-resolution Gujarat landmass with biome vertex coloring + triplanar rock/sand shader
  const segX = 280;
  const segZ = 230;
  const terrainGeo = new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_DEPTH, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = getTerrainHeight(x, z);
    posAttr.setY(i, h);

    const biome = getBiomeAt(x, z);
    const n = fbm2D(x * 0.05, z * 0.05, 2) * 0.065;

    switch (biome) {
      case 'ocean':
        c.setRGB(0.06, 0.24, 0.36);
        break;
      case 'beach':
        c.setRGB(0.86 + n, 0.78 + n, 0.56 + n);
        break;
      case 'rann':
        c.setRGB(0.95 + n * 0.2, 0.96 + n * 0.2, 0.98);
        break;
      case 'kutch_arid':
        c.setRGB(0.76 + n, 0.65 + n, 0.44 + n);
        break;
      case 'forest':
        c.setRGB(0.22 + n, 0.47 + n, 0.23 + n);
        break;
      case 'mountain':
        if (h > 17) {
          c.setRGB(0.50 + n, 0.44 + n, 0.40 + n);
        } else {
          c.setRGB(0.36 + n, 0.47 + n, 0.28 + n);
        }
        break;
      case 'urban':
        c.setRGB(0.55 + n * 0.5, 0.57 + n * 0.5, 0.59 + n * 0.5);
        break;
      case 'river':
        c.setRGB(0.18, 0.48, 0.52);
        break;
      case 'plains':
      default:
        c.setRGB(0.46 + n, 0.59 + n, 0.34 + n);
        break;
    }

    colors[i * 3] = Math.max(0, Math.min(1, c.r));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, c.g));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, c.b));
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.terrainAlbedo,
    bumpMap: textures.terrainBump,
    bumpScale: 0.42,
    roughness: 0.86,
    metalness: 0.04,
  });

  // Procedural Slope Rock Strata + Wet Shoreline & Monsoon Sheen Extension
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = wetnessUniform;
    shader.vertexShader =
      `varying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNorm;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvTerrainWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;\nvTerrainWorldNorm = normalize(mat3(modelMatrix) * normal);`
      );
    shader.fragmentShader =
      `uniform float uWetness;\nvarying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNorm;\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float slopeRock = smoothstep(0.89, 0.68, vTerrainWorldNorm.y);
          float strata = sin(vTerrainWorldPos.y * 2.8 + vTerrainWorldPos.x * 0.08) * 0.06;
          vec3 rockCol = vec3(0.38, 0.34, 0.31) + strata;
          diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, slopeRock * 0.78);
          float shoreWet = 1.0 - smoothstep(0.05, 0.85, vTerrainWorldPos.y);
          diffuseColor.rgb *= mix(1.0, 0.72, max(shoreWet * 0.65, uWetness * 0.28));`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          float wetBand = 1.0 - smoothstep(0.05, 0.75, vTerrainWorldPos.y);
          float puddleNoise = sin(vTerrainWorldPos.x * 0.25) * cos(vTerrainWorldPos.z * 0.25);
          float monsoonPuddle = uWetness * smoothstep(0.25, 0.65, puddleNoise);
          roughnessFactor = mix(roughnessFactor, 0.16, clamp(max(wetBand * 0.75, monsoonPuddle), 0.0, 1.0));`
        );
  };

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Arabian Sea / Gulfs with Animated Swell & Normal Map Ripples
  const seabedGeo = new THREE.PlaneGeometry(4200, 4200);
  seabedGeo.rotateX(-Math.PI / 2);
  const seabedMesh = new THREE.Mesh(
    seabedGeo,
    new THREE.MeshStandardMaterial({ color: 0x062030, roughness: 0.95 })
  );
  seabedMesh.position.y = -10;
  group.add(seabedMesh);

  const oceanGeo = new THREE.PlaneGeometry(4200, 4200, 72, 72);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b5a78,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.1,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.9,
    transparent: true,
    opacity: isSoftwareGl ? 0.86 : 0.84,
  });

  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shaderTimeUniform;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec3 vOceanWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wPos = modelMatrix * vec4(position, 1.0);
        float swell = sin(wPos.x * 0.045 + uTime * 1.15) * 0.14 + cos(wPos.z * 0.055 + uTime * 0.95) * 0.12;
        transformed.y += swell;
        vOceanWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying vec3 vOceanWorldPos;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float crest = smoothstep(0.14, 0.24, sin(vOceanWorldPos.x * 0.045 + uTime * 1.15) * 0.14 + cos(vOceanWorldPos.z * 0.055 + uTime * 0.95) * 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.85, 0.96), crest * 0.28);`
      );
  };

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = 0.08;
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // 3. Major Gujarat Rivers with Flowing Ripples
  const riverMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b84a6,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.11,
    metalness: 0.1,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  for (const latLngPath of RIVER_PATHS_LATLNG) {
    const curvePts = latLngPath.map(([lat, lng]) => {
      const [wx, wz] = latLngToWorld(lat, lng);
      return new THREE.Vector3(wx, 0, wz);
    });
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const sampled = curve.getPoints(54).map((p) => {
      const h = getTerrainHeight(p.x, p.z);
      return new THREE.Vector3(p.x, Math.max(0.22, h + 0.25), p.z);
    });
    const riverGeo = createRibbonFromPoints(sampled, 4.0, 0.08);
    const riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.receiveShadow = true;
    group.add(riverMesh);
  }

  // 4. High-Detail Indian Highway Network (PBR Clearcoat Wetness + Roughness Map + Streetlights)
  const highwayMat = new THREE.MeshPhysicalMaterial({
    map: textures.highwayAlbedo,
    bumpMap: textures.highwayBump,
    bumpScale: 0.18,
    roughnessMap: textures.highwayRoughness,
    roughness: 0.72,
    metalness: 0.08,
    clearcoat: 0.0,
    clearcoatRoughness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const lightPositions: Array<{ x: number; y: number; z: number; yaw: number }> = [];

  for (const corridor of HIGHWAY_CORRIDORS_LATLNG) {
    const curvePts = corridor.map(([lat, lng]) => {
      const [wx, wz] = latLngToWorld(lat, lng);
      return new THREE.Vector3(wx, 0, wz);
    });
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const sampled = curve.getPoints(80).map((p) => {
      const h = getTerrainHeight(p.x, p.z);
      return new THREE.Vector3(p.x, Math.max(0.65, h), p.z);
    });
    const roadGeo = createRibbonFromPoints(sampled, 3.0, 0.24);
    const roadMesh = new THREE.Mesh(roadGeo, highwayMat);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    for (let i = 2; i < sampled.length - 2; i += 5) {
      const p = sampled[i];
      const next = sampled[i + 1];
      const yaw = Math.atan2(next.x - p.x, next.z - p.z);
      const side = i % 10 === 2 ? 1 : -1;
      const lx = p.x + Math.cos(yaw) * 1.95 * side;
      const lz = p.z - Math.sin(yaw) * 1.95 * side;
      lightPositions.push({
        x: lx,
        y: p.y + 0.18,
        z: lz,
        yaw: yaw + (side > 0 ? Math.PI : 0),
      });
    }
  }

  // Instanced Highway & City Streetlights
  const streetlightBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });

  if (lightPositions.length > 0) {
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 3.3, 6);
    poleGeo.translate(0, 1.65, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lightPositions.length);

    const armGeo = new THREE.BoxGeometry(0.9, 0.08, 0.08);
    armGeo.translate(0.38, 3.25, 0);
    const arms = new THREE.InstancedMesh(armGeo, poleMat, lightPositions.length);

    const bulbGeo = new THREE.BoxGeometry(0.32, 0.1, 0.2);
    bulbGeo.translate(0.74, 3.18, 0);
    const bulbs = new THREE.InstancedMesh(bulbGeo, streetlightBulbMat, lightPositions.length);

    const dummy = new THREE.Object3D();
    lightPositions.forEach((lp, idx) => {
      dummy.position.set(lp.x, lp.y, lp.z);
      dummy.rotation.set(0, lp.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);
      arms.setMatrixAt(idx, dummy.matrix);
      bulbs.setMatrixAt(idx, dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    arms.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    group.add(poles, arms, bulbs);
  }

  // 5. Detailed Multi-Part Gujarati City Buildings (Night-Lit Glazed Towers + Pol Rowhouses + Rooftop Tanks)
  const modernTowers: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; col: number }> = [];
  const polHouses: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; col: number }> = [];

  const modernPalette = [0xf8fafc, 0xe2e8f0, 0xcbd5e1, 0xdbeafe];
  const polPalette = [0xfef3c7, 0xfde68a, 0xfed7aa, 0xe7d2b5];

  function idxRot(i: number) {
    return (i * 3) % 8;
  }

  for (const city of GUJARAT_CITIES) {
    const [cx, cz] = latLngToWorld(city.lat, city.lng);
    const count = Math.round(city.size * 4.8);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.45;
      const radius = 3.2 + ((i * 1.93) % (city.size * 1.5));
      const bx = cx + Math.cos(angle) * radius;
      const bz = cz + Math.sin(angle) * radius;
      const coast = distanceToNearestCoast(bx, bz);
      if (!coast.inside) continue;

      const by = getTerrainHeight(bx, bz);
      const distRatio = 1 - Math.min(1, radius / (city.size * 1.55));
      const rot = (idxRot(i) * Math.PI) / 4;

      if (i % 3 === 0 || distRatio > 0.5) {
        modernTowers.push({
          x: bx,
          y: by,
          z: bz,
          sx: 1.55 + (i % 3) * 0.55,
          sy: 3.4 + distRatio * 7.2 + (i % 4) * 1.15,
          sz: 1.55 + ((i + 1) % 3) * 0.55,
          rot,
          col: modernPalette[i % modernPalette.length],
        });
      } else {
        polHouses.push({
          x: bx,
          y: by,
          z: bz,
          sx: 1.55 + (i % 2) * 0.4,
          sy: 1.9 + (i % 3) * 0.9,
          sz: 1.7 + (i % 2) * 0.4,
          rot,
          col: polPalette[i % polPalette.length],
        });
      }
    }
  }

  let towerMat: THREE.MeshStandardMaterial | null = null;
  let polMat: THREE.MeshStandardMaterial | null = null;

  if (modernTowers.length > 0) {
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    towerGeo.translate(0, 0.5, 0);
    towerMat = new THREE.MeshStandardMaterial({
      map: textures.facadeModernAlbedo,
      bumpMap: textures.facadeModernBump,
      bumpScale: 0.22,
      emissive: 0xffffff,
      emissiveMap: textures.facadeModernEmissive,
      emissiveIntensity: 0.1,
      roughness: 0.32,
      metalness: 0.42,
    });
    const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, modernTowers.length);
    towerInst.castShadow = true;
    towerInst.receiveShadow = true;

    const crownGeo = new THREE.BoxGeometry(1.07, 0.28, 1.07);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.55 });
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, modernTowers.length);

    const spireGeo = new THREE.CylinderGeometry(0.03, 0.05, 1.2, 6);
    const spireInst = new THREE.InstancedMesh(spireGeo, crownMat, modernTowers.length);

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    modernTowers.forEach((b, idx) => {
      dummy.position.set(b.x, b.y - 0.1, b.z);
      dummy.rotation.set(0, b.rot, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      towerInst.setMatrixAt(idx, dummy.matrix);
      col.setHex(b.col);
      towerInst.setColorAt(idx, col);

      dummy.position.set(b.x, b.y - 0.1 + b.sy, b.z);
      dummy.scale.set(b.sx, 1, b.sz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(b.x, b.y - 0.1 + b.sy + 0.65, b.z);
      dummy.scale.set(1, idx % 2 === 0 ? 1 : 0.01, 1);
      dummy.updateMatrix();
      spireInst.setMatrixAt(idx, dummy.matrix);
    });
    towerInst.instanceMatrix.needsUpdate = true;
    if (towerInst.instanceColor) towerInst.instanceColor.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    spireInst.instanceMatrix.needsUpdate = true;
    towerInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    spireInst.computeBoundingSphere();
    group.add(towerInst, crownInst, spireInst);
  }

  if (polHouses.length > 0) {
    const polGeo = new THREE.BoxGeometry(1, 1, 1);
    polGeo.translate(0, 0.5, 0);
    polMat = new THREE.MeshStandardMaterial({
      map: textures.facadePolAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.facadePolEmissive,
      emissiveIntensity: 0.08,
      roughness: 0.78,
      metalness: 0.06,
    });
    const polInst = new THREE.InstancedMesh(polGeo, polMat, polHouses.length);
    polInst.castShadow = true;
    polInst.receiveShadow = true;

    const awningGeo = new THREE.BoxGeometry(1.18, 0.15, 1.2);
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
    const awningInst = new THREE.InstancedMesh(awningGeo, awningMat, polHouses.length);

    const tankGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.44, 8);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38 });
    const tankInst = new THREE.InstancedMesh(tankGeo, tankMat, polHouses.length);

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    polHouses.forEach((b, idx) => {
      dummy.position.set(b.x, b.y - 0.1, b.z);
      dummy.rotation.set(0, b.rot, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      polInst.setMatrixAt(idx, dummy.matrix);
      col.setHex(b.col);
      polInst.setColorAt(idx, col);

      dummy.position.set(b.x, b.y + 0.92, b.z);
      dummy.scale.set(b.sx, 1, b.sz);
      dummy.updateMatrix();
      awningInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(b.x + 0.2, b.y - 0.1 + b.sy + 0.22, b.z + 0.15);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tankInst.setMatrixAt(idx, dummy.matrix);
    });
    polInst.instanceMatrix.needsUpdate = true;
    if (polInst.instanceColor) polInst.instanceColor.needsUpdate = true;
    awningInst.instanceMatrix.needsUpdate = true;
    tankInst.instanceMatrix.needsUpdate = true;
    polInst.computeBoundingSphere();
    awningInst.computeBoundingSphere();
    tankInst.computeBoundingSphere();
    group.add(polInst, awningInst, tankInst);
  }

  // 6. GPU Wind-Swaying Multi-Tier Organic Trees & Coastal Palms across Gujarat
  const inlandTrees: Array<{ x: number; y: number; z: number; scale: number; tint: number }> = [];
  const palmTrees: Array<{ x: number; y: number; z: number; scale: number }> = [];
  const forestTintPalette = [0x2d6a36, 0x3b7a3d, 0x4b8740, 0x5c7f33, 0x24562c];

  for (let i = 0; i < 4800; i++) {
    const rx = ((Math.sin(i * 19.31) * 43758.5453) % 1 + 1) % 1;
    const rz = ((Math.sin(i * 73.17) * 28473.1941) % 1 + 1) % 1;
    const x = (rx - 0.5) * (WORLD_WIDTH * 0.9);
    const z = (rz - 0.5) * (WORLD_DEPTH * 0.9);

    const biome = getBiomeAt(x, z);
    if (biome === 'ocean' || biome === 'rann' || biome === 'river' || biome === 'urban') {
      continue;
    }

    const y = getTerrainHeight(x, z);
    if (biome === 'beach') {
      if (i % 3 === 0 && palmTrees.length < 300) {
        palmTrees.push({ x, y, z, scale: 0.9 + (i % 4) * 0.15 });
      }
      continue;
    }

    if (biome === 'kutch_arid' && i % 5 !== 0) continue;
    if (biome === 'plains' && i % 3 !== 0) continue;

    if (inlandTrees.length < 1400) {
      inlandTrees.push({
        x,
        y,
        z,
        scale: 0.85 + (i % 5) * 0.15,
        tint: biome === 'kutch_arid' ? 0x6f7a3d : forestTintPalette[i % forestTintPalette.length],
      });
    }
  }

  const injectWindSway = (mat: THREE.MeshStandardMaterial, amplitude: number) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shaderTimeUniform;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float instX = 0.0;
          #ifdef USE_INSTANCING
            instX = instanceMatrix[3][0] + instanceMatrix[3][2];
          #endif
          float sway = sin(uTime * 1.45 + instX * 0.35) * ${amplitude.toFixed(3)} * max(0.0, position.y - 1.0);
          transformed.x += sway;
          transformed.z += sway * 0.5;`
        );
    };
  };

  if (inlandTrees.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.45, 6);
    trunkGeo.translate(0, 0.72, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, inlandTrees.length);

    const lowerCanopyGeo = new THREE.IcosahedronGeometry(0.96, 1);
    lowerCanopyGeo.translate(0, 2.0, 0);
    const upperCanopyGeo = new THREE.IcosahedronGeometry(0.74, 1);
    upperCanopyGeo.translate(0.18, 2.66, -0.1);

    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    injectWindSway(canopyMat, 0.055);
    const lowerCrowns = new THREE.InstancedMesh(lowerCanopyGeo, canopyMat, inlandTrees.length);
    const upperCrowns = new THREE.InstancedMesh(upperCanopyGeo, canopyMat, inlandTrees.length);
    lowerCrowns.castShadow = true;

    const dummy = new THREE.Object3D();
    const tCol = new THREE.Color();
    inlandTrees.forEach((t, idx) => {
      dummy.position.set(t.x, t.y - 0.08, t.z);
      dummy.rotation.set(0, (idx * 1.1) % (Math.PI * 2), 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      lowerCrowns.setMatrixAt(idx, dummy.matrix);
      upperCrowns.setMatrixAt(idx, dummy.matrix);
      tCol.setHex(t.tint);
      lowerCrowns.setColorAt(idx, tCol);
      upperCrowns.setColorAt(idx, tCol);
    });

    trunks.instanceMatrix.needsUpdate = true;
    lowerCrowns.instanceMatrix.needsUpdate = true;
    upperCrowns.instanceMatrix.needsUpdate = true;
    if (lowerCrowns.instanceColor) lowerCrowns.instanceColor.needsUpdate = true;
    if (upperCrowns.instanceColor) upperCrowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    lowerCrowns.computeBoundingSphere();
    upperCrowns.computeBoundingSphere();
    group.add(trunks, lowerCrowns, upperCrowns);
  }

  if (palmTrees.length > 0) {
    const pTrunkGeo = new THREE.CylinderGeometry(0.1, 0.2, 3.0, 6);
    pTrunkGeo.translate(0, 1.5, 0);
    const pTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.9 });
    const pTrunks = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, palmTrees.length);

    const frondGeo = new THREE.ConeGeometry(1.4, 0.78, 7);
    frondGeo.translate(0, 3.08, 0);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3e, roughness: 0.78 });
    injectWindSway(frondMat, 0.085);
    const fronds = new THREE.InstancedMesh(frondGeo, frondMat, palmTrees.length);
    fronds.castShadow = true;

    const dummy = new THREE.Object3D();
    palmTrees.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.06, p.z);
      dummy.rotation.set(0.06, (idx * 1.7) % (Math.PI * 2), 0.05);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      pTrunks.setMatrixAt(idx, dummy.matrix);
      fronds.setMatrixAt(idx, dummy.matrix);
    });
    pTrunks.instanceMatrix.needsUpdate = true;
    fronds.instanceMatrix.needsUpdate = true;
    pTrunks.computeBoundingSphere();
    fronds.computeBoundingSphere();
    group.add(pTrunks, fronds);
  }

  return {
    group,
    oceanMesh,
    highwayMat,
    terrainMat,
    streetlightBulbMat,
    towerMat,
    polMat,
    shaderTimeUniform,
    wetnessUniform,
  };
}
