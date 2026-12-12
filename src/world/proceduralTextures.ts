import * as THREE from 'three';

export interface ProceduralTextureSet {
  terrainAlbedo: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  highwayAlbedo: THREE.CanvasTexture;
  highwayBump: THREE.CanvasTexture;
  highwayRoughness: THREE.CanvasTexture;
  facadeModernAlbedo: THREE.CanvasTexture;
  facadeModernBump: THREE.CanvasTexture;
  facadeModernEmissive: THREE.CanvasTexture;
  facadePolAlbedo: THREE.CanvasTexture;
  facadePolEmissive: THREE.CanvasTexture;
  sandstoneAlbedo: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(16, maxAnisotropy);
  return tex;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  // 1. High-Res Terrain Micro-Detail & Bump (multi-scale grain + sediment striations)
  const [tAlbC, tAlb] = makeCanvas(512, 512);
  const [tBmpC, tBmp] = makeCanvas(512, 512);
  tAlb.fillStyle = '#e5e7eb';
  tAlb.fillRect(0, 0, 512, 512);
  tBmp.fillStyle = '#808080';
  tBmp.fillRect(0, 0, 512, 512);

  // Subtle organic ground blotches
  for (let i = 0; i < 240; i++) {
    const x = ((Math.sin(i * 31.7) * 43758.54) % 1 + 1) % 1 * 512;
    const y = ((Math.sin(i * 91.3) * 28473.19) % 1 + 1) % 1 * 512;
    const rad = 14 + (i % 24);
    const v = 212 + (i % 34);
    tAlb.fillStyle = `rgba(${v},${v},${v},0.22)`;
    tAlb.beginPath();
    tAlb.arc(x, y, rad, 0, Math.PI * 2);
    tAlb.fill();
  }

  for (let i = 0; i < 14000; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 512;
    const y = ((Math.sin(i * 78.233) * 28473.1941) % 1 + 1) % 1 * 512;
    const r = 0.8 + (i % 4) * 0.7;
    const shade = 198 + (i % 54);
    tAlb.fillStyle = `rgb(${shade},${shade},${shade})`;
    tAlb.fillRect(x, y, r, r);

    const bShade = 84 + (i % 86);
    tBmp.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    tBmp.fillRect(x, y, r * 1.4, r * 1.4);
  }

  // 2. Crisp Indian Highway Asphalt (1024x512 Albedo + Bump + Roughness for wet/dry sheen)
  const [hAlbC, hAlb] = makeCanvas(1024, 512);
  const [hBmpC, hBmp] = makeCanvas(1024, 512);
  const [hRghC, hRgh] = makeCanvas(1024, 512);
  hAlb.fillStyle = '#2c3647';
  hAlb.fillRect(0, 0, 1024, 512);
  hBmp.fillStyle = '#808080';
  hBmp.fillRect(0, 0, 1024, 512);
  hRgh.fillStyle = '#c8c8c8';
  hRgh.fillRect(0, 0, 1024, 512);

  // Gravel shoulder edges
  hAlb.fillStyle = '#645c50';
  hAlb.fillRect(0, 0, 1024, 18);
  hAlb.fillRect(0, 494, 1024, 18);
  hBmp.fillStyle = '#a8a8a8';
  hBmp.fillRect(0, 0, 1024, 18);
  hBmp.fillRect(0, 494, 1024, 18);

  // Fine mineral asphalt speckle
  for (let i = 0; i < 12000; i++) {
    const x = (i * 113) % 1024;
    const y = 18 + ((i * 227) % 476);
    const g = 36 + (i % 42);
    hAlb.fillStyle = `rgb(${g},${g + 5},${g + 12})`;
    hAlb.fillRect(x, y, 2, 2);
    const b = 98 + (i % 56);
    hBmp.fillStyle = `rgb(${b},${b},${b})`;
    hBmp.fillRect(x, y, 2, 2);
  }

  // Polished tire wear tracks (darker albedo, smoother roughness)
  hAlb.fillStyle = 'rgba(15, 23, 42, 0.34)';
  hAlb.fillRect(0, 88, 1024, 104);
  hAlb.fillRect(0, 320, 1024, 104);
  hRgh.fillStyle = '#6e6e6e';
  hRgh.fillRect(0, 88, 1024, 104);
  hRgh.fillRect(0, 320, 1024, 104);

  // Crisp white shoulder edge lines
  hAlb.fillStyle = '#f1f5f9';
  hAlb.fillRect(0, 26, 1024, 14);
  hAlb.fillRect(0, 472, 1024, 14);
  hRgh.fillStyle = '#909090';
  hRgh.fillRect(0, 26, 1024, 14);
  hRgh.fillRect(0, 472, 1024, 14);

  // Amber center divider dashes + raised reflective road studs
  for (let x = 24; x < 1024; x += 170) {
    hAlb.fillStyle = '#fbbf24';
    hAlb.fillRect(x, 247, 94, 18);
    hAlb.fillStyle = '#fef08a';
    hAlb.fillRect(x + 128, 250, 12, 12);
    hBmp.fillStyle = '#e5e5e5';
    hBmp.fillRect(x + 128, 250, 12, 12);
  }

  // 3. Modern Urban Tower Facade (Curtain Wall Glass + Night Lit Offices Emissive Map)
  const [mAlbC, mAlb] = makeCanvas(512, 1024);
  const [mBmpC, mBmp] = makeCanvas(512, 1024);
  const [mEmsC, mEms] = makeCanvas(512, 1024);
  mAlb.fillStyle = '#cbd5e1';
  mAlb.fillRect(0, 0, 512, 1024);
  mBmp.fillStyle = '#d0d0d0';
  mBmp.fillRect(0, 0, 512, 1024);
  mEms.fillStyle = '#000000';
  mEms.fillRect(0, 0, 512, 1024);

  const floors = 10;
  const cols = 4;
  const floorH = 1024 / floors;
  const colW = 512 / cols;
  for (let f = 0; f < floors; f++) {
    const y0 = f * floorH;
    mAlb.fillStyle = f === floors - 1 ? '#1e293b' : '#94a3b8';
    mAlb.fillRect(0, y0, 512, 16);
    mAlb.fillStyle = '#e2e8f0';
    mAlb.fillRect(0, y0 + 16, 512, 3);

    for (let c = 0; c < cols; c++) {
      const x0 = c * colW;
      const litSeed = ((f * 13 + c * 7) % 11) > 4;
      if (f === floors - 1) {
        mAlb.fillStyle = '#0f172a';
        mAlb.fillRect(x0 + 12, y0 + 22, colW - 24, floorH - 28);
        mAlb.fillStyle = '#f59e0b';
        mAlb.fillRect(x0 + 10, y0 + 14, colW - 20, 8);
        mEms.fillStyle = '#fbbf24';
        mEms.fillRect(x0 + 14, y0 + 26, colW - 28, floorH - 34);
      } else {
        const grad = mAlb.createLinearGradient(0, y0 + 22, 0, y0 + floorH - 10);
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.55, '#1e3a5f');
        grad.addColorStop(1, '#0b172a');
        mAlb.fillStyle = grad;
        mAlb.fillRect(x0 + 12, y0 + 22, colW - 24, floorH - 32);
        // Subtle diagonal sky specular highlight across window pane
        mAlb.fillStyle = 'rgba(224, 242, 254, 0.22)';
        mAlb.beginPath();
        mAlb.moveTo(x0 + 14, y0 + 24);
        mAlb.lineTo(x0 + colW * 0.62, y0 + 24);
        mAlb.lineTo(x0 + 14, y0 + floorH * 0.72);
        mAlb.closePath();
        mAlb.fill();

        // Mullion frame
        mAlb.fillStyle = '#e2e8f0';
        mAlb.fillRect(x0 + colW * 0.5 - 2, y0 + 22, 4, floorH - 32);

        if (litSeed) {
          mEms.fillStyle = (f + c) % 2 === 0 ? '#fde68a' : '#bae6fd';
          mEms.fillRect(x0 + 16, y0 + 26, colW - 32, floorH - 40);
        }
      }
      mBmp.fillStyle = '#404040';
      mBmp.fillRect(x0 + 12, y0 + 22, colW - 24, floorH - 32);
    }
  }

  // 4. Gujarati Pol Heritage Plaster, Teak Brackets & Warm Evening Shutters
  const [pAlbC, pAlb] = makeCanvas(512, 1024);
  const [pEmsC, pEms] = makeCanvas(512, 1024);
  pAlb.fillStyle = '#ead5b8';
  pAlb.fillRect(0, 0, 512, 1024);
  pEms.fillStyle = '#000000';
  pEms.fillRect(0, 0, 512, 1024);

  for (let f = 0; f < 6; f++) {
    const y0 = f * (1024 / 6);
    pAlb.fillStyle = '#6b2f0b';
    pAlb.fillRect(0, y0 + 6, 512, 16);
    pAlb.fillStyle = f % 2 === 0 ? '#dcbf9a' : '#e6caa6';
    pAlb.fillRect(0, y0 + 22, 512, 148);
    // Ornamental plaster border dentils
    pAlb.fillStyle = '#b45309';
    for (let dx = 8; dx < 512; dx += 28) {
      pAlb.fillRect(dx, y0 + 22, 14, 7);
    }
    for (let c = 0; c < 3; c++) {
      const x0 = c * (512 / 3);
      // Carved teak outer window frame
      pAlb.fillStyle = '#451a03';
      pAlb.fillRect(x0 + 24, y0 + 40, 118, 98);
      // Teal/emerald painted wooden shutters
      pAlb.fillStyle = '#0f766e';
      pAlb.fillRect(x0 + 32, y0 + 48, 46, 82);
      pAlb.fillRect(x0 + 88, y0 + 48, 46, 82);
      // Warm interior glow for night/sunset
      if ((f + c) % 2 === 0 || f === 5) {
        pEms.fillStyle = '#fb923c';
        pEms.fillRect(x0 + 40, y0 + 56, 32, 66);
        pEms.fillRect(x0 + 94, y0 + 56, 32, 66);
      }
    }
  }

  // 5. Solanki Golden Carved Sandstone (Temples, Stepwells & Monuments)
  const [sAlbC, sAlb] = makeCanvas(512, 512);
  const [sBmpC, sBmp] = makeCanvas(512, 512);
  sAlb.fillStyle = '#d9ab75';
  sAlb.fillRect(0, 0, 512, 512);
  sBmp.fillStyle = '#929292';
  sBmp.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) {
    const ry = row * (512 / 12);
    const offset = (row % 2) * 48;
    sAlb.fillStyle = '#9b6a3b';
    sAlb.fillRect(0, ry, 512, 4);
    sBmp.fillStyle = '#323232';
    sBmp.fillRect(0, ry, 512, 4);
    // Decorative frieze carving every 3rd band
    if (row % 3 === 1) {
      for (let fx = 8; fx < 512; fx += 24) {
        sAlb.fillStyle = '#b9834e';
        sAlb.fillRect(fx, ry + 10, 12, 18);
        sBmp.fillStyle = '#d4d4d4';
        sBmp.fillRect(fx, ry + 10, 12, 18);
      }
    }
    for (let col = 0; col < 6; col++) {
      const rx = (col * 96 + offset) % 512;
      sAlb.fillStyle = '#a7794a';
      sAlb.fillRect(rx, ry, 4, 44);
      sBmp.fillStyle = '#3c3c3c';
      sBmp.fillRect(rx, ry, 4, 44);
    }
  }

  // 6. Seamless Multi-Harmonic Water Ripple Normal Map
  const [wNormC, wNorm] = makeCanvas(256, 256);
  const imgData = wNorm.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.36 +
        Math.cos(u * 9 - v * 5) * 0.24 +
        Math.cos(u * 15 + v * 8) * 0.14;
      const dy =
        Math.sin(v * 5 + u * 3) * 0.36 +
        Math.sin(v * 11 + u * 4) * 0.24 +
        Math.sin(v * 17 - u * 7) * 0.14;
      const idx = (y * 256 + x) * 4;
      imgData.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      imgData.data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      imgData.data[idx + 2] = 242;
      imgData.data[idx + 3] = 255;
    }
  }
  wNorm.putImageData(imgData, 0, 0);

  // 7. Soft Radial Contact Shadow Texture (for vehicle & character grounding)
  const [csC, cs] = makeCanvas(128, 128);
  const csGrad = cs.createRadialGradient(64, 64, 8, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  csGrad.addColorStop(0.55, 'rgba(2, 6, 23, 0.36)');
  csGrad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');
  cs.fillStyle = csGrad;
  cs.fillRect(0, 0, 128, 128);

  const terrainAlbedo = finalizeTex(tAlbC, true, 48, 42, maxAnisotropy);
  const terrainBump = finalizeTex(tBmpC, false, 48, 42, maxAnisotropy);
  const highwayAlbedo = finalizeTex(hAlbC, true, 1, 1, maxAnisotropy);
  const highwayBump = finalizeTex(hBmpC, false, 1, 1, maxAnisotropy);
  const highwayRoughness = finalizeTex(hRghC, false, 1, 1, maxAnisotropy);
  const facadeModernAlbedo = finalizeTex(mAlbC, true, 1, 1, maxAnisotropy);
  const facadeModernBump = finalizeTex(mBmpC, false, 1, 1, maxAnisotropy);
  const facadeModernEmissive = finalizeTex(mEmsC, true, 1, 1, maxAnisotropy);
  const facadePolAlbedo = finalizeTex(pAlbC, true, 1, 1, maxAnisotropy);
  const facadePolEmissive = finalizeTex(pEmsC, true, 1, 1, maxAnisotropy);
  const sandstoneAlbedo = finalizeTex(sAlbC, true, 2, 2, maxAnisotropy);
  const sandstoneBump = finalizeTex(sBmpC, false, 2, 2, maxAnisotropy);
  const waterNormal = finalizeTex(wNormC, false, 34, 34, maxAnisotropy);
  const contactShadow = finalizeTex(csC, true, 1, 1, maxAnisotropy);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    terrainAlbedo,
    terrainBump,
    highwayAlbedo,
    highwayBump,
    highwayRoughness,
    facadeModernAlbedo,
    facadeModernBump,
    facadeModernEmissive,
    facadePolAlbedo,
    facadePolEmissive,
    sandstoneAlbedo,
    sandstoneBump,
    waterNormal,
    contactShadow,
    dispose() {
      terrainAlbedo.dispose();
      terrainBump.dispose();
      highwayAlbedo.dispose();
      highwayBump.dispose();
      highwayRoughness.dispose();
      facadeModernAlbedo.dispose();
      facadeModernBump.dispose();
      facadeModernEmissive.dispose();
      facadePolAlbedo.dispose();
      facadePolEmissive.dispose();
      sandstoneAlbedo.dispose();
      sandstoneBump.dispose();
      waterNormal.dispose();
      contactShadow.dispose();
    },
  };
}
