import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export interface OnlineTextureBundle {
  asphaltNormal?: THREE.Texture;
  asphaltRough?: THREE.Texture;
  sandstoneDiff?: THREE.Texture;
  sandstoneNormal?: THREE.Texture;
  sandstoneRough?: THREE.Texture;
  terrainNormal?: THREE.Texture;
  envTexture?: THREE.Texture;
}

export interface OnlineModelBundle {
  character?: {
    scene: THREE.Group;
    animations: THREE.AnimationClip[];
  };
  sportsCar?: {
    scene: THREE.Group;
    wheels: THREE.Object3D[];
  };
  expeditionTruck?: {
    scene: THREE.Group;
  };
}

interface PolyHavenFilesResponse {
  hdri?: Record<string, { hdr?: { url?: string } }>;
  Diffuse?: Record<string, { jpg?: { url?: string } }>;
  nor_gl?: Record<string, { jpg?: { url?: string } }>;
  Rough?: Record<string, { jpg?: { url?: string } }>;
}

const SOLDIER_GLB_URL =
  'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';
const FERRARI_GLB_URL =
  'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/ferrari.glb';
const MILK_TRUCK_GLB_URL =
  'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb';

async function fetchPolyHavenUrls(assetId: string): Promise<PolyHavenFilesResponse | null> {
  try {
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://api.polyhaven.com/files/${assetId}`, {
      signal: controller.signal,
    });
    window.clearTimeout(tid);
    if (!res.ok) return null;
    return (await res.json()) as PolyHavenFilesResponse;
  } catch {
    return null;
  }
}

function loadTextureAsync(
  loader: THREE.TextureLoader,
  url: string,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): Promise<THREE.Texture | undefined> {
  return new Promise((resolve) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.anisotropy = Math.min(16, maxAnisotropy);
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(undefined)
    );
  });
}

export interface OnlineAssetLoadOptions {
  renderer: THREE.WebGLRenderer;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  isDisposed: () => boolean;
  onTexturesReady: (bundle: OnlineTextureBundle) => void;
  onModelsReady: (bundle: OnlineModelBundle) => void;
  onEnvReady: (envMap: THREE.Texture) => void;
}

export function loadOnlineWorldAssets(opts: OnlineAssetLoadOptions): () => void {
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/');

  const gltfLoader = new GLTFLoader();
  gltfLoader.setCrossOrigin('anonymous');
  gltfLoader.setDRACOLoader(dracoLoader);

  const rgbeLoader = new RGBELoader();
  rgbeLoader.setCrossOrigin('anonymous');

  const loadedDisposables: THREE.Texture[] = [];

  // 1. Online Poly Haven CC0 1K HDRI Sky Environment (Kloofendal PureSky)
  if (!opts.isSoftwareGl) {
    void fetchPolyHavenUrls('kloofendal_48d_partly_cloudy_puresky').then((files) => {
      if (opts.isDisposed() || !files) return;
      const hdrUrl = files.hdri?.['1k']?.hdr?.url;
      if (!hdrUrl) return;
      rgbeLoader.load(
        hdrUrl,
        (hdrTex) => {
          if (opts.isDisposed()) {
            hdrTex.dispose();
            return;
          }
          const pmrem = new THREE.PMREMGenerator(opts.renderer);
          pmrem.compileEquirectangularShader();
          const envRT = pmrem.fromEquirectangular(hdrTex);
          hdrTex.dispose();
          pmrem.dispose();
          loadedDisposables.push(envRT.texture);
          opts.onEnvReady(envRT.texture);
        },
        undefined,
        () => {}
      );
    });
  }

  // 2. Online Poly Haven CC0 1K Photoscanned PBR Textures
  void Promise.all([
    fetchPolyHavenUrls('asphalt_02'),
    fetchPolyHavenUrls('sandstone_blocks_05'),
    fetchPolyHavenUrls('coast_sand_rocks_02'),
  ]).then(async ([asphaltFiles, sandstoneFiles, terrainFiles]) => {
    if (opts.isDisposed()) return;
    const tasks: Array<Promise<void>> = [];
    const bundle: OnlineTextureBundle = {};

    if (asphaltFiles) {
      const norUrl = asphaltFiles.nor_gl?.['1k']?.jpg?.url;
      const roughUrl = asphaltFiles.Rough?.['1k']?.jpg?.url;
      if (norUrl) {
        tasks.push(
          loadTextureAsync(texLoader, norUrl, false, 1, 1, opts.maxAnisotropy).then((t) => {
            if (t) {
              loadedDisposables.push(t);
              bundle.asphaltNormal = t;
            }
          })
        );
      }
      if (roughUrl) {
        tasks.push(
          loadTextureAsync(texLoader, roughUrl, false, 1, 1, opts.maxAnisotropy).then((t) => {
            if (t) {
              loadedDisposables.push(t);
              bundle.asphaltRough = t;
            }
          })
        );
      }
    }

    if (sandstoneFiles) {
      const diffUrl = sandstoneFiles.Diffuse?.['1k']?.jpg?.url;
      const norUrl = sandstoneFiles.nor_gl?.['1k']?.jpg?.url;
      const roughUrl = sandstoneFiles.Rough?.['1k']?.jpg?.url;
      if (diffUrl) {
        tasks.push(
          loadTextureAsync(texLoader, diffUrl, true, 2, 2, opts.maxAnisotropy).then((t) => {
            if (t) {
              loadedDisposables.push(t);
              bundle.sandstoneDiff = t;
            }
          })
        );
      }
      if (norUrl) {
        tasks.push(
          loadTextureAsync(texLoader, norUrl, false, 2, 2, opts.maxAnisotropy).then((t) => {
            if (t) {
              loadedDisposables.push(t);
              bundle.sandstoneNormal = t;
            }
          })
        );
      }
      if (roughUrl) {
        tasks.push(
          loadTextureAsync(texLoader, roughUrl, false, 2, 2, opts.maxAnisotropy).then((t) => {
            if (t) {
              loadedDisposables.push(t);
              bundle.sandstoneRough = t;
            }
          })
        );
      }
    }

    if (terrainFiles) {
      const norUrl = terrainFiles.nor_gl?.['1k']?.jpg?.url;
      if (norUrl) {
        tasks.push(
          loadTextureAsync(texLoader, norUrl, false, 52, 46, opts.maxAnisotropy).then((t) => {
            if (t) {
              loadedDisposables.push(t);
              bundle.terrainNormal = t;
            }
          })
        );
      }
    }

    await Promise.all(tasks);
    if (!opts.isDisposed() && Object.keys(bundle).length > 0) {
      opts.onTexturesReady(bundle);
    }
  });

  // 3. Online GLB 3D Character (Animated Soldier) + Sports Car (Ferrari) + Expedition Truck
  const loadGltfSafe = (url: string) =>
    new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>> | null>((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => resolve(gltf),
        undefined,
        () => resolve(null)
      );
    });

  void Promise.all([
    loadGltfSafe(SOLDIER_GLB_URL),
    loadGltfSafe(FERRARI_GLB_URL),
    loadGltfSafe(MILK_TRUCK_GLB_URL),
  ]).then(([soldierGltf, ferrariGltf, truckGltf]) => {
    if (opts.isDisposed()) return;
    const bundle: OnlineModelBundle = {};

    if (soldierGltf) {
      const root = soldierGltf.scene;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      // Normalize height to ~1.85m grounded at y=0
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.85 / Math.max(0.1, size.y);
      root.scale.setScalar(scale);
      box.setFromObject(root);
      root.position.y -= box.min.y;
      bundle.character = { scene: root, animations: soldierGltf.animations };
    }

    if (ferrariGltf) {
      const carRoot = ferrariGltf.scene;
      const bodyObj = carRoot.getObjectByName('body');
      if (bodyObj instanceof THREE.Mesh) {
        bodyObj.material = new THREE.MeshPhysicalMaterial({
          color: 0xdc2626,
          metalness: 0.9,
          roughness: 0.25,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        });
      }
      const glassObj = carRoot.getObjectByName('glass');
      if (glassObj instanceof THREE.Mesh) {
        glassObj.material = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          metalness: 0.25,
          roughness: 0.05,
          transmission: opts.isSoftwareGl ? 0 : 0.85,
          transparent: true,
          opacity: opts.isSoftwareGl ? 0.42 : 1,
        });
      }
      carRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      // Normalize scale to ~4.1m length and ground flush at y=0
      const box = new THREE.Box3().setFromObject(carRoot);
      const size = box.getSize(new THREE.Vector3());
      const scale = 4.1 / Math.max(0.1, Math.max(size.x, size.z));
      carRoot.scale.setScalar(scale);
      box.setFromObject(carRoot);
      const center = box.getCenter(new THREE.Vector3());
      carRoot.position.set(-center.x, -box.min.y, -center.z);

      const wheels: THREE.Object3D[] = [];
      for (const wName of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
        const w = carRoot.getObjectByName(wName);
        if (w) wheels.push(w);
      }
      bundle.sportsCar = { scene: carRoot, wheels };
    }

    if (truckGltf) {
      const truckRoot = truckGltf.scene;
      truckRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      const box = new THREE.Box3().setFromObject(truckRoot);
      const size = box.getSize(new THREE.Vector3());
      const scale = 4.4 / Math.max(0.1, Math.max(size.x, size.z));
      truckRoot.scale.setScalar(scale);
      // CesiumMilkTruck faces +X natively -> rotate +90deg around Y so front faces -Z
      truckRoot.rotation.y = Math.PI / 2;
      box.setFromObject(truckRoot);
      const center = box.getCenter(new THREE.Vector3());
      truckRoot.position.set(-center.x, -box.min.y, -center.z);
      bundle.expeditionTruck = { scene: truckRoot };
    }

    if (bundle.character || bundle.sportsCar || bundle.expeditionTruck) {
      opts.onModelsReady(bundle);
    }
  });

  return () => {
    dracoLoader.dispose();
    for (const t of loadedDisposables) {
      t.dispose();
    }
  };
}
