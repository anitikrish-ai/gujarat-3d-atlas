import * as THREE from 'three';
import { TimeOfDay, WeatherMode } from './gujaratGeography';

export interface AtmosphericSkyHandles {
  group: THREE.Group;
  skyMesh: THREE.Mesh;
  cloudInstanced: THREE.InstancedMesh;
  update: (
    dt: number,
    elapsed: number,
    centerX: number,
    centerZ: number,
    tod: TimeOfDay,
    weather: WeatherMode,
    sunDir: THREE.Vector3
  ) => void;
  dispose: () => void;
}

const SKY_COLORS: Record<
  TimeOfDay,
  { zenith: number; horizon: number; sun: number; starAlpha: number }
> = {
  dawn: {
    zenith: 0x3b6ba5,
    horizon: 0xf4a276,
    sun: 0xffcfa0,
    starAlpha: 0.15,
  },
  day: {
    zenith: 0x1d68b8,
    horizon: 0xbfe4fa,
    sun: 0xfff8e7,
    starAlpha: 0.0,
  },
  sunset: {
    zenith: 0x262952,
    horizon: 0xf07a49,
    sun: 0xffa652,
    starAlpha: 0.35,
  },
  night: {
    zenith: 0x050b18,
    horizon: 0x112442,
    sun: 0xcbe0ff,
    starAlpha: 0.95,
  },
};

export function createAtmosphericSky(): AtmosphericSkyHandles {
  const group = new THREE.Group();
  group.name = 'atmospheric-sky';

  const skyGeo = new THREE.SphereGeometry(1420, 40, 24);
  const uniforms = {
    uZenithColor: { value: new THREE.Color(SKY_COLORS.day.zenith) },
    uHorizonColor: { value: new THREE.Color(SKY_COLORS.day.horizon) },
    uSunColor: { value: new THREE.Color(SKY_COLORS.day.sun) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
    uTime: { value: 0 },
    uCloudCover: { value: 0.32 },
    uStarAlpha: { value: 0.0 },
    uCloudTint: { value: new THREE.Color(0xffffff) },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uCloudCover;
      uniform float uStarAlpha;
      uniform vec3 uCloudTint;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2D(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        float horizonCurve = pow(1.0 - h, 2.35);

        vec3 skyCol = mix(uZenithColor, uHorizonColor, horizonCurve);

        // Solar / Lunar Mie scattering halo + crisp disc
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieGlow = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.55;
        float sunDisc = smoothstep(0.9978, 0.9993, sunDot) * 1.65;
        skyCol += uSunColor * (mieGlow + sunDisc);

        // Subtle stars in night & twilight skies
        if (uStarAlpha > 0.02 && dir.y > 0.04) {
          vec2 starUv = dir.xz / (dir.y + 0.35) * 95.0;
          vec2 starCell = floor(starUv);
          float rnd = hash21(starCell);
          if (rnd > 0.986) {
            vec2 gv = fract(starUv) - 0.5;
            float starDist = length(gv);
            float twinkle = 0.72 + 0.28 * sin(uTime * 2.5 + rnd * 60.0);
            float star = smoothstep(0.22, 0.0, starDist) * twinkle * smoothstep(0.04, 0.25, dir.y);
            skyCol += vec3(0.85, 0.92, 1.0) * star * uStarAlpha;
          }
        }

        // High-altitude atmospheric cirrus & monsoon clouds projected onto dome
        if (dir.y > 0.02) {
          vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.45 + vec2(uTime * 0.008, uTime * 0.004);
          float cNoise = fbm(cloudUv);
          float cloudMask = smoothstep(1.0 - uCloudCover * 0.85, 1.05 - uCloudCover * 0.35, cNoise);
          float horizonFade = smoothstep(0.02, 0.16, dir.y);
          vec3 litCloud = mix(uCloudTint * 0.68, uCloudTint + uSunColor * 0.32, pow(sunDot, 3.0));
          skyCol = mix(skyCol, litCloud, cloudMask * horizonFade * 0.78);
        }

        gl_FragColor = vec4(skyCol, 1.0);
      }
    `,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  group.add(skyMesh);

  // Soft 3D Drifting Cloud Puff Clusters overhead
  const CLOUD_COUNT = 54;
  const cloudGeo = new THREE.IcosahedronGeometry(1, 2);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const cloudInstanced = new THREE.InstancedMesh(cloudGeo, cloudMat, CLOUD_COUNT);
  cloudInstanced.frustumCulled = false;
  group.add(cloudInstanced);

  const cloudData = Array.from({ length: CLOUD_COUNT }, (_, i) => ({
    x: (((i * 73.1) % 620) - 310),
    y: 78 + (i % 6) * 7.5,
    z: (((i * 139.7) % 520) - 260),
    sx: 12 + (i % 5) * 4.5,
    sy: 3.2 + (i % 3) * 1.4,
    sz: 8 + ((i + 2) % 4) * 3.8,
    speed: 1.1 + (i % 4) * 0.35,
  }));

  const dummy = new THREE.Object3D();
  const _cloudTargetCol = new THREE.Color();

  return {
    group,
    skyMesh,
    cloudInstanced,
    update(dt, elapsed, centerX, centerZ, tod, weather, sunDir) {
      skyMesh.position.set(centerX, 0, centerZ);
      const preset = SKY_COLORS[tod];

      const isMonsoon = weather === 'monsoon';
      const isMist = weather === 'mist';

      uniforms.uZenithColor.value.setHex(preset.zenith);
      uniforms.uHorizonColor.value.setHex(preset.horizon);
      uniforms.uSunColor.value.setHex(preset.sun);

      if (isMonsoon) {
        uniforms.uZenithColor.value.lerp(_cloudTargetCol.setHex(0x1e293b), 0.72);
        uniforms.uHorizonColor.value.lerp(_cloudTargetCol.setHex(0x475569), 0.72);
        uniforms.uCloudTint.value.setHex(0x475569);
        uniforms.uCloudCover.value = 0.92;
        uniforms.uStarAlpha.value = 0;
        cloudMat.color.setHex(0x64748b);
        cloudMat.opacity = 0.78;
      } else if (isMist) {
        uniforms.uHorizonColor.value.lerp(_cloudTargetCol.setHex(0xdbeafe), 0.45);
        uniforms.uCloudTint.value.setHex(0xe2e8f0);
        uniforms.uCloudCover.value = 0.55;
        uniforms.uStarAlpha.value = preset.starAlpha * 0.5;
        cloudMat.color.setHex(0xe2e8f0);
        cloudMat.opacity = 0.65;
      } else {
        uniforms.uCloudTint.value.setHex(
          tod === 'night' ? 0x26354d : tod === 'sunset' ? 0xfdba74 : tod === 'dawn' ? 0xfed7aa : 0xf8fafc
        );
        uniforms.uCloudCover.value = 0.36;
        uniforms.uStarAlpha.value = preset.starAlpha;
        cloudMat.color.copy(uniforms.uCloudTint.value);
        cloudMat.opacity = tod === 'night' ? 0.28 : 0.55;
      }

      uniforms.uSunDir.value.copy(sunDir).normalize();
      uniforms.uTime.value = elapsed;

      for (let i = 0; i < CLOUD_COUNT; i++) {
        const c = cloudData[i];
        c.x += c.speed * dt;
        if (c.x > 330) c.x = -330;
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, (i * 0.4) % Math.PI, 0);
        dummy.scale.set(c.sx, c.sy, c.sz);
        dummy.updateMatrix();
        cloudInstanced.setMatrixAt(i, dummy.matrix);
      }
      cloudInstanced.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
    },
  };
}
