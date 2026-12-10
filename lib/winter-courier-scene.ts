import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type CourierGamePhase = "ready" | "playing" | "ended";

export type CourierSoundEvent =
  | "coin"
  | "ring"
  | "drop"
  | "delivery"
  | "hit"
  | "finish";

export interface CourierHudSnapshot {
  phase: CourierGamePhase;
  timeLeft: number;
  score: number;
  coinsCollected: number;
  deliveries: number;
  combo: number;
  comboTimer: number;
  shields: number;
  maxShields: number;
  boostTimer: number;
  speedKmh: number;
  dropCooldownRatio: number;
  reticleLocked: boolean;
  lastEventLabel: string | null;
}

export interface CourierSceneCallbacks {
  onHudUpdate: (snapshot: CourierHudSnapshot) => void;
  onSoundEvent: (event: CourierSoundEvent) => void;
  onRunEnded: (summary: {
    score: number;
    coinsCollected: number;
    deliveries: number;
  }) => void;
}

export interface CourierEngineController {
  startRun: () => void;
  setKeyboardInput: (
    patch: Partial<{
      left: boolean;
      right: boolean;
      up: boolean;
      down: boolean;
    }>,
  ) => void;
  setPointerSteer: (nx: number | null, ny: number | null) => void;
  nudgeSteer: (dxNorm: number, dyNorm: number) => void;
  dropGift: () => void;
  dispose: () => void;
}

interface PooledCoin {
  group: THREE.Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  value: number;
  phase: number;
}

interface PooledRing {
  group: THREE.Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  passed: boolean;
}

interface PooledCottage {
  group: THREE.Group;
  beaconRing: THREE.Mesh;
  beaconBeam: THREE.Mesh;
  padMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshBasicMaterial;
  windowMat: THREE.MeshStandardMaterial;
  active: boolean;
  delivered: boolean;
  x: number;
  z: number;
  roofY: number;
}

interface PooledHazard {
  group: THREE.Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  rotSpeed: number;
}

interface ActiveGift {
  group: THREE.Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

const RUN_DURATION_SEC = 50;
const MAX_SHIELDS = 3;
const SLEIGH_X_LIMIT = 9.4;
const SLEIGH_Y_MIN = 3.2;
const SLEIGH_Y_MAX = 7.8;
const BASE_FORWARD_SPEED = 24;
const BOOST_EXTRA_SPEED = 12;
const GIFT_FALL_SPEED = 14.5;
const GIFT_DROP_COOLDOWN = 0.34;
const ROOF_TARGET_HEIGHT = 2.45;
const GIFT_DRIFT_RATIO = 0.42;

function createCocaColaPanelTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) {
    // Rich glossy Coca-Cola crimson lacquer backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0, "#f40022");
    bg.addColorStop(0.55, "#d4001c");
    bg.addColorStop(1, "#8d0013");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle festive diagonal sheen
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, "rgba(255,255,255,0.16)");
    sheen.addColorStop(0.45, "rgba(255,255,255,0.0)");
    sheen.addColorStop(1, "rgba(0,0,0,0.18)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Ornate double vintage gold frame
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 10;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.strokeStyle = "rgba(254, 240, 138, 0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, w - 76, h - 76);

    // Corner golden holiday star flourishes
    const drawCornerStar = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.34;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawCornerStar(74, 74, 18);
    drawCornerStar(w - 74, 74, 18);
    drawCornerStar(74, h - 74, 16);
    drawCornerStar(w - 74, h - 74, 16);

    // Iconic white Dynamic Ribbon Wave across lower third
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(48, 388);
    ctx.bezierCurveTo(260, 312, 460, 444, 720, 366);
    ctx.bezierCurveTo(845, 328, 922, 344, 976, 364);
    ctx.bezierCurveTo(918, 376, 840, 368, 724, 404);
    ctx.bezierCurveTo(465, 482, 265, 356, 48, 412);
    ctx.closePath();
    const ribGrad = ctx.createLinearGradient(48, 340, 976, 420);
    ribGrad.addColorStop(0, "rgba(255,255,255,0.92)");
    ribGrad.addColorStop(0.5, "#ffffff");
    ribGrad.addColorStop(1, "rgba(254,249,195,0.92)");
    ctx.fillStyle = ribGrad;
    ctx.fill();
    ctx.restore();

    // Calligraphic top flourish swash over the script
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(156, 152);
    ctx.bezierCurveTo(240, 96, 420, 108, 495, 148);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(576, 144);
    ctx.bezierCurveTo(670, 94, 815, 106, 892, 150);
    ctx.stroke();
    ctx.restore();

    // Bold flowing white "Coca-Cola" script lettering
    ctx.save();
    ctx.shadowColor = "rgba(95, 0, 14, 0.55)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#ffffff";
    ctx.font =
      'italic 900 166px "Snell Roundhand", "Brush Script MT", "Segoe Script", "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Coca-Cola", w * 0.5, h * 0.48);
    ctx.restore();

    // Tiny subtle snowflakes sprinkled near corners
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    const dots: Array<[number, number, number]> = [
      [135, 118, 4],
      [895, 112, 4.5],
      [148, 326, 3.5],
      [888, 302, 4],
      [512, 92, 4],
    ];
    for (const [dx, dy, dr] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createCandyStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-Math.PI / 4);
    for (let x = -size * 1.5; x < size * 1.5; x += 48) {
      ctx.fillStyle = "#e11d48";
      ctx.fillRect(x, -size * 1.5, 22, size * 3);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(x + 26, -size * 1.5, 4, size * 3);
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createSwirlLollipopTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(0, 0, size, size);

    // Pinwheel candy sectors with spiral curvature
    const petals = 8;
    const colors = ["#e11d48", "#ffffff", "#16a34a", "#ffffff"];
    for (let r = size * 0.52; r > 2; r -= 2.2) {
      const twist = (r / size) * 4.4;
      for (let p = 0; p < petals; p++) {
        const a0 = (p / petals) * Math.PI * 2 + twist;
        const a1 = ((p + 1) / petals) * Math.PI * 2 + twist;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = colors[p % colors.length];
        ctx.fill();
      }
    }

    // Glossy candy center dot
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createFoilWrapperTexture(
  primary: string,
  accent: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, primary);
    g.addColorStop(0.5, accent);
    g.addColorStop(1, primary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Gold festive stripes
    ctx.fillStyle = "#fde047";
    ctx.fillRect(0, 34, size, 16);
    ctx.fillRect(0, size - 50, size, 16);

    // Sparkle dots across center band
    ctx.fillStyle = "#ffffff";
    for (let x = 22; x < size; x += 42) {
      ctx.beginPath();
      ctx.arc(x, size * 0.5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createSnowGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, size, 0);
    base.addColorStop(0, "#bcd4ec");
    base.addColorStop(0.28, "#dcebf9");
    base.addColorStop(0.5, "#eef6ff");
    base.addColorStop(0.72, "#dcebf9");
    base.addColorStop(1, "#bcd4ec");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Subtle frosted snow lane tracks
    ctx.fillStyle = "rgba(125, 211, 252, 0.18)";
    ctx.fillRect(size * 0.44, 0, size * 0.012, size);
    ctx.fillRect(size * 0.548, 0, size * 0.012, size);

    for (let i = 0; i < 420; i++) {
      const rx = ((i * 73) % 997) / 997;
      const ry = ((i * 199) % 991) / 991;
      const r = 1 + (i % 3);
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(255,255,255,0.45)" : "rgba(148,197,235,0.22)";
      ctx.beginPath();
      ctx.arc(rx * size, ry * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 9);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createGiftWrapTexture(
  baseColor: string,
  ribbonColor: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = ribbonColor;
    ctx.fillRect(size * 0.41, 0, size * 0.18, size);
    ctx.fillRect(0, size * 0.41, size, size * 0.18);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createCourierSleighGroup(
  giftTextures: THREE.CanvasTexture[],
  cocaColaTex: THREE.CanvasTexture,
  candyStripeTex: THREE.CanvasTexture,
  castShadow: boolean,
): {
  group: THREE.Group;
  rotors: THREE.Mesh[];
  thrusters: THREE.Mesh[];
  scarfTail: THREE.Mesh;
} {
  const group = new THREE.Group();
  const rotors: THREE.Mesh[] = [];
  const thrusters: THREE.Mesh[] = [];

  // Authentic glossy Coca-Cola crimson lacquer + polished Victorian gold + velvet + pine
  const cocaRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xd90429,
    metalness: 0.14,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });
  const deepCrimsonMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f0017,
    metalness: 0.1,
    roughness: 0.35,
    clearcoat: 0.45,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.65,
    emissive: 0x78350f,
    emissiveIntensity: 0.18,
  });
  const woodFloorMat = new THREE.MeshStandardMaterial({
    color: 0x5c2313,
    roughness: 0.68,
    metalness: 0.08,
  });
  const velvetSeatMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.85,
  });
  const furWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.92,
  });
  const pineGarlandMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.82,
  });
  const warmBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });
  const rubyBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const cocaLogoMat = new THREE.MeshPhysicalMaterial({
    map: cocaColaTex,
    roughness: 0.16,
    metalness: 0.1,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const magicTrailMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.72,
  });

  // 1. Twin Ornate Scrolled Golden Sleigh Runners (TubeGeometry with front Victorian curl)
  const runnerCurvePts = [
    new THREE.Vector3(0, -0.56, 1.72),
    new THREE.Vector3(0, -0.68, 1.38),
    new THREE.Vector3(0, -0.68, 0.2),
    new THREE.Vector3(0, -0.68, -1.25),
    new THREE.Vector3(0, -0.52, -1.88),
    new THREE.Vector3(0, -0.05, -2.26),
    new THREE.Vector3(0, 0.34, -2.08),
    new THREE.Vector3(0, 0.36, -1.78),
    new THREE.Vector3(0, 0.16, -1.74),
  ];
  const runnerCurve = new THREE.CatmullRomCurve3(runnerCurvePts);
  const runnerTubeGeo = new THREE.TubeGeometry(runnerCurve, 44, 0.068, 10, false);
  const strutGeo = new THREE.CylinderGeometry(0.042, 0.048, 0.56, 8);
  const crossBarGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.62, 8);

  for (const side of [-0.78, 0.78]) {
    const runner = new THREE.Mesh(runnerTubeGeo, goldMat);
    runner.position.x = side;
    runner.castShadow = castShadow;
    group.add(runner);

    // 3 sculpted vertical-angled brass support struts per runner
    for (const [sz, lean] of [
      [-1.08, -0.2],
      [0.05, 0],
      [1.12, 0.18],
    ]) {
      const strut = new THREE.Mesh(strutGeo, goldMat);
      strut.position.set(side * 0.94, -0.4, sz);
      strut.rotation.z = side > 0 ? 0.16 : -0.16;
      strut.rotation.x = lean;
      group.add(strut);
    }

    // Rear golden runner scroll ornament + subtle golden magic wake cone
    const bellOrnament = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 10),
      goldMat,
    );
    bellOrnament.position.set(side, -0.52, 1.76);
    rotors.push(bellOrnament);
    group.add(bellOrnament);

    const magicWake = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.82, 10),
      magicTrailMat,
    );
    magicWake.rotation.x = Math.PI / 2;
    magicWake.position.set(side, -0.58, 2.24);
    thrusters.push(magicWake);
    group.add(magicWake);
  }

  for (const cz of [-0.95, 0.95]) {
    const crossBar = new THREE.Mesh(crossBarGeo, goldMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, -0.46, cz);
    group.add(crossBar);
  }

  // 2. Classic Sculpted Swooping Sleigh Side Walls (ExtrudeGeometry with smooth bevels)
  // Shape X maps to -Z (front is +X, rear is -X) after rotation.y = +Math.PI/2
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.38, -0.18); // rear lower keel
  sideShape.lineTo(1.18, -0.18); // flat bottom underbelly
  sideShape.quadraticCurveTo(1.62, -0.12, 1.66, 0.44); // curved front prow hull
  sideShape.quadraticCurveTo(1.64, 0.78, 1.32, 0.76); // front dash lip curl
  sideShape.bezierCurveTo(0.88, 0.72, 0.56, 0.36, 0.05, 0.36); // graceful dip at cockpit waist
  sideShape.bezierCurveTo(-0.54, 0.36, -0.96, 0.92, -1.42, 0.92); // sweeping high rear backrest
  sideShape.quadraticCurveTo(-1.62, 0.88, -1.56, 0.56); // scrolled rear crest
  sideShape.quadraticCurveTo(-1.52, 0.14, -1.38, -0.18);

  const sideExtrudeGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 20,
  });

  // Matching curved gold top-rail trim tracing the exact S-curve top edge
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.76, -1.34),
    new THREE.Vector3(0, 0.58, -0.78),
    new THREE.Vector3(0, 0.38, -0.05),
    new THREE.Vector3(0, 0.56, 0.65),
    new THREE.Vector3(0, 0.93, 1.42),
    new THREE.Vector3(0, 0.72, 1.56),
  ]);
  const railTubeGeo = new THREE.TubeGeometry(railCurve, 32, 0.042, 8, false);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(sideExtrudeGeo, cocaRedMat);
    sideWall.rotation.y = Math.PI / 2;
    sideWall.position.x = side < 0 ? -0.84 : 0.74;
    sideWall.castShadow = castShadow;
    group.add(sideWall);

    const goldRail = new THREE.Mesh(railTubeGeo, goldMat);
    goldRail.position.x = side * 0.79;
    group.add(goldRail);

    // Side Coca-Cola Logo Panel mounted flush on outer red sleigh flanks
    const sideLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.48),
      cocaLogoMat,
    );
    sideLogo.position.set(side * 0.875, 0.11, 0.05);
    sideLogo.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(sideLogo);
  }

  // 3. Floor Chassis, Front Curved Prow Cowling & Rear Tailboard with Hero Coca-Cola Logo
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.16, 2.72),
    woodFloorMat,
  );
  floorDeck.position.set(0, -0.1, -0.04);
  floorDeck.castShadow = castShadow;
  group.add(floorDeck);

  // Curved front red dashboard prow
  const frontDash = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.84, 0.18),
    cocaRedMat,
  );
  frontDash.position.set(0, 0.28, -1.42);
  frontDash.rotation.x = 0.28;
  frontDash.castShadow = castShadow;
  group.add(frontDash);

  const frontGoldBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1.66, 10),
    goldMat,
  );
  frontGoldBar.rotation.z = Math.PI / 2;
  frontGoldBar.position.set(0, 0.71, -1.52);
  group.add(frontGoldBar);

  // Hero Rear Tailboard (tilted gently up toward the player's camera with crisp Coca-Cola plaque!)
  const tailboardGroup = new THREE.Group();
  tailboardGroup.position.set(0, 0.36, 1.38);
  tailboardGroup.rotation.x = -0.16;

  const tailBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.96, 0.14),
    cocaRedMat,
  );
  tailBody.castShadow = castShadow;
  tailboardGroup.add(tailBody);

  // Gold top scroll molding on rear backrest
  const tailTopRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 1.68, 12),
    goldMat,
  );
  tailTopRail.rotation.z = Math.PI / 2;
  tailTopRail.position.set(0, 0.5, 0.02);
  tailboardGroup.add(tailTopRail);

  // Gold-framed hero Coca-Cola plaque right on the back facing the player!
  const plaqueFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.76, 0.04),
    goldMat,
  );
  plaqueFrame.position.set(0, -0.02, 0.075);
  tailboardGroup.add(plaqueFrame);

  const rearLogoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.68),
    cocaLogoMat,
  );
  rearLogoPlane.position.set(0, -0.02, 0.1);
  tailboardGroup.add(rearLogoPlane);

  // Evergreen festive pine garland & warm glowing fairy lights across rear top rim
  const garlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.76, 0.48, 0.09),
    new THREE.Vector3(-0.36, 0.38, 0.11),
    new THREE.Vector3(0, 0.47, 0.12),
    new THREE.Vector3(0.36, 0.38, 0.11),
    new THREE.Vector3(0.76, 0.48, 0.09),
  ]);
  const garlandMesh = new THREE.Mesh(
    new THREE.TubeGeometry(garlandCurve, 24, 0.058, 8, false),
    pineGarlandMat,
  );
  tailboardGroup.add(garlandMesh);

  const bulbGeo = new THREE.SphereGeometry(0.046, 8, 8);
  for (let i = 0; i <= 6; i++) {
    const pt = garlandCurve.getPoint(i / 6);
    const bulb = new THREE.Mesh(bulbGeo, i % 2 === 0 ? warmBulbMat : rubyBulbMat);
    bulb.position.set(pt.x, pt.y - 0.01, pt.z + 0.045);
    tailboardGroup.add(bulb);
  }

  // Festive golden holiday bow right at top-center of backrest
  const rearBow = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.1, 0.032, 20, 6),
    goldMat,
  );
  rearBow.position.set(0, 0.5, 0.13);
  tailboardGroup.add(rearBow);

  group.add(tailboardGroup);

  // 4. Plush Tufted Seat + Festive Santa Courier Pilot
  const seatBench = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.24, 0.62),
    velvetSeatMat,
  );
  seatBench.position.set(0, 0.12, -0.22);
  group.add(seatBench);

  // Santa courier torso in rich crimson coat + white fur collar
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.52, 12),
    deepCrimsonMat,
  );
  torso.position.set(0, 0.46, -0.25);
  group.add(torso);

  const furCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.075, 8, 16),
    furWhiteMat,
  );
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.set(0, 0.69, -0.25);
  group.add(furCollar);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.6 }),
  );
  head.position.set(0, 0.85, -0.25);
  group.add(head);

  // Classic Santa Hat (white fur brim + red cone drooping back + white pom-pom)
  const hatBrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.055, 8, 16),
    furWhiteMat,
  );
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.set(0, 0.96, -0.25);
  group.add(hatBrim);

  const hatCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.42, 12),
    cocaRedMat,
  );
  hatCone.position.set(0, 1.14, -0.17);
  hatCone.rotation.x = 0.42;
  group.add(hatCone);

  const hatPom = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 10, 8),
    furWhiteMat,
  );
  hatPom.position.set(0, 1.3, -0.06);
  group.add(hatPom);

  // Flowing festive holiday scarf fluttering in the breeze
  const scarfTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.06, 0.62),
    new THREE.MeshStandardMaterial({
      map: candyStripeTex,
      roughness: 0.55,
    }),
  );
  scarfTail.position.set(0.14, 0.66, 0.14);
  group.add(scarfTail);

  // 5. Overflowing Santa Velvet Gift Sack + Wrapped Presents + Giant Candy Canes in Cargo Bed
  const sackMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.78,
    }),
  );
  sackMesh.scale.set(1.12, 0.92, 0.95);
  sackMesh.position.set(-0.14, 0.44, 0.62);
  sackMesh.castShadow = castShadow;
  group.add(sackMesh);

  const sackRope = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.036, 8, 16),
    goldMat,
  );
  sackRope.rotation.x = Math.PI / 2;
  sackRope.position.set(-0.14, 0.84, 0.62);
  group.add(sackRope);

  const giftGeo = new THREE.BoxGeometry(0.36, 0.34, 0.36);
  const giftPositions: Array<[number, number, number, number]> = [
    [0.34, 0.38, 0.58, 0.25],
    [0.24, 0.68, 0.74, -0.18],
    [-0.22, 0.92, 0.64, 0.14],
  ];
  giftPositions.forEach(([gx, gy, gz, rotY], idx) => {
    const gMat = new THREE.MeshStandardMaterial({
      map: giftTextures[idx % giftTextures.length],
      roughness: 0.32,
    });
    const box = new THREE.Mesh(giftGeo, gMat);
    box.position.set(gx, gy, gz);
    box.rotation.y = rotY;
    box.castShadow = castShadow;
    group.add(box);
  });

  // Mini festive candy cane sticking out of Santa's sack!
  const miniCaneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.42, 0),
    new THREE.Vector3(0.06, 0.58, 0),
    new THREE.Vector3(0.18, 0.58, 0),
    new THREE.Vector3(0.22, 0.46, 0),
  ]);
  const miniCane = new THREE.Mesh(
    new THREE.TubeGeometry(miniCaneCurve, 16, 0.048, 8, false),
    new THREE.MeshPhysicalMaterial({
      map: candyStripeTex,
      roughness: 0.14,
      clearcoat: 1.0,
    }),
  );
  miniCane.position.set(-0.46, 0.65, 0.52);
  miniCane.rotation.z = 0.28;
  group.add(miniCane);

  // 6. Twin Vintage Golden Coach Lanterns on Front Left & Right Prow Posts
  const lanternBodyGeo = new THREE.CylinderGeometry(0.095, 0.075, 0.24, 6);
  const lanternCapGeo = new THREE.ConeGeometry(0.12, 0.11, 6);
  const lanternBracketGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6);
  for (const side of [-0.88, 0.88]) {
    const bracket = new THREE.Mesh(lanternBracketGeo, goldMat);
    bracket.rotation.z = side > 0 ? -0.9 : 0.9;
    bracket.position.set(side * 0.92, 0.66, -1.22);
    group.add(bracket);

    const glassCore = new THREE.Mesh(lanternBodyGeo, warmBulbMat);
    glassCore.position.set(side * 1.02, 0.78, -1.24);
    group.add(glassCore);

    const cap = new THREE.Mesh(lanternCapGeo, goldMat);
    cap.position.set(side * 1.02, 0.94, -1.24);
    group.add(cap);
  }

  return { group, rotors, thrusters, scarfTail };
}

function createCottagePoolItem(castShadow: boolean): PooledCottage {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    roughness: 0.6,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.7,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const chimneyMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.8,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Cabin walls
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.65, 2.4), wallMat);
  cabin.position.y = 0.82;
  cabin.castShadow = castShadow;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Glowing golden windows on sides & back/front
  const winGeo = new THREE.BoxGeometry(0.55, 0.55, 0.08);
  for (const sx of [-0.65, 0.65]) {
    const winFront = new THREE.Mesh(winGeo, windowMat);
    winFront.position.set(sx, 0.92, 1.22);
    group.add(winFront);
  }
  const sideWinGeo = new THREE.BoxGeometry(0.08, 0.55, 0.65);
  for (const sx of [-1.32, 1.32]) {
    const winSide = new THREE.Mesh(sideWinGeo, windowMat);
    winSide.position.set(sx, 0.92, 0);
    group.add(winSide);
  }

  // Timber base trim
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 2.6), trimMat);
  porch.position.y = 0.1;
  group.add(porch);

  // Snow-covered pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.25, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.25;
  roof.castShadow = castShadow;
  group.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.9, 0.45),
    chimneyMat,
  );
  chimney.position.set(0.62, 2.45, -0.35);
  group.add(chimney);

  // Target rooftop glowing landing pad + tall light pillar
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.09, 10, 28),
    padMat,
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.set(0, 2.95, 0);
  group.add(beaconRing);

  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.1, 4.2, 16, 1, true),
    beamMat,
  );
  beaconBeam.position.set(0, 4.9, 0);
  group.add(beaconBeam);

  group.visible = false;

  return {
    group,
    beaconRing,
    beaconBeam,
    padMat,
    beamMat,
    windowMat,
    active: false,
    delivered: false,
    x: 0,
    z: 0,
    roofY: ROOF_TARGET_HEIGHT,
  };
}

function createCandyPoolItem(
  variant: number,
  candyStripeTex: THREE.CanvasTexture,
  swirlTex: THREE.CanvasTexture,
  foilRedTex: THREE.CanvasTexture,
  foilGreenTex: THREE.CanvasTexture,
): PooledCoin {
  const group = new THREE.Group();
  const kind = variant % 3;

  const goldRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.75,
    roughness: 0.22,
    emissive: 0xa16207,
    emissiveIntensity: 0.35,
  });
  const greenBowMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.32,
    emissive: 0x14532d,
    emissiveIntensity: 0.3,
  });
  const redBowMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.28,
    emissive: 0x9f1239,
    emissiveIntensity: 0.35,
  });

  if (kind === 0) {
    // Variant 0: Classic Festive Red-and-White Peppermint Candy Cane
    const caneCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, -0.78, 0),
      new THREE.Vector3(-0.1, 0.28, 0),
      new THREE.Vector3(-0.04, 0.62, 0),
      new THREE.Vector3(0.22, 0.74, 0),
      new THREE.Vector3(0.42, 0.56, 0),
      new THREE.Vector3(0.4, 0.28, 0),
    ]);
    const caneMat = new THREE.MeshPhysicalMaterial({
      map: candyStripeTex,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: 0x5c0f1b,
      emissiveIntensity: 0.22,
    });
    const caneMesh = new THREE.Mesh(
      new THREE.TubeGeometry(caneCurve, 28, 0.16, 12, false),
      caneMat,
    );
    group.add(caneMesh);

    const endCapGeo = new THREE.SphereGeometry(0.16, 10, 10);
    const botCap = new THREE.Mesh(endCapGeo, caneMat);
    botCap.position.set(-0.1, -0.78, 0);
    const topCap = new THREE.Mesh(endCapGeo, caneMat);
    topCap.position.set(0.4, 0.28, 0);
    group.add(botCap, topCap);

    // Festive emerald ribbon bow around the cane
    const bow = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.16, 0.045, 20, 6),
      greenBowMat,
    );
    bow.position.set(-0.1, 0.08, 0.14);
    group.add(bow);
  } else if (kind === 1) {
    // Variant 1: Glossy Swirling Peppermint Holiday Lollipop
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      clearcoat: 1.0,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.18,
    });
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: swirlTex,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      emissive: 0x450a0a,
      emissiveIntensity: 0.22,
    });
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.2, 24),
      [rimMat, faceMat, faceMat],
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 0.22;
    group.add(disc);

    const sugarRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.085, 10, 24),
      rimMat,
    );
    sugarRim.position.y = 0.22;
    group.add(sugarRim);

    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.88, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
    );
    stick.position.y = -0.68;
    group.add(stick);

    const bow = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.14, 0.04, 18, 6),
      redBowMat,
    );
    bow.position.set(0, -0.38, 0.08);
    group.add(bow);
  } else {
    // Variant 2: Foil-Wrapped New Year Holiday Bonbon Sweet
    const foilTex = variant % 2 === 0 ? foilRedTex : foilGreenTex;
    const foilMat = new THREE.MeshPhysicalMaterial({
      map: foilTex,
      metalness: 0.55,
      roughness: 0.2,
      clearcoat: 0.9,
      emissive: variant % 2 === 0 ? 0x6b0f1a : 0x0b4a26,
      emissiveIntensity: 0.26,
    });

    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 18, 14),
      foilMat,
    );
    center.scale.set(1.18, 0.72, 0.72);
    group.add(center);

    const flareGeo = new THREE.ConeGeometry(0.32, 0.42, 10, 1, true);
    const flareMat = new THREE.MeshPhysicalMaterial({
      map: foilTex,
      metalness: 0.6,
      roughness: 0.22,
      side: THREE.DoubleSide,
    });
    const tieGeo = new THREE.TorusGeometry(0.14, 0.036, 8, 16);

    for (const side of [-1, 1]) {
      const twist = new THREE.Mesh(flareGeo, flareMat);
      twist.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      twist.position.x = side * 0.74;
      group.add(twist);

      const tie = new THREE.Mesh(tieGeo, goldRibbonMat);
      tie.rotation.y = Math.PI / 2;
      tie.position.x = side * 0.55;
      group.add(tie);
    }
    group.rotation.z = 0.26;
  }

  // Subtle warm golden festive aura ring for crisp readability in flight
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.58,
    }),
  );
  group.add(outerRing);

  group.visible = false;
  return {
    group,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    value: 10,
    phase: Math.random() * Math.PI * 2,
  };
}

function createRingPoolItem(): PooledRing {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.25,
    metalness: 0.4,
    roughness: 0.2,
  });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.13, 12, 32), ringMat);
  group.add(torus);

  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.3,
  });
  const starGeo = new THREE.OctahedronGeometry(0.24, 0);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(angle) * 1.9, Math.sin(angle) * 1.9, 0);
    group.add(star);
  }

  group.visible = false;
  return {
    group,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    passed: false,
  };
}

function createFrostHazardPoolItem(): PooledHazard {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    roughness: 0.15,
    metalness: 0.2,
    clearcoat: 0.8,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), coreMat);
  group.add(core);

  const spikeGeo = new THREE.ConeGeometry(0.26, 0.95, 5);
  const dirs: Array<[number, number, number, number, number]> = [
    [0, 0.78, 0, 0, 0],
    [0, -0.78, 0, Math.PI, 0],
    [0.78, 0, 0, 0, -Math.PI / 2],
    [-0.78, 0, 0, 0, Math.PI / 2],
    [0, 0, 0.78, Math.PI / 2, 0],
    [0, 0, -0.78, -Math.PI / 2, 0],
  ];
  for (const [px, py, pz, rx, rz] of dirs) {
    const spike = new THREE.Mesh(spikeGeo, iceMat);
    spike.position.set(px, py, pz);
    spike.rotation.set(rx, 0, rz);
    group.add(spike);
  }

  group.visible = false;
  return {
    group,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    rotSpeed: 1.4 + Math.random() * 1.2,
  };
}

export function mountWinterCourierScene(
  container: HTMLElement,
  callbacks: CourierSceneCallbacks,
): CourierEngineController {
  // 1. Renderer + Software GL detection
  const probeCanvas = document.createElement("canvas");
  const probeGl =
    probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
  let glRenderer = "";
  if (probeGl) {
    const dbg = probeGl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) {
      glRenderer = String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
    }
  }
  const isSoftwareGl =
    /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(glRenderer);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: "high-performance",
  });
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09162b);
  scene.fog = new THREE.FogExp2(0x0c1e3b, 0.0112);

  // RoomEnvironment PBR IBL
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const width = Math.max(320, container.clientWidth);
  const height = Math.max(320, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 190);
  camera.position.set(0, 6.2, 8.6);
  renderer.setSize(width, height, false);

  // 2. Paired Lighting (Cool moon/sky hemisphere + crisp golden rim key light)
  const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfef3c7, 1.55);
  dirLight.position.set(16, 28, 14);
  if (!isSoftwareGl) {
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    dirLight.shadow.camera.left = -22;
    dirLight.shadow.camera.right = 22;
    dirLight.shadow.camera.top = 24;
    dirLight.shadow.camera.bottom = -24;
  }
  scene.add(dirLight);

  const sleighLight = new THREE.PointLight(0xffd993, 2.4, 18, 1.4);
  scene.add(sleighLight);

  // 3. Textures & Environment
  const snowGroundTex = createSnowGroundTexture(maxAniso);
  const cocaColaTex = createCocaColaPanelTexture(maxAniso);
  const candyStripeTex = createCandyStripeTexture(maxAniso);
  const swirlLollipopTex = createSwirlLollipopTexture(maxAniso);
  const foilRedTex = createFoilWrapperTexture("#dc2626", "#f43f5e", maxAniso);
  const foilGreenTex = createFoilWrapperTexture("#15803d", "#22c55e", maxAniso);
  const giftTextures = [
    createGiftWrapTexture("#e11d48", "#facc15", maxAniso),
    createGiftWrapTexture("#0284c7", "#f8fafc", maxAniso),
    createGiftWrapTexture("#7c3aed", "#fde047", maxAniso),
  ];

  // Snowy valley terrain plane
  const groundGeo = new THREE.PlaneGeometry(66, 170, 26, 26);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    // Raise rolling snow hills along the outer borders
    const edgeFactor = Math.max(0, Math.abs(gx) - 11.2);
    const hill = edgeFactor * 0.28 + Math.sin(gx * 0.32) * (edgeFactor > 0 ? 0.65 : 0.12);
    posAttr.setY(i, hill);
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    map: snowGroundTex,
    roughness: 0.82,
    metalness: 0.04,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(0, 0, -68);
  groundMesh.receiveShadow = !isSoftwareGl;
  scene.add(groundMesh);

  // Night Sky Starfield + Glowing Crescent Moon + Aurora Ribbons
  const starCount = isSoftwareGl ? 180 : 380;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 140;
    starPos[i * 3 + 1] = 14 + Math.random() * 44;
    starPos[i * 3 + 2] = -30 - Math.random() * 120;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.42,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
  );
  moonMesh.position.set(-24, 30, -125);
  scene.add(moonMesh);

  const auroraMat1 = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auroraMat2 = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auroraArc1 = new THREE.Mesh(
    new THREE.TorusGeometry(32, 1.9, 6, 40, Math.PI * 0.65),
    auroraMat1,
  );
  auroraArc1.position.set(4, 18, -110);
  auroraArc1.rotation.set(0.25, 0.2, 0.45);
  scene.add(auroraArc1);

  const auroraArc2 = new THREE.Mesh(
    new THREE.TorusGeometry(28, 1.5, 6, 40, Math.PI * 0.6),
    auroraMat2,
  );
  auroraArc2.position.set(-6, 22, -116);
  auroraArc2.rotation.set(0.18, -0.25, 0.65);
  scene.add(auroraArc2);

  // Instanced Snowy Pine Trees bordering the corridor
  const treeCount = isSoftwareGl ? 36 : 64;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.24, 1.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }),
    treeCount,
  );
  const pineBotInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.35, 2.3, 7),
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 }),
    treeCount,
  );
  const pineTopInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.95, 2.0, 7),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.55 }),
    treeCount,
  );
  const treeCoords: Array<{ x: number; z: number; scale: number }> = [];
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (12.8 + (i % 5) * 2.6 + Math.random() * 1.8);
    const z = -125 + (i / treeCount) * 140;
    const scale = 0.85 + (i % 4) * 0.22;
    treeCoords.push({ x, z, scale });
  }
  scene.add(trunkInst, pineBotInst, pineTopInst);

  // Instanced Ambient Snowfall Particles
  const snowFlakeCount = isSoftwareGl ? 75 : 150;
  const snowFlakesInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 }),
    snowFlakeCount,
  );
  const flakeCoords: Array<{ x: number; y: number; z: number; speedY: number }> = [];
  for (let i = 0; i < snowFlakeCount; i++) {
    flakeCoords.push({
      x: (Math.random() - 0.5) * 32,
      y: 1 + Math.random() * 15,
      z: -48 + Math.random() * 58,
      speedY: 2.2 + Math.random() * 2.5,
    });
  }
  scene.add(snowFlakesInst);

  // Burst confetti pool for pickups/deliveries
  const burstCount = 56;
  const burstInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    burstCount,
  );
  burstInst.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(burstCount * 3),
    3,
  );
  const burstPool: BurstParticle[] = Array.from({ length: burstCount }, () => ({
    active: false,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.6,
    color: new THREE.Color(0xfacc15),
  }));
  scene.add(burstInst);

  // 4. Player Sleigh + Drop Reticle
  const sleighModel = createCourierSleighGroup(
    giftTextures,
    cocaColaTex,
    candyStripeTex,
    !isSoftwareGl,
  );
  sleighModel.group.position.set(0, 5.0, 0);
  scene.add(sleighModel.group);

  const reticleGroup = new THREE.Group();
  const reticleRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const reticleOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1.04, 28),
    reticleRingMat,
  );
  reticleOuter.rotation.x = -Math.PI / 2;
  const reticleDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 16),
    reticleRingMat,
  );
  reticleDot.rotation.x = -Math.PI / 2;
  reticleGroup.add(reticleOuter, reticleDot);
  reticleGroup.position.set(0, 2.5, -5.0);
  scene.add(reticleGroup);

  // 5. Gameplay Object Pools
  const cottagePool: PooledCottage[] = Array.from({ length: 8 }, () => {
    const item = createCottagePoolItem(!isSoftwareGl);
    scene.add(item.group);
    return item;
  });
  const coinPool: PooledCoin[] = Array.from({ length: 20 }, (_, idx) => {
    const item = createCandyPoolItem(
      idx,
      candyStripeTex,
      swirlLollipopTex,
      foilRedTex,
      foilGreenTex,
    );
    scene.add(item.group);
    return item;
  });
  const ringPool: PooledRing[] = Array.from({ length: 5 }, () => {
    const item = createRingPoolItem();
    scene.add(item.group);
    return item;
  });
  const hazardPool: PooledHazard[] = Array.from({ length: 6 }, () => {
    const item = createFrostHazardPoolItem();
    scene.add(item.group);
    return item;
  });
  const giftPool: ActiveGift[] = Array.from({ length: 8 }, (_, idx) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.54, 0.62),
      new THREE.MeshStandardMaterial({
        map: giftTextures[idx % giftTextures.length],
        roughness: 0.35,
      }),
    );
    const bow = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.14, 0.04, 24, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5 }),
    );
    bow.position.y = 0.32;
    g.add(box, bow);
    g.visible = false;
    scene.add(g);
    return {
      group: g,
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
    };
  });

  // Pre-allocated scratch helpers (zero per-frame allocations)
  const _dummy = new THREE.Object3D();
  const _cGold = new THREE.Color(0xfacc15);
  const _cCyan = new THREE.Color(0x38bdf8);
  const _cEmerald = new THREE.Color(0x34d399);
  const _cRose = new THREE.Color(0xfb7185);
  const _camTarget = new THREE.Vector3();
  const _camLook = new THREE.Vector3();

  // Simulation State
  let phase: CourierGamePhase = "ready";
  let timeLeft = RUN_DURATION_SEC;
  let score = 0;
  let coinsCollected = 0;
  let deliveries = 0;
  let combo = 1;
  let comboTimer = 0;
  let shields = MAX_SHIELDS;
  let invulnTimer = 0;
  let boostTimer = 0;
  let shakeTimer = 0;
  let dropCooldown = 0;
  let elapsedTime = 0;
  let lastEventLabel: string | null = null;
  let lastEventTimer = 0;

  let sleighX = 0;
  let sleighY = 5.0;
  let sleighBank = 0;
  let sleighPitch = 0;
  let targetPointerX: number | null = null;
  let targetPointerY: number | null = null;
  const keys = { left: false, right: false, up: false, down: false };

  let cottageSpawnTimer = 0.4;
  let coinWaveTimer = 0.3;
  let ringSpawnTimer = 4.2;
  let hazardSpawnTimer = 3.2;
  let lastHudEmit = 0;

  function spawnBurst(
    x: number,
    y: number,
    z: number,
    color: THREE.Color,
    count = 10,
  ): void {
    let spawned = 0;
    for (let i = 0; i < burstPool.length && spawned < count; i++) {
      const p = burstPool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = (Math.random() - 0.5) * 9;
        p.vy = 2 + Math.random() * 6.5;
        p.vz = (Math.random() - 0.5) * 7;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.35;
        p.color.copy(color);
        burstInst.setColorAt(i, p.color);
        spawned++;
      }
    }
    if (burstInst.instanceColor) {
      burstInst.instanceColor.needsUpdate = true;
    }
  }

  function setBannerEvent(msg: string): void {
    lastEventLabel = msg;
    lastEventTimer = 1.65;
  }

  function resetAllPools(): void {
    for (const c of cottagePool) {
      c.active = false;
      c.delivered = false;
      c.group.visible = false;
    }
    for (const c of coinPool) {
      c.active = false;
      c.group.visible = false;
    }
    for (const r of ringPool) {
      r.active = false;
      r.passed = false;
      r.group.visible = false;
    }
    for (const h of hazardPool) {
      h.active = false;
      h.group.visible = false;
    }
    for (const g of giftPool) {
      g.active = false;
      g.group.visible = false;
    }
    for (const b of burstPool) {
      b.active = false;
    }
  }

  function seedInitialTrackObjects(): void {
    // Place welcoming starter cottages & coins so frame 1 is alive
    const starterZ = [-38, -68, -96];
    starterZ.forEach((zPos, i) => {
      const cottage = cottagePool[i];
      cottage.active = true;
      cottage.delivered = false;
      cottage.x = i === 0 ? -4.5 : i === 1 ? 4.8 : -2.2;
      cottage.z = zPos;
      cottage.padMat.color.setHex(0x38bdf8);
      cottage.padMat.emissive.setHex(0x0ea5e9);
      cottage.beamMat.color.setHex(0x7dd3fc);
      cottage.beamMat.opacity = 0.22;
      cottage.group.position.set(cottage.x, 0, cottage.z);
      cottage.group.visible = true;
    });

    for (let i = 0; i < 6; i++) {
      const coin = coinPool[i];
      coin.active = true;
      coin.x = (i % 2 === 0 ? 1 : -1) * 2.5;
      coin.y = 4.6;
      coin.z = -24 - i * 8;
      coin.value = 10;
      coin.group.position.set(coin.x, coin.y, coin.z);
      coin.group.visible = true;
    }
  }

  function emitHud(force = false): void {
    if (!force && elapsedTime - lastHudEmit < 0.08) return;
    lastHudEmit = elapsedTime;
    const forwardSpeed =
      BASE_FORWARD_SPEED + (boostTimer > 0 ? BOOST_EXTRA_SPEED : 0);

    // Determine reticle lock state against active undelivered cottages
    const tFall = Math.max(0.12, (sleighY - ROOF_TARGET_HEIGHT) / GIFT_FALL_SPEED);
    const reticleZ = -(forwardSpeed * GIFT_DRIFT_RATIO) * tFall;
    let reticleLocked = false;
    for (let i = 0; i < cottagePool.length; i++) {
      const cot = cottagePool[i];
      if (!cot.active || cot.delivered) continue;
      if (Math.hypot(sleighX - cot.x, reticleZ - cot.z) <= 2.95) {
        reticleLocked = true;
        break;
      }
    }

    callbacks.onHudUpdate({
      phase,
      timeLeft: Math.max(0, timeLeft),
      score: Math.round(score),
      coinsCollected,
      deliveries,
      combo,
      comboTimer,
      shields,
      maxShields: MAX_SHIELDS,
      boostTimer,
      speedKmh: Math.round(forwardSpeed * 3.8),
      dropCooldownRatio: Math.max(0, Math.min(1, dropCooldown / GIFT_DROP_COOLDOWN)),
      reticleLocked,
      lastEventLabel: lastEventTimer > 0 ? lastEventLabel : null,
    });
  }

  function startRun(): void {
    phase = "playing";
    timeLeft = RUN_DURATION_SEC;
    score = 0;
    coinsCollected = 0;
    deliveries = 0;
    combo = 1;
    comboTimer = 0;
    shields = MAX_SHIELDS;
    invulnTimer = 0;
    boostTimer = 0;
    shakeTimer = 0;
    dropCooldown = 0;
    lastEventLabel = null;
    lastEventTimer = 0;

    sleighX = 0;
    sleighY = 5.0;
    sleighBank = 0;
    sleighPitch = 0;
    targetPointerX = null;
    targetPointerY = null;

    cottageSpawnTimer = 1.6;
    coinWaveTimer = 0.7;
    ringSpawnTimer = 3.5;
    hazardSpawnTimer = 2.6;

    resetAllPools();
    seedInitialTrackObjects();
    emitHud(true);
  }

  function finishRun(): void {
    if (phase === "ended") return;
    phase = "ended";
    timeLeft = 0;
    callbacks.onSoundEvent("finish");
    emitHud(true);
    callbacks.onRunEnded({
      score: Math.round(score),
      coinsCollected,
      deliveries,
    });
  }

  function dropGift(): void {
    if (phase !== "playing" || dropCooldown > 0) return;
    for (let i = 0; i < giftPool.length; i++) {
      const g = giftPool[i];
      if (!g.active) {
        const forwardSpeed =
          BASE_FORWARD_SPEED + (boostTimer > 0 ? BOOST_EXTRA_SPEED : 0);
        g.active = true;
        g.x = sleighX;
        g.y = sleighY - 0.65;
        g.z = 0;
        g.vx = 0;
        g.vy = -GIFT_FALL_SPEED;
        g.vz = forwardSpeed * (1 - GIFT_DRIFT_RATIO);
        g.group.position.set(g.x, g.y, g.z);
        g.group.visible = true;
        dropCooldown = GIFT_DROP_COOLDOWN;
        callbacks.onSoundEvent("drop");
        return;
      }
    }
  }

  function spawnCottage(): void {
    for (let i = 0; i < cottagePool.length; i++) {
      const cot = cottagePool[i];
      if (!cot.active) {
        cot.active = true;
        cot.delivered = false;
        cot.x = (Math.random() - 0.5) * 14.5;
        cot.z = -118;
        cot.padMat.color.setHex(0x38bdf8);
        cot.padMat.emissive.setHex(0x0ea5e9);
        cot.beamMat.color.setHex(0x7dd3fc);
        cot.beamMat.opacity = 0.22;
        cot.group.position.set(cot.x, 0, cot.z);
        cot.group.visible = true;
        return;
      }
    }
  }

  function spawnCoinArc(): void {
    const startX = (Math.random() - 0.5) * 14;
    const endX = Math.max(-8.5, Math.min(8.5, startX + (Math.random() - 0.5) * 6));
    const baseY = 3.8 + Math.random() * 2.8;
    const count = 4;
    let spawned = 0;
    for (let i = 0; i < coinPool.length && spawned < count; i++) {
      const c = coinPool[i];
      if (!c.active) {
        const t = spawned / Math.max(1, count - 1);
        c.active = true;
        c.x = THREE.MathUtils.lerp(startX, endX, t);
        c.y = baseY + Math.sin(t * Math.PI) * 1.1;
        c.z = -114 - spawned * 4.5;
        c.value = 10;
        c.group.position.set(c.x, c.y, c.z);
        c.group.visible = true;
        spawned++;
      }
    }
  }

  function spawnRing(): void {
    for (let i = 0; i < ringPool.length; i++) {
      const r = ringPool[i];
      if (!r.active) {
        r.active = true;
        r.passed = false;
        r.x = (Math.random() - 0.5) * 13;
        r.y = 4.2 + Math.random() * 2.7;
        r.z = -120;
        r.group.position.set(r.x, r.y, r.z);
        r.group.visible = true;
        return;
      }
    }
  }

  function spawnHazard(): void {
    for (let i = 0; i < hazardPool.length; i++) {
      const h = hazardPool[i];
      if (!h.active) {
        h.active = true;
        h.x = (Math.random() - 0.5) * 15.5;
        h.y = 3.5 + Math.random() * 3.8;
        h.z = -118;
        h.group.position.set(h.x, h.y, h.z);
        h.group.visible = true;
        return;
      }
    }
  }

  seedInitialTrackObjects();

  let rafId = 0;
  let timerId = 0;
  let disposed = false;
  let lastTime = performance.now();

  const updateTreesAndSnow = (forwardSpeed: number, dt: number) => {
    for (let i = 0; i < treeCount; i++) {
      const tc = treeCoords[i];
      tc.z += forwardSpeed * dt;
      if (tc.z > 16) {
        tc.z -= 140;
      }
      _dummy.rotation.set(0, i * 0.7, 0);
      _dummy.scale.setScalar(tc.scale);
      _dummy.position.set(tc.x, 0.65 * tc.scale, tc.z);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, 2.0 * tc.scale, tc.z);
      _dummy.updateMatrix();
      pineBotInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, 3.35 * tc.scale, tc.z);
      _dummy.updateMatrix();
      pineTopInst.setMatrixAt(i, _dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    pineBotInst.instanceMatrix.needsUpdate = true;
    pineTopInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < snowFlakeCount; i++) {
      const f = flakeCoords[i];
      f.y -= f.speedY * dt;
      f.z += forwardSpeed * 0.65 * dt;
      if (f.y < 0.3) f.y = 15 + Math.random() * 3;
      if (f.z > 10) f.z -= 58;
      _dummy.position.set(f.x + Math.sin(elapsedTime * 1.4 + i) * 0.35, f.y, f.z);
      _dummy.rotation.set(elapsedTime + i, elapsedTime * 0.7, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      snowFlakesInst.setMatrixAt(i, _dummy.matrix);
    }
    snowFlakesInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < burstPool.length; i++) {
      const p = burstPool[i];
      if (!p.active) {
        _dummy.scale.setScalar(0);
        _dummy.position.set(0, -20, 0);
        _dummy.updateMatrix();
        burstInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.scale.setScalar(0);
        _dummy.position.set(0, -20, 0);
        _dummy.updateMatrix();
        burstInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 14 * dt;
      p.z += p.vz * dt;
      const sc = 1 - p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(Math.max(0.01, sc));
      _dummy.updateMatrix();
      burstInst.setMatrixAt(i, _dummy.matrix);
    }
    burstInst.instanceMatrix.needsUpdate = true;
  };

  const stepSimulation = (dt: number) => {
    elapsedTime += dt;
    const isPlaying = phase === "playing";
    const forwardSpeed = isPlaying
      ? BASE_FORWARD_SPEED + (boostTimer > 0 ? BOOST_EXTRA_SPEED : 0)
      : 10;

    // Scroll snow ground texture smoothly
    snowGroundTex.offset.y = (snowGroundTex.offset.y - (forwardSpeed * dt) / 18.8) % 1;

    if (isPlaying) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        finishRun();
      }
      if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (lastEventTimer > 0) lastEventTimer = Math.max(0, lastEventTimer - dt);
      if (comboTimer > 0) {
        comboTimer -= dt;
        if (comboTimer <= 0) combo = 1;
      }

      // Steer sleigh
      let moveX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      let moveY = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);

      let targetX = sleighX + moveX * 13.5 * dt;
      let targetY = sleighY + moveY * 8.2 * dt;

      if (targetPointerX !== null) {
        const desiredX = targetPointerX * SLEIGH_X_LIMIT;
        targetX = THREE.MathUtils.damp(sleighX, desiredX, 9.5, dt);
        moveX = (desiredX - sleighX) * 0.45;
      }
      if (targetPointerY !== null) {
        const desiredY = THREE.MathUtils.lerp(
          SLEIGH_Y_MIN,
          SLEIGH_Y_MAX,
          (1 - targetPointerY) * 0.5,
        );
        targetY = THREE.MathUtils.damp(sleighY, desiredY, 8.5, dt);
        moveY = (desiredY - sleighY) * 0.45;
      }

      sleighX = Math.max(-SLEIGH_X_LIMIT, Math.min(SLEIGH_X_LIMIT, targetX));
      sleighY = Math.max(SLEIGH_Y_MIN, Math.min(SLEIGH_Y_MAX, targetY));

      sleighBank = THREE.MathUtils.damp(sleighBank, -moveX * 0.44, 10, dt);
      sleighPitch = THREE.MathUtils.damp(sleighPitch, moveY * 0.24, 10, dt);

      score += dt * 12 * combo;

      // Spawners
      cottageSpawnTimer -= dt;
      if (cottageSpawnTimer <= 0) {
        spawnCottage();
        cottageSpawnTimer = 2.1 + Math.random() * 1.1;
      }
      coinWaveTimer -= dt;
      if (coinWaveTimer <= 0) {
        spawnCoinArc();
        coinWaveTimer = 1.65 + Math.random() * 0.75;
      }
      ringSpawnTimer -= dt;
      if (ringSpawnTimer <= 0) {
        spawnRing();
        ringSpawnTimer = 5.4 + Math.random() * 2.2;
      }
      hazardSpawnTimer -= dt;
      if (hazardSpawnTimer <= 0) {
        spawnHazard();
        hazardSpawnTimer = Math.max(1.75, 3.1 - (RUN_DURATION_SEC - timeLeft) * 0.025);
      }
    } else {
      // Gentle showcase hover on Start/Ended screen
      sleighX = Math.sin(elapsedTime * 0.65) * 3.5;
      sleighY = 5.0 + Math.sin(elapsedTime * 1.3) * 0.35;
      sleighBank = -Math.cos(elapsedTime * 0.65) * 0.2;
      sleighPitch = 0;
    }

    // Apply sleigh transform & animations
    const hoverBob = Math.sin(elapsedTime * 4.2) * 0.09;
    sleighModel.group.position.set(sleighX, sleighY + hoverBob, 0);
    sleighModel.group.rotation.set(sleighPitch, 0, sleighBank);
    sleighModel.group.visible =
      invulnTimer <= 0 || Math.floor(elapsedTime * 14) % 2 === 0;
    sleighModel.scarfTail.rotation.y = Math.sin(elapsedTime * 11) * 0.3;
    for (const bell of sleighModel.rotors) {
      bell.rotation.y += dt * 4;
    }
    const flameScale =
      boostTimer > 0
        ? 1.65 + Math.sin(elapsedTime * 28) * 0.25
        : 0.85 + Math.sin(elapsedTime * 18) * 0.14;
    for (const ex of sleighModel.thrusters) {
      ex.scale.set(1, flameScale, 1);
    }
    sleighLight.position.set(sleighX, sleighY + 1.15, 2.2);

    // Aim Reticle projection
    const tFall = Math.max(0.12, (sleighY - ROOF_TARGET_HEIGHT) / GIFT_FALL_SPEED);
    const reticleZ = -(forwardSpeed * GIFT_DRIFT_RATIO) * tFall;
    let reticleLocked = false;

    // Move & check Cottages
    for (let i = 0; i < cottagePool.length; i++) {
      const cot = cottagePool[i];
      if (!cot.active) continue;
      cot.z += forwardSpeed * dt;
      if (cot.z > 15) {
        cot.active = false;
        cot.group.visible = false;
        continue;
      }
      cot.group.position.set(cot.x, 0, cot.z);
      cot.beaconRing.rotation.z += dt * 1.8;
      if (!cot.delivered && Math.hypot(sleighX - cot.x, reticleZ - cot.z) <= 2.95) {
        reticleLocked = true;
      }
    }

    reticleGroup.visible = isPlaying;
    reticleGroup.position.set(sleighX, ROOF_TARGET_HEIGHT + 0.15, reticleZ);
    reticleGroup.rotation.y += dt * 2.2;
    reticleRingMat.color.setHex(reticleLocked ? 0x34d399 : 0x38bdf8);
    reticleGroup.scale.setScalar(reticleLocked ? 1.24 + Math.sin(elapsedTime * 12) * 0.08 : 0.95);

    // Move & check Coins
    for (let i = 0; i < coinPool.length; i++) {
      const c = coinPool[i];
      if (!c.active) continue;
      c.z += forwardSpeed * dt;
      if (c.z > 13) {
        c.active = false;
        c.group.visible = false;
        continue;
      }
      c.group.position.set(c.x, c.y + Math.sin(elapsedTime * 4 + c.phase) * 0.18, c.z);
      c.group.rotation.y += dt * 3.2;

      if (isPlaying && Math.hypot(c.x - sleighX, c.y - sleighY, c.z) <= 2.2) {
        c.active = false;
        c.group.visible = false;
        const gained = boostTimer > 0 ? c.value + 4 : c.value;
        coinsCollected += gained;
        score += gained * 5 * combo;
        spawnBurst(c.x, c.y, c.z, i % 2 === 0 ? _cRose : _cGold, 10);
        setBannerEvent(`+${gained} şirinlik!`);
        callbacks.onSoundEvent("coin");
      }
    }

    // Move & check Boost Rings
    for (let i = 0; i < ringPool.length; i++) {
      const r = ringPool[i];
      if (!r.active) continue;
      r.z += forwardSpeed * dt;
      if (r.z > 14) {
        r.active = false;
        r.group.visible = false;
        continue;
      }
      r.group.position.set(r.x, r.y, r.z);
      r.group.rotation.z += dt * 1.4;

      if (
        isPlaying &&
        !r.passed &&
        Math.abs(r.z) <= 1.35 &&
        Math.hypot(r.x - sleighX, r.y - sleighY) <= 2.35
      ) {
        r.passed = true;
        boostTimer = 3.2;
        combo = Math.min(4, combo + 1);
        comboTimer = 6.0;
        const bonusCoins = 18;
        coinsCollected += bonusCoins;
        score += 120 * combo;
        spawnBurst(r.x, r.y, r.z, _cCyan, 14);
        setBannerEvent(`Tezkor xalqa! x${combo} (+${bonusCoins} şirinlik)`);
        callbacks.onSoundEvent("ring");
      }
    }

    // Move & check Frost Hazards
    for (let i = 0; i < hazardPool.length; i++) {
      const h = hazardPool[i];
      if (!h.active) continue;
      h.z += forwardSpeed * dt;
      if (h.z > 13) {
        h.active = false;
        h.group.visible = false;
        continue;
      }
      h.group.position.set(h.x, h.y, h.z);
      h.group.rotation.x += dt * h.rotSpeed;
      h.group.rotation.y += dt * h.rotSpeed * 0.8;

      if (
        isPlaying &&
        invulnTimer <= 0 &&
        Math.hypot(h.x - sleighX, h.y - sleighY, h.z) <= 1.7
      ) {
        h.active = false;
        h.group.visible = false;
        shields -= 1;
        combo = 1;
        comboTimer = 0;
        invulnTimer = 1.4;
        shakeTimer = 0.32;
        spawnBurst(h.x, h.y, h.z, _cRose, 12);
        setBannerEvent("Muz buluti! -1 qalqon");
        callbacks.onSoundEvent("hit");
        if (shields <= 0) {
          finishRun();
        }
      }
    }

    // Move & check Active Dropped Gifts
    for (let i = 0; i < giftPool.length; i++) {
      const g = giftPool[i];
      if (!g.active) continue;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      g.vy -= 5.5 * dt;
      g.group.position.set(g.x, g.y, g.z);
      g.group.rotation.y += dt * 4.2;
      g.group.rotation.x += dt * 1.4;

      // Check delivery hit against cottages
      let hitDelivery = false;
      if (g.y <= ROOF_TARGET_HEIGHT + 1.1 && g.y >= 1.2) {
        for (let cIdx = 0; cIdx < cottagePool.length; cIdx++) {
          const cot = cottagePool[cIdx];
          if (!cot.active || cot.delivered) continue;
          if (Math.hypot(g.x - cot.x, g.z - cot.z) <= 2.95) {
            cot.delivered = true;
            cot.padMat.color.setHex(0x34d399);
            cot.padMat.emissive.setHex(0x10b981);
            cot.beamMat.color.setHex(0x6ee7b7);
            cot.beamMat.opacity = 0.42;

            deliveries += 1;
            combo = Math.min(4, combo + 1);
            comboTimer = 6.5;
            const deliveryCoins = 35 + (combo - 1) * 10;
            coinsCollected += deliveryCoins;
            score += 220 * combo;
            spawnBurst(cot.x, cot.roofY + 0.6, cot.z, _cEmerald, 16);
            setBannerEvent(`Yetkazildi! +${deliveryCoins} şirinlik (x${combo})`);
            callbacks.onSoundEvent("delivery");

            g.active = false;
            g.group.visible = false;
            hitDelivery = true;
            break;
          }
        }
      }

      if (!hitDelivery && (g.y <= 0.25 || g.z > 15)) {
        g.active = false;
        g.group.visible = false;
        spawnBurst(g.x, 0.35, g.z, _cCyan, 6);
      }
    }

    updateTreesAndSnow(forwardSpeed, dt);

    // Camera follow with optional impact shake & boost FOV feel
    const shakeX = shakeTimer > 0 ? Math.sin(elapsedTime * 55) * 0.25 * shakeTimer : 0;
    const shakeY = shakeTimer > 0 ? Math.cos(elapsedTime * 48) * 0.22 * shakeTimer : 0;
    _camTarget.set(sleighX * 0.58 + shakeX, sleighY + 2.35 + shakeY, 7.65);
    camera.position.lerp(_camTarget, 1 - Math.exp(-8 * dt));
    _camLook.set(sleighX * 0.72, sleighY * 0.5 + 0.55, -16);
    camera.lookAt(_camLook);
    const targetFov = boostTimer > 0 ? 64 : 55;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
      camera.updateProjectionMatrix();
    }

    emitHud(false);
  };

  const renderAfterSync = (callback: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === "function") {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.WAIT_FAILED || status === gl.TIMEOUT_EXPIRED) {
            timerId = window.setTimeout(poll, 16);
          } else {
            gl.deleteSync(sync);
            timerId = window.setTimeout(callback, 65);
          }
        };
        timerId = window.setTimeout(poll, 16);
        return;
      }
    }
    timerId = window.setTimeout(callback, 80);
  };

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
    lastTime = now;

    if (!document.hidden) {
      stepSimulation(dt);
      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      renderAfterSync(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  // Resize observer cleanly keeps aspect ratio crisp across desktop/tablet/mobile
  const handleResize = () => {
    if (disposed) return;
    const w = Math.max(280, container.clientWidth);
    const h = Math.max(280, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const ro = new ResizeObserver(handleResize);
  ro.observe(container);
  window.addEventListener("resize", handleResize);

  emitHud(true);
  if (isSoftwareGl) {
    tick();
  } else {
    rafId = window.requestAnimationFrame(tick);
  }

  return {
    startRun,
    setKeyboardInput(patch) {
      Object.assign(keys, patch);
      if (
        patch.left ||
        patch.right ||
        patch.up ||
        patch.down
      ) {
        targetPointerX = null;
        targetPointerY = null;
      }
    },
    setPointerSteer(nx, ny) {
      targetPointerX = nx === null ? null : Math.max(-1, Math.min(1, nx));
      targetPointerY = ny === null ? null : Math.max(-1, Math.min(1, ny));
    },
    nudgeSteer(dxNorm, dyNorm) {
      targetPointerX = null;
      targetPointerY = null;
      sleighX = Math.max(
        -SLEIGH_X_LIMIT,
        Math.min(SLEIGH_X_LIMIT, sleighX + dxNorm * SLEIGH_X_LIMIT),
      );
      sleighY = Math.max(
        SLEIGH_Y_MIN,
        Math.min(SLEIGH_Y_MAX, sleighY - dyNorm * (SLEIGH_Y_MAX - SLEIGH_Y_MIN)),
      );
    },
    dropGift,
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener("resize", handleResize);

      envTarget.dispose();
      snowGroundTex.dispose();
      cocaColaTex.dispose();
      candyStripeTex.dispose();
      swirlLollipopTex.dispose();
      foilRedTex.dispose();
      foilGreenTex.dispose();
      giftTextures.forEach((t) => t.dispose());

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
