import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ExplorationMode,
  GUJARAT_LANDMARKS,
  GUJARAT_MISSIONS,
  GraphicsPreset,
  GujaratLandmark,
  GujaratMission,
  TimeOfDay,
  WeatherMode,
  WORLD_DEPTH,
  WORLD_WIDTH,
  distanceToNearestCoast,
  distanceToNearestHighway,
  findNearestLandmark,
  getRegionLabelAt,
  getTerrainHeight,
  latLngToWorld,
  worldToLatLng,
} from '../world/gujaratGeography';
import { buildGujaratWorldTerrain } from '../world/terrainBuilder';
import { buildAllGujaratLandmarks } from '../world/landmarksBuilder';
import {
  attachOnlineCar,
  attachOnlineCharacter,
  createPlayerActorRig,
  setActiveActorVisibility,
  updateActorAnimation,
} from '../world/playerActors';
import { buildLivingGujaratWorld } from '../world/livingWorldSystem';
import { createProceduralTextureSet } from '../world/proceduralTextures';
import { createAtmosphericSky } from '../world/atmosphericSky';
import { loadOnlineWorldAssets } from '../world/onlineAssets';

export interface WorldTelemetry {
  x: number;
  z: number;
  lat: number;
  lng: number;
  altitude: number;
  speedKmh: number;
  headingDeg: number;
  region: string;
  nearestLandmark: GujaratLandmark;
  nearestDistanceKm: number;
  onHighway: boolean;
  nearbyPrompt: string | null;
  wantedLevel: number;
  policeBlips: Array<{ x: number; z: number }>;
  activeMissionId: string | null;
}

export interface VirtualControlsState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
}

export interface GujaratWorldHandle {
  teleportTo: (lat: number, lng: number, offset?: [number, number]) => void;
  setWorldPosition: (x: number, z: number, yaw?: number) => void;
  resetCameraOrbit: () => void;
  triggerInteract: () => void;
  triggerVehicleToggle: () => void;
  startMission: (mission: GujaratMission) => void;
  clearWanted: () => void;
}

interface GujaratWorldCanvasProps {
  mode: ExplorationMode;
  onModeChange: (mode: ExplorationMode) => void;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  graphics: GraphicsPreset;
  initialPos?: { x: number; z: number } | null;
  virtualControlsRef: React.RefObject<VirtualControlsState>;
  onTelemetry: (data: WorldTelemetry) => void;
  onMissionStarted: (mission: GujaratMission) => void;
  onMissionCompleted: (mission: GujaratMission) => void;
  onStatusToast: (msg: string) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return true;
  }
}

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.12 },
    uContrast: { value: 1.06 },
    uVignette: { value: 0.24 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Filmic saturation & contrast boost
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col = (col - 0.5) * uContrast + 0.5;

      // Gentle optical lens vignette
      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      col *= 1.0 - dist * uVignette;

      gl_FragColor = vec4(max(col, 0.0), tex.a);
    }
  `,
};

const TIME_PRESETS: Record<
  TimeOfDay,
  {
    fog: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
    bloomStrength: number;
  }
> = {
  dawn: {
    fog: 0xdfb195,
    fogDensity: 0.0019,
    sunColor: 0xffb36b,
    sunIntensity: 2.35,
    sunPos: [180, 68, -90],
    hemiSky: 0x9ec5e8,
    hemiGround: 0x5c4738,
    hemiIntensity: 0.92,
    rimColor: 0xffd6a5,
    rimIntensity: 0.65,
    exposure: 1.08,
    bloomStrength: 0.42,
  },
  day: {
    fog: 0xb6e1f7,
    fogDensity: 0.00145,
    sunColor: 0xfff5e4,
    sunIntensity: 2.95,
    sunPos: [160, 220, 110],
    hemiSky: 0xd0e9ff,
    hemiGround: 0x6b5c43,
    hemiIntensity: 1.08,
    rimColor: 0xbae6fd,
    rimIntensity: 0.55,
    exposure: 1.12,
    bloomStrength: 0.28,
  },
  sunset: {
    fog: 0xc96c51,
    fogDensity: 0.00205,
    sunColor: 0xff8c42,
    sunIntensity: 2.45,
    sunPos: [-210, 48, 70],
    hemiSky: 0x8b6e99,
    hemiGround: 0x452c22,
    hemiIntensity: 0.88,
    rimColor: 0xfb923c,
    rimIntensity: 0.78,
    exposure: 1.08,
    bloomStrength: 0.5,
  },
  night: {
    fog: 0x0f1f3a,
    fogDensity: 0.0022,
    sunColor: 0x8cb4ff,
    sunIntensity: 1.05,
    sunPos: [-120, 180, -140],
    hemiSky: 0x263f66,
    hemiGround: 0x101826,
    hemiIntensity: 0.68,
    rimColor: 0x60a5fa,
    rimIntensity: 0.5,
    exposure: 1.02,
    bloomStrength: 0.68,
  },
};

const MODE_PHYSICS: Record<
  ExplorationMode,
  {
    maxSpeed: number;
    boostSpeed: number;
    turnRate: number;
    kmhFactor: number;
    camDist: number;
    camHeight: number;
  }
> = {
  character: {
    maxSpeed: 12,
    boostSpeed: 21,
    turnRate: 2.8,
    kmhFactor: 1.15,
    camDist: 8.5,
    camHeight: 4.2,
  },
  bike: {
    maxSpeed: 40,
    boostSpeed: 64,
    turnRate: 2.35,
    kmhFactor: 2.4,
    camDist: 11.5,
    camHeight: 5.0,
  },
  auto: {
    maxSpeed: 30,
    boostSpeed: 44,
    turnRate: 2.55,
    kmhFactor: 2.05,
    camDist: 11.8,
    camHeight: 5.4,
  },
  car: {
    maxSpeed: 46,
    boostSpeed: 72,
    turnRate: 2.05,
    kmhFactor: 2.55,
    camDist: 13.5,
    camHeight: 5.8,
  },
  motor: {
    maxSpeed: 50,
    boostSpeed: 78,
    turnRate: 1.85,
    kmhFactor: 2.65,
    camDist: 14.8,
    camHeight: 6.4,
  },
};

export const GujaratWorldCanvas = forwardRef<GujaratWorldHandle, GujaratWorldCanvasProps>(
  function GujaratWorldCanvas(
    {
      mode,
      onModeChange,
      timeOfDay,
      weather,
      graphics,
      initialPos,
      virtualControlsRef,
      onTelemetry,
      onMissionStarted,
      onMissionCompleted,
      onStatusToast,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement>(null);
    const modeRef = useRef<ExplorationMode>(mode);
    const timeRef = useRef<TimeOfDay>(timeOfDay);
    const weatherRef = useRef<WeatherMode>(weather);
    const graphicsRef = useRef<GraphicsPreset>(graphics);

    const callbacksRef = useRef({
      onTelemetry,
      onModeChange,
      onMissionStarted,
      onMissionCompleted,
      onStatusToast,
    });
    callbacksRef.current = {
      onTelemetry,
      onModeChange,
      onMissionStarted,
      onMissionCompleted,
      onStatusToast,
    };

    const startLm = GUJARAT_LANDMARKS[0];
    const [defaultX, defaultZ] = latLngToWorld(startLm.lat, startLm.lng);
    const initX = initialPos ? initialPos.x : defaultX + startLm.spawnOffset[0];
    const initZ = initialPos ? initialPos.z : defaultZ + startLm.spawnOffset[1];

    const simRef = useRef({
      x: initX,
      z: initZ,
      y: getTerrainHeight(initX, initZ),
      vy: 0,
      airborne: false,
      yaw: 0.35,
      speed: 0,
      prevSpeed: 0,
      accelPitch: 0,
      phase: 0,
      camOrbitYaw: 0,
      camOrbitPitch: 0.32,
      camZoomScale: 1,
      camInitialized: false,
      wantedLevel: 0,
      evadeTimer: 0,
      activeMission: null as GujaratMission | null,
      missionTargetX: 0,
      missionTargetZ: 0,
    });

    const envBridgeRef = useRef<{
      applyEnv: (t: TimeOfDay, w: WeatherMode, g: GraphicsPreset) => void;
      interact: () => void;
      toggleVehicle: () => void;
      activateMission: (m: GujaratMission) => void;
    } | null>(null);
    const actorBridgeRef = useRef<{ applyMode: (m: ExplorationMode) => void } | null>(null);

    useEffect(() => {
      modeRef.current = mode;
      actorBridgeRef.current?.applyMode(mode);
    }, [mode]);

    useEffect(() => {
      timeRef.current = timeOfDay;
      weatherRef.current = weather;
      graphicsRef.current = graphics;
      envBridgeRef.current?.applyEnv(timeOfDay, weather, graphics);
    }, [timeOfDay, weather, graphics]);

    useImperativeHandle(ref, () => ({
      teleportTo(lat: number, lng: number, offset: [number, number] = [0, 14]) {
        const [wx, wz] = latLngToWorld(lat, lng);
        const tx = wx + offset[0];
        const tz = wz + offset[1];
        const s = simRef.current;
        s.x = tx;
        s.z = tz;
        s.y = Math.max(0.2, getTerrainHeight(tx, tz));
        s.speed = 0;
        s.yaw = Math.atan2(tx - wx, tz - wz);
        s.camOrbitYaw = 0;
        s.camInitialized = false;
      },
      setWorldPosition(x: number, z: number, yaw = 0.35) {
        const s = simRef.current;
        s.x = x;
        s.z = z;
        s.y = Math.max(0.2, getTerrainHeight(x, z));
        s.speed = 0;
        s.yaw = yaw;
        s.camInitialized = false;
      },
      resetCameraOrbit() {
        simRef.current.camOrbitYaw = 0;
        simRef.current.camOrbitPitch = 0.32;
        simRef.current.camZoomScale = 1;
      },
      triggerInteract() {
        envBridgeRef.current?.interact();
      },
      triggerVehicleToggle() {
        envBridgeRef.current?.toggleVehicle();
      },
      startMission(mission: GujaratMission) {
        envBridgeRef.current?.activateMission(mission);
      },
      clearWanted() {
        simRef.current.wantedLevel = 0;
        simRef.current.evadeTimer = 0;
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = !isSoftwareGl;
      if (!isSoftwareGl) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.85;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        52,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.5,
        1680
      );

      // Three-Point Outdoor Lighting Rig (Warm Sun Key + Cool Hemi Fill + Rim Backlight)
      const hemiLight = new THREE.HemisphereLight(0xd0e9ff, 0x6b5c43, 1.08);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.95);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 520;
      const d = 140;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.025;
      sunLight.shadow.radius = 2.2;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
      scene.add(rimLight);
      scene.add(rimLight.target);

      // Atmospheric Rayleigh/Mie Sky Dome + Drifting Cloud Layer
      const sky = createAtmosphericSky();
      scene.add(sky.group);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures = createProceduralTextureSet(maxAniso);
      const terrain = buildGujaratWorldTerrain(isSoftwareGl, textures);
      scene.add(terrain.group);

      const landmarks = buildAllGujaratLandmarks(textures);
      scene.add(landmarks.group);

      const livingWorld = buildLivingGujaratWorld();
      scene.add(livingWorld.group);

      // Pooled Tire Dust / Monsoon Spray Particle Trail (zero GC churn)
      const DUST_COUNT = 96;
      const dustPositions = new Float32Array(DUST_COUNT * 3);
      for (let i = 0; i < DUST_COUNT; i++) {
        dustPositions[i * 3 + 1] = -999;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
      const dustMat = new THREE.PointsMaterial({
        color: 0xe2d5be,
        size: 0.72,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const dustPoints = new THREE.Points(dustGeo, dustMat);
      dustPoints.frustumCulled = false;
      scene.add(dustPoints);
      let dustCursor = 0;
      let dustSpawnAccum = 0;

      const actorRig = createPlayerActorRig(textures.contactShadow);
      setActiveActorVisibility(actorRig, modeRef.current);
      scene.add(actorRig.group);
      actorBridgeRef.current = {
        applyMode: (m: ExplorationMode) => setActiveActorVisibility(actorRig, m),
      };

      const disposeOnlineAssets = loadOnlineWorldAssets({
        renderer,
        maxAnisotropy: maxAniso,
        isSoftwareGl,
        isDisposed: () => disposed,
        onEnvReady: (envMap) => {
          scene.environment = envMap;
        },
        onTexturesReady: (bundle) => {
          if (bundle.asphaltNormal) {
            terrain.highwayMat.normalMap = bundle.asphaltNormal;
            terrain.highwayMat.normalScale.set(0.75, 0.75);
            terrain.highwayMat.needsUpdate = true;
          }
          if (bundle.asphaltRough) {
            terrain.highwayMat.roughnessMap = bundle.asphaltRough;
            terrain.highwayMat.needsUpdate = true;
          }
          if (bundle.terrainNormal) {
            terrain.terrainMat.normalMap = bundle.terrainNormal;
            terrain.terrainMat.normalScale.set(0.55, 0.55);
            terrain.terrainMat.needsUpdate = true;
          }
          for (const sm of landmarks.sandstoneMats) {
            if (bundle.sandstoneDiff) sm.map = bundle.sandstoneDiff;
            if (bundle.sandstoneNormal) {
              sm.normalMap = bundle.sandstoneNormal;
              sm.normalScale.set(0.85, 0.85);
            }
            if (bundle.sandstoneRough) sm.roughnessMap = bundle.sandstoneRough;
            sm.needsUpdate = true;
          }
        },
        onModelsReady: (bundle) => {
          if (bundle.character) {
            attachOnlineCharacter(actorRig, bundle.character.scene, bundle.character.animations);
          }
          if (bundle.sportsCar) {
            attachOnlineCar(actorRig, bundle.sportsCar.scene, bundle.sportsCar.wheels);
          }
          if (bundle.expeditionTruck) {
            const parkedSardar = livingWorld.parkedVehicles[2] ?? livingWorld.parkedVehicles[1];
            if (parkedSardar) {
              parkedSardar.mesh.clear();
              parkedSardar.mesh.add(bundle.expeditionTruck.scene.clone());
            }
            const [ahmX, ahmZ] = latLngToWorld(startLm.lat, startLm.lng);
            const truckX = ahmX + 17.5;
            const truckZ = ahmZ + 12.5;
            const courierProp = new THREE.Group();
            courierProp.add(bundle.expeditionTruck.scene);
            courierProp.position.set(truckX, getTerrainHeight(truckX, truckZ), truckZ);
            courierProp.rotation.y = 0.35;
            livingWorld.group.add(courierProp);
          }
        },
      });

      // Monsoon Rain Particle Volume
      const RAIN_COUNT = 1600;
      const rainPositions = new Float32Array(RAIN_COUNT * 3);
      for (let i = 0; i < RAIN_COUNT; i++) {
        rainPositions[i * 3] = (Math.random() - 0.5) * 65;
        rainPositions[i * 3 + 1] = Math.random() * 35;
        rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 65;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rainMat = new THREE.PointsMaterial({
        color: 0xcbd5e1,
        size: 0.24,
        transparent: true,
        opacity: 0.55,
      });
      const rainPoints = new THREE.Points(rainGeo, rainMat);
      rainPoints.visible = false;
      scene.add(rainPoints);

      // AAA Post-Processing Pipeline (GPU only: Render + UnrealBloom + Cinematic Grade + ACES Output)
      let composer: EffectComposer | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      let gradePass: ShaderPass | null = null;
      let usePostProcessing = false;

      if (!isSoftwareGl) {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.55, 0.88);
        composer.addPass(bloomPass);
        gradePass = new ShaderPass(CinematicGradeShader);
        composer.addPass(gradePass);
        composer.addPass(new OutputPass());
        usePostProcessing = true;
      }

      const applyEnvironment = (tod: TimeOfDay, w: WeatherMode, g: GraphicsPreset) => {
        const p = TIME_PRESETS[tod];
        const isMonsoon = w === 'monsoon';
        const isMist = w === 'mist';
        const isNightOrSunset = tod === 'night' || tod === 'sunset';

        const fogCol = new THREE.Color(p.fog);
        if (isMonsoon) {
          fogCol.lerp(new THREE.Color(0x475569), 0.7);
        } else if (isMist) {
          fogCol.lerp(new THREE.Color(0xdbeafe), 0.42);
        }
        const fogMult = isMonsoon ? 2.05 : isMist ? 1.85 : g === 'low' ? 1.15 : 1.0;
        scene.fog = new THREE.FogExp2(fogCol.getHex(), p.fogDensity * fogMult);

        sunLight.color.setHex(p.sunColor);
        sunLight.intensity = isMonsoon ? p.sunIntensity * 0.48 : p.sunIntensity;
        hemiLight.color.setHex(p.hemiSky);
        hemiLight.groundColor.setHex(p.hemiGround);
        hemiLight.intensity = isMonsoon ? p.hemiIntensity * 0.85 : p.hemiIntensity;
        rimLight.color.setHex(p.rimColor);
        rimLight.intensity = isMonsoon ? p.rimIntensity * 0.45 : p.rimIntensity;
        scene.environmentIntensity = tod === 'night' ? 0.52 : isMonsoon ? 0.65 : 0.92;
        renderer.toneMappingExposure = p.exposure;

        // Wet road reflections & night city skyline glow
        terrain.highwayMat.roughness = isMonsoon ? 0.12 : 0.72;
        terrain.highwayMat.metalness = isMonsoon ? 0.3 : 0.08;
        terrain.highwayMat.clearcoat = isMonsoon ? 0.92 : 0.0;
        terrain.terrainMat.roughness = isMonsoon ? 0.44 : 0.86;
        terrain.wetnessUniform.value = isMonsoon ? 1.0 : 0.0;

        terrain.streetlightBulbMat.emissiveIntensity =
          tod === 'night' ? 3.2 : tod === 'sunset' ? 2.0 : 0.2;
        if (terrain.towerMat) {
          terrain.towerMat.emissiveIntensity =
            tod === 'night' ? 1.55 : tod === 'sunset' ? 0.9 : 0.0;
        }
        if (terrain.polMat) {
          terrain.polMat.emissiveIntensity =
            tod === 'night' ? 1.4 : tod === 'sunset' ? 0.8 : 0.0;
        }
        for (const gm of landmarks.glowMats) {
          gm.emissiveIntensity = isNightOrSunset ? 1.85 : 0.65;
        }

        dustMat.color.setHex(isMonsoon ? 0xcbd5e1 : 0xd6c3a5);
        rainPoints.visible = isMonsoon && g !== 'low';

        if (bloomPass) {
          bloomPass.strength = isMonsoon ? p.bloomStrength * 0.75 : p.bloomStrength;
          bloomPass.enabled = g !== 'low';
        }
        if (gradePass) {
          gradePass.uniforms.uSaturation.value = isMonsoon ? 0.96 : tod === 'sunset' ? 1.18 : 1.12;
          gradePass.uniforms.uContrast.value = tod === 'night' ? 1.09 : 1.05;
        }

        // Graphics Preset Scaling
        if (isSoftwareGl) {
          renderer.setPixelRatio(1);
          renderer.shadowMap.enabled = false;
          usePostProcessing = false;
        } else if (g === 'low') {
          renderer.setPixelRatio(1);
          renderer.shadowMap.enabled = false;
          sunLight.castShadow = false;
          usePostProcessing = false;
        } else if (g === 'medium') {
          const pr = Math.min(window.devicePixelRatio, 1.35);
          renderer.setPixelRatio(pr);
          composer?.setPixelRatio(pr);
          renderer.shadowMap.enabled = true;
          sunLight.castShadow = true;
          usePostProcessing = Boolean(composer);
        } else {
          const pr = Math.min(window.devicePixelRatio, 2);
          renderer.setPixelRatio(pr);
          composer?.setPixelRatio(pr);
          renderer.shadowMap.enabled = true;
          sunLight.castShadow = true;
          usePostProcessing = Boolean(composer);
        }
      };

      const activateMission = (mission: GujaratMission) => {
        const targetLm = GUJARAT_LANDMARKS.find((l) => l.id === mission.targetLandmarkId);
        if (!targetLm) return;
        const [tx, tz] = latLngToWorld(targetLm.lat, targetLm.lng);
        const ty = getTerrainHeight(tx, tz);
        simRef.current.activeMission = mission;
        simRef.current.missionTargetX = tx;
        simRef.current.missionTargetZ = tz;
        livingWorld.missionBeacon.position.set(tx, ty + 11, tz);
        livingWorld.missionBeacon.visible = true;
        callbacksRef.current.onMissionStarted(mission);
        callbacksRef.current.onStatusToast(`Mission Started: ${mission.title} -> Drive to ${targetLm.city}`);
      };

      const handleInteract = () => {
        const s = simRef.current;
        for (const npc of livingWorld.missionNpcs) {
          if (Math.hypot(npc.x - s.x, npc.z - s.z) < 7.5) {
            activateMission(npc.mission);
            return;
          }
        }
        for (const door of livingWorld.doors) {
          if (Math.hypot(door.x - s.x, door.z - s.z) < 7.5) {
            door.isOpen = !door.isOpen;
            callbacksRef.current.onStatusToast(
              door.isOpen ? `Entered ${door.label}` : `Closed ${door.label}`
            );
            return;
          }
        }
      };

      const handleVehicleToggle = () => {
        const s = simRef.current;
        if (modeRef.current !== 'character') {
          s.x += Math.cos(s.yaw) * 2.2;
          s.z -= Math.sin(s.yaw) * 2.2;
          s.speed = 0;
          callbacksRef.current.onModeChange('character');
          callbacksRef.current.onStatusToast('Exited vehicle onto foot');
          return;
        }
        let bestDist = 8.0;
        let bestVehicle: (typeof livingWorld.parkedVehicles)[number] | null = null;
        for (const pv of livingWorld.parkedVehicles) {
          const d = Math.hypot(pv.x - s.x, pv.z - s.z);
          if (d < bestDist) {
            bestDist = d;
            bestVehicle = pv;
          }
        }
        if (bestVehicle) {
          s.x = bestVehicle.x;
          s.z = bestVehicle.z;
          s.yaw = bestVehicle.yaw;
          s.speed = 0;
          callbacksRef.current.onModeChange(bestVehicle.mode);
          callbacksRef.current.onStatusToast(`Entered ${bestVehicle.label}`);
        } else {
          callbacksRef.current.onModeChange('bike');
        }
      };

      applyEnvironment(timeRef.current, weatherRef.current, graphicsRef.current);
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      envBridgeRef.current = {
        applyEnv: applyEnvironment,
        interact: handleInteract,
        toggleVehicle: handleVehicleToggle,
        activateMission,
      };

      const keys = new Set<string>();
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        keys.add(e.code);
        if (e.code === 'KeyE') {
          handleInteract();
        } else if (e.code === 'KeyF') {
          handleVehicleToggle();
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys.delete(e.code);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      let dragging = false;
      let lastPointerX = 0;
      let lastPointerY = 0;
      const domEl = renderer.domElement;

      const onContextLost = (e: Event) => {
        e.preventDefault();
        callbacksRef.current.onStatusToast('Graphics context paused — restoring...');
      };
      const onContextRestored = () => {
        applyEnvironment(timeRef.current, weatherRef.current, graphicsRef.current);
      };
      domEl.addEventListener('webglcontextlost', onContextLost);
      domEl.addEventListener('webglcontextrestored', onContextRestored);

      const onPointerDown = (e: PointerEvent) => {
        dragging = true;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        domEl.setPointerCapture(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        simRef.current.camOrbitYaw -= dx * 0.0065;
        simRef.current.camOrbitPitch = THREE.MathUtils.clamp(
          simRef.current.camOrbitPitch + dy * 0.005,
          0.08,
          1.15
        );
      };
      const onPointerUp = (e: PointerEvent) => {
        dragging = false;
        if (domEl.hasPointerCapture(e.pointerId)) {
          domEl.releasePointerCapture(e.pointerId);
        }
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        simRef.current.camZoomScale = THREE.MathUtils.clamp(
          simRef.current.camZoomScale + e.deltaY * 0.0008,
          0.55,
          2.8
        );
      };

      domEl.addEventListener('pointerdown', onPointerDown);
      domEl.addEventListener('pointermove', onPointerMove);
      domEl.addEventListener('pointerup', onPointerUp);
      domEl.addEventListener('pointercancel', onPointerUp);
      domEl.addEventListener('wheel', onWheel, { passive: false });

      const onResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer?.setSize(w, h);
        bloomPass?.resolution.set(w, h);
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(container);

      const _up = new THREE.Vector3(0, 1, 0);
      const _normal = new THREE.Vector3(0, 1, 0);
      const _sunDir = new THREE.Vector3(0.5, 0.7, 0.3).normalize();
      const _alignQuat = new THREE.Quaternion();
      const _yawQuat = new THREE.Quaternion();
      const _desiredCamPos = new THREE.Vector3();
      const _lookTarget = new THREE.Vector3();

      const gl = renderer.getContext();
      const hasFence = isSoftwareGl && 'fenceSync' in gl;
      const afterDraw = (fn: () => void): number => {
        if (!isSoftwareGl) return requestAnimationFrame(fn);
        if (!hasFence) return window.setTimeout(fn, 80);
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) return;
          if (sync && gl2.clientWaitSync(sync, 0, 0) === gl2.TIMEOUT_EXPIRED) {
            timerId = window.setTimeout(poll, 16);
          } else {
            if (sync) gl2.deleteSync(sync);
            timerId = window.setTimeout(fn, 80);
          }
        };
        return window.setTimeout(poll, 32);
      };

      let disposed = false;
      let timerId = 0;
      let prevTime = performance.now();
      let telemetryTimer = 0;
      let worldElapsed = 0;

      const tick = () => {
        if (disposed) return;

        const now = performance.now();
        const dt = Math.min(0.06, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        worldElapsed += dt;

        const s = simRef.current;
        const activeMode = modeRef.current;
        const phys = MODE_PHYSICS[activeMode];
        const vCtrl = virtualControlsRef.current;

        const throttle =
          (keys.has('KeyW') || keys.has('ArrowUp') || vCtrl?.forward ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') || vCtrl?.backward ? 1 : 0);
        const steer =
          (keys.has('KeyA') || keys.has('ArrowLeft') || vCtrl?.left ? 1 : 0) -
          (keys.has('KeyD') || keys.has('ArrowRight') || vCtrl?.right ? 1 : 0);
        const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(vCtrl?.boost);
        const spacePressed = keys.has('Space');
        const braking = activeMode !== 'character' && spacePressed;

        const highwayDist = distanceToNearestHighway(s.x, s.z);
        const onHighway = highwayDist < 2.2;
        const highwayBonus = onHighway ? 1.24 : 1.0;
        const rainSlip = weatherRef.current === 'monsoon' ? 0.92 : 1.0;

        const topSpeed = (boost ? phys.boostSpeed : phys.maxSpeed) * highwayBonus * rainSlip;
        s.prevSpeed = s.speed;

        if (braking) {
          s.speed = THREE.MathUtils.damp(s.speed, 0, 8, dt);
        } else if (throttle !== 0) {
          const targetSpd = throttle > 0 ? topSpeed : -phys.maxSpeed * 0.42;
          s.speed = THREE.MathUtils.damp(s.speed, targetSpd, 4.2, dt);
        } else {
          s.speed = THREE.MathUtils.damp(s.speed, 0, 4.5, dt);
        }

        const speedDelta = (s.speed - s.prevSpeed) / Math.max(0.01, dt);
        const rawPitch = THREE.MathUtils.clamp(-speedDelta * 0.0022, -0.075, 0.075);
        s.accelPitch = THREE.MathUtils.damp(s.accelPitch, rawPitch, 8, dt);

        if (steer !== 0) {
          const speedRatio =
            activeMode === 'character'
              ? 1
              : Math.max(0.28, Math.min(1, Math.abs(s.speed) / 10));
          const dirSign = s.speed < -0.5 ? -1 : 1;
          s.yaw += steer * phys.turnRate * speedRatio * dirSign * dt;
        }

        if (!dragging && Math.abs(s.speed) > 1.5) {
          s.camOrbitYaw = THREE.MathUtils.damp(s.camOrbitYaw, 0, 1.4, dt);
        }

        const dx = -Math.sin(s.yaw) * s.speed * dt;
        const dz = -Math.cos(s.yaw) * s.speed * dt;
        const nextX = THREE.MathUtils.clamp(s.x + dx, -WORLD_WIDTH * 0.47, WORLD_WIDTH * 0.47);
        const nextZ = THREE.MathUtils.clamp(s.z + dz, -WORLD_DEPTH * 0.47, WORLD_DEPTH * 0.47);

        const nextCoast = distanceToNearestCoast(nextX, nextZ);
        if (nextCoast.inside || nextCoast.dist < 2.5) {
          s.x = nextX;
          s.z = nextZ;
        } else {
          const tryX = distanceToNearestCoast(nextX, s.z);
          const tryZ = distanceToNearestCoast(s.x, nextZ);
          if (tryX.inside || tryX.dist < 2.5) {
            s.x = nextX;
          } else if (tryZ.inside || tryZ.dist < 2.5) {
            s.z = nextZ;
          } else {
            s.speed *= -0.2;
          }
        }

        const groundY = getTerrainHeight(s.x, s.z);
        if (activeMode === 'character') {
          if (spacePressed && !s.airborne) {
            s.vy = 9.5;
            s.airborne = true;
          }
          if (s.airborne) {
            s.vy -= 24 * dt;
            s.y += s.vy * dt;
            if (s.y <= groundY) {
              s.y = groundY;
              s.vy = 0;
              s.airborne = false;
            }
          } else {
            s.y = THREE.MathUtils.damp(s.y, groundY, 16, dt);
          }
        } else {
          s.airborne = false;
          s.vy = 0;
          s.y = THREE.MathUtils.damp(s.y, groundY, 16, dt);
        }

        const strideFreq = activeMode === 'character' ? Math.max(1.5, Math.abs(s.speed) * 0.85) : 6;
        s.phase += strideFreq * dt;

        const eps = 1.6;
        const hL = getTerrainHeight(s.x - eps, s.z);
        const hR = getTerrainHeight(s.x + eps, s.z);
        const hD = getTerrainHeight(s.x, s.z - eps);
        const hU = getTerrainHeight(s.x, s.z + eps);
        if (activeMode === 'character') {
          _normal.set(0, 1, 0);
        } else {
          _normal.set(hL - hR, 2 * eps, hD - hU).normalize();
        }

        _alignQuat.setFromUnitVectors(_up, _normal);
        _yawQuat.setFromAxisAngle(_up, s.yaw);
        actorRig.group.position.set(s.x, s.y, s.z);
        actorRig.group.quaternion.copy(_alignQuat).multiply(_yawQuat);

        // Keep contact shadow flush on terrain even while character jumps
        actorRig.contactShadowMesh.position.y = groundY - s.y + 0.04;
        const airHeight = Math.max(0, s.y - groundY);
        (actorRig.contactShadowMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0.18,
          0.75 - airHeight * 0.14
        );

        const isNightOrSunset = timeRef.current === 'night' || timeRef.current === 'sunset';
        updateActorAnimation(
          actorRig,
          activeMode,
          s.speed,
          s.accelPitch,
          steer,
          s.phase,
          s.airborne,
          braking || throttle < 0,
          isNightOrSunset,
          dt
        );

        // Tire dust / monsoon spray particles
        if (
          activeMode !== 'character' &&
          Math.abs(s.speed) > 12 &&
          (!onHighway || weatherRef.current === 'monsoon')
        ) {
          dustSpawnAccum += dt;
          if (dustSpawnAccum > 0.03) {
            dustSpawnAccum = 0;
            const dArr = dustGeo.attributes.position as THREE.BufferAttribute;
            const backX = s.x + Math.sin(s.yaw) * 1.45 + (Math.random() - 0.5) * 0.95;
            const backZ = s.z + Math.cos(s.yaw) * 1.45 + (Math.random() - 0.5) * 0.95;
            dArr.setXYZ(dustCursor, backX, s.y + 0.35 + Math.random() * 0.35, backZ);
            dArr.needsUpdate = true;
            dustCursor = (dustCursor + 1) % DUST_COUNT;
          }
        }

        // Drive GPU shader time (ocean waves, wind-swaying trees, scrolling normal ripples)
        terrain.shaderTimeUniform.value = worldElapsed;
        textures.waterNormal.offset.x = (textures.waterNormal.offset.x + dt * 0.036) % 1;
        textures.waterNormal.offset.y = (textures.waterNormal.offset.y + dt * 0.024) % 1;

        const sunOffset = TIME_PRESETS[timeRef.current].sunPos;
        _sunDir.set(sunOffset[0], sunOffset[1], sunOffset[2]).normalize();
        sky.update(dt, worldElapsed, s.x, s.z, timeRef.current, weatherRef.current, _sunDir);

        sunLight.position.set(s.x + sunOffset[0], s.y + sunOffset[1], s.z + sunOffset[2]);
        sunLight.target.position.set(s.x, s.y, s.z);
        rimLight.position.set(s.x - sunOffset[0] * 0.65, s.y + 85, s.z - sunOffset[2] * 0.65);
        rimLight.target.position.set(s.x, s.y, s.z);

        const livingState = livingWorld.update(
          dt,
          worldElapsed,
          s.x,
          s.y,
          s.z,
          s.speed,
          activeMode,
          s.wantedLevel,
          () => {
            s.speed *= -0.3;
            if (s.wantedLevel === 0) {
              s.wantedLevel = 1;
              s.evadeTimer = 0;
              callbacksRef.current.onStatusToast('1-Star Police Pursuit! Outrun Gujarat Police');
            }
          }
        );

        if (s.wantedLevel > 0) {
          if (livingState.nearestPoliceDist > 55) {
            s.evadeTimer += dt;
            if (s.evadeTimer >= 10) {
              s.wantedLevel = 0;
              s.evadeTimer = 0;
              callbacksRef.current.onStatusToast('Police pursuit evaded');
            }
          } else {
            s.evadeTimer = 0;
          }
        }

        if (s.activeMission) {
          const dMission = Math.hypot(s.missionTargetX - s.x, s.missionTargetZ - s.z);
          if (dMission < 12) {
            const done = s.activeMission;
            s.activeMission = null;
            livingWorld.missionBeacon.visible = false;
            callbacksRef.current.onMissionCompleted(done);
          }
        }

        if (rainPoints.visible) {
          rainPoints.position.set(s.x, s.y, s.z);
          const posArr = rainGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < RAIN_COUNT; i++) {
            let py = posArr.getY(i) - 34 * dt;
            if (py < 0) py = 35;
            posArr.setY(i, py);
          }
          posArr.needsUpdate = true;
        }

        for (const r of landmarks.rotors) {
          r.rotor.rotation.z += r.speed * dt;
        }
        const beaconPulse = 1 + Math.sin(worldElapsed * 2.2) * 0.04;
        for (const b of landmarks.beacons) {
          b.scale.set(beaconPulse, 1, beaconPulse);
        }

        const totalCamYaw = s.yaw + s.camOrbitYaw;
        const dist = phys.camDist * s.camZoomScale;
        const horizDist = Math.cos(s.camOrbitPitch) * dist;
        const vertOffset = Math.sin(s.camOrbitPitch) * dist + phys.camHeight * 0.35;

        const targetCamX = s.x + Math.sin(totalCamYaw) * horizDist;
        const targetCamZ = s.z + Math.cos(totalCamYaw) * horizDist;
        const camGroundFloor = Math.max(0.8, getTerrainHeight(targetCamX, targetCamZ) + 1.4);
        const targetCamY = Math.max(camGroundFloor, s.y + vertOffset);

        _desiredCamPos.set(targetCamX, targetCamY, targetCamZ);
        if (!s.camInitialized) {
          camera.position.copy(_desiredCamPos);
          s.camInitialized = true;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 7.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 7.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 7.5, dt);
        }

        _lookTarget.set(
          s.x - Math.sin(s.yaw) * Math.min(2.2, Math.abs(s.speed) * 0.04),
          s.y + (activeMode === 'character' ? 1.55 : 1.25),
          s.z - Math.cos(s.yaw) * Math.min(2.2, Math.abs(s.speed) * 0.04)
        );
        camera.lookAt(_lookTarget);

        const targetFov = 52 + Math.min(14, Math.abs(s.speed) * 0.17);
        if (Math.abs(camera.fov - targetFov) > 0.08) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
          camera.updateProjectionMatrix();
        }

        if (usePostProcessing && composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }

        telemetryTimer += dt;
        if (telemetryTimer >= 0.1) {
          telemetryTimer = 0;

          let nearbyPrompt: string | null = null;
          for (const npc of livingWorld.missionNpcs) {
            if (Math.hypot(npc.x - s.x, npc.z - s.z) < 7.5) {
              nearbyPrompt = `[E] Start "${npc.mission.title}" (+₹${npc.mission.rewardInr})`;
              break;
            }
          }
          if (!nearbyPrompt) {
            for (const door of livingWorld.doors) {
              if (Math.hypot(door.x - s.x, door.z - s.z) < 7.5) {
                nearbyPrompt = door.isOpen
                  ? `[E] Close ${door.label}`
                  : `[E] Open & Enter ${door.label}`;
                break;
              }
            }
          }
          if (!nearbyPrompt && activeMode === 'character') {
            for (const pv of livingWorld.parkedVehicles) {
              if (Math.hypot(pv.x - s.x, pv.z - s.z) < 8.0) {
                nearbyPrompt = `[F] Drive ${pv.label}`;
                break;
              }
            }
          } else if (!nearbyPrompt && activeMode !== 'character') {
            nearbyPrompt = null;
          }

          const { lat, lng } = worldToLatLng(s.x, s.z);
          const nearest = findNearestLandmark(s.x, s.z);
          const headingDeg = (((-s.yaw * 180) / Math.PI) % 360 + 360) % 360;
          callbacksRef.current.onTelemetry({
            x: s.x,
            z: s.z,
            lat,
            lng,
            altitude: Math.round(Math.max(0, s.y * 42)),
            speedKmh: Math.round(Math.abs(s.speed) * phys.kmhFactor),
            headingDeg: Math.round(headingDeg),
            region: getRegionLabelAt(lat, lng),
            nearestLandmark: nearest.landmark,
            nearestDistanceKm: Number((nearest.distanceUnits * 0.58).toFixed(1)),
            onHighway,
            nearbyPrompt,
            wantedLevel: s.wantedLevel,
            policeBlips: livingState.policeBlips,
            activeMissionId: s.activeMission?.id ?? null,
          });
        }

        timerId = afterDraw(tick);
      };

      timerId = afterDraw(tick);

      return () => {
        disposed = true;
        if (isSoftwareGl) {
          window.clearTimeout(timerId);
        } else {
          cancelAnimationFrame(timerId);
        }
        ro.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        domEl.removeEventListener('webglcontextlost', onContextLost);
        domEl.removeEventListener('webglcontextrestored', onContextRestored);
        domEl.removeEventListener('pointerdown', onPointerDown);
        domEl.removeEventListener('pointermove', onPointerMove);
        domEl.removeEventListener('pointerup', onPointerUp);
        domEl.removeEventListener('pointercancel', onPointerUp);
        domEl.removeEventListener('wheel', onWheel);

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m) continue;
              m.dispose();
            }
          }
        });
        sky.dispose();
        composer?.dispose();
        disposeOnlineAssets();
        envRT.dispose();
        textures.dispose();
        renderer.dispose();
        envBridgeRef.current = null;
        actorBridgeRef.current = null;
      };
    }, [virtualControlsRef]);

    return (
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing select-none touch-none"
        aria-label="Interactive Gujarat Open World"
      />
    );
  }
);

export { GUJARAT_MISSIONS };
