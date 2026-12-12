import * as THREE from 'three';
import { ExplorationMode } from './gujaratGeography';

export interface CharacterHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
}

export interface MotorbikeHandles {
  root: THREE.Group;
  leanGroup: THREE.Group;
  steeringFork: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  tailMat: THREE.MeshStandardMaterial;
}

export interface AutoRickshawHandles {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  frontFork: THREE.Group;
  frontWheel: THREE.Group;
  rearLeftWheel: THREE.Group;
  rearRightWheel: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  tailMat: THREE.MeshStandardMaterial;
}

export interface FourWheelHandles {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  wheels: THREE.Group[];
  headlightMat: THREE.MeshStandardMaterial;
  tailMat: THREE.MeshStandardMaterial;
}

export interface OnlineCharacterHandle {
  modelRoot: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<'Idle' | 'Walk' | 'Run', THREE.AnimationAction>>;
  currentState: 'Idle' | 'Walk' | 'Run';
}

export interface OnlineCarHandle {
  modelRoot: THREE.Group;
  wheels: THREE.Object3D[];
}

export interface PlayerActorRig {
  group: THREE.Group;
  character: CharacterHandles;
  bike: MotorbikeHandles;
  auto: AutoRickshawHandles;
  car: FourWheelHandles;
  motor: FourWheelHandles;
  headBeam: THREE.SpotLight;
  headBeamTarget: THREE.Object3D;
  contactShadowMesh: THREE.Mesh;
  onlineCharacter: OnlineCharacterHandle | null;
  onlineCar: OnlineCarHandle | null;
}

function makeMesh(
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
  return m;
}

function createCharacter(): CharacterHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const jacket = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.65 });
  const boots = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.85 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.68 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd6b07a, roughness: 0.78 });

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.92, 0);
  bodyGroup.add(torsoGroup);

  // Jacket + Collar + Waist Belt
  torsoGroup.add(makeMesh(new THREE.BoxGeometry(0.66, 0.82, 0.36), jacket, 0, 0.42, 0));
  torsoGroup.add(makeMesh(new THREE.BoxGeometry(0.68, 0.1, 0.38), trimMat, 0, 0.04, 0));
  torsoGroup.add(makeMesh(new THREE.BoxGeometry(0.14, 0.12, 0.4), buckleMat, 0, 0.04, 0));
  torsoGroup.add(makeMesh(new THREE.BoxGeometry(0.42, 0.14, 0.38), trimMat, 0, 0.82, 0));
  // Explorer Backpack + Bedroll
  torsoGroup.add(makeMesh(new THREE.BoxGeometry(0.52, 0.64, 0.26), packMat, 0, 0.44, 0.28));
  torsoGroup.add(makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 10), hatMat, 0, 0.8, 0.28, 0, 0, Math.PI / 2));

  // Head + Explorer Hat + Band
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0);
  headGroup.add(makeMesh(new THREE.SphereGeometry(0.23, 16, 14), skin, 0, 0.14, 0));
  headGroup.add(makeMesh(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 16), hatMat, 0, 0.3, 0));
  headGroup.add(makeMesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 16), trimMat, 0, 0.35, 0));
  headGroup.add(makeMesh(new THREE.CylinderGeometry(0.21, 0.23, 0.15, 16), hatMat, 0, 0.42, 0));
  torsoGroup.add(headGroup);

  function buildLeg(xOffset: number): { hip: THREE.Group; knee: THREE.Group } {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.92, 0);
    hip.add(makeMesh(new THREE.BoxGeometry(0.24, 0.44, 0.26), trousers, 0, -0.22, 0));

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    knee.add(makeMesh(new THREE.BoxGeometry(0.2, 0.38, 0.22), trousers, 0, -0.19, 0));
    knee.add(makeMesh(new THREE.BoxGeometry(0.24, 0.15, 0.36), boots, 0, -0.41, -0.05));
    hip.add(knee);
    bodyGroup.add(hip);
    return { hip, knee };
  }

  const leftLeg = buildLeg(-0.18);
  const rightLeg = buildLeg(0.18);

  function buildArm(xOffset: number): { shoulder: THREE.Group; elbow: THREE.Group } {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 0.74, 0);
    shoulder.add(makeMesh(new THREE.BoxGeometry(0.19, 0.34, 0.19), jacket, 0, -0.17, 0));

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    elbow.add(makeMesh(new THREE.BoxGeometry(0.17, 0.3, 0.17), jacket, 0, -0.15, 0));
    elbow.add(makeMesh(new THREE.SphereGeometry(0.1, 10, 8), skin, 0, -0.33, 0));
    shoulder.add(elbow);
    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  }

  const leftArm = buildArm(-0.45);
  const rightArm = buildArm(0.45);

  return {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
  };
}

export function createWheel(radius: number, width: number, rimColor: number): THREE.Group {
  const wg = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.08 });
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColor,
    roughness: 0.2,
    metalness: 0.9,
    clearcoat: 0.6,
  });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.6 });

  const tire = makeMesh(new THREE.CylinderGeometry(radius, radius, width, 20), tireMat, 0, 0, 0, 0, 0, Math.PI / 2);
  const rim = makeMesh(new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width + 0.03, 14), rimMat, 0, 0, 0, 0, 0, Math.PI / 2);
  const spokeA = makeMesh(new THREE.BoxGeometry(width + 0.05, radius * 1.12, radius * 0.15), rimMat, 0, 0, 0);
  const spokeB = makeMesh(new THREE.BoxGeometry(width + 0.05, radius * 0.15, radius * 1.12), rimMat, 0, 0, 0);
  const caliper = makeMesh(new THREE.BoxGeometry(width * 0.4, radius * 0.34, radius * 0.24), caliperMat, 0, radius * 0.25, radius * 0.28);
  wg.add(tire, rim, spokeA, spokeB, caliper);
  return wg;
}

function createMotorbike(): MotorbikeHandles {
  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  root.add(leanGroup);

  const tankMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.16,
    metalness: 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.78 });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.95,
    clearcoat: 0.5,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
  });

  const rearWheel = createWheel(0.46, 0.24, 0xcbd5e1);
  rearWheel.position.set(0, 0.46, 0.92);
  leanGroup.add(rearWheel);

  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.42, 1.25), frameMat, 0, 0.68, 0.08));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.46, 0.36, 0.56), chromeMat, 0, 0.6, 0.02));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.46, 0.34, 0.72), tankMat, 0, 1.05, -0.25));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.38, 0.18, 0.75), seatMat, 0, 0.98, 0.44));
  // Dual Chrome Exhausts
  leanGroup.add(makeMesh(new THREE.CylinderGeometry(0.065, 0.075, 0.98, 10), chromeMat, 0.26, 0.52, 0.62, Math.PI / 2 - 0.14, 0, 0));
  leanGroup.add(makeMesh(new THREE.CylinderGeometry(0.065, 0.075, 0.98, 10), chromeMat, -0.26, 0.52, 0.62, Math.PI / 2 - 0.14, 0, 0));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.24, 0.12, 0.1), tailMat, 0, 0.96, 1.05));

  const steeringFork = new THREE.Group();
  steeringFork.position.set(0, 0.95, -0.78);
  leanGroup.add(steeringFork);

  const frontWheel = createWheel(0.46, 0.22, 0xcbd5e1);
  frontWheel.position.set(0, -0.49, -0.18);
  steeringFork.add(frontWheel);

  steeringFork.add(makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), chromeMat, -0.14, -0.14, -0.06, 0.3, 0, 0));
  steeringFork.add(makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), chromeMat, 0.14, -0.14, -0.06, 0.3, 0, 0));
  steeringFork.add(makeMesh(new THREE.BoxGeometry(0.94, 0.07, 0.08), frameMat, 0, 0.32, 0.04));
  steeringFork.add(makeMesh(new THREE.BoxGeometry(0.34, 0.24, 0.06), frameMat, 0, 0.34, -0.16, -0.35, 0, 0));
  steeringFork.add(makeMesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 14), headlightMat, 0, 0.14, -0.22, Math.PI / 2, 0, 0));

  const riderJacket = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const helmetMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.12, clearcoat: 1.0 });
  const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x020617, roughness: 0.06, metalness: 0.85, clearcoat: 1.0 });

  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.52, 0.68, 0.32), riderJacket, 0, 1.38, 0.3, -0.28, 0, 0));
  leanGroup.add(makeMesh(new THREE.SphereGeometry(0.24, 16, 14), helmetMat, 0, 1.88, 0.14));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.32, 0.14, 0.16), visorMat, 0, 1.88, -0.05));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.18, 0.56, 0.22), frameMat, -0.26, 0.88, 0.15, 0.35, 0, 0));
  leanGroup.add(makeMesh(new THREE.BoxGeometry(0.18, 0.56, 0.22), frameMat, 0.26, 0.88, 0.15, 0.35, 0, 0));

  return { root, leanGroup, steeringFork, frontWheel, rearWheel, headlightMat, tailMat };
}

function createAutoRickshaw(): AutoRickshawHandles {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const yellowPaint = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.42,
    clearcoat: 0.95,
  });
  const greenLower = new THREE.MeshPhysicalMaterial({
    color: 0x14532d,
    roughness: 0.32,
    metalness: 0.3,
    clearcoat: 0.8,
  });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.6,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.8 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.9,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
  });

  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.42, 0.55, 1.95), greenLower, 0, 0.62, 0.18));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.12, 0.72, 0.68), yellowPaint, 0, 0.76, -0.88));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.24, 0.62, 0.08), glassMat, 0, 1.42, -0.78, -0.18, 0, 0));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.46, 0.18, 2.04), canopyMat, 0, 1.78, 0.12));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.4, 0.64, 0.45), canopyMat, 0, 1.38, 0.94));
  chassisGroup.add(makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), yellowPaint, -0.62, 1.38, -0.7));
  chassisGroup.add(makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), yellowPaint, 0.62, 1.38, -0.7));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.55, 0.18, 0.45), seatMat, 0, 0.94, -0.25));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.18, 0.22, 0.55), seatMat, 0, 0.92, 0.56));
  chassisGroup.add(makeMesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 14), headlightMat, 0, 0.78, -1.24, Math.PI / 2, 0, 0));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), tailMat, -0.52, 0.74, 1.17));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), tailMat, 0.52, 0.74, 1.17));

  const frontFork = new THREE.Group();
  frontFork.position.set(0, 0.42, -1.04);
  const frontWheel = createWheel(0.32, 0.18, 0xe2e8f0);
  frontFork.add(frontWheel);
  root.add(frontFork);

  const rearLeftWheel = createWheel(0.34, 0.2, 0xe2e8f0);
  rearLeftWheel.position.set(-0.74, 0.34, 0.78);
  root.add(rearLeftWheel);

  const rearRightWheel = createWheel(0.34, 0.2, 0xe2e8f0);
  rearRightWheel.position.set(0.74, 0.34, 0.78);
  root.add(rearRightWheel);

  return { root, chassisGroup, frontFork, frontWheel, rearLeftWheel, rearRightWheel, headlightMat, tailMat };
}

function createIndianCityCar(): FourWheelHandles {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.15,
    metalness: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.04,
    metalness: 0.55,
    clearcoat: 1.0,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.95,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
  });

  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.76, 0.56, 3.68), paintMat, 0, 0.66, 0));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.82, 0.2, 3.82), trimMat, 0, 0.38, 0));
  // Front Chrome Grille + Side Mirrors + Roof Spoiler
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.84, 0.24, 0.08), chromeMat, 0, 0.62, -1.86));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.18, 0.12, 0.12), paintMat, -0.94, 0.98, -0.58));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.18, 0.12, 0.12), paintMat, 0.94, 0.98, -0.58));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.54, 0.52, 2.05), paintMat, 0, 1.18, 0.24));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.58, 0.4, 1.88), glassMat, 0, 1.16, 0.22));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.48, 0.08, 0.26), trimMat, 0, 1.46, 1.24));
  // Dual Exhaust Tips
  chassisGroup.add(makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 8), chromeMat, -0.45, 0.34, 1.88, Math.PI / 2, 0, 0));
  chassisGroup.add(makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 8), chromeMat, 0.45, 0.34, 1.88, Math.PI / 2, 0, 0));

  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.15, 0.1), headlightMat, -0.58, 0.68, -1.85));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.15, 0.1), headlightMat, 0.58, 0.68, -1.85));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.16, 0.1), tailMat, -0.6, 0.72, 1.85));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.16, 0.1), tailMat, 0.6, 0.72, 1.85));

  const wheels: THREE.Group[] = [];
  const frontLeftPivot = new THREE.Group();
  frontLeftPivot.position.set(-0.88, 0.38, -1.16);
  const fl = createWheel(0.38, 0.24, 0xcbd5e1);
  frontLeftPivot.add(fl);
  root.add(frontLeftPivot);
  wheels.push(fl);

  const frontRightPivot = new THREE.Group();
  frontRightPivot.position.set(0.88, 0.38, -1.16);
  const fr = createWheel(0.38, 0.24, 0xcbd5e1);
  frontRightPivot.add(fr);
  root.add(frontRightPivot);
  wheels.push(fr);

  const rl = createWheel(0.38, 0.24, 0xcbd5e1);
  rl.position.set(-0.88, 0.38, 1.16);
  root.add(rl);
  wheels.push(rl);

  const rr = createWheel(0.38, 0.24, 0xcbd5e1);
  rr.position.set(0.88, 0.38, 1.16);
  root.add(rr);
  wheels.push(rr);

  return { root, chassisGroup, frontLeftPivot, frontRightPivot, wheels, headlightMat, tailMat };
}

function createMotorSUV(): FourWheelHandles {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    roughness: 0.22,
    metalness: 0.52,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.78, metalness: 0.22 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.05,
    metalness: 0.45,
    clearcoat: 1.0,
  });
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.78 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.9,
    roughness: 0.16,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
  });

  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.96, 0.72, 3.85), paintMat, 0, 0.82, 0));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(2.04, 0.26, 4.02), trimMat, 0, 0.48, 0));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.6, 0.42, 0.16), trimMat, 0, 0.72, -2.06));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.78, 0.68, 2.25), paintMat, 0, 1.5, 0.32));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.82, 0.52, 2.08), glassMat, 0, 1.48, 0.28));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.56, 0.1, 1.95), rackMat, 0, 1.9, 0.35));
  // Roof LED Light Bar on 4x4 Expedition Rig
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(1.36, 0.12, 0.12), headlightMat, 0, 1.94, -0.68));
  // Side Mirrors
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.2, 0.14, 0.14), trimMat, -1.04, 1.24, -0.58));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.2, 0.14, 0.14), trimMat, 1.04, 1.24, -0.58));

  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.18, 0.1), headlightMat, -0.66, 0.88, -1.94));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.36, 0.18, 0.1), headlightMat, 0.66, 0.88, -1.94));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.34, 0.2, 0.1), tailMat, -0.68, 0.9, 1.94));
  chassisGroup.add(makeMesh(new THREE.BoxGeometry(0.34, 0.2, 0.1), tailMat, 0.68, 0.9, 1.94));

  const spare = createWheel(0.44, 0.26, 0x94a3b8);
  spare.rotation.y = Math.PI / 2;
  spare.position.set(0, 1.02, 2.06);
  chassisGroup.add(spare);

  const wheels: THREE.Group[] = [];
  const frontLeftPivot = new THREE.Group();
  frontLeftPivot.position.set(-0.98, 0.48, -1.24);
  const flWheel = createWheel(0.48, 0.32, 0xcbd5e1);
  frontLeftPivot.add(flWheel);
  root.add(frontLeftPivot);
  wheels.push(flWheel);

  const frontRightPivot = new THREE.Group();
  frontRightPivot.position.set(0.98, 0.48, -1.24);
  const frWheel = createWheel(0.48, 0.32, 0xcbd5e1);
  frontRightPivot.add(frWheel);
  root.add(frontRightPivot);
  wheels.push(frWheel);

  const rlWheel = createWheel(0.48, 0.32, 0xcbd5e1);
  rlWheel.position.set(-0.98, 0.48, 1.24);
  root.add(rlWheel);
  wheels.push(rlWheel);

  const rrWheel = createWheel(0.48, 0.32, 0xcbd5e1);
  rrWheel.position.set(0.98, 0.48, 1.24);
  root.add(rrWheel);
  wheels.push(rrWheel);

  return { root, chassisGroup, frontLeftPivot, frontRightPivot, wheels, headlightMat, tailMat };
}

export function createPlayerActorRig(contactShadowTex: THREE.Texture): PlayerActorRig {
  const group = new THREE.Group();
  group.name = 'player-actor-rig';

  const character = createCharacter();
  const bike = createMotorbike();
  const auto = createAutoRickshaw();
  const car = createIndianCityCar();
  const motor = createMotorSUV();

  bike.root.visible = false;
  auto.root.visible = false;
  car.root.visible = false;
  motor.root.visible = false;

  const headBeam = new THREE.SpotLight(0xfff4d2, 0, 68, Math.PI / 5, 0.48, 1.35);
  headBeam.position.set(0, 1.28, -1.85);
  const headBeamTarget = new THREE.Object3D();
  headBeamTarget.position.set(0, 0.15, -20);
  headBeam.target = headBeamTarget;

  // Soft Grounded Contact Shadow Decal beneath active player/vehicle
  const csGeo = new THREE.PlaneGeometry(1, 1);
  csGeo.rotateX(-Math.PI / 2);
  const csMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const contactShadowMesh = new THREE.Mesh(csGeo, csMat);
  contactShadowMesh.position.y = 0.04;

  group.add(
    contactShadowMesh,
    character.root,
    bike.root,
    auto.root,
    car.root,
    motor.root,
    headBeam,
    headBeamTarget
  );
  return {
    group,
    character,
    bike,
    auto,
    car,
    motor,
    headBeam,
    headBeamTarget,
    contactShadowMesh,
    onlineCharacter: null,
    onlineCar: null,
  };
}

export function attachOnlineCharacter(
  rig: PlayerActorRig,
  modelRoot: THREE.Group,
  animations: THREE.AnimationClip[]
) {
  rig.character.bodyGroup.visible = false;
  rig.character.root.add(modelRoot);

  const mixer = new THREE.AnimationMixer(modelRoot);
  const actions: Partial<Record<'Idle' | 'Walk' | 'Run', THREE.AnimationAction>> = {};
  for (const clip of animations) {
    if (clip.name === 'Idle' || clip.name === 'Walk' || clip.name === 'Run') {
      actions[clip.name] = mixer.clipAction(clip);
    }
  }
  actions.Idle?.play();
  rig.onlineCharacter = {
    modelRoot,
    mixer,
    actions,
    currentState: 'Idle',
  };
}

export function attachOnlineCar(
  rig: PlayerActorRig,
  modelRoot: THREE.Group,
  wheels: THREE.Object3D[]
) {
  rig.car.chassisGroup.visible = false;
  rig.car.frontLeftPivot.visible = false;
  rig.car.frontRightPivot.visible = false;
  for (const w of rig.car.wheels) {
    w.visible = false;
  }
  rig.car.root.add(modelRoot);
  rig.onlineCar = { modelRoot, wheels };
}

export function setActiveActorVisibility(rig: PlayerActorRig, mode: ExplorationMode) {
  rig.character.root.visible = mode === 'character';
  rig.bike.root.visible = mode === 'bike';
  rig.auto.root.visible = mode === 'auto';
  rig.car.root.visible = mode === 'car';
  rig.motor.root.visible = mode === 'motor';

  if (mode === 'character') {
    rig.contactShadowMesh.scale.set(1.6, 1, 1.6);
  } else if (mode === 'bike') {
    rig.contactShadowMesh.scale.set(1.8, 1, 3.2);
  } else if (mode === 'auto') {
    rig.contactShadowMesh.scale.set(2.4, 1, 3.4);
  } else if (mode === 'car') {
    rig.contactShadowMesh.scale.set(2.8, 1, 4.9);
  } else {
    rig.contactShadowMesh.scale.set(3.1, 1, 5.2);
  }
}

export function updateActorAnimation(
  rig: PlayerActorRig,
  mode: ExplorationMode,
  speed: number,
  accelPitch: number,
  steerInput: number,
  phase: number,
  airborne: boolean,
  braking: boolean,
  isNightOrSunset: boolean,
  dt: number
) {
  const moving = Math.abs(speed) > 0.3;

  rig.headBeam.intensity =
    mode === 'character' ? (isNightOrSunset ? 22 : 0) : isNightOrSunset ? 70 : 0;

  if (mode === 'character') {
    if (rig.onlineCharacter) {
      const oc = rig.onlineCharacter;
      const absSpeed = Math.abs(speed);
      const nextState: 'Idle' | 'Walk' | 'Run' =
        absSpeed > 13 ? 'Run' : absSpeed > 0.5 ? 'Walk' : 'Idle';
      if (nextState !== oc.currentState) {
        const prevAction = oc.actions[oc.currentState];
        const nextAction = oc.actions[nextState];
        if (nextAction) {
          nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
          if (prevAction) {
            prevAction.crossFadeTo(nextAction, 0.22, true);
          }
        }
        oc.currentState = nextState;
      }
      oc.mixer.update(dt);
      oc.modelRoot.rotation.z = THREE.MathUtils.lerp(
        oc.modelRoot.rotation.z,
        moving ? steerInput * 0.08 : 0,
        0.12
      );
      return;
    }

    const c = rig.character;
    if (airborne) {
      c.leftHip.rotation.x = THREE.MathUtils.lerp(c.leftHip.rotation.x, 0.55, 0.22);
      c.leftKnee.rotation.x = THREE.MathUtils.lerp(c.leftKnee.rotation.x, -0.95, 0.22);
      c.rightHip.rotation.x = THREE.MathUtils.lerp(c.rightHip.rotation.x, -0.35, 0.22);
      c.rightKnee.rotation.x = THREE.MathUtils.lerp(c.rightKnee.rotation.x, -0.55, 0.22);
      c.leftShoulder.rotation.x = THREE.MathUtils.lerp(c.leftShoulder.rotation.x, 0.85, 0.22);
      c.rightShoulder.rotation.x = THREE.MathUtils.lerp(c.rightShoulder.rotation.x, 0.85, 0.22);
      c.torsoGroup.rotation.x = THREE.MathUtils.lerp(c.torsoGroup.rotation.x, -0.18, 0.2);
      return;
    }

    const speedNorm = Math.min(1, Math.abs(speed) / 14);
    const strideAmp = moving ? 0.25 + speedNorm * 0.62 : 0;
    const swing = Math.sin(phase) * strideAmp;
    const cosSwing = Math.cos(phase);

    c.leftHip.rotation.x = swing;
    c.rightHip.rotation.x = -swing;
    c.leftKnee.rotation.x = moving ? -Math.max(0.05, (swing < 0 ? -swing : cosSwing * 0.35) * 1.15) : 0;
    c.rightKnee.rotation.x = moving ? -Math.max(0.05, (swing > 0 ? swing : -cosSwing * 0.35) * 1.15) : 0;

    c.leftShoulder.rotation.x = -swing * 0.85;
    c.rightShoulder.rotation.x = swing * 0.85;
    c.leftElbow.rotation.x = moving ? 0.35 + speedNorm * 0.45 : 0.12;
    c.rightElbow.rotation.x = moving ? 0.35 + speedNorm * 0.45 : 0.12;

    c.torsoGroup.rotation.x = THREE.MathUtils.lerp(c.torsoGroup.rotation.x, moving ? -0.12 * speedNorm : 0, 0.15);
    c.torsoGroup.rotation.z = THREE.MathUtils.lerp(c.torsoGroup.rotation.z, moving ? steerInput * 0.12 : 0, 0.14);
    c.headGroup.rotation.y = THREE.MathUtils.lerp(c.headGroup.rotation.y, steerInput * 0.28, 0.12);
    c.bodyGroup.position.y = moving ? Math.abs(cosSwing) * 0.095 : Math.sin(phase * 0.4) * 0.015;
  } else if (mode === 'bike') {
    const b = rig.bike;
    const wheelSpin = -speed * 0.06;
    b.frontWheel.rotation.x += wheelSpin;
    b.rearWheel.rotation.x += wheelSpin;
    b.steeringFork.rotation.y = THREE.MathUtils.lerp(b.steeringFork.rotation.y, steerInput * 0.36, 0.18);
    const leanTarget = moving ? steerInput * Math.min(0.45, Math.abs(speed) * 0.013) : 0;
    b.leanGroup.rotation.z = THREE.MathUtils.lerp(b.leanGroup.rotation.z, leanTarget, 0.14);
    b.leanGroup.rotation.x = THREE.MathUtils.lerp(b.leanGroup.rotation.x, accelPitch * 1.1, 0.15);
    b.headlightMat.emissiveIntensity = isNightOrSunset ? 3.2 : 0.85;
    b.tailMat.emissiveIntensity = braking ? 3.8 : isNightOrSunset ? 1.8 : 0.7;
  } else if (mode === 'auto') {
    const a = rig.auto;
    const wheelSpin = -speed * 0.07;
    a.frontWheel.rotation.x += wheelSpin;
    a.rearLeftWheel.rotation.x += wheelSpin;
    a.rearRightWheel.rotation.x += wheelSpin;
    a.frontFork.rotation.y = THREE.MathUtils.lerp(a.frontFork.rotation.y, steerInput * 0.48, 0.22);
    a.chassisGroup.rotation.z = THREE.MathUtils.lerp(a.chassisGroup.rotation.z, moving ? steerInput * 0.10 : 0, 0.14);
    a.chassisGroup.rotation.x = THREE.MathUtils.lerp(a.chassisGroup.rotation.x, accelPitch, 0.15);
    a.chassisGroup.position.y = moving ? Math.sin(phase * 2.5) * 0.032 : 0;
    a.headlightMat.emissiveIntensity = isNightOrSunset ? 3.2 : 0.9;
    a.tailMat.emissiveIntensity = braking ? 3.8 : isNightOrSunset ? 1.8 : 0.7;
  } else {
    if (mode === 'car' && rig.onlineCar) {
      const oc = rig.onlineCar;
      const wheelSpin = -speed * 0.055;
      for (const w of oc.wheels) {
        w.rotation.x += wheelSpin;
      }
      oc.modelRoot.rotation.z = THREE.MathUtils.lerp(
        oc.modelRoot.rotation.z,
        moving ? steerInput * 0.055 : 0,
        0.12
      );
      oc.modelRoot.rotation.x = THREE.MathUtils.lerp(oc.modelRoot.rotation.x, accelPitch, 0.16);
      return;
    }

    const fw = mode === 'car' ? rig.car : rig.motor;
    const wheelSpin = -speed * 0.055;
    for (const w of fw.wheels) {
      w.rotation.x += wheelSpin;
    }
    const steerAngle = steerInput * 0.42;
    fw.frontLeftPivot.rotation.y = THREE.MathUtils.lerp(fw.frontLeftPivot.rotation.y, steerAngle, 0.2);
    fw.frontRightPivot.rotation.y = THREE.MathUtils.lerp(fw.frontRightPivot.rotation.y, steerAngle, 0.2);
    fw.chassisGroup.rotation.z = THREE.MathUtils.lerp(fw.chassisGroup.rotation.z, moving ? steerInput * 0.065 : 0, 0.12);
    fw.chassisGroup.rotation.x = THREE.MathUtils.lerp(fw.chassisGroup.rotation.x, accelPitch, 0.16);
    fw.chassisGroup.position.y = moving ? Math.sin(phase * 2.2) * 0.028 : 0;
    fw.headlightMat.emissiveIntensity = isNightOrSunset ? 3.4 : 0.9;
    fw.tailMat.emissiveIntensity = braking ? 4.0 : isNightOrSunset ? 1.8 : 0.7;
  }
}
