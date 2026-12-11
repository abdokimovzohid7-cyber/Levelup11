import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { SleighSkinId } from "@/lib/winter-game-store";

export type CourierGamePhase = "ready" | "playing" | "ended";

export type CourierSoundEvent =
  | "coin"
  | "ring"
  | "drop"
  | "delivery"
  | "vipDelivery"
  | "hit"
  | "smash"
  | "powerup"
  | "turbo"
  | "shield"
  | "tick"
  | "finish";

export interface CourierHudSnapshot {
  phase: CourierGamePhase;
  timeLeft: number;
  score: number;
  coinsCollected: number;
  deliveries: number;
  vipDeliveries: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  comboMaxTimer: number;
  shields: number;
  maxShields: number;
  boostTimer: number;
  magnetTimer: number;
  turboCharge: number;
  turboTimer: number;
  speedKmh: number;
  dropCooldownRatio: number;
  reticleLocked: boolean;
  isCountdownUrgent: boolean;
  lastEventLabel: string | null;
}

export interface CourierSceneCallbacks {
  onHudUpdate: (snapshot: CourierHudSnapshot) => void;
  onSoundEvent: (event: CourierSoundEvent, meta?: { combo?: number; secLeft?: number }) => void;
  onRunEnded: (summary: {
    score: number;
    coinsCollected: number;
    deliveries: number;
    vipDeliveries: number;
    maxCombo: number;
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
  activateTurbo: () => void;
  setSleighSkin: (skin: SleighSkinId) => void;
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
  vipCrown: THREE.Mesh;
  roofMat: THREE.MeshToonMaterial;
  padMat: THREE.MeshToonMaterial;
  beamMat: THREE.MeshBasicMaterial;
  windowMat: THREE.MeshStandardMaterial;
  smokePuffs: THREE.Mesh[];
  active: boolean;
  delivered: boolean;
  isVip: boolean;
  bounceTimer: number;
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
  phase: number;
}

interface PooledPowerUp {
  group: THREE.Group;
  kind: "magnet" | "shield";
  active: boolean;
  x: number;
  y: number;
  z: number;
  phase: number;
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
  targetCottageIdx: number;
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

interface TrailParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface SpeedStreak {
  x: number;
  y: number;
  z: number;
  len: number;
}

interface FloatingPopup {
  sprite: THREE.Sprite;
  active: boolean;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

const RUN_DURATION_SEC = 50;
const MAX_SHIELDS = 3;
const SLEIGH_X_LIMIT = 9.4;
const SLEIGH_Y_MIN = 3.2;
const SLEIGH_Y_MAX = 7.8;
const BASE_FORWARD_SPEED = 24;
const BOOST_EXTRA_SPEED = 12;
const TURBO_EXTRA_SPEED = 19;
const TURBO_DURATION_SEC = 5.5;
const MAGNET_DURATION_SEC = 7.5;
const COMBO_MAX_DURATION = 6.5;
const GIFT_FALL_SPEED = 14.5;
const GIFT_DROP_COOLDOWN = 0.32;
const ROOF_TARGET_HEIGHT = 2.45;
const GIFT_DRIFT_RATIO = 0.42;

function createToonGradientTexture(): THREE.DataTexture {
  // Smooth 4-band soft storybook cel-shading ramp (bright, cheerful shadows — never muddy!)
  const tones = new Uint8Array([118, 168, 218, 255]);
  const tex = new THREE.DataTexture(tones, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function addCartoonOutline(
  mesh: THREE.Mesh,
  outlineMat: THREE.MeshBasicMaterial,
  scaleFactor = 1.055,
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(scaleFactor);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

function createComicPopupTexture(
  label: string,
  fillTop: string,
  fillBot: string,
  strokeColor = "#1e1b4b",
): THREE.CanvasTexture {
  const w = 256;
  const h = 112;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.font = '900 54px "Manrope", "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(label, w * 0.5, h * 0.52);

    const grad = ctx.createLinearGradient(0, 18, 0, h - 18);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBot);
    ctx.fillStyle = grad;
    ctx.fillText(label, w * 0.5, h * 0.52);

    // Glossy cartoon top highlight dot
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.arc(w * 0.24, h * 0.28, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, "rgba(30, 58, 138, 0.44)");
    g.addColorStop(0.55, "rgba(30, 58, 138, 0.18)");
    g.addColorStop(1, "rgba(30, 58, 138, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
    // Cheerful, bright powdery storybook cartoon snow palette
    const base = ctx.createLinearGradient(0, 0, size, 0);
    base.addColorStop(0, "#b8d8f8");
    base.addColorStop(0.22, "#dff0ff");
    base.addColorStop(0.5, "#f8fcff");
    base.addColorStop(0.78, "#dff0ff");
    base.addColorStop(1, "#b8d8f8");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Puffy cartoon painted snowdrift swells
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    for (let y = 0; y < size; y += 64) {
      ctx.beginPath();
      ctx.ellipse(size * 0.5, y + 20, size * 0.34, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Playful frosted sky-blue sledway rails with soft candy dashes
    ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
    ctx.fillRect(size * 0.425, 0, size * 0.018, size);
    ctx.fillRect(size * 0.557, 0, size * 0.018, size);
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    for (let y = 0; y < size; y += 48) {
      ctx.fillRect(size * 0.493, y + 8, size * 0.014, 26);
    }

    // Sparkly ice crystals & soft pastel lavender/blue snow dots
    for (let i = 0; i < 420; i++) {
      const rx = ((i * 73) % 997) / 997;
      const ry = ((i * 199) % 991) / 991;
      const r = 1.6 + (i % 3);
      ctx.fillStyle =
        i % 3 === 0
          ? "rgba(255,255,255,0.78)"
          : i % 3 === 1
            ? "rgba(186,230,253,0.45)"
            : "rgba(199,210,254,0.34)";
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

function createNightSkyDomeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    // Dreamy Pixar / Nintendo Storybook Winter Twilight Sky (deep royal indigo -> periwinkle -> rosy-lavender horizon!)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, "#142152");
    grad.addColorStop(0.28, "#223b82");
    grad.addColorStop(0.52, "#3c62b5");
    grad.addColorStop(0.7, "#6c8ce0");
    grad.addColorStop(0.84, "#a5b4fc");
    grad.addColorStop(0.93, "#fbcfe8");
    grad.addColorStop(1.0, "#93c5fd");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
    g.addColorStop(0, "rgba(255, 251, 235, 0.92)");
    g.addColorStop(0.32, "rgba(254, 240, 138, 0.42)");
    g.addColorStop(0.66, "rgba(196, 181, 253, 0.16)");
    g.addColorStop(1, "rgba(60, 98, 181, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCabinWallTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    // Warm storybook gingerbread-caramel cartoon timber planks
    ctx.fillStyle = "#b46434";
    ctx.fillRect(0, 0, size, size);
    const plankH = 32;
    for (let y = 0; y < size; y += plankH) {
      const g = ctx.createLinearGradient(0, y, 0, y + plankH);
      g.addColorStop(0, "#d9854a");
      g.addColorStop(0.55, "#c06c36");
      g.addColorStop(1, "#8d4720");
      ctx.fillStyle = g;
      ctx.fillRect(0, y, size, plankH - 3);
      ctx.fillStyle = "rgba(42, 22, 14, 0.55)";
      ctx.fillRect(0, y + plankH - 3, size, 3);
    }
    // Thick white icing snow drift hugging the cabin base
    ctx.fillStyle = "rgba(240, 249, 255, 0.85)";
    ctx.beginPath();
    ctx.moveTo(0, size);
    ctx.lineTo(0, size - 26);
    for (let x = 0; x <= size; x += 32) {
      ctx.quadraticCurveTo(x + 16, size - 42, x + 32, size - 24);
    }
    ctx.lineTo(size, size);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
  castShadow: boolean,
): {
  group: THREE.Group;
  rotors: THREE.Mesh[];
  thrusters: THREE.Mesh[];
  scarfTail: THREE.Mesh;
  hatPom: THREE.Mesh;
  applySkin: (skin: SleighSkinId) => { trailHex: number; lightHex: number };
} {
  const group = new THREE.Group();
  const rotors: THREE.Mesh[] = [];
  const thrusters: THREE.Mesh[] = [];

  // Glossy candy-lacquer Coca-Cola crimson + chunky cartoon Victorian gold + plush toon fur
  const cocaRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xf41639,
    metalness: 0.1,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const deepCrimsonMat = new THREE.MeshToonMaterial({
    color: 0xc8102e,
    gradientMap: toonGrad,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    metalness: 0.82,
    roughness: 0.2,
    clearcoat: 0.75,
    emissive: 0x92400e,
    emissiveIntensity: 0.24,
  });
  const woodFloorMat = new THREE.MeshToonMaterial({
    color: 0x854d0e,
    gradientMap: toonGrad,
  });
  const velvetSeatMat = new THREE.MeshToonMaterial({
    color: 0xb91c1c,
    gradientMap: toonGrad,
  });
  const furWhiteMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    gradientMap: toonGrad,
  });
  const pineGarlandMat = new THREE.MeshToonMaterial({
    color: 0x22c55e,
    gradientMap: toonGrad,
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

  // 4. Plush Tufted Seat + Expressive 3D Cartoon Santa Courier Pilot
  const seatBench = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.24, 0.62),
    velvetSeatMat,
  );
  seatBench.position.set(0, 0.12, -0.22);
  group.add(seatBench);

  // Chubby Cartoon Santa torso in bright crimson coat + white fur collar + gold belt buckle
  const torso = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 14),
    deepCrimsonMat,
  );
  torso.scale.set(1.02, 1.06, 0.96);
  torso.position.set(0, 0.46, -0.24);
  addCartoonOutline(torso, outlineMat, 1.06);
  group.add(torso);

  const furCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.095, 10, 18),
    furWhiteMat,
  );
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.set(0, 0.72, -0.24);
  group.add(furCollar);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 14),
    new THREE.MeshToonMaterial({ color: 0xffd7ba, gradientMap: toonGrad }),
  );
  head.position.set(0, 0.92, -0.24);
  addCartoonOutline(head, outlineMat, 1.065);
  group.add(head);

  // Cute rosy cheeks & cartoon white fluffy beard puffs + cheerful round nose
  const cheekMat = new THREE.MeshToonMaterial({ color: 0xfb7185, gradientMap: toonGrad });
  const cheekGeo = new THREE.SphereGeometry(0.052, 8, 8);
  for (const sx of [-0.14, 0.14]) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.position.set(sx, 0.89, -0.42);
    group.add(cheek);
  }
  const santaNose = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    cheekMat,
  );
  santaNose.position.set(0, 0.92, -0.47);
  group.add(santaNose);

  // Fluffy 3-puff cartoon Santa beard wrapping around chin & sides (visible in 3/4 view!)
  const beardCenter = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), furWhiteMat);
  beardCenter.scale.set(1.2, 0.95, 0.9);
  beardCenter.position.set(0, 0.79, -0.4);
  group.add(beardCenter);
  for (const sx of [-0.15, 0.15]) {
    const beardSide = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), furWhiteMat);
    beardSide.position.set(sx, 0.84, -0.34);
    group.add(beardSide);
  }

  // Classic Chunky Cartoon Santa Hat (puffy white fur brim + curved cone + bouncy white pom-pom)
  const hatBrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.072, 10, 18),
    furWhiteMat,
  );
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.set(0, 1.07, -0.24);
  group.add(hatBrim);

  const hatCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.5, 14),
    cocaRedMat,
  );
  hatCone.position.set(0, 1.29, -0.14);
  hatCone.rotation.x = 0.48;
  addCartoonOutline(hatCone, outlineMat, 1.06);
  group.add(hatCone);

  const hatPom = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 12, 10),
    furWhiteMat,
  );
  hatPom.position.set(0, 1.48, -0.01);
  addCartoonOutline(hatPom, outlineMat, 1.08);
  group.add(hatPom);

  // Flowing festive holiday scarf fluttering in the breeze
  const scarfTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.075, 0.72),
    new THREE.MeshToonMaterial({
      map: candyStripeTex,
      gradientMap: toonGrad,
    }),
  );
  scarfTail.position.set(0.18, 0.72, 0.18);
  addCartoonOutline(scarfTail, outlineMat, 1.08);
  group.add(scarfTail);

  // 5. Overflowing Santa Velvet Gift Sack + Wrapped Presents + Giant Candy Canes in Cargo Bed
  const sackMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 16, 14),
    new THREE.MeshToonMaterial({
      color: 0xb91c1c,
      gradientMap: toonGrad,
    }),
  );
  sackMesh.scale.set(1.14, 0.94, 0.96);
  sackMesh.position.set(-0.14, 0.45, 0.62);
  sackMesh.castShadow = castShadow;
  addCartoonOutline(sackMesh, outlineMat, 1.05);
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

  const applySkin = (skin: SleighSkinId): { trailHex: number; lightHex: number } => {
    if (skin === "golden") {
      cocaRedMat.color.setHex(0xf59e0b);
      cocaRedMat.metalness = 0.86;
      cocaRedMat.roughness = 0.14;
      cocaRedMat.emissive.setHex(0x78350f);
      cocaRedMat.emissiveIntensity = 0.24;

      deepCrimsonMat.color.setHex(0x047857);
      goldMat.color.setHex(0xfef08a);
      goldMat.emissive.setHex(0xb45309);
      goldMat.emissiveIntensity = 0.34;

      velvetSeatMat.color.setHex(0x713f12);
      woodFloorMat.color.setHex(0x451a03);
      warmBulbMat.color.setHex(0xfef9c3);
      warmBulbMat.emissive.setHex(0xfacc15);
      rubyBulbMat.color.setHex(0x6ee7b7);
      rubyBulbMat.emissive.setHex(0x10b981);
      magicTrailMat.color.setHex(0xfde047);
      return { trailHex: 0xfde047, lightHex: 0xfef08a };
    }
    if (skin === "frost") {
      cocaRedMat.color.setHex(0x0284c7);
      cocaRedMat.metalness = 0.48;
      cocaRedMat.roughness = 0.1;
      cocaRedMat.emissive.setHex(0x0369a1);
      cocaRedMat.emissiveIntensity = 0.36;

      deepCrimsonMat.color.setHex(0x0c4a6e);
      goldMat.color.setHex(0xbae6fd);
      goldMat.emissive.setHex(0x38bdf8);
      goldMat.emissiveIntensity = 0.45;

      velvetSeatMat.color.setHex(0x1e3a8a);
      woodFloorMat.color.setHex(0x0f172a);
      warmBulbMat.color.setHex(0xe0f2fe);
      warmBulbMat.emissive.setHex(0x38bdf8);
      rubyBulbMat.color.setHex(0xa5f3fc);
      rubyBulbMat.emissive.setHex(0x06b6d4);
      magicTrailMat.color.setHex(0x7dd3fc);
      return { trailHex: 0x38bdf8, lightHex: 0xbae6fd };
    }
    if (skin === "neon") {
      cocaRedMat.color.setHex(0x1e1b4b);
      cocaRedMat.metalness = 0.56;
      cocaRedMat.roughness = 0.12;
      cocaRedMat.emissive.setHex(0x312e81);
      cocaRedMat.emissiveIntensity = 0.44;

      deepCrimsonMat.color.setHex(0x4338ca);
      goldMat.color.setHex(0xf43f5e);
      goldMat.emissive.setHex(0xec4899);
      goldMat.emissiveIntensity = 0.92;

      velvetSeatMat.color.setHex(0x0f172a);
      woodFloorMat.color.setHex(0x090d16);
      warmBulbMat.color.setHex(0x67e8f9);
      warmBulbMat.emissive.setHex(0x06b6d4);
      rubyBulbMat.color.setHex(0xf472b6);
      rubyBulbMat.emissive.setHex(0xec4899);
      magicTrailMat.color.setHex(0xe879f9);
      return { trailHex: 0xe879f9, lightHex: 0xf5d0fe };
    }
    // Classic Coca-Cola festive cartoon sleigh
    cocaRedMat.color.setHex(0xf41639);
    cocaRedMat.metalness = 0.1;
    cocaRedMat.roughness = 0.16;
    cocaRedMat.emissive.setHex(0x000000);
    cocaRedMat.emissiveIntensity = 0;

    deepCrimsonMat.color.setHex(0xc8102e);
    goldMat.color.setHex(0xfbbf24);
    goldMat.emissive.setHex(0x92400e);
    goldMat.emissiveIntensity = 0.24;

    velvetSeatMat.color.setHex(0xb91c1c);
    woodFloorMat.color.setHex(0x854d0e);
    warmBulbMat.color.setHex(0xfef08a);
    warmBulbMat.emissive.setHex(0xfbbf24);
    rubyBulbMat.color.setHex(0xfda4af);
    rubyBulbMat.emissive.setHex(0xf43f5e);
    magicTrailMat.color.setHex(0xfef08a);
    return { trailHex: 0xfacc15, lightHex: 0xffdf9e };
  };

  return { group, rotors, thrusters, scarfTail, hatPom, applySkin };
}

function createCottagePoolItem(
  castShadow: boolean,
  cabinWallTex: THREE.CanvasTexture,
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
  variantIdx: number,
): PooledCottage {
  const group = new THREE.Group();

  // Cheerful storybook pastel tint variations on gingerbread cabins
  const wallTints = [0xffe4c4, 0xffedd5, 0xfef3c7, 0xfce7f3];
  const wallMat = new THREE.MeshToonMaterial({
    map: cabinWallTex,
    color: wallTints[variantIdx % wallTints.length],
    gradientMap: toonGrad,
  });
  const roofMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    gradientMap: toonGrad,
  });
  const trimMat = new THREE.MeshToonMaterial({
    color: 0x9a3412,
    gradientMap: toonGrad,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  const chimneyMat = new THREE.MeshToonMaterial({
    color: 0xdc2626,
    gradientMap: toonGrad,
  });
  const padMat = new THREE.MeshToonMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    gradientMap: toonGrad,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Chunky Cartoon Storybook Cabin Walls
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.72, 1.72, 2.52), wallMat);
  cabin.position.y = 0.86;
  cabin.castShadow = castShadow;
  cabin.receiveShadow = true;
  addCartoonOutline(cabin, outlineMat, 1.045);
  group.add(cabin);

  // Cozy front doorway + evergreen holiday wreath
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.02, 0.1),
    trimMat,
  );
  door.position.set(0, 0.58, 1.28);
  group.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.055, 8, 14),
    new THREE.MeshToonMaterial({
      color: 0x22c55e,
      gradientMap: toonGrad,
    }),
  );
  wreath.position.set(0, 0.8, 1.36);
  group.add(wreath);

  // Warm glowing golden storybook windows on sides & front
  const winGeo = new THREE.BoxGeometry(0.54, 0.54, 0.09);
  for (const sx of [-0.8, 0.8]) {
    const winFront = new THREE.Mesh(winGeo, windowMat);
    winFront.position.set(sx, 1.02, 1.28);
    group.add(winFront);
  }
  const sideWinGeo = new THREE.BoxGeometry(0.09, 0.54, 0.68);
  for (const sx of [-1.38, 1.38]) {
    const winSide = new THREE.Mesh(sideWinGeo, windowMat);
    winSide.position.set(sx, 0.98, 0);
    group.add(winSide);
  }

  // Timber base trim + puffy marshmallow snow roof eaves
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.22, 2.78), trimMat);
  porch.position.y = 0.11;
  group.add(porch);

  const snowEave = new THREE.Mesh(
    new THREE.BoxGeometry(3.12, 0.22, 2.92),
    new THREE.MeshToonMaterial({ color: 0xf8fcff, gradientMap: toonGrad }),
  );
  snowEave.position.y = 1.72;
  addCartoonOutline(snowEave, outlineMat, 1.04);
  group.add(snowEave);

  // Thick marshmallow snow-covered pitched cartoon roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.38, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.38;
  roof.castShadow = castShadow;
  addCartoonOutline(roof, outlineMat, 1.045);
  group.add(roof);

  // Chunky brick-red cartoon chimney + puffy animated smoke balls
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.96, 0.52),
    chimneyMat,
  );
  chimney.position.set(0.64, 2.5, -0.35);
  addCartoonOutline(chimney, outlineMat, 1.07);
  group.add(chimney);

  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const smokeGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const smokePuffs: THREE.Mesh[] = [];
  for (let s = 0; s < 3; s++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    puff.position.set(0.64, 3.15 + s * 0.55, -0.35);
    group.add(puff);
    smokePuffs.push(puff);
  }

  // Target rooftop glowing landing pad + tall light pillar
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.11, 10, 28),
    padMat,
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.set(0, 3.05, 0);
  group.add(beaconRing);

  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.18, 4.2, 16, 1, true),
    beamMat,
  );
  beaconBeam.position.set(0, 5.0, 0);
  group.add(beaconBeam);

  // Floating golden VIP crown emblem shown on 2x Golden Cottages
  const vipCrown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshToonMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      gradientMap: toonGrad,
    }),
  );
  vipCrown.scale.set(1.05, 1.35, 1.05);
  vipCrown.position.set(0, 4.6, 0);
  addCartoonOutline(vipCrown, outlineMat, 1.08);
  vipCrown.visible = false;
  group.add(vipCrown);

  group.visible = false;

  return {
    group,
    beaconRing,
    beaconBeam,
    vipCrown,
    roofMat,
    padMat,
    beamMat,
    windowMat,
    smokePuffs,
    active: false,
    delivered: false,
    isVip: false,
    bounceTimer: 0,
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
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
): PooledCoin {
  const group = new THREE.Group();
  const kind = variant % 3;

  const goldRibbonMat = new THREE.MeshToonMaterial({
    color: 0xfacc15,
    emissive: 0xa16207,
    emissiveIntensity: 0.35,
    gradientMap: toonGrad,
  });
  const greenBowMat = new THREE.MeshToonMaterial({
    color: 0x22c55e,
    emissive: 0x15803d,
    emissiveIntensity: 0.25,
    gradientMap: toonGrad,
  });
  const redBowMat = new THREE.MeshToonMaterial({
    color: 0xf43f5e,
    emissive: 0xbe123c,
    emissiveIntensity: 0.3,
    gradientMap: toonGrad,
  });

  if (kind === 0) {
    // Variant 0: Chunky Cartoon Red-and-White Peppermint Candy Cane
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
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: 0x5c0f1b,
      emissiveIntensity: 0.2,
    });
    const caneMesh = new THREE.Mesh(
      new THREE.TubeGeometry(caneCurve, 26, 0.18, 12, false),
      caneMat,
    );
    addCartoonOutline(caneMesh, outlineMat, 1.08);
    group.add(caneMesh);

    const endCapGeo = new THREE.SphereGeometry(0.18, 10, 10);
    const botCap = new THREE.Mesh(endCapGeo, caneMat);
    botCap.position.set(-0.1, -0.78, 0);
    const topCap = new THREE.Mesh(endCapGeo, caneMat);
    topCap.position.set(0.4, 0.28, 0);
    group.add(botCap, topCap);

    // Festive emerald ribbon bow around the cane
    const bow = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.17, 0.05, 18, 6),
      greenBowMat,
    );
    bow.position.set(-0.1, 0.08, 0.16);
    group.add(bow);
  } else if (kind === 1) {
    // Variant 1: Glossy Chunky Cartoon Swirling Holiday Lollipop
    const rimMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      gradientMap: toonGrad,
    });
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: swirlTex,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      emissive: 0x450a0a,
      emissiveIntensity: 0.18,
    });
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.24, 24),
      [rimMat, faceMat, faceMat],
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 0.22;
    addCartoonOutline(disc, outlineMat, 1.07);
    group.add(disc);

    const sugarRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.09, 10, 24),
      rimMat,
    );
    sugarRim.position.y = 0.22;
    group.add(sugarRim);

    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.88, 10),
      rimMat,
    );
    stick.position.y = -0.68;
    group.add(stick);

    const bow = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.16, 0.046, 18, 6),
      redBowMat,
    );
    bow.position.set(0, -0.38, 0.09);
    group.add(bow);
  } else {
    // Variant 2: Plump Cartoon Foil-Wrapped New Year Bonbon
    const foilTex = variant % 2 === 0 ? foilRedTex : foilGreenTex;
    const foilMat = new THREE.MeshPhysicalMaterial({
      map: foilTex,
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.95,
      emissive: variant % 2 === 0 ? 0x6b0f1a : 0x0b4a26,
      emissiveIntensity: 0.22,
    });

    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 18, 14),
      foilMat,
    );
    center.scale.set(1.18, 0.76, 0.76);
    addCartoonOutline(center, outlineMat, 1.07);
    group.add(center);

    const flareGeo = new THREE.ConeGeometry(0.35, 0.46, 10, 1, true);
    const flareMat = new THREE.MeshPhysicalMaterial({
      map: foilTex,
      metalness: 0.5,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const tieGeo = new THREE.TorusGeometry(0.15, 0.042, 8, 16);

    for (const side of [-1, 1]) {
      const twist = new THREE.Mesh(flareGeo, flareMat);
      twist.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      twist.position.x = side * 0.78;
      group.add(twist);

      const tie = new THREE.Mesh(tieGeo, goldRibbonMat);
      tie.rotation.y = Math.PI / 2;
      tie.position.x = side * 0.58;
      group.add(tie);
    }
    group.rotation.z = 0.26;
  }

  // Cheerful golden storybook sparkle halo
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.048, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.64,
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

function createRingPoolItem(
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
): PooledRing {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshToonMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    gradientMap: toonGrad,
  });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.16, 12, 32), ringMat);
  addCartoonOutline(torus, outlineMat, 1.055);
  group.add(torus);

  const starMat = new THREE.MeshToonMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.25,
    gradientMap: toonGrad,
  });
  const starGeo = new THREE.OctahedronGeometry(0.28, 0);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(angle) * 2.02, Math.sin(angle) * 2.02, 0);
    addCartoonOutline(star, outlineMat, 1.1);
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

function createFrostHazardPoolItem(
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
): PooledHazard {
  const group = new THREE.Group();

  // Adorable Grumpy 3D Cartoon Storm Cloud (puffy indigo-blue toon spheres + angry eyebrows + frosty bolt!)
  const cloudMat = new THREE.MeshToonMaterial({
    color: 0x6366f1,
    emissive: 0x312e81,
    emissiveIntensity: 0.35,
    gradientMap: toonGrad,
  });
  const puffSpecs: Array<[number, number, number, number]> = [
    [0, 0.12, 0, 0.68],
    [-0.58, -0.04, 0.06, 0.48],
    [0.58, -0.04, 0.06, 0.48],
    [-0.28, 0.42, -0.08, 0.44],
    [0.3, 0.4, -0.06, 0.42],
  ];
  for (const [px, py, pz, r] of puffSpecs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), cloudMat);
    puff.position.set(px, py, pz);
    addCartoonOutline(puff, outlineMat, 1.07);
    group.add(puff);
  }

  // Expressive glowing icy cartoon eyes & grumpy slanted eyebrows facing the sleigh (+Z)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const browMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const browGeo = new THREE.BoxGeometry(0.28, 0.075, 0.07);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.24, 0.14, 0.64);
    group.add(eye);

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(side * 0.24, 0.28, 0.66);
    brow.rotation.z = side * -0.34;
    group.add(brow);
  }

  // Sparkly cartoon frost icicle / zig-zag bolt hanging underneath
  const icicleMat = new THREE.MeshToonMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    gradientMap: toonGrad,
  });
  const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 6), icicleMat);
  icicle.rotation.x = Math.PI;
  icicle.position.set(0, -0.78, 0);
  addCartoonOutline(icicle, outlineMat, 1.1);
  group.add(icicle);

  group.visible = false;
  return {
    group,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    rotSpeed: 1.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
  };
}

function createPowerUpPoolItem(
  kind: "magnet" | "shield",
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
): PooledPowerUp {
  const group = new THREE.Group();

  if (kind === "magnet") {
    // Chunky Cartoon Candy Magnet: U-shaped ruby-magenta horseshoe with bright silver magnetic poles
    const arcMat = new THREE.MeshToonMaterial({
      color: 0xf43f5e,
      emissive: 0xbe185d,
      emissiveIntensity: 0.65,
      gradientMap: toonGrad,
    });
    const tipMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.4,
      gradientMap: toonGrad,
    });
    const horseshoe = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.18, 12, 24, Math.PI),
      arcMat,
    );
    horseshoe.rotation.z = Math.PI;
    horseshoe.position.y = 0.08;
    addCartoonOutline(horseshoe, outlineMat, 1.07);
    group.add(horseshoe);

    const poleGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.44, 12);
    for (const side of [-0.6, 0.6]) {
      const pole = new THREE.Mesh(poleGeo, tipMat);
      pole.position.set(side, 0.3, 0);
      addCartoonOutline(pole, outlineMat, 1.08);
      group.add(pole);
    }

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.84,
      }),
    );
    halo.rotation.x = Math.PI * 0.18;
    group.add(halo);
  } else {
    // Chunky Cartoon Shield & Star Crystal: faceted emerald-cyan gem + golden star core
    const shieldMat = new THREE.MeshToonMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.7,
      gradientMap: toonGrad,
      transparent: true,
      opacity: 0.94,
    });
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.74, 0),
      shieldMat,
    );
    crystal.scale.set(1.0, 1.25, 0.68);
    addCartoonOutline(crystal, outlineMat, 1.07);
    group.add(crystal);

    const starCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.35, 0),
      new THREE.MeshToonMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.35,
        gradientMap: toonGrad,
      }),
    );
    group.add(starCore);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.86,
      }),
    );
    halo.rotation.y = Math.PI * 0.25;
    group.add(halo);
  }

  group.visible = false;
  return {
    group,
    kind,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    phase: Math.random() * Math.PI * 2,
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
  const isTouchDevice =
    typeof window !== "undefined" &&
    ("ontouchstart" in window || navigator.maxTouchPoints > 0);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  renderer.setPixelRatio(
    isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.75 : 2),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x28438f);
  scene.fog = new THREE.FogExp2(0x4c6cb8, 0.0068);

  // Shared 3D Cartoon Toon Ramp & Soft Ink Outline Material
  const toonGrad = createToonGradientTexture();
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x1e1b4b,
    side: THREE.BackSide,
  });

  // RoomEnvironment PBR IBL
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const width = Math.max(320, container.clientWidth);
  const height = Math.max(320, container.clientHeight);
  const initialAspect = width / height;
  const camera = new THREE.PerspectiveCamera(
    initialAspect < 0.85 ? 64 : 54,
    initialAspect,
    0.25,
    220,
  );
  camera.position.set(0, 6.4, initialAspect < 0.85 ? 9.7 : 8.2);
  renderer.setSize(width, height, false);

  // 2. Bright Storybook 3-Point Cartoon Lighting (Warm golden key + pastel sky hemisphere + soft rim)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, 1.38);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff3d1, 1.85);
  dirLight.position.set(16, 28, 16);
  if (!isSoftwareGl) {
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    dirLight.shadow.camera.left = -22;
    dirLight.shadow.camera.right = 22;
    dirLight.shadow.camera.top = 24;
    dirLight.shadow.camera.bottom = -24;
    dirLight.shadow.bias = -0.0006;
  }
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.92);
  rimLight.position.set(-18, 16, -14);
  scene.add(rimLight);

  const sleighLight = new THREE.PointLight(0xffdf9e, 2.3, 20, 1.3);
  scene.add(sleighLight);

  // 3. Textures & Atmospheric Environment
  const skyDomeTex = createNightSkyDomeTexture();
  const moonHaloTex = createMoonHaloTexture();
  const softShadowTex = createSoftShadowTexture();
  const cabinWallTex = createCabinWallTexture(maxAniso);
  const snowGroundTex = createSnowGroundTexture(maxAniso);
  const cocaColaTex = createCocaColaPanelTexture(maxAniso);
  const candyStripeTex = createCandyStripeTexture(maxAniso);
  const swirlLollipopTex = createSwirlLollipopTexture(maxAniso);
  const foilRedTex = createFoilWrapperTexture("#ef4444", "#fb7185", maxAniso);
  const foilGreenTex = createFoilWrapperTexture("#16a34a", "#4ade80", maxAniso);
  const giftTextures = [
    createGiftWrapTexture("#f43f5e", "#fde047", maxAniso),
    createGiftWrapTexture("#0ea5e9", "#ffffff", maxAniso),
    createGiftWrapTexture("#8b5cf6", "#fde047", maxAniso),
  ];

  // Pre-baked 3D Comic Floating Popup Textures (zero GC during play!)
  const popupTextures = {
    candy: createComicPopupTexture("+10", "#fef08a", "#f59e0b"),
    candyTurbo: createComicPopupTexture("+20!", "#ffffff", "#fde047", "#be123c"),
    delivery: createComicPopupTexture("AJOYIB!", "#86efac", "#10b981", "#064e3b"),
    vip: createComicPopupTexture("VIP 2×!", "#fef9c3", "#f59e0b", "#78350f"),
    ring: createComicPopupTexture("TEZKOR!", "#bae6fd", "#0284c7", "#0c4a6e"),
    turbo: createComicPopupTexture("TURBO!", "#fef08a", "#f97316", "#7c2d12"),
    shield: createComicPopupTexture("QALQON!", "#a7f3d0", "#059669", "#064e3b"),
    magnet: createComicPopupTexture("MAGNIT!", "#fbcfe8", "#ec4899", "#831843"),
    smash: createComicPopupTexture("BUM! +25", "#bae6fd", "#38bdf8", "#1e3a8a"),
    hit: createComicPopupTexture("VOY!", "#fecdd3", "#f43f5e", "#881337"),
  };

  // Storybook Pastel Twilight Sky Dome
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 24, 16),
    new THREE.MeshBasicMaterial({
      map: skyDomeTex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  scene.add(skyDome);

  // Soft Rolling Cartoon Snow Valley Terrain
  const groundGeo = new THREE.PlaneGeometry(68, 174, 28, 28);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    const edgeFactor = Math.max(0, Math.abs(gx) - 11.2);
    const hill =
      edgeFactor * 0.3 +
      Math.sin(gx * 0.3 + gz * 0.04) * (edgeFactor > 0 ? 0.8 : 0.14);
    posAttr.setY(i, hill);
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshToonMaterial({
    map: snowGroundTex,
    gradientMap: toonGrad,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(0, 0, -68);
  groundMesh.receiveShadow = !isSoftwareGl;
  scene.add(groundMesh);

  // Stylized Storybook Snow-Capped Mountains along the horizon
  const mtnBaseMat = new THREE.MeshToonMaterial({
    color: 0x4360a8,
    gradientMap: toonGrad,
  });
  const mtnCapMat = new THREE.MeshToonMaterial({
    color: 0xf8fcff,
    gradientMap: toonGrad,
  });
  const mtnSpecs: Array<[number, number, number, number]> = [
    [-58, -134, 22, 34],
    [-34, -140, 26, 42],
    [-12, -144, 18, 28],
    [14, -143, 21, 31],
    [38, -138, 28, 44],
    [62, -132, 23, 35],
  ];
  for (const [mx, mz, mr, mh] of mtnSpecs) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mtnBaseMat);
    peak.position.set(mx, mh * 0.44, mz);
    peak.rotation.y = mx * 0.12;
    scene.add(peak);

    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(mr * 0.42, mh * 0.42, 6),
      mtnCapMat,
    );
    snowCap.position.set(mx, mh * 0.74, mz);
    snowCap.rotation.y = mx * 0.12;
    scene.add(snowCap);
  }

  // Night Sky Starfield + Glowing Moon with Soft Corona Halo + Aurora Ribbons
  const starCount = isSoftwareGl ? 180 : 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 150;
    starPos[i * 3 + 1] = 14 + Math.random() * 48;
    starPos[i * 3 + 2] = -30 - Math.random() * 124;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.44,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.88,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3, fog: false }),
  );
  moonMesh.position.set(-24, 30, -125);
  scene.add(moonMesh);

  const moonHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshBasicMaterial({
      map: moonHaloTex,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  moonHalo.position.set(-24, 30, -126.5);
  scene.add(moonHalo);

  const auroraMat1 = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const auroraMat2 = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const auroraArc1 = new THREE.Mesh(
    new THREE.TorusGeometry(32, 2.0, 6, 40, Math.PI * 0.65),
    auroraMat1,
  );
  auroraArc1.position.set(4, 19, -110);
  auroraArc1.rotation.set(0.25, 0.2, 0.45);
  scene.add(auroraArc1);

  const auroraArc2 = new THREE.Mesh(
    new THREE.TorusGeometry(28, 1.6, 6, 40, Math.PI * 0.6),
    auroraMat2,
  );
  auroraArc2.position.set(-6, 23, -116);
  auroraArc2.rotation.set(0.18, -0.25, 0.65);
  scene.add(auroraArc2);

  // Fluffy 3D Cartoon Pastel Sky Clouds drifting peacefully in the twilight sky
  const skyCloudGroup = new THREE.Group();
  const skyCloudMat = new THREE.MeshToonMaterial({
    color: 0xf1f5ff,
    emissive: 0xc7d2fe,
    emissiveIntensity: 0.25,
    gradientMap: toonGrad,
    fog: false,
  });
  const skyClouds: Array<{ mesh: THREE.Group; baseX: number; speed: number; phase: number }> = [];
  const cloudSpecs: Array<[number, number, number, number]> = [
    [-38, 22, -92, 1.35],
    [-14, 27, -104, 1.15],
    [16, 25, -98, 1.45],
    [42, 21, -88, 1.25],
    [-28, 17, -76, 0.95],
    [28, 18, -74, 1.05],
  ];
  const cloudPuffGeo = new THREE.SphereGeometry(2.1, 12, 10);
  for (let i = 0; i < cloudSpecs.length; i++) {
    const [cx, cy, cz, sc] = cloudSpecs[i];
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    const p2 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p2.position.set(-1.9, -0.35, 0.1);
    p2.scale.setScalar(0.75);
    const p3 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p3.position.set(1.9, -0.3, 0.1);
    p3.scale.setScalar(0.78);
    const p4 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p4.position.set(0.3, 0.9, -0.1);
    p4.scale.setScalar(0.72);
    cg.add(p1, p2, p3, p4);
    cg.position.set(cx, cy, cz);
    cg.scale.set(sc * 1.15, sc * 0.72, sc * 0.75);
    skyCloudGroup.add(cg);
    skyClouds.push({ mesh: cg, baseX: cx, speed: 0.38 + (i % 3) * 0.16, phase: i * 1.3 });
  }
  scene.add(skyCloudGroup);

  // Instanced Chunky 3-Tier Cartoon Snowy Pine Trees bordering the corridor
  const treeCount = isSoftwareGl ? 36 : 64;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.28, 1.35, 8),
    new THREE.MeshToonMaterial({ color: 0x92400e, gradientMap: toonGrad }),
    treeCount,
  );
  const pineBotInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.5, 2.35, 9),
    new THREE.MeshToonMaterial({ color: 0x16a34a, gradientMap: toonGrad }),
    treeCount,
  );
  const pineMidInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.18, 2.05, 9),
    new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: toonGrad }),
    treeCount,
  );
  const pineTopInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.86, 1.55, 9),
    new THREE.MeshToonMaterial({ color: 0xf8fcff, gradientMap: toonGrad }),
    treeCount,
  );
  const treeCoords: Array<{ x: number; z: number; scale: number }> = [];
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (12.8 + (i % 5) * 2.6 + Math.random() * 1.8);
    const z = -125 + (i / treeCount) * 140;
    const scale = 0.88 + (i % 4) * 0.22;
    treeCoords.push({ x, z, scale });
  }
  scene.add(trunkInst, pineBotInst, pineMidInst, pineTopInst);

  // Instanced Striped Candy-Cane Holiday Streetlights framing the flight valley
  const lanternCount = 14;
  const lanternPostInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.13, 2.8, 10),
    new THREE.MeshToonMaterial({
      map: candyStripeTex,
      gradientMap: toonGrad,
    }),
    lanternCount,
  );
  const lanternBulbInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.34, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    lanternCount,
  );
  const lanternCoords: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < lanternCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    lanternCoords.push({
      x: side * 10.9,
      z: -120 + (i / lanternCount) * 136,
    });
  }
  scene.add(lanternPostInst, lanternBulbInst);

  // Instanced Cheerful Bouncing 3D Cartoon Snowmen cheering along the snowy banks!
  const snowmanCount = 10;
  const snowmanWhiteMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGrad });
  const snowmanBodyInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.62, 12, 10),
    snowmanWhiteMat,
    snowmanCount,
  );
  const snowmanHeadInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    snowmanWhiteMat,
    snowmanCount,
  );
  const snowmanScarfInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.36, 0.1, 8, 14),
    new THREE.MeshToonMaterial({ color: 0xf43f5e, gradientMap: toonGrad }),
    snowmanCount,
  );
  const snowmanNoseInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.09, 0.36, 7),
    new THREE.MeshToonMaterial({ color: 0xf97316, gradientMap: toonGrad }),
    snowmanCount,
  );
  const snowmanHatInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.42, 10),
    new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad }),
    snowmanCount,
  );
  const snowmanCoords: Array<{ x: number; z: number; phase: number }> = [];
  for (let i = 0; i < snowmanCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    snowmanCoords.push({
      x: side * (11.6 + (i % 3) * 0.8),
      z: -118 + (i / snowmanCount) * 134,
      phase: i * 1.15,
    });
  }
  scene.add(
    snowmanBodyInst,
    snowmanHeadInst,
    snowmanScarfInst,
    snowmanNoseInst,
    snowmanHatInst,
  );

  // Instanced Fluffy Cartoon Snowfall Particles
  const snowFlakeCount = isSoftwareGl ? 80 : 165;
  const snowFlakesInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.84 }),
    snowFlakeCount,
  );
  const flakeCoords: Array<{ x: number; y: number; z: number; speedY: number }> = [];
  for (let i = 0; i < snowFlakeCount; i++) {
    flakeCoords.push({
      x: (Math.random() - 0.5) * 32,
      y: 1 + Math.random() * 15,
      z: -48 + Math.random() * 58,
      speedY: 1.9 + Math.random() * 2.2,
    });
  }
  scene.add(snowFlakesInst);

  // Burst confetti & firework pool for pickups/deliveries/shatters
  const burstCount = 96;
  const burstInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.19, 0.19, 0.19),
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

  // Golden Starlight Trails streaming from both sleigh runners
  const trailCount = 48;
  const trailInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
    }),
    trailCount,
  );
  trailInst.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(trailCount * 3),
    3,
  );
  const trailPool: TrailParticle[] = Array.from({ length: trailCount }, () => ({
    active: false,
    x: 0,
    y: -20,
    z: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.45,
    color: new THREE.Color(0xfde047),
  }));
  scene.add(trailInst);

  // Warp Speed Lines around camera corridor during Boost & Super Turbo
  const speedLineCount = 32;
  const speedLineMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const speedLineInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.055, 0.055, 4.6),
    speedLineMat,
    speedLineCount,
  );
  const speedStreaks: SpeedStreak[] = Array.from({ length: speedLineCount }, (_, idx) => {
    const angle = (idx / speedLineCount) * Math.PI * 2 + (idx % 3) * 0.25;
    const rad = 6.2 + (idx % 5) * 1.45;
    return {
      x: Math.cos(angle) * rad,
      y: 4.5 + Math.sin(angle) * (rad * 0.55),
      z: -6 - Math.random() * 68,
      len: 0.8 + (idx % 4) * 0.35,
    };
  });
  scene.add(speedLineInst);

  // Shooting Star streaking across the winter night sky
  const shootingStarGroup = new THREE.Group();
  const shootingStarHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
  );
  const shootingStarTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 7.5, 6),
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  shootingStarTail.rotation.z = Math.PI / 2;
  shootingStarTail.position.x = -3.75;
  shootingStarGroup.add(shootingStarHead, shootingStarTail);
  shootingStarGroup.visible = false;
  scene.add(shootingStarGroup);

  // 4. Player Sleigh + Soft Ground Shadow Blob + Super Turbo Aura + Drop Reticle
  const sleighModel = createCourierSleighGroup(
    giftTextures,
    cocaColaTex,
    candyStripeTex,
    toonGrad,
    outlineMat,
    !isSoftwareGl,
  );
  sleighModel.group.position.set(0, 5.0, 0);
  scene.add(sleighModel.group);

  // Soft Cartoon Ground Shadow directly below the sleigh for crisp 3D depth perception
  const sleighGroundShadowMat = new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const sleighGroundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 4.4),
    sleighGroundShadowMat,
  );
  sleighGroundShadow.rotation.x = -Math.PI / 2;
  sleighGroundShadow.position.set(0, 0.08, 0);
  scene.add(sleighGroundShadow);

  // Super Turbo Golden Energy Shield Halo attached to sleigh
  const sleighTurboAura = new THREE.Group();
  const turboShellMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.22,
    wireframe: true,
    depthWrite: false,
  });
  const turboShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 1),
    turboShellMat,
  );
  turboShell.scale.set(1.02, 0.72, 1.38);
  const turboRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const turboRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.065, 8, 32),
    turboRingMat,
  );
  turboRing.rotation.x = Math.PI / 2;
  sleighTurboAura.add(turboShell, turboRing);
  sleighTurboAura.position.set(0, 0.3, 0);
  sleighTurboAura.visible = false;
  sleighModel.group.add(sleighTurboAura);

  // Magnet Field Ring attached to sleigh while Candy Magnet is active
  const magnetFieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.055, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  magnetFieldRing.rotation.x = Math.PI / 2;
  magnetFieldRing.position.set(0, 0.15, 0);
  magnetFieldRing.visible = false;
  sleighModel.group.add(magnetFieldRing);

  const reticleGroup = new THREE.Group();
  const reticleRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const reticleBeamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1.14, 28),
    reticleRingMat,
  );
  reticleOuter.rotation.x = -Math.PI / 2;
  const reticleDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 16),
    reticleRingMat,
  );
  reticleDot.rotation.x = -Math.PI / 2;
  const reticleBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.88, 2.5, 16, 1, true),
    reticleBeamMat,
  );
  reticleBeam.position.y = 1.25;
  reticleGroup.add(reticleOuter, reticleDot, reticleBeam);
  reticleGroup.position.set(0, 2.5, -5.0);
  scene.add(reticleGroup);

  // 5. Gameplay Object Pools (all upgraded with toon shading & comic outlines!)
  const cottagePool: PooledCottage[] = Array.from({ length: 8 }, (_, idx) => {
    const item = createCottagePoolItem(!isSoftwareGl, cabinWallTex, toonGrad, outlineMat, idx);
    scene.add(item.group);
    return item;
  });
  const coinPool: PooledCoin[] = Array.from({ length: 24 }, (_, idx) => {
    const item = createCandyPoolItem(
      idx,
      candyStripeTex,
      swirlLollipopTex,
      foilRedTex,
      foilGreenTex,
      toonGrad,
      outlineMat,
    );
    scene.add(item.group);
    return item;
  });
  const ringPool: PooledRing[] = Array.from({ length: 5 }, () => {
    const item = createRingPoolItem(toonGrad, outlineMat);
    scene.add(item.group);
    return item;
  });
  const hazardPool: PooledHazard[] = Array.from({ length: 6 }, () => {
    const item = createFrostHazardPoolItem(toonGrad, outlineMat);
    scene.add(item.group);
    return item;
  });
  const powerUpPool: PooledPowerUp[] = [
    createPowerUpPoolItem("magnet", toonGrad, outlineMat),
    createPowerUpPoolItem("shield", toonGrad, outlineMat),
    createPowerUpPoolItem("magnet", toonGrad, outlineMat),
    createPowerUpPoolItem("shield", toonGrad, outlineMat),
  ];
  powerUpPool.forEach((p) => scene.add(p.group));

  const giftPool: ActiveGift[] = Array.from({ length: 8 }, (_, idx) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.58, 0.68),
      new THREE.MeshToonMaterial({
        map: giftTextures[idx % giftTextures.length],
        gradientMap: toonGrad,
      }),
    );
    addCartoonOutline(box, outlineMat, 1.07);
    const bow = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.16, 0.048, 22, 6),
      new THREE.MeshToonMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.45,
        gradientMap: toonGrad,
      }),
    );
    bow.position.y = 0.35;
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
      targetCottageIdx: -1,
    };
  });

  // Pooled 3D Floating Comic Score Popups (zero per-frame allocations)
  const popupPool: FloatingPopup[] = Array.from({ length: 12 }, () => {
    const mat = new THREE.SpriteMaterial({
      map: popupTextures.candy,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    sprite.renderOrder = 20;
    scene.add(sprite);
    return {
      sprite,
      active: false,
      x: 0,
      y: 0,
      z: 0,
      life: 0,
      maxLife: 0.85,
      baseScale: 2.2,
    };
  });

  // Pre-allocated scratch helpers (zero per-frame allocations)
  const _dummy = new THREE.Object3D();
  const _cGold = new THREE.Color(0xfacc15);
  const _cCyan = new THREE.Color(0x38bdf8);
  const _cEmerald = new THREE.Color(0x34d399);
  const _cRose = new THREE.Color(0xfb7185);
  const _cMagenta = new THREE.Color(0xf472b6);
  const _cWhite = new THREE.Color(0xfef9c3);
  const _cSkinTrail = new THREE.Color(0xfacc15);
  let skinLightHex = 0xffdf9e;
  const _camTarget = new THREE.Vector3();
  const _camLook = new THREE.Vector3();
  const _camUp = new THREE.Vector3(0, 1, 0);

  // Simulation State
  let phase: CourierGamePhase = "ready";
  let timeLeft = RUN_DURATION_SEC;
  let score = 0;
  let coinsCollected = 0;
  let deliveries = 0;
  let vipDeliveries = 0;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let shields = MAX_SHIELDS;
  let invulnTimer = 0;
  let boostTimer = 0;
  let magnetTimer = 0;
  let turboCharge = 0;
  let turboTimer = 0;
  let shakeTimer = 0;
  let dropCooldown = 0;
  let elapsedTime = 0;
  let lastEventLabel: string | null = null;
  let lastEventTimer = 0;
  let lastCountdownTick = 6;

  // Silky-smooth spring-damped sleigh flight kinematics + elastic squash-and-stretch
  let sleighX = 0;
  let sleighY = 5.0;
  let sleighVelX = 0;
  let sleighVelY = 0;
  let nudgeTargetX: number | null = null;
  let nudgeTargetY: number | null = null;
  let sleighBank = 0;
  let sleighPitch = 0;
  let sleighSquash = 0;
  let sleighSquashVel = 0;
  let targetPointerX: number | null = null;
  let targetPointerY: number | null = null;
  const keys = { left: false, right: false, up: false, down: false };

  let cottageSpawnTimer = 0.4;
  let coinWaveTimer = 0.3;
  let ringSpawnTimer = 4.2;
  let hazardSpawnTimer = 3.2;
  let powerUpSpawnTimer = 6.5;
  let trailEmitAccum = 0;
  let trailCursor = 0;
  let shootingStarTimer = 3.5;
  let shootingStarActive = false;
  let shootingStarX = 0;
  let shootingStarY = 30;
  let shootingStarZ = -108;
  let shootingStarVx = 28;
  let shootingStarVy = -7;
  let lastHudEmit = 0;

  function spawnBurst(
    x: number,
    y: number,
    z: number,
    color: THREE.Color,
    count = 10,
    spread = 9,
  ): void {
    let spawned = 0;
    for (let i = 0; i < burstPool.length && spawned < count; i++) {
      const p = burstPool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = (Math.random() - 0.5) * spread;
        p.vy = 2.2 + Math.random() * (spread * 0.78);
        p.vz = (Math.random() - 0.5) * (spread * 0.8);
        p.life = 0;
        p.maxLife = 0.48 + Math.random() * 0.42;
        p.color.copy(color);
        burstInst.setColorAt(i, p.color);
        spawned++;
      }
    }
    if (burstInst.instanceColor) {
      burstInst.instanceColor.needsUpdate = true;
    }
  }

  function spawnVipFirework(x: number, y: number, z: number): void {
    spawnBurst(x, y + 1.8, z, _cGold, 16, 13);
    spawnBurst(x, y + 3.1, z, _cRose, 12, 11);
    spawnBurst(x, y + 2.4, z, _cCyan, 10, 12);
  }

  function addTurboCharge(amount: number): void {
    if (turboTimer > 0) return;
    const wasReady = turboCharge >= 100;
    turboCharge = Math.min(100, turboCharge + amount);
    if (!wasReady && turboCharge >= 100) {
      setBannerEvent("SUPER TURBO TAYYOR! Shift / tugmani bosing!");
      callbacks.onSoundEvent("powerup");
    }
  }

  function emitRunnerTrail(color: THREE.Color): void {
    for (const side of [-0.78, 0.78]) {
      const p = trailPool[trailCursor];
      trailCursor = (trailCursor + 1) % trailPool.length;
      p.active = true;
      p.x = sleighX + side * Math.cos(sleighBank);
      p.y = sleighY - 0.52 + side * Math.sin(sleighBank) + (Math.random() - 0.5) * 0.14;
      p.z = 1.48;
      p.vx = (Math.random() - 0.5) * 0.7;
      p.vy = (Math.random() - 0.5) * 0.6;
      p.life = 0;
      p.maxLife = turboTimer > 0 ? 0.52 : 0.36;
      p.color.copy(color);
      trailInst.setColorAt(trailCursor === 0 ? trailPool.length - 1 : trailCursor - 1, p.color);
    }
    if (trailInst.instanceColor) {
      trailInst.instanceColor.needsUpdate = true;
    }
  }

  function setBannerEvent(msg: string): void {
    lastEventLabel = msg;
    lastEventTimer = 1.8;
  }

  function triggerSleighBounce(impulse: number): void {
    sleighSquashVel += impulse * 10.5;
  }

  function spawnPopup(
    kind: keyof typeof popupTextures,
    x: number,
    y: number,
    z: number,
    scale = 2.35,
  ): void {
    let slot: FloatingPopup | null = null;
    for (let i = 0; i < popupPool.length; i++) {
      if (!popupPool[i].active) {
        slot = popupPool[i];
        break;
      }
    }
    if (!slot) {
      slot = popupPool[0];
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.life = 0;
    slot.maxLife = 0.88;
    slot.baseScale = scale;
    const mat = slot.sprite.material as THREE.SpriteMaterial;
    mat.map = popupTextures[kind];
    mat.opacity = 1;
    mat.needsUpdate = true;
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.set(0.01, 0.01, 1);
    slot.sprite.visible = true;
  }

  function resetAllPools(): void {
    for (const c of cottagePool) {
      c.active = false;
      c.delivered = false;
      c.isVip = false;
      c.bounceTimer = 0;
      c.group.scale.setScalar(1);
      c.vipCrown.visible = false;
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
    for (const p of powerUpPool) {
      p.active = false;
      p.group.visible = false;
    }
    for (const g of giftPool) {
      g.active = false;
      g.targetCottageIdx = -1;
      g.group.visible = false;
    }
    for (const b of burstPool) {
      b.active = false;
    }
    for (const t of trailPool) {
      t.active = false;
    }
    for (const pop of popupPool) {
      pop.active = false;
      pop.sprite.visible = false;
    }
  }

  function applyCottageVisuals(cot: PooledCottage, isVip: boolean): void {
    cot.isVip = isVip;
    cot.vipCrown.visible = isVip;
    if (isVip) {
      cot.roofMat.color.setHex(0xfde047);
      cot.roofMat.emissive.setHex(0x92400e);
      cot.roofMat.emissiveIntensity = 0.38;
      cot.padMat.color.setHex(0xfacc15);
      cot.padMat.emissive.setHex(0xf59e0b);
      cot.beamMat.color.setHex(0xfef08a);
      cot.beamMat.opacity = 0.3;
    } else {
      cot.roofMat.color.setHex(0xeef6ff);
      cot.roofMat.emissive.setHex(0x000000);
      cot.roofMat.emissiveIntensity = 0;
      cot.padMat.color.setHex(0x38bdf8);
      cot.padMat.emissive.setHex(0x0ea5e9);
      cot.beamMat.color.setHex(0x7dd3fc);
      cot.beamMat.opacity = 0.22;
    }
    cot.windowMat.emissiveIntensity = 1.4;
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
      applyCottageVisuals(cottage, i === 2);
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

  function getForwardSpeed(): number {
    if (turboTimer > 0) return BASE_FORWARD_SPEED + TURBO_EXTRA_SPEED;
    if (boostTimer > 0) return BASE_FORWARD_SPEED + BOOST_EXTRA_SPEED;
    return BASE_FORWARD_SPEED;
  }

  function emitHud(force = false): void {
    if (!force && elapsedTime - lastHudEmit < 0.08) return;
    lastHudEmit = elapsedTime;
    const forwardSpeed = getForwardSpeed();

    // Determine reticle lock state against active undelivered cottages
    const tFall = Math.max(0.12, (sleighY - ROOF_TARGET_HEIGHT) / GIFT_FALL_SPEED);
    const reticleZ = -(forwardSpeed * GIFT_DRIFT_RATIO) * tFall;
    let reticleLocked = false;
    for (let i = 0; i < cottagePool.length; i++) {
      const cot = cottagePool[i];
      if (!cot.active || cot.delivered) continue;
      if (Math.hypot(sleighX - cot.x, reticleZ - cot.z) <= 3.45) {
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
      vipDeliveries,
      combo,
      maxCombo,
      comboTimer,
      comboMaxTimer: COMBO_MAX_DURATION,
      shields,
      maxShields: MAX_SHIELDS,
      boostTimer,
      magnetTimer,
      turboCharge: Math.round(turboCharge),
      turboTimer,
      speedKmh: Math.round(forwardSpeed * 3.8),
      dropCooldownRatio: Math.max(0, Math.min(1, dropCooldown / GIFT_DROP_COOLDOWN)),
      reticleLocked,
      isCountdownUrgent: phase === "playing" && timeLeft > 0 && timeLeft <= 5.5,
      lastEventLabel: lastEventTimer > 0 ? lastEventLabel : null,
    });
  }

  function startRun(): void {
    phase = "playing";
    timeLeft = RUN_DURATION_SEC;
    score = 0;
    coinsCollected = 0;
    deliveries = 0;
    vipDeliveries = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    shields = MAX_SHIELDS;
    invulnTimer = 0;
    boostTimer = 0;
    magnetTimer = 0;
    turboCharge = 0;
    turboTimer = 0;
    shakeTimer = 0;
    dropCooldown = 0;
    lastEventLabel = null;
    lastEventTimer = 0;
    lastCountdownTick = 6;

    sleighX = 0;
    sleighY = 5.0;
    sleighVelX = 0;
    sleighVelY = 0;
    nudgeTargetX = null;
    nudgeTargetY = null;
    sleighBank = 0;
    sleighPitch = 0;
    sleighSquash = 0;
    sleighSquashVel = 0;
    targetPointerX = null;
    targetPointerY = null;

    cottageSpawnTimer = 1.6;
    coinWaveTimer = 0.7;
    ringSpawnTimer = 3.5;
    hazardSpawnTimer = 2.6;
    powerUpSpawnTimer = 6.2;

    resetAllPools();
    seedInitialTrackObjects();
    triggerSleighBounce(0.9);
    emitHud(true);
  }

  function finishRun(): void {
    if (phase === "ended") return;
    phase = "ended";
    timeLeft = 0;
    turboTimer = 0;
    magnetTimer = 0;
    callbacks.onSoundEvent("finish");
    emitHud(true);
    callbacks.onRunEnded({
      score: Math.round(score),
      coinsCollected,
      deliveries,
      vipDeliveries,
      maxCombo,
    });
  }

  function activateTurbo(): void {
    if (phase !== "playing" || turboTimer > 0 || turboCharge < 100) return;
    turboCharge = 0;
    turboTimer = TURBO_DURATION_SEC;
    boostTimer = Math.max(boostTimer, TURBO_DURATION_SEC);
    shakeTimer = 0.16;
    triggerSleighBounce(1.35);
    spawnPopup("turbo", sleighX, sleighY + 1.55, -0.8, 3.0);
    spawnBurst(sleighX, sleighY, -0.5, _cGold, 18, 12);
    spawnBurst(sleighX, sleighY, -0.5, _cCyan, 12, 11);
    setBannerEvent("SUPER TURBO! 2× şirinlik va daxlsizlik!");
    callbacks.onSoundEvent("turbo");
    emitHud(true);
  }

  function dropGift(): void {
    if (phase !== "playing" || dropCooldown > 0) return;
    for (let i = 0; i < giftPool.length; i++) {
      const g = giftPool[i];
      if (!g.active) {
        const forwardSpeed = getForwardSpeed();
        const tFall = Math.max(0.12, (sleighY - ROOF_TARGET_HEIGHT) / GIFT_FALL_SPEED);
        const reticleZ = -(forwardSpeed * GIFT_DRIFT_RATIO) * tFall;

        // Smart cartoon rooftop homing: gently lock onto nearest undelivered cottage near reticle
        let bestIdx = -1;
        let bestDist = 3.75;
        for (let cIdx = 0; cIdx < cottagePool.length; cIdx++) {
          const cot = cottagePool[cIdx];
          if (!cot.active || cot.delivered) continue;
          const d = Math.hypot(sleighX - cot.x, reticleZ - cot.z);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = cIdx;
          }
        }

        g.active = true;
        g.x = sleighX;
        g.y = sleighY - 0.65;
        g.z = 0;
        g.vx = 0;
        g.vy = -GIFT_FALL_SPEED;
        g.vz = forwardSpeed * (1 - GIFT_DRIFT_RATIO);
        g.targetCottageIdx = bestIdx;
        g.group.position.set(g.x, g.y, g.z);
        g.group.visible = true;
        dropCooldown = GIFT_DROP_COOLDOWN;
        triggerSleighBounce(0.65);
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
        cot.bounceTimer = 0;
        cot.group.scale.setScalar(1);
        cot.x = (Math.random() - 0.5) * 14.5;
        cot.z = -118;
        const isVip = Math.random() < 0.28;
        applyCottageVisuals(cot, isVip);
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

  function spawnPowerUp(): void {
    const preferShield = shields < MAX_SHIELDS && Math.random() < 0.62;
    const targetKind: "magnet" | "shield" = preferShield
      ? "shield"
      : Math.random() < 0.58
        ? "magnet"
        : "shield";
    for (let i = 0; i < powerUpPool.length; i++) {
      const p = powerUpPool[i];
      if (!p.active && p.kind === targetKind) {
        p.active = true;
        p.x = (Math.random() - 0.5) * 13.5;
        p.y = 4.2 + Math.random() * 2.6;
        p.z = -120;
        p.group.position.set(p.x, p.y, p.z);
        p.group.visible = true;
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
    // Gently drift puffy 3D cartoon sky clouds across the pastel horizon
    for (let i = 0; i < skyClouds.length; i++) {
      const cl = skyClouds[i];
      cl.mesh.position.x = cl.baseX + Math.sin(elapsedTime * cl.speed * 0.28 + cl.phase) * 4.5;
      cl.mesh.position.y += Math.sin(elapsedTime * 0.8 + cl.phase) * 0.004;
    }

    // 3-Tier Chunky Cartoon Snowy Pine Trees with gentle winter breeze sway
    for (let i = 0; i < treeCount; i++) {
      const tc = treeCoords[i];
      tc.z += forwardSpeed * dt;
      if (tc.z > 16) {
        tc.z -= 140;
      }
      const sway = Math.sin(elapsedTime * 1.9 + i * 0.65) * 0.045;
      _dummy.rotation.set(0, i * 0.7, sway * 0.5);
      _dummy.scale.setScalar(tc.scale);
      _dummy.position.set(tc.x, 0.65 * tc.scale, tc.z);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, i * 0.7, sway);
      _dummy.position.set(tc.x, 1.85 * tc.scale, tc.z);
      _dummy.updateMatrix();
      pineBotInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, 2.95 * tc.scale, tc.z);
      _dummy.updateMatrix();
      pineMidInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, 3.88 * tc.scale, tc.z);
      _dummy.updateMatrix();
      pineTopInst.setMatrixAt(i, _dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    pineBotInst.instanceMatrix.needsUpdate = true;
    pineMidInst.instanceMatrix.needsUpdate = true;
    pineTopInst.instanceMatrix.needsUpdate = true;

    // Scroll Candy-Cane Holiday Streetlights
    for (let i = 0; i < lanternCount; i++) {
      const lc = lanternCoords[i];
      lc.z += forwardSpeed * dt;
      if (lc.z > 16) {
        lc.z -= 136;
      }
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.position.set(lc.x, 1.35, lc.z);
      _dummy.updateMatrix();
      lanternPostInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, elapsedTime * 1.4 + i, 0);
      _dummy.scale.setScalar(0.95 + Math.sin(elapsedTime * 5 + i) * 0.08);
      _dummy.position.set(lc.x, 2.86, lc.z);
      _dummy.updateMatrix();
      lanternBulbInst.setMatrixAt(i, _dummy.matrix);
    }
    lanternPostInst.instanceMatrix.needsUpdate = true;
    lanternBulbInst.instanceMatrix.needsUpdate = true;

    // Cheerful Bouncing 3D Cartoon Snowmen cheering along the snowy banks!
    for (let i = 0; i < snowmanCount; i++) {
      const sc = snowmanCoords[i];
      sc.z += forwardSpeed * dt;
      if (sc.z > 16) {
        sc.z -= 134;
      }
      const hop = Math.abs(Math.sin(elapsedTime * 3.4 + sc.phase)) * 0.16;
      const tilt = Math.sin(elapsedTime * 3.4 + sc.phase) * 0.1;
      const faceYaw = sc.x > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

      _dummy.rotation.set(0, faceYaw, tilt);
      _dummy.scale.set(1 + hop * 0.18, 1 - hop * 0.12, 1 + hop * 0.18);
      _dummy.position.set(sc.x, 0.58 + hop, sc.z);
      _dummy.updateMatrix();
      snowmanBodyInst.setMatrixAt(i, _dummy.matrix);

      _dummy.scale.setScalar(1);
      _dummy.position.set(sc.x, 1.42 + hop * 1.15, sc.z);
      _dummy.updateMatrix();
      snowmanHeadInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(Math.PI / 2, 0, tilt);
      _dummy.position.set(sc.x, 1.08 + hop * 1.05, sc.z);
      _dummy.updateMatrix();
      snowmanScarfInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, 0, sc.x > 0 ? Math.PI / 2 : -Math.PI / 2);
      _dummy.position.set(sc.x + (sc.x > 0 ? -0.45 : 0.45), 1.42 + hop * 1.15, sc.z);
      _dummy.updateMatrix();
      snowmanNoseInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, faceYaw, tilt * 1.3);
      _dummy.position.set(sc.x, 1.9 + hop * 1.25, sc.z);
      _dummy.updateMatrix();
      snowmanHatInst.setMatrixAt(i, _dummy.matrix);
    }
    snowmanBodyInst.instanceMatrix.needsUpdate = true;
    snowmanHeadInst.instanceMatrix.needsUpdate = true;
    snowmanScarfInst.instanceMatrix.needsUpdate = true;
    snowmanNoseInst.instanceMatrix.needsUpdate = true;
    snowmanHatInst.instanceMatrix.needsUpdate = true;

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

    // Update Sleigh Runner Starlight Trails
    for (let i = 0; i < trailPool.length; i++) {
      const t = trailPool[i];
      if (!t.active) {
        _dummy.scale.setScalar(0);
        _dummy.position.set(0, -20, 0);
        _dummy.updateMatrix();
        trailInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      t.life += dt;
      if (t.life >= t.maxLife) {
        t.active = false;
        _dummy.scale.setScalar(0);
        _dummy.position.set(0, -20, 0);
        _dummy.updateMatrix();
        trailInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.z += forwardSpeed * 0.72 * dt;
      const sc = (1 - t.life / t.maxLife) * (turboTimer > 0 ? 1.45 : 1.0);
      _dummy.position.set(t.x, t.y, t.z);
      _dummy.rotation.set(elapsedTime * 5 + i, elapsedTime * 3, 0);
      _dummy.scale.setScalar(Math.max(0.01, sc));
      _dummy.updateMatrix();
      trailInst.setMatrixAt(i, _dummy.matrix);
    }
    trailInst.instanceMatrix.needsUpdate = true;

    // Animate 3D Comic Floating Popups (elastic pop-in, upward drift, soft fade)
    for (let i = 0; i < popupPool.length; i++) {
      const pop = popupPool[i];
      if (!pop.active) continue;
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        pop.active = false;
        pop.sprite.visible = false;
        continue;
      }
      const t = pop.life / pop.maxLife;
      pop.y += dt * (2.6 * (1 - t * 0.55));
      pop.z += forwardSpeed * 0.16 * dt;
      const elastic =
        t < 0.22
          ? 0.45 + Math.sin((t / 0.22) * (Math.PI * 0.65)) * 0.75
          : 1.05 - (t - 0.22) * 0.18;
      const s = pop.baseScale * Math.max(0.1, elastic);
      pop.sprite.position.set(pop.x, pop.y, pop.z);
      pop.sprite.scale.set(s, s * 0.5, 1);
      const mat = pop.sprite.material as THREE.SpriteMaterial;
      mat.opacity = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
    }

    // Update Warp Speed Lines during Boost / Super Turbo
    const speedAlpha =
      turboTimer > 0 ? 0.52 : boostTimer > 0 ? 0.28 : 0.0;
    speedLineMat.opacity = THREE.MathUtils.damp(speedLineMat.opacity, speedAlpha, 8, dt);
    speedLineMat.color.setHex(turboTimer > 0 ? 0xfef08a : 0xbae6fd);
    if (speedLineMat.opacity > 0.01) {
      speedLineInst.visible = true;
      for (let i = 0; i < speedStreaks.length; i++) {
        const s = speedStreaks[i];
        s.z += forwardSpeed * 2.15 * dt;
        if (s.z > 9) {
          s.z = -62 - Math.random() * 14;
        }
        _dummy.position.set(sleighX * 0.45 + s.x, sleighY * 0.35 + s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, s.len * (turboTimer > 0 ? 1.45 : 1.0));
        _dummy.updateMatrix();
        speedLineInst.setMatrixAt(i, _dummy.matrix);
      }
      speedLineInst.instanceMatrix.needsUpdate = true;
    } else {
      speedLineInst.visible = false;
    }
  };

  const stepSimulation = (dt: number) => {
    elapsedTime += dt;
    const isPlaying = phase === "playing";
    const forwardSpeed = isPlaying ? getForwardSpeed() : 10;

    // Live shimmering Northern Lights & occasional Shooting Star
    auroraArc1.rotation.z = 0.45 + Math.sin(elapsedTime * 0.45) * 0.09;
    auroraArc2.rotation.z = 0.65 + Math.cos(elapsedTime * 0.38) * 0.08;
    auroraMat1.opacity = 0.14 + Math.sin(elapsedTime * 1.1) * 0.045;
    auroraMat2.opacity = 0.12 + Math.cos(elapsedTime * 0.9) * 0.04;

    if (!shootingStarActive) {
      shootingStarTimer -= dt;
      if (shootingStarTimer <= 0) {
        shootingStarActive = true;
        shootingStarX = -38 - Math.random() * 18;
        shootingStarY = 24 + Math.random() * 16;
        shootingStarZ = -102 - Math.random() * 20;
        shootingStarVx = 34 + Math.random() * 14;
        shootingStarVy = -5 - Math.random() * 5;
        shootingStarGroup.rotation.z = Math.atan2(shootingStarVy, shootingStarVx);
        shootingStarGroup.visible = true;
      }
    } else {
      shootingStarX += shootingStarVx * dt;
      shootingStarY += shootingStarVy * dt;
      shootingStarGroup.position.set(shootingStarX, shootingStarY, shootingStarZ);
      if (shootingStarX > 52 || shootingStarY < 6) {
        shootingStarActive = false;
        shootingStarGroup.visible = false;
        shootingStarTimer = 5.5 + Math.random() * 5.0;
      }
    }

    // Scroll snow ground texture smoothly
    snowGroundTex.offset.y = (snowGroundTex.offset.y - (forwardSpeed * dt) / 18.8) % 1;

    if (isPlaying) {
      timeLeft -= dt;
      const ceilSec = Math.ceil(timeLeft);
      if (ceilSec >= 1 && ceilSec <= 5 && ceilSec < lastCountdownTick) {
        lastCountdownTick = ceilSec;
        callbacks.onSoundEvent("tick", { secLeft: ceilSec });
      }
      if (timeLeft <= 0) {
        finishRun();
      }
      if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
      if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
      if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (lastEventTimer > 0) lastEventTimer = Math.max(0, lastEventTimer - dt);
      if (comboTimer > 0) {
        comboTimer -= dt;
        if (comboTimer <= 0) combo = 1;
      }

      // Silky-smooth spring-damped sleigh flight steering (velvety inertia & glide!)
      const inputX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const inputY = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      const steerMult = turboTimer > 0 ? 1.18 : 1.0;

      const prevX = sleighX;
      const prevY = sleighY;

      if (targetPointerX !== null && targetPointerY !== null) {
        nudgeTargetX = null;
        nudgeTargetY = null;
        const desiredX = targetPointerX * SLEIGH_X_LIMIT;
        const desiredY = THREE.MathUtils.lerp(
          SLEIGH_Y_MIN,
          SLEIGH_Y_MAX,
          (1 - targetPointerY) * 0.5,
        );
        sleighX = THREE.MathUtils.damp(sleighX, desiredX, 11.5, dt);
        sleighY = THREE.MathUtils.damp(sleighY, desiredY, 10.5, dt);
        sleighVelX = (sleighX - prevX) / Math.max(0.004, dt);
        sleighVelY = (sleighY - prevY) / Math.max(0.004, dt);
      } else if (nudgeTargetX !== null || nudgeTargetY !== null) {
        if (nudgeTargetX !== null) {
          sleighX = THREE.MathUtils.damp(sleighX, nudgeTargetX, 13.5, dt);
        }
        if (nudgeTargetY !== null) {
          sleighY = THREE.MathUtils.damp(sleighY, nudgeTargetY, 12.5, dt);
        }
        sleighVelX = (sleighX - prevX) / Math.max(0.004, dt);
        sleighVelY = (sleighY - prevY) / Math.max(0.004, dt);
      } else {
        const desiredVelX = inputX * 15.2 * steerMult;
        const desiredVelY = inputY * 9.2 * steerMult;
        sleighVelX = THREE.MathUtils.damp(sleighVelX, desiredVelX, 11.0, dt);
        sleighVelY = THREE.MathUtils.damp(sleighVelY, desiredVelY, 10.5, dt);
        sleighX += sleighVelX * dt;
        sleighY += sleighVelY * dt;
      }

      sleighX = Math.max(-SLEIGH_X_LIMIT, Math.min(SLEIGH_X_LIMIT, sleighX));
      sleighY = Math.max(SLEIGH_Y_MIN, Math.min(SLEIGH_Y_MAX, sleighY));

      const targetBank = Math.max(-0.56, Math.min(0.56, -sleighVelX * 0.036));
      const targetPitch = Math.max(-0.28, Math.min(0.28, sleighVelY * 0.028));
      sleighBank = THREE.MathUtils.damp(sleighBank, targetBank, 9.5, dt);
      sleighPitch = THREE.MathUtils.damp(sleighPitch, targetPitch, 9.5, dt);

      score += dt * 12 * combo * (turboTimer > 0 ? 2 : 1);

      // Spawners
      cottageSpawnTimer -= dt;
      if (cottageSpawnTimer <= 0) {
        spawnCottage();
        cottageSpawnTimer = 2.0 + Math.random() * 1.05;
      }
      coinWaveTimer -= dt;
      if (coinWaveTimer <= 0) {
        spawnCoinArc();
        coinWaveTimer = 1.55 + Math.random() * 0.7;
      }
      ringSpawnTimer -= dt;
      if (ringSpawnTimer <= 0) {
        spawnRing();
        ringSpawnTimer = 5.2 + Math.random() * 2.1;
      }
      hazardSpawnTimer -= dt;
      if (hazardSpawnTimer <= 0) {
        spawnHazard();
        hazardSpawnTimer = Math.max(1.65, 3.05 - (RUN_DURATION_SEC - timeLeft) * 0.025);
      }
      powerUpSpawnTimer -= dt;
      if (powerUpSpawnTimer <= 0) {
        spawnPowerUp();
        powerUpSpawnTimer = 7.4 + Math.random() * 3.0;
      }
    } else {
      // Gentle showcase hover on Start/Ended screen
      sleighX = Math.sin(elapsedTime * 0.65) * 3.5;
      sleighY = 5.0 + Math.sin(elapsedTime * 1.3) * 0.35;
      sleighBank = -Math.cos(elapsedTime * 0.65) * 0.22;
      sleighPitch = Math.cos(elapsedTime * 1.3) * 0.05;
    }

    // Damped harmonic spring for Pixar squash-and-stretch sleigh bounce!
    sleighSquashVel += (-sleighSquash * 175 - sleighSquashVel * 14) * dt;
    sleighSquash = Math.max(-0.45, Math.min(0.45, sleighSquash + sleighSquashVel * dt));

    // Apply sleigh transform, elastic squash-and-stretch, bouncy hat pom & soft ground shadow
    const hoverBob = Math.sin(elapsedTime * 4.2) * 0.1;
    sleighModel.group.position.set(sleighX, sleighY + hoverBob, 0);
    sleighModel.group.rotation.set(sleighPitch, 0, sleighBank);
    sleighModel.group.scale.set(
      1 + sleighSquash * 0.16,
      1 - sleighSquash * 0.14,
      1 + sleighSquash * 0.12,
    );
    sleighModel.group.visible =
      invulnTimer <= 0 || turboTimer > 0 || Math.floor(elapsedTime * 14) % 2 === 0;
    sleighModel.scarfTail.rotation.y = Math.sin(elapsedTime * (turboTimer > 0 ? 22 : 12)) * 0.36;
    sleighModel.hatPom.position.x = -sleighBank * 0.36 + Math.sin(elapsedTime * 9.5) * 0.04;
    sleighModel.hatPom.position.y = 1.98 + Math.sin(elapsedTime * 11) * 0.05 - sleighPitch * 0.22;

    const shadowScale = Math.max(0.55, 1.18 - (sleighY - SLEIGH_Y_MIN) * 0.1);
    sleighGroundShadow.position.set(sleighX, 0.08, 0);
    sleighGroundShadow.scale.set(shadowScale, shadowScale, 1);
    sleighGroundShadowMat.opacity = Math.max(0.22, 0.56 - (sleighY - SLEIGH_Y_MIN) * 0.06);

    for (const bell of sleighModel.rotors) {
      bell.rotation.y += dt * (turboTimer > 0 ? 9 : 4);
    }
    const flameScale =
      turboTimer > 0
        ? 2.25 + Math.sin(elapsedTime * 36) * 0.32
        : boostTimer > 0
          ? 1.65 + Math.sin(elapsedTime * 28) * 0.25
          : 0.85 + Math.sin(elapsedTime * 18) * 0.14;
    for (const ex of sleighModel.thrusters) {
      ex.scale.set(1, flameScale, 1);
    }

    // Super Turbo Aura & Magnet Field Visuals
    sleighTurboAura.visible = turboTimer > 0;
    if (turboTimer > 0) {
      turboShell.rotation.y += dt * 3.2;
      turboShell.rotation.x += dt * 1.6;
      turboRing.rotation.z -= dt * 5.2;
      turboShellMat.opacity = 0.18 + Math.sin(elapsedTime * 16) * 0.06;
    }
    magnetFieldRing.visible = magnetTimer > 0;
    if (magnetTimer > 0) {
      magnetFieldRing.rotation.z += dt * 4.4;
      const mScale = 0.94 + Math.sin(elapsedTime * 9) * 0.08;
      magnetFieldRing.scale.setScalar(mScale);
    }

    sleighLight.position.set(sleighX, sleighY + 1.15, 2.2);
    sleighLight.color.setHex(
      turboTimer > 0 ? 0xfff3b0 : magnetTimer > 0 ? 0xfbcfe8 : skinLightHex,
    );
    sleighLight.intensity = turboTimer > 0 ? 4.2 : 2.5;

    // Emit Runner Starlight Trails tinted by active skin / power-up
    trailEmitAccum += dt;
    const trailInterval = turboTimer > 0 ? 0.022 : boostTimer > 0 ? 0.035 : 0.055;
    if (trailEmitAccum >= trailInterval) {
      trailEmitAccum = 0;
      const trailCol =
        turboTimer > 0
          ? _cWhite
          : magnetTimer > 0
            ? _cMagenta
            : boostTimer > 0
              ? _cCyan
              : _cSkinTrail;
      emitRunnerTrail(trailCol);
    }

    // Aim Reticle projection
    const tFall = Math.max(0.12, (sleighY - ROOF_TARGET_HEIGHT) / GIFT_FALL_SPEED);
    const reticleZ = -(forwardSpeed * GIFT_DRIFT_RATIO) * tFall;
    let reticleLocked = false;
    let reticleLockedVip = false;

    // Move & check Cottages (with rising chimney smoke puffs & Pixar delivery celebration hop!)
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

      // Animate cozy cartoon chimney smoke puffs curling upward
      for (let sIdx = 0; sIdx < cot.smokePuffs.length; sIdx++) {
        const puff = cot.smokePuffs[sIdx];
        const cycle = (elapsedTime * 0.72 + i * 0.37 + sIdx / cot.smokePuffs.length) % 1;
        puff.position.set(
          0.92 + Math.sin(cycle * Math.PI * 2 + i) * 0.22,
          3.25 + cycle * 2.1,
          -0.65 + cycle * 0.55,
        );
        const puffScale = 0.55 + Math.sin(cycle * Math.PI) * 0.85;
        puff.scale.setScalar(puffScale);
      }

      // Celebratory cartoon squash-and-stretch hop right after gift delivery!
      if (cot.bounceTimer > 0) {
        cot.bounceTimer = Math.max(0, cot.bounceTimer - dt * 2.2);
        const bWave = Math.sin((1 - cot.bounceTimer) * Math.PI * 2.5) * cot.bounceTimer;
        cot.group.scale.set(1 - bWave * 0.16, 1 + bWave * 0.24, 1 - bWave * 0.16);
      } else {
        cot.group.scale.setScalar(1);
      }

      cot.beaconRing.rotation.z += dt * (cot.isVip ? 3.0 : 1.8);
      if (cot.isVip && !cot.delivered) {
        cot.vipCrown.rotation.y += dt * 2.8;
        cot.vipCrown.position.y = 4.45 + Math.sin(elapsedTime * 4.2 + i) * 0.24;
      }
      if (!cot.delivered && Math.hypot(sleighX - cot.x, reticleZ - cot.z) <= 3.45) {
        reticleLocked = true;
        if (cot.isVip) reticleLockedVip = true;
      }
    }

    reticleGroup.visible = isPlaying;
    reticleGroup.position.set(sleighX, ROOF_TARGET_HEIGHT + 0.15, reticleZ);
    reticleGroup.rotation.y += dt * 2.2;
    const reticleHex = reticleLockedVip ? 0xfacc15 : reticleLocked ? 0x34d399 : 0x38bdf8;
    reticleRingMat.color.setHex(reticleHex);
    reticleBeamMat.color.setHex(reticleHex);
    reticleBeamMat.opacity = reticleLocked ? 0.36 : 0.14;
    reticleGroup.scale.setScalar(reticleLocked ? 1.28 + Math.sin(elapsedTime * 12) * 0.08 : 0.95);

    // Move & check Coins (with Candy Magnet & juicy near-miss vacuum pull!)
    for (let i = 0; i < coinPool.length; i++) {
      const c = coinPool[i];
      if (!c.active) continue;
      c.z += forwardSpeed * dt;
      if (c.z > 13) {
        c.active = false;
        c.group.visible = false;
        continue;
      }

      if (isPlaying) {
        const dx = sleighX - c.x;
        const dy = sleighY - c.y;
        const dz = -c.z;
        const dist = Math.hypot(dx, dy, dz);
        if (magnetTimer > 0 && dist < 11.2 && dist > 0.05) {
          const pull = Math.min(1, dt * (12.0 + (11.2 - dist) * 1.45));
          c.x += dx * pull;
          c.y += dy * pull;
          c.z += dz * pull * 0.65;
        } else if (dist < 3.45 && dist > 0.05) {
          // Subtle silky near-miss vacuum so collecting candies feels joyful and buttery!
          const softPull = Math.min(1, dt * 8.5);
          c.x += dx * softPull;
          c.y += dy * softPull;
        }
      }

      c.group.position.set(c.x, c.y + Math.sin(elapsedTime * 4 + c.phase) * 0.2, c.z);
      c.group.rotation.y += dt * 3.2;

      if (isPlaying && Math.hypot(c.x - sleighX, c.y - sleighY, c.z) <= 2.48) {
        c.active = false;
        c.group.visible = false;
        const mult = turboTimer > 0 ? 2 : 1;
        const baseVal = boostTimer > 0 ? c.value + 4 : c.value;
        const gained = baseVal * mult;
        coinsCollected += gained;
        score += gained * 5 * combo;
        addTurboCharge(6);
        triggerSleighBounce(0.38);
        spawnPopup(turboTimer > 0 ? "candyTurbo" : "candy", c.x, c.y + 0.8, c.z, 1.95);
        spawnBurst(c.x, c.y, c.z, turboTimer > 0 ? _cWhite : i % 2 === 0 ? _cRose : _cGold, 10);
        setBannerEvent(turboTimer > 0 ? `+${gained} şirinlik (2× TURBO!)` : `+${gained} şirinlik!`);
        callbacks.onSoundEvent("coin", { combo });
      }
    }

    // Move & check Power-Ups (Candy Magnet & Shield Crystal)
    for (let i = 0; i < powerUpPool.length; i++) {
      const p = powerUpPool[i];
      if (!p.active) continue;
      p.z += forwardSpeed * dt;
      if (p.z > 13) {
        p.active = false;
        p.group.visible = false;
        continue;
      }
      p.group.position.set(p.x, p.y + Math.sin(elapsedTime * 3.6 + p.phase) * 0.24, p.z);
      p.group.rotation.y += dt * 2.6;

      if (isPlaying && Math.hypot(p.x - sleighX, p.y - sleighY, p.z) <= 2.65) {
        p.active = false;
        p.group.visible = false;
        triggerSleighBounce(0.95);
        if (p.kind === "magnet") {
          magnetTimer = MAGNET_DURATION_SEC;
          addTurboCharge(16);
          spawnPopup("magnet", p.x, p.y + 1.0, p.z, 2.55);
          spawnBurst(p.x, p.y, p.z, _cMagenta, 16, 11);
          setBannerEvent("Şirinlik Magniti faol! (7.5s)");
          callbacks.onSoundEvent("powerup");
        } else {
          spawnPopup("shield", p.x, p.y + 1.0, p.z, 2.55);
          if (shields < MAX_SHIELDS) {
            shields += 1;
            addTurboCharge(24);
            spawnBurst(p.x, p.y, p.z, _cEmerald, 16, 11);
            setBannerEvent("+1 Qalqon tiklandi!");
            callbacks.onSoundEvent("shield");
          } else {
            const bonus = turboTimer > 0 ? 60 : 30;
            coinsCollected += bonus;
            score += 240 * combo;
            boostTimer = Math.max(boostTimer, 2.6);
            addTurboCharge(38);
            spawnBurst(p.x, p.y, p.z, _cGold, 18, 12);
            setBannerEvent(`Qalqon töla! +${bonus} şirinlik + Turbo quvvati!`);
            callbacks.onSoundEvent("shield");
          }
        }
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
        Math.abs(r.z) <= 1.65 &&
        Math.hypot(r.x - sleighX, r.y - sleighY) <= 2.7
      ) {
        r.passed = true;
        boostTimer = Math.max(boostTimer, 3.4);
        combo = Math.min(5, combo + 1);
        maxCombo = Math.max(maxCombo, combo);
        comboTimer = COMBO_MAX_DURATION;
        const bonusCoins = 18 * (turboTimer > 0 ? 2 : 1);
        coinsCollected += bonusCoins;
        score += 130 * combo * (turboTimer > 0 ? 2 : 1);
        addTurboCharge(18);
        triggerSleighBounce(1.0);
        spawnPopup("ring", r.x, r.y + 1.25, r.z, 2.65);
        spawnBurst(r.x, r.y, r.z, _cCyan, 16, 11);
        setBannerEvent(`Tezkor xalqa! x${combo} (+${bonusCoins} şirinlik)`);
        callbacks.onSoundEvent("ring");
      }
    }

    // Move & check Grumpy 3D Cartoon Storm Clouds (Shattered in Super Turbo!)
    for (let i = 0; i < hazardPool.length; i++) {
      const h = hazardPool[i];
      if (!h.active) continue;
      h.z += forwardSpeed * dt;
      if (h.z > 13) {
        h.active = false;
        h.group.visible = false;
        continue;
      }
      const bobY = Math.sin(elapsedTime * 3.1 + h.phase) * 0.24;
      h.group.position.set(h.x, h.y + bobY, h.z);
      // Keep grumpy cartoon face facing forward with playful menacing wobble!
      h.group.rotation.set(
        Math.sin(elapsedTime * 2.4 + h.phase) * 0.08,
        Math.sin(elapsedTime * 1.9 + h.phase) * 0.24,
        Math.sin(elapsedTime * 3.6 + h.phase) * 0.14,
      );

      if (isPlaying && Math.hypot(h.x - sleighX, h.y - sleighY, h.z) <= 1.78) {
        if (turboTimer > 0) {
          h.active = false;
          h.group.visible = false;
          coinsCollected += 25;
          score += 260 * combo;
          shakeTimer = 0.12;
          triggerSleighBounce(1.1);
          spawnPopup("smash", h.x, h.y + 1.1, h.z, 2.7);
          spawnBurst(h.x, h.y, h.z, _cCyan, 16, 13);
          spawnBurst(h.x, h.y, h.z, _cGold, 10, 11);
          setBannerEvent("Muz buluti parçalandi! +25 şirinlik!");
          callbacks.onSoundEvent("smash");
        } else if (invulnTimer <= 0) {
          h.active = false;
          h.group.visible = false;
          shields -= 1;
          combo = 1;
          comboTimer = 0;
          invulnTimer = 1.45;
          shakeTimer = 0.3;
          triggerSleighBounce(-1.25);
          spawnPopup("hit", h.x, h.y + 1.1, h.z, 2.5);
          spawnBurst(h.x, h.y, h.z, _cRose, 14, 10);
          setBannerEvent("Muz buluti! -1 qalqon");
          callbacks.onSoundEvent("hit");
          if (shields <= 0) {
            finishRun();
          }
        }
      }
    }

    // Move & check Active Dropped Gifts (with gentle smart rooftop homing curve!)
    for (let i = 0; i < giftPool.length; i++) {
      const g = giftPool[i];
      if (!g.active) continue;

      if (g.targetCottageIdx >= 0) {
        const targetCot = cottagePool[g.targetCottageIdx];
        if (targetCot && targetCot.active && !targetCot.delivered) {
          g.x = THREE.MathUtils.damp(g.x, targetCot.x, 7.5, dt);
          g.z = THREE.MathUtils.damp(g.z, targetCot.z, 3.2, dt);
        }
      }

      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      g.vy -= 5.5 * dt;
      g.group.position.set(g.x, g.y, g.z);
      g.group.rotation.y += dt * 4.2;
      g.group.rotation.x += dt * 1.4;

      // Check delivery hit against cottages (generous joyful cartoon hitbox)
      let hitDelivery = false;
      if (g.y <= ROOF_TARGET_HEIGHT + 1.35 && g.y >= 1.0) {
        for (let cIdx = 0; cIdx < cottagePool.length; cIdx++) {
          const cot = cottagePool[cIdx];
          if (!cot.active || cot.delivered) continue;
          if (Math.hypot(g.x - cot.x, g.z - cot.z) <= 3.4) {
            cot.delivered = true;
            cot.bounceTimer = 1.0;
            cot.vipCrown.visible = false;
            cot.padMat.color.setHex(0x34d399);
            cot.padMat.emissive.setHex(0x10b981);
            cot.beamMat.color.setHex(0x6ee7b7);
            cot.beamMat.opacity = 0.45;
            cot.windowMat.emissiveIntensity = 2.4;

            deliveries += 1;
            combo = Math.min(5, combo + 1);
            maxCombo = Math.max(maxCombo, combo);
            comboTimer = COMBO_MAX_DURATION;

            const vipMult = cot.isVip ? 2 : 1;
            const turboMult = turboTimer > 0 ? 2 : 1;
            const deliveryCoins = (35 + (combo - 1) * 10) * vipMult * turboMult;
            coinsCollected += deliveryCoins;
            score += 220 * combo * vipMult * turboMult;

            if (cot.isVip) {
              vipDeliveries += 1;
              addTurboCharge(35);
              spawnPopup("vip", cot.x, cot.roofY + 2.2, cot.z, 3.2);
              spawnVipFirework(cot.x, cot.roofY, cot.z);
              setBannerEvent(`OLTIN VIP UY! +${deliveryCoins} şirinlik (x${combo})`);
              callbacks.onSoundEvent("vipDelivery");
            } else {
              addTurboCharge(22);
              spawnPopup("delivery", cot.x, cot.roofY + 1.9, cot.z, 2.75);
              spawnBurst(cot.x, cot.roofY + 0.6, cot.z, _cEmerald, 16, 10);
              spawnBurst(cot.x, cot.roofY + 1.4, cot.z, _cGold, 8, 9);
              setBannerEvent(`Yetkazildi! +${deliveryCoins} şirinlik (x${combo})`);
              callbacks.onSoundEvent("delivery");
            }

            g.active = false;
            g.targetCottageIdx = -1;
            g.group.visible = false;
            hitDelivery = true;
            break;
          }
        }
      }

      if (!hitDelivery && (g.y <= 0.25 || g.z > 15)) {
        g.active = false;
        g.targetCottageIdx = -1;
        g.group.visible = false;
        spawnBurst(g.x, 0.35, g.z, _cCyan, 6);
      }
    }

    updateTreesAndSnow(forwardSpeed, dt);

    // Plush, velvety chase camera with smooth spring follow, gentle banking roll & Turbo FOV surge
    const isPortrait = camera.aspect < 0.85;
    const camZ = isPortrait ? 9.85 : 7.85;
    const camFollowX = isPortrait ? 0.68 : 0.54;
    const shakeX = shakeTimer > 0 ? Math.sin(elapsedTime * 52) * 0.22 * shakeTimer : 0;
    const shakeY = shakeTimer > 0 ? Math.cos(elapsedTime * 46) * 0.18 * shakeTimer : 0;
    _camTarget.set(
      sleighX * camFollowX + shakeX,
      sleighY + (isPortrait ? 2.7 : 2.38) + shakeY,
      camZ,
    );
    camera.position.lerp(_camTarget, 1 - Math.exp(-6.2 * dt));
    const camRoll = sleighBank * 0.12;
    _camUp.set(Math.sin(camRoll), Math.cos(camRoll), 0);
    camera.up.lerp(_camUp, 1 - Math.exp(-6.5 * dt));
    _camLook.set(sleighX * (isPortrait ? 0.74 : 0.68), sleighY * 0.52 + 0.55, -16.5);
    camera.lookAt(_camLook);
    const baseFov = isPortrait ? 65 : 55;
    const targetFov =
      turboTimer > 0 ? baseFov + 12 : boostTimer > 0 ? baseFov + 6 : baseFov;
    if (Math.abs(camera.fov - targetFov) > 0.08) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.8, dt);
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
        nudgeTargetX = null;
        nudgeTargetY = null;
      }
    },
    setPointerSteer(nx, ny) {
      targetPointerX = nx === null ? null : Math.max(-1, Math.min(1, nx));
      targetPointerY = ny === null ? null : Math.max(-1, Math.min(1, ny));
      if (nx !== null || ny !== null) {
        nudgeTargetX = null;
        nudgeTargetY = null;
      }
    },
    nudgeSteer(dxNorm, dyNorm) {
      targetPointerX = null;
      targetPointerY = null;
      const baseX = nudgeTargetX ?? sleighX;
      const baseY = nudgeTargetY ?? sleighY;
      nudgeTargetX = Math.max(
        -SLEIGH_X_LIMIT,
        Math.min(SLEIGH_X_LIMIT, baseX + dxNorm * SLEIGH_X_LIMIT * 1.12),
      );
      nudgeTargetY = Math.max(
        SLEIGH_Y_MIN,
        Math.min(SLEIGH_Y_MAX, baseY - dyNorm * (SLEIGH_Y_MAX - SLEIGH_Y_MIN) * 1.12),
      );
    },
    dropGift,
    activateTurbo,
    setSleighSkin(skin: SleighSkinId) {
      const palette = sleighModel.applySkin(skin);
      _cSkinTrail.setHex(palette.trailHex);
      skinLightHex = palette.lightHex;
      triggerSleighBounce(0.95);
      if (phase === "ready") {
        // Trigger a celebratory sparkle burst right behind the sleigh when swapping skins!
        spawnBurst(sleighX, sleighY + 0.35, 0.4, _cSkinTrail, 14);
      }
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener("resize", handleResize);

      envTarget.dispose();
      toonGrad.dispose();
      outlineMat.dispose();
      skyDomeTex.dispose();
      moonHaloTex.dispose();
      softShadowTex.dispose();
      cabinWallTex.dispose();
      snowGroundTex.dispose();
      cocaColaTex.dispose();
      candyStripeTex.dispose();
      swirlLollipopTex.dispose();
      foilRedTex.dispose();
      foilGreenTex.dispose();
      giftTextures.forEach((t) => t.dispose());
      Object.values(popupTextures).forEach((t) => t.dispose());

      scene.traverse((obj) => {
        if (
          (obj as THREE.Mesh).isMesh ||
          (obj as THREE.Points).isPoints ||
          (obj as THREE.Sprite).isSprite
        ) {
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
