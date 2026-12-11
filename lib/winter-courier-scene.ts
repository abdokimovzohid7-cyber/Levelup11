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
  | "bossAppear"
  | "bossHit"
  | "bossDefeat"
  | "bossParry"
  | "perfectDrop"
  | "timeBonus"
  | "candyRain"
  | "mysteryBox"
  | "trainWhistle"
  | "trainHit"
  | "stageUp"
  | "windGust"
  | "challengeWon"
  | "tick"
  | "finish";

export interface CourierHudSnapshot {
  phase: CourierGamePhase;
  timeLeft: number;
  score: number;
  coinsCollected: number;
  deliveries: number;
  vipDeliveries: number;
  perfectDeliveries: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  comboMaxTimer: number;
  shields: number;
  maxShields: number;
  boostTimer: number;
  magnetTimer: number;
  candyRainTimer: number;
  giantTimer: number;
  slowMoTimer: number;
  turboCharge: number;
  turboTimer: number;
  speedKmh: number;
  dropCooldownRatio: number;
  reticleLocked: boolean;
  isCountdownUrgent: boolean;
  lastEventLabel: string | null;
  stage: 1 | 2 | 3;
  stageName: string;
  stageMultiplier: number;
  windDir: -1 | 0 | 1;
  trainActive: boolean;
  trainDeliveredCount: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossDefeated: boolean;
  bossPhase2: boolean;
  bossIncomingAttack: boolean;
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
    bossDefeated: boolean;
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
  triggerChallengeWinBonus: () => void;
  dispose: () => void;
}

interface CartoonReindeerRig {
  group: THREE.Group;
  frontLeftLeg: THREE.Group;
  frontRightLeg: THREE.Group;
  backLeftLeg: THREE.Group;
  backRightLeg: THREE.Group;
  headGroup: THREE.Group;
  noseMat: THREE.MeshToonMaterial | null;
  baseX: number;
  phase: number;
}

interface ActiveBossShot {
  mesh: THREE.Mesh;
  active: boolean;
  x: number;
  y: number;
  z: number;
  life: number;
  targetOrbIdx: number;
}

interface FrostDragonBossRig {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  wingMat: THREE.MeshStandardMaterial;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  crownGroup: THREE.Group;
  orbitGroup: THREE.Group;
  eyeMat: THREE.MeshBasicMaterial;
  mouthGlowMat: THREE.MeshStandardMaterial;
}

interface BossIceOrb {
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  active: boolean;
  reflected: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface PooledWinterBird {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  phase: number;
}

interface HolidayTrainWagon {
  offsetZ: number;
  delivered: boolean;
  padMat: THREE.MeshToonMaterial;
  giftMesh: THREE.Group;
  bounceTimer: number;
}

interface HolidayTrainRig {
  group: THREE.Group;
  smokePuffs: THREE.Mesh[];
  wagons: HolidayTrainWagon[];
  active: boolean;
  spawned: boolean;
  x: number;
  z: number;
  baseX: number;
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
  roofMat: THREE.MeshStandardMaterial;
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
  baseX: number;
  y: number;
  z: number;
  rotSpeed: number;
  phase: number;
}

type PowerUpKind = "magnet" | "shield" | "time" | "candyRain" | "mystery";

interface PooledPowerUp {
  group: THREE.Group;
  kind: PowerUpKind;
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
  targetTrainWagonIdx: number;
  wasBullseyeAim: boolean;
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
const CANDY_RAIN_DURATION_SEC = 6.0;
const GIANT_DURATION_SEC = 6.5;
const SLOW_MO_DURATION_SEC = 5.5;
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
  reindeer: CartoonReindeerRig[];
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

  // 7. Two Lively 3D Cartoon Flying Reindeer pulling the sleigh (Rudolph with glowing red nose!)
  const furMat = new THREE.MeshToonMaterial({
    color: 0xb46936,
    gradientMap: toonGrad,
  });
  const bellyMat = new THREE.MeshToonMaterial({
    color: 0xfde6c4,
    gradientMap: toonGrad,
  });
  const antlerMat = new THREE.MeshToonMaterial({
    color: 0xe7c89a,
    gradientMap: toonGrad,
  });
  const hoofMat = new THREE.MeshToonMaterial({
    color: 0x3b2314,
    gradientMap: toonGrad,
  });
  const collarMat = new THREE.MeshToonMaterial({
    color: 0xe11d48,
    gradientMap: toonGrad,
  });

  const buildCartoonReindeer = (
    sideX: number,
    isRudolph: boolean,
    phase: number,
  ): CartoonReindeerRig => {
    const rGroup = new THREE.Group();

    // Plump oval cartoon torso
    const torso = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12),
      furMat,
    );
    torso.scale.set(0.84, 0.88, 1.38);
    torso.castShadow = castShadow;
    addCartoonOutline(torso, outlineMat, 1.08);
    rGroup.add(torso);

    // Cream chest fluff
    const chest = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      bellyMat,
    );
    chest.position.set(0, -0.04, -0.25);
    rGroup.add(chest);

    // Cute cotton-puff tail
    const tail = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      bellyMat,
    );
    tail.position.set(0, 0.14, 0.44);
    rGroup.add(tail);

    // Red harness collar + golden jingle bell
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.048, 8, 16),
      collarMat,
    );
    collar.rotation.x = Math.PI * 0.42;
    collar.position.set(0, 0.14, -0.26);
    rGroup.add(collar);

    const collarBell = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 10, 8),
      goldMat,
    );
    collarBell.position.set(0, 0.04, -0.42);
    rGroup.add(collarBell);

    // Neck + Expressive Head Group
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, 0.34, 10),
      furMat,
    );
    neck.position.set(0, 0.24, -0.32);
    neck.rotation.x = 0.28;
    rGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.44, -0.44);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 14, 12),
      furMat,
    );
    head.scale.set(0.95, 0.94, 1.24);
    head.castShadow = castShadow;
    addCartoonOutline(head, outlineMat, 1.08);
    headGroup.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bellyMat);
    snout.scale.set(0.95, 0.8, 1.15);
    snout.position.set(0, -0.04, -0.22);
    headGroup.add(snout);

    let noseMat: THREE.MeshToonMaterial | null = null;
    if (isRudolph) {
      noseMat = new THREE.MeshToonMaterial({
        color: 0xff1e42,
        emissive: 0xff1e42,
        emissiveIntensity: 1.65,
        gradientMap: toonGrad,
      });
    }
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(isRudolph ? 0.088 : 0.065, 12, 10),
      noseMat ?? hoofMat,
    );
    nose.position.set(0, -0.01, -0.36);
    headGroup.add(nose);

    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeDarkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const ex of [-0.11, 0.11]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeWhiteMat);
      ew.position.set(ex, 0.06, -0.18);
      headGroup.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeDarkMat);
      ep.position.set(ex * 1.04, 0.06, -0.22);
      headGroup.add(ep);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.19, 8), furMat);
      ear.position.set(ex * 1.75, 0.15, 0.02);
      ear.rotation.z = ex > 0 ? -0.85 : 0.85;
      headGroup.add(ear);

      const antlerMain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.032, 0.34, 6),
        antlerMat,
      );
      antlerMain.position.set(ex * 1.15, 0.31, 0.0);
      antlerMain.rotation.z = ex > 0 ? -0.35 : 0.35;
      antlerMain.rotation.x = -0.18;
      headGroup.add(antlerMain);

      const antlerFork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.022, 0.18, 6),
        antlerMat,
      );
      antlerFork.position.set(ex * 1.55, 0.37, -0.06);
      antlerFork.rotation.z = ex > 0 ? -0.9 : 0.9;
      antlerFork.rotation.x = -0.35;
      headGroup.add(antlerFork);
    }

    rGroup.add(headGroup);

    // 4 Articulated Galloping Legs
    const makeLeg = (lx: number, lz: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, -0.16, lz);
      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.046, 0.36, 8),
        furMat,
      );
      upper.position.y = -0.16;
      const hoof = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.06, 0.09, 8),
        hoofMat,
      );
      hoof.position.y = -0.35;
      pivot.add(upper, hoof);
      rGroup.add(pivot);
      return pivot;
    };

    const frontLeftLeg = makeLeg(-0.15, -0.26);
    const frontRightLeg = makeLeg(0.15, -0.26);
    const backLeftLeg = makeLeg(-0.15, 0.26);
    const backRightLeg = makeLeg(0.15, 0.26);

    rGroup.position.set(sideX, 0.28, -2.95);
    group.add(rGroup);

    // Curved Golden Reins connecting sleigh front to reindeer collar
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX * 0.82, 0.56, -1.16),
      new THREE.Vector3(sideX * 0.94, 0.34, -2.02),
      new THREE.Vector3(sideX, 0.42, -2.92),
    ]);
    const reinMesh = new THREE.Mesh(
      new THREE.TubeGeometry(reinCurve, 14, 0.026, 6, false),
      goldMat,
    );
    group.add(reinMesh);

    return {
      group: rGroup,
      frontLeftLeg,
      frontRightLeg,
      backLeftLeg,
      backRightLeg,
      headGroup,
      noseMat,
      baseX: sideX,
      phase,
    };
  };

  const reindeer: CartoonReindeerRig[] = [
    buildCartoonReindeer(-0.62, true, 0),
    buildCartoonReindeer(0.62, false, Math.PI * 0.72),
  ];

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

  return { group, rotors, thrusters, scarfTail, hatPom, reindeer, applySkin };
}

// ============================================================================
// DISNEY / PIXAR STORYBOOK SMOOTH PROCEDURAL GEOMETRY BUILDERS
// Zero sharp low-poly facets — soft curved silhouettes & pillowy snow forms
// ============================================================================

function createDisneyPineTierGeometry(
  bottomRadius: number,
  topRadius: number,
  height: number,
  radialSegments = 28,
): THREE.LatheGeometry {
  // Sweeping bell-skirted evergreen bough with plump rounded bottom lip and soft tip
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(bottomRadius * 0.72, 0.02 * height),
    new THREE.Vector2(bottomRadius * 0.96, 0.09 * height),
    new THREE.Vector2(bottomRadius * 1.02, 0.19 * height),
    new THREE.Vector2(bottomRadius * 0.92, 0.34 * height),
    new THREE.Vector2(bottomRadius * 0.76, 0.52 * height),
    new THREE.Vector2(bottomRadius * 0.56, 0.72 * height),
    new THREE.Vector2(Math.max(topRadius * 1.15, bottomRadius * 0.32), 0.88 * height),
    new THREE.Vector2(Math.max(topRadius, 0.06), 0.97 * height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(profile, radialSegments);
  // Subtle organic bough fullness wave (soft scalloped pine skirt, smooth normals)
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const t = y / height;
      const angle = Math.atan2(z, x);
      const skirtWave = (1 - t) * Math.sin(angle * 7) * 0.075 * bottomRadius;
      const scale = (r + skirtWave) / r;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
      // Soft pillowy drape downward on outer lobes
      pos.setY(i, y - (1 - t) * Math.max(0, Math.sin(angle * 7)) * 0.06 * height);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createDisneySnowCollarGeometry(
  outerRadius: number,
  height: number,
  radialSegments = 28,
): THREE.LatheGeometry {
  // Creamy marshmallow snow frosting draped smoothly over the top of a pine bough tier
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(outerRadius * 0.62, 0.0),
    new THREE.Vector2(outerRadius * 0.98, 0.08 * height),
    new THREE.Vector2(outerRadius * 1.03, 0.24 * height),
    new THREE.Vector2(outerRadius * 0.86, 0.52 * height),
    new THREE.Vector2(outerRadius * 0.58, 0.8 * height),
    new THREE.Vector2(outerRadius * 0.24, 0.96 * height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(profile, radialSegments);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const t = y / height;
      const angle = Math.atan2(z, x);
      const scallop = (1 - t) * Math.sin(angle * 7) * 0.08 * outerRadius;
      const scale = (r + scallop) / r;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
      pos.setY(i, y - (1 - t) * Math.sin(angle * 7 + 0.4) * 0.055 * height);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createDisneyTrunkGeometry(): THREE.LatheGeometry {
  // Gently root-flared curved storybook tree trunk
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.36, 0.04),
    new THREE.Vector2(0.3, 0.28),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.2, 1.25),
    new THREE.Vector2(0.16, 1.55),
    new THREE.Vector2(0.001, 1.6),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createDisneyMountainGeometry(
  radius: number,
  height: number,
  seed: number,
  isSnowCap = false,
): THREE.LatheGeometry {
  // Smooth swooping Frozen/Disney alpine peak with rounded fairy-tale summit (zero sharp pyramids!)
  const profile: THREE.Vector2[] = isSnowCap
    ? [
        new THREE.Vector2(radius * 0.96, 0),
        new THREE.Vector2(radius * 1.0, 0.08 * height),
        new THREE.Vector2(radius * 0.84, 0.34 * height),
        new THREE.Vector2(radius * 0.56, 0.64 * height),
        new THREE.Vector2(radius * 0.26, 0.88 * height),
        new THREE.Vector2(radius * 0.09, 0.97 * height),
        new THREE.Vector2(0.001, height),
      ]
    : [
        new THREE.Vector2(radius * 1.05, 0),
        new THREE.Vector2(radius * 0.92, 0.16 * height),
        new THREE.Vector2(radius * 0.72, 0.38 * height),
        new THREE.Vector2(radius * 0.5, 0.62 * height),
        new THREE.Vector2(radius * 0.28, 0.82 * height),
        new THREE.Vector2(radius * 0.11, 0.95 * height),
        new THREE.Vector2(0.001, height),
      ];
  const geo = new THREE.LatheGeometry(profile, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const t = Math.max(0, Math.min(1, y / height));
    if (r > 0.08) {
      const a = Math.atan2(z, x);
      const ridge =
        (Math.sin(a * 3 + seed) * 0.11 + Math.cos(a * 5 - seed * 1.3) * 0.055) *
        (1 - t * 0.72);
      const scale = 1 + ridge;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
      if (isSnowCap) {
        // Soft creamy undulating snow line along the mountain shoulder
        pos.setY(i, y + (1 - t) * Math.sin(a * 4 + seed) * 0.12 * height);
      }
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createCottagePoolItem(
  castShadow: boolean,
  cabinWallTex: THREE.CanvasTexture,
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
  variantIdx: number,
): PooledCottage {
  const group = new THREE.Group();

  // Warm Disney gingerbread storybook cottages with soft velvety shading
  const wallTints = [0xffe4c4, 0xffedd5, 0xfef3c7, 0xfce7f3];
  const wallMat = new THREE.MeshStandardMaterial({
    map: cabinWallTex,
    color: wallTints[variantIdx % wallTints.length],
    roughness: 0.78,
    metalness: 0.02,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xf8fcff,
    roughness: 0.82,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.72,
    metalness: 0.04,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });
  const chimneyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.72,
    metalness: 0.04,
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

  // Warm Storybook Cabin Walls + softly rounded timber corner logs
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.7, 2.48), wallMat);
  cabin.position.y = 0.86;
  cabin.castShadow = castShadow;
  cabin.receiveShadow = true;
  group.add(cabin);

  const cornerLogGeo = new THREE.CylinderGeometry(0.13, 0.14, 1.72, 12);
  for (const [cx, cz] of [
    [-1.34, -1.24],
    [1.34, -1.24],
    [-1.34, 1.24],
    [1.34, 1.24],
  ]) {
    const cornerLog = new THREE.Mesh(cornerLogGeo, trimMat);
    cornerLog.position.set(cx, 0.86, cz);
    group.add(cornerLog);
  }

  // Cozy arched doorway + evergreen holiday wreath
  const door = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.3, 0.48, 8, 12),
    trimMat,
  );
  door.scale.set(1, 1, 0.24);
  door.position.set(0, 0.56, 1.25);
  group.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.06, 10, 18),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.65,
    }),
  );
  wreath.position.set(0, 0.82, 1.34);
  group.add(wreath);

  // Warm glowing golden storybook windows on sides & front
  const winGeo = new THREE.BoxGeometry(0.54, 0.54, 0.09);
  for (const sx of [-0.8, 0.8]) {
    const winFront = new THREE.Mesh(winGeo, windowMat);
    winFront.position.set(sx, 1.02, 1.26);
    group.add(winFront);
  }
  const sideWinGeo = new THREE.BoxGeometry(0.09, 0.54, 0.68);
  for (const sx of [-1.36, 1.36]) {
    const winSide = new THREE.Mesh(sideWinGeo, windowMat);
    winSide.position.set(sx, 0.98, 0);
    group.add(winSide);
  }

  // Soft snow-banked porch base
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.22, 2.76), trimMat);
  porch.position.y = 0.11;
  group.add(porch);

  // Plush rounded marshmallow snow bolsters hugging the roof eaves (zero sharp box edges!)
  const eaveSnowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fcff,
    roughness: 0.84,
    metalness: 0.01,
  });
  const eaveFrontGeo = new THREE.CapsuleGeometry(0.22, 2.72, 10, 14);
  for (const ez of [-1.38, 1.38]) {
    const bolster = new THREE.Mesh(eaveFrontGeo, eaveSnowMat);
    bolster.rotation.z = Math.PI / 2;
    bolster.position.set(0, 1.72, ez);
    group.add(bolster);
  }
  const eaveSideGeo = new THREE.CapsuleGeometry(0.22, 2.52, 10, 14);
  for (const ex of [-1.48, 1.48]) {
    const bolster = new THREE.Mesh(eaveSideGeo, eaveSnowMat);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(ex, 1.72, 0);
    group.add(bolster);
  }

  // Smooth curved Disney storybook snow-dome gable roof (zero pointy pyramid!)
  const roofProfile: THREE.Vector2[] = [
    new THREE.Vector2(2.12, 0),
    new THREE.Vector2(1.98, 0.18),
    new THREE.Vector2(1.52, 0.66),
    new THREE.Vector2(0.92, 1.08),
    new THREE.Vector2(0.36, 1.34),
    new THREE.Vector2(0.001, 1.42),
  ];
  const roofGeo = new THREE.LatheGeometry(roofProfile, 24);
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.scale.set(1.04, 1.0, 0.96);
  roof.position.y = 1.66;
  roof.castShadow = castShadow;
  group.add(roof);

  // Chunky rounded storybook chimney + snow rim + puffy animated smoke balls
  const chimney = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.3, 0.96, 14),
    chimneyMat,
  );
  chimney.position.set(0.74, 2.48, -0.35);
  group.add(chimney);

  const chimneySnowRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.085, 10, 18),
    eaveSnowMat,
  );
  chimneySnowRim.rotation.x = Math.PI / 2;
  chimneySnowRim.position.set(0.74, 2.94, -0.35);
  group.add(chimneySnowRim);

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
    baseX: 0,
    y: 0,
    z: 0,
    rotSpeed: 1.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
  };
}

function createPowerUpPoolItem(
  kind: PowerUpKind,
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
  } else if (kind === "shield") {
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
  } else if (kind === "time") {
    // Golden Disney Pocket Hourglass (+5s Time Bonus)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.5,
      metalness: 0.78,
      roughness: 0.22,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.15,
      roughness: 0.12,
      transparent: true,
      opacity: 0.92,
    });
    const capGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.16, 18);
    const topCap = new THREE.Mesh(capGeo, goldMat);
    topCap.position.y = 0.68;
    const botCap = new THREE.Mesh(capGeo, goldMat);
    botCap.position.y = -0.68;
    const topBulb = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.68, 16), glassMat);
    topBulb.rotation.x = Math.PI;
    topBulb.position.y = 0.34;
    const botBulb = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.68, 16), glassMat);
    botBulb.position.y = -0.34;
    group.add(topCap, botCap, topBulb, botBulb);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.14, 0.065, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.9,
      }),
    );
    halo.rotation.x = Math.PI * 0.22;
    group.add(halo);
  } else if (kind === "candyRain") {
    // Sparkling Rainbow Candy Star (6s Candy Rain)
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.66, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xdb2777,
        emissiveIntensity: 0.95,
        roughness: 0.18,
      }),
    );
    addCartoonOutline(core, outlineMat, 1.07);
    group.add(core);

    const orbColors = [0xfef08a, 0x38bdf8, 0x34d399, 0xfb7185];
    const orbGeo = new THREE.SphereGeometry(0.22, 12, 10);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(
        orbGeo,
        new THREE.MeshStandardMaterial({
          color: orbColors[i],
          emissive: orbColors[i],
          emissiveIntensity: 0.75,
          roughness: 0.2,
        }),
      );
      orb.position.set(Math.cos(a) * 0.96, Math.sin(a * 2) * 0.22, Math.sin(a) * 0.96);
      group.add(orb);
    }

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.065, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.88,
      }),
    );
    halo.rotation.x = Math.PI * 0.35;
    group.add(halo);
  } else {
    // Sirli Yangi Yil Sandiği (Golden-Violet Mystery Chest)
    const chestMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.25,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.6,
      metalness: 0.82,
      roughness: 0.18,
    });
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.68, 0.82), chestMat);
    baseBox.position.y = -0.14;
    addCartoonOutline(baseBox, outlineMat, 1.06);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 1.08, 16, 1, false, 0, Math.PI),
      chestMat,
    );
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.2;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.86, 0.88), trimMat);
    strap.position.y = 0.04;
    const lockGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.5,
        roughness: 0.1,
      }),
    );
    lockGem.position.set(0, 0.06, 0.48);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.065, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.9,
      }),
    );
    halo.rotation.x = Math.PI * 0.2;
    group.add(baseBox, lid, strap, lockGem, halo);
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

function createFrostDragonBossGroup(
  outlineMat: THREE.MeshBasicMaterial,
): FrostDragonBossRig {
  const group = new THREE.Group();

  // Smooth Disney/Pixar Frost Dragon ("Muz Ajdahosi")
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.48,
    roughness: 0.34,
    metalness: 0.18,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.62,
    roughness: 0.22,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.32,
    roughness: 0.2,
    metalness: 0.55,
  });
  const spineCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.15,
    roughness: 0.14,
  });

  // Sculpted plump Disney dragon torso & frosted chest
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.65, 24, 18), bodyMat);
  torso.scale.set(1.06, 0.96, 1.32);
  addCartoonOutline(torso, outlineMat, 1.05);
  group.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 16), bellyMat);
  belly.scale.set(0.95, 0.85, 0.72);
  belly.position.set(0, -0.32, 1.02);
  group.add(belly);

  // Spine crystal crests along the back
  const crestGeo = new THREE.ConeGeometry(0.28, 0.95, 10);
  for (let i = 0; i < 4; i++) {
    const crest = new THREE.Mesh(crestGeo, spineCrystalMat);
    crest.position.set(0, 1.48 - i * 0.18, 0.55 - i * 0.78);
    crest.rotation.x = -0.35 - i * 0.08;
    group.add(crest);
  }

  // Expressive Disney Dragon Head + Glowing Frost Breath Mouth + Horns + Royal Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 1.65);

  const headSkull = new THREE.Mesh(new THREE.SphereGeometry(1.02, 22, 18), bodyMat);
  headSkull.scale.set(1.02, 0.92, 1.12);
  addCartoonOutline(headSkull, outlineMat, 1.05);
  headGroup.add(headSkull);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 14), bodyMat);
  snout.scale.set(0.95, 0.72, 1.24);
  snout.position.set(0, -0.14, 0.92);
  addCartoonOutline(snout, outlineMat, 1.06);
  headGroup.add(snout);

  const mouthGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.1,
  });
  const mouthCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), mouthGlowMat);
  mouthCore.scale.set(1.1, 0.55, 0.85);
  mouthCore.position.set(0, -0.42, 1.12);
  headGroup.add(mouthCore);

  // Expressive glowing eyes & dramatic brow ridges
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), eyeMat);
    eye.position.set(side * 0.52, 0.24, 0.86);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), pupilMat);
    pupil.position.set(side * 0.52, 0.23, 1.08);
    headGroup.add(pupil);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.28, 12), hornMat);
    horn.position.set(side * 0.66, 0.98, -0.18);
    horn.rotation.set(-0.55, 0, side * -0.44);
    addCartoonOutline(horn, outlineMat, 1.06);
    headGroup.add(horn);
  }

  // Floating Royal Frost Crown above the Dragon's head
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 1.38, 0.05);
  const crownGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.48,
    metalness: 0.85,
    roughness: 0.18,
  });
  const crownBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.6, 0.36, 16),
    crownGoldMat,
  );
  crownGroup.add(crownBand);
  const spikeGeo = new THREE.ConeGeometry(0.18, 0.54, 10);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(spikeGeo, crownGoldMat);
    spike.position.set(Math.sin(a) * 0.56, 0.38, Math.cos(a) * 0.56);
    crownGroup.add(spike);
  }
  headGroup.add(crownGroup);
  group.add(headGroup);

  // Articulated Left & Right Majestic Dragon Wings
  const buildDragonWing = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.45, 0.52, -0.1);

    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.14, 3.1, 12),
      bodyMat,
    );
    arm.rotation.z = side * -Math.PI * 0.44;
    arm.position.set(side * 1.45, 0.35, 0);
    pivot.add(arm);

    const membraneShape = new THREE.Shape();
    membraneShape.moveTo(0, 0.25);
    membraneShape.quadraticCurveTo(side * 1.6, 0.95, side * 3.3, 0.45);
    membraneShape.quadraticCurveTo(side * 2.5, -0.55, side * 2.0, -1.25);
    membraneShape.quadraticCurveTo(side * 1.15, -0.82, 0, -1.05);
    membraneShape.closePath();

    const membrane = new THREE.Mesh(new THREE.ShapeGeometry(membraneShape, 12), wingMat);
    membrane.position.set(0, 0.1, -0.08);
    pivot.add(membrane);

    const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.58, 10), hornMat);
    tipClaw.position.set(side * 3.05, 0.56, 0.02);
    tipClaw.rotation.z = side * -1.15;
    pivot.add(tipClaw);

    return pivot;
  };

  const leftWingPivot = buildDragonWing(-1);
  const rightWingPivot = buildDragonWing(1);
  group.add(leftWingPivot, rightWingPivot);

  // Articulated Curved Dragon Tail with Frost Crystal Fin
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, -0.35, -1.75);
  for (let t = 0; t < 4; t++) {
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(0.76 - t * 0.14, 14, 12),
      bodyMat,
    );
    seg.position.set(0, -t * 0.14, -t * 0.72);
    tailGroup.add(seg);
  }
  const tailFin = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), spineCrystalMat);
  tailFin.scale.set(1.25, 0.35, 1.45);
  tailFin.position.set(0, -0.55, -2.85);
  tailGroup.add(tailFin);
  group.add(tailGroup);

  // Orbiting 6-Shard Crystal Shield Ring
  const orbitGroup = new THREE.Group();
  const shardGeo = new THREE.OctahedronGeometry(0.34, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(shardGeo, spineCrystalMat);
    shard.position.set(Math.cos(a) * 3.25, Math.sin(a * 2) * 0.42, Math.sin(a) * 3.25);
    orbitGroup.add(shard);
  }
  group.add(orbitGroup);

  group.visible = false;
  return {
    group,
    bodyMat,
    wingMat,
    leftWingPivot,
    rightWingPivot,
    headGroup,
    tailGroup,
    crownGroup,
    orbitGroup,
    eyeMat,
    mouthGlowMat,
  };
}

function createBossIceOrbItem(outlineMat: THREE.MeshBasicMaterial): BossIceOrb {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.5,
    roughness: 0.14,
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), coreMat);
  addCartoonOutline(core, outlineMat, 1.1);
  group.add(core);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const warningRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.085, 8, 28), ringMat);
  group.add(warningRing);

  group.visible = false;
  return {
    group,
    coreMat,
    ringMat,
    active: false,
    reflected: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
  };
}

function createWinterBirdPoolItem(
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
): PooledWinterBird {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.25,
    roughness: 0.65,
  });
  const wingTipMat = new THREE.MeshToonMaterial({
    color: 0x94a3b8,
    gradientMap: toonGrad,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), bodyMat);
  body.scale.set(0.95, 0.82, 1.24);
  addCartoonOutline(body, outlineMat, 1.07);
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 14), bodyMat);
  head.position.set(0, 0.24, 0.45);
  addCartoonOutline(head, outlineMat, 1.07);
  group.add(head);

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }),
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.2, 0.86);
  group.add(beak);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), eyeMat);
    eye.position.set(s * 0.16, 0.3, 0.76);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), pupilMat);
    pupil.position.set(s * 0.16, 0.3, 0.85);
    group.add(eye, pupil);
  }

  const makeWing = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.45, 0.14, 0.02);
    const feather = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 10), bodyMat);
    feather.scale.set(1.75, 0.22, 0.72);
    feather.position.set(side * 0.65, 0, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), wingTipMat);
    tip.scale.set(1.4, 0.2, 0.6);
    tip.position.set(side * 1.32, 0, -0.04);
    pivot.add(feather, tip);
    return pivot;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  group.add(leftWing, rightWing);

  group.visible = false;
  return {
    group,
    leftWing,
    rightWing,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    phase: Math.random() * Math.PI * 2,
  };
}

function createHolidayTrainGroup(
  giftTextures: THREE.CanvasTexture[],
  toonGrad: THREE.DataTexture,
  outlineMat: THREE.MeshBasicMaterial,
): HolidayTrainRig {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.5,
    metalness: 0.82,
    roughness: 0.2,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.45,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.65,
    roughness: 0.15,
  });

  // Locomotive (leading at local z = +1.8, facing +Z toward sleigh!)
  const loco = new THREE.Group();
  loco.position.set(0, 0, 1.4);

  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 3.2, 20), redMat);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 1.48, 0.45);
  addCartoonOutline(boiler, outlineMat, 1.04);
  loco.add(boiler);

  const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.1, 10, 24), goldMat);
  goldBand.position.set(0, 1.48, 1.4);
  loco.add(goldBand);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.25, 1.85), redMat);
  cab.position.set(0, 1.85, -1.65);
  addCartoonOutline(cab, outlineMat, 1.04);
  loco.add(cab);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.26, 2.15), goldMat);
  cabRoof.position.set(0, 3.06, -1.65);
  loco.add(cabRoof);

  const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.82, 1.05), windowMat);
  cabWin.position.set(0, 2.22, -1.65);
  loco.add(cabWin);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 1.18, 14), darkMat);
  chimney.position.set(0, 2.75, 1.25);
  loco.add(chimney);

  const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), windowMat);
  headlamp.position.set(0, 1.65, 2.08);
  loco.add(headlamp);

  const lightBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.75, 4.6, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  lightBeam.rotation.x = -Math.PI / 2;
  lightBeam.position.set(0, 1.65, 4.35);
  loco.add(lightBeam);

  const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.15, 4), goldMat);
  cowcatcher.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  cowcatcher.position.set(0, 0.65, 2.25);
  loco.add(cowcatcher);

  // Rising cartoon steam puffs above chimney
  const smokePuffs: THREE.Mesh[] = [];
  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.35,
    roughness: 0.9,
    transparent: true,
    opacity: 0.84,
  });
  const puffGeo = new THREE.SphereGeometry(0.46, 12, 10);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(puffGeo, puffMat);
    puff.position.set(0, 3.6 + i * 0.7, 2.65);
    group.add(puff);
    smokePuffs.push(puff);
  }
  group.add(loco);

  // 3 Gift-Target Express Wagons trailing behind the locomotive
  const wagons: HolidayTrainWagon[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 14);
  wheelGeo.rotateZ(Math.PI / 2);

  for (let w = 0; w < 3; w++) {
    const offsetZ = -3.6 - w * 4.9;
    const wagonGroup = new THREE.Group();
    wagonGroup.position.set(0, 0, offsetZ);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 4.15), redMat);
    chassis.position.set(0, 1.18, 0);
    addCartoonOutline(chassis, outlineMat, 1.04);
    wagonGroup.add(chassis);

    const sideGold = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.22, 4.22), goldMat);
    sideGold.position.set(0, 1.78, 0);
    wagonGroup.add(sideGold);

    const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.56, 2.9), windowMat);
    sideWindows.position.set(0, 1.24, 0);
    wagonGroup.add(sideWindows);

    for (const wx of [-1.1, 1.1]) {
      for (const wz of [-1.25, 1.25]) {
        const wheel = new THREE.Mesh(wheelGeo, darkMat);
        wheel.position.set(wx, 0.44, wz);
        wagonGroup.add(wheel);
      }
    }

    const padMat = new THREE.MeshToonMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      gradientMap: toonGrad,
    });
    const landingPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.22, 0.16, 22),
      padMat,
    );
    landingPad.position.set(0, 1.96, 0);
    wagonGroup.add(landingPad);

    // Celebratory giant delivered gift that pops onto the wagon when hit!
    const giftMesh = new THREE.Group();
    const gBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 1.1, 1.24),
      new THREE.MeshToonMaterial({
        map: giftTextures[w % giftTextures.length],
        gradientMap: toonGrad,
      }),
    );
    addCartoonOutline(gBox, outlineMat, 1.06);
    const gBow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.08, 22, 6), goldMat);
    gBow.position.y = 0.68;
    giftMesh.add(gBox, gBow);
    giftMesh.position.set(0, 2.55, 0);
    giftMesh.visible = false;
    wagonGroup.add(giftMesh);

    group.add(wagonGroup);
    wagons.push({
      offsetZ,
      delivered: false,
      padMat,
      giftMesh,
      bounceTimer: 0,
    });
  }

  group.visible = false;
  return {
    group,
    smokePuffs,
    wagons,
    active: false,
    spawned: false,
    x: 0,
    z: -125,
    baseX: 0,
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
    bossHit: createComicPopupTexture("ZARB! +35", "#fef08a", "#f97316", "#7c2d12"),
    jackpot: createComicPopupTexture("JACKPOT +300!", "#fef9c3", "#facc15", "#be123c"),
    duelWin: createComicPopupTexture("ĞALABA! +150", "#86efac", "#10b981", "#064e3b"),
    perfect: createComicPopupTexture("PERFECT 3×!", "#fef9c3", "#facc15", "#9a3412"),
    parry: createComicPopupTexture("QAYTARILDI! 2×", "#e0f2fe", "#06b6d4", "#1e3a8a"),
    timeBonus: createComicPopupTexture("+5 SONIYA!", "#fef08a", "#eab308", "#713f12"),
    candyRain: createComicPopupTexture("ŞIRINLIK YOMĞIRI!", "#fbcfe8", "#ec4899", "#831843"),
    giant: createComicPopupTexture("GIGANT ÇANA!", "#fde68a", "#f97316", "#7c2d12"),
    slowMo: createComicPopupTexture("SEKIN VAQT!", "#ddd6fe", "#8b5cf6", "#3b0764"),
    jackpot100: createComicPopupTexture("SANDIQ +100!", "#fef9c3", "#f59e0b", "#78350f"),
    trainHit: createComicPopupTexture("POYEZD +120!", "#fef08a", "#dc2626", "#7f1d1d"),
    trainMega: createComicPopupTexture("EKSPRESS +250!", "#fef9c3", "#facc15", "#991b1b"),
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

  // Silky-Smooth Rolling Disney Storybook Snow Valley Terrain (high-subdivision velvety snow!)
  const groundHeightAt = (worldX: number, worldZ: number): number => {
    const edgeFactor = Math.max(0, Math.abs(worldX) - 10.6);
    if (edgeFactor <= 0) {
      return Math.sin(worldX * 0.22 + (worldZ + 68) * 0.035) * 0.08;
    }
    return (
      Math.pow(edgeFactor, 1.12) * 0.21 +
      Math.sin(worldX * 0.22 + (worldZ + 68) * 0.035) * 0.35 +
      Math.cos(worldX * 0.14 - (worldZ + 68) * 0.05) * 0.2
    );
  };

  const groundGeo = new THREE.PlaneGeometry(78, 178, 56, 56);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(gx, gz - 68));
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    map: snowGroundTex,
    roughness: 0.86,
    metalness: 0.02,
    emissive: 0x3b6cb7,
    emissiveIntensity: 0.12,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(0, 0, -68);
  groundMesh.receiveShadow = !isSoftwareGl;
  scene.add(groundMesh);

  // Smooth Sculpted Disney/Frozen Alpine Mountains along the horizon (zero sharp pyramids!)
  const mtnBaseMat = new THREE.MeshStandardMaterial({
    color: 0x4f6cb8,
    roughness: 0.88,
    metalness: 0.02,
    emissive: 0x2e4587,
    emissiveIntensity: 0.22,
  });
  const mtnCapMat = new THREE.MeshStandardMaterial({
    color: 0xf8fcff,
    roughness: 0.78,
    metalness: 0.02,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.18,
  });
  const mtnSpecs: Array<[number, number, number, number]> = [
    [-60, -134, 26, 35],
    [-34, -140, 30, 44],
    [-11, -145, 22, 30],
    [15, -144, 24, 33],
    [39, -138, 31, 46],
    [64, -132, 26, 36],
  ];
  mtnSpecs.forEach(([mx, mz, mr, mh], mIdx) => {
    const peakGeo = createDisneyMountainGeometry(mr, mh, mIdx * 1.7 + 0.4, false);
    const peak = new THREE.Mesh(peakGeo, mtnBaseMat);
    peak.position.set(mx, -0.8, mz);
    scene.add(peak);

    const snowCapGeo = createDisneyMountainGeometry(
      mr * 0.5,
      mh * 0.44,
      mIdx * 1.7 + 0.4,
      true,
    );
    const snowCap = new THREE.Mesh(snowCapGeo, mtnCapMat);
    snowCap.position.set(mx, mh * 0.56, mz);
    scene.add(snowCap);
  });

  // Night Sky Starfield + Glowing Moon with Soft Corona Halo + Silky Aurora Ribbons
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
    new THREE.SphereGeometry(4.4, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3, fog: false }),
  );
  moonMesh.position.set(-24, 30, -125);
  scene.add(moonMesh);

  const moonHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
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
    opacity: 0.19,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const auroraMat2 = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const auroraArc1 = new THREE.Mesh(
    new THREE.TorusGeometry(32, 2.0, 16, 64, Math.PI * 0.65),
    auroraMat1,
  );
  auroraArc1.position.set(4, 19, -110);
  auroraArc1.rotation.set(0.25, 0.2, 0.45);
  scene.add(auroraArc1);

  const auroraArc2 = new THREE.Mesh(
    new THREE.TorusGeometry(28, 1.6, 16, 64, Math.PI * 0.6),
    auroraMat2,
  );
  auroraArc2.position.set(-6, 23, -116);
  auroraArc2.rotation.set(0.18, -0.25, 0.65);
  scene.add(auroraArc2);

  // Fluffy Velvety Disney Twilight Sky Clouds drifting peacefully across the pastel sky
  const skyCloudGroup = new THREE.Group();
  const skyCloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff5fb,
    emissive: 0xd8b4fe,
    emissiveIntensity: 0.28,
    roughness: 0.92,
    metalness: 0.0,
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
  const cloudPuffGeo = new THREE.SphereGeometry(2.1, 24, 18);
  for (let i = 0; i < cloudSpecs.length; i++) {
    const [cx, cy, cz, sc] = cloudSpecs[i];
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    const p2 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p2.position.set(-1.95, -0.35, 0.12);
    p2.scale.setScalar(0.78);
    const p3 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p3.position.set(1.95, -0.3, 0.12);
    p3.scale.setScalar(0.8);
    const p4 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p4.position.set(0.32, 0.88, -0.08);
    p4.scale.setScalar(0.74);
    const p5 = new THREE.Mesh(cloudPuffGeo, skyCloudMat);
    p5.position.set(-0.95, 0.65, 0.15);
    p5.scale.setScalar(0.62);
    cg.add(p1, p2, p3, p4, p5);
    cg.position.set(cx, cy, cz);
    cg.scale.set(sc * 1.18, sc * 0.72, sc * 0.78);
    skyCloudGroup.add(cg);
    skyClouds.push({ mesh: cg, baseX: cx, speed: 0.38 + (i % 3) * 0.16, phase: i * 1.3 });
  }
  scene.add(skyCloudGroup);

  // Instanced Lush Disney/Pixar Curved Bell-Bough Pine Trees with Marshmallow Snow Collars & Fairy Baubles
  const treeCount = isSoftwareGl ? 38 : 68;
  const disneyTrunkGeo = createDisneyTrunkGeometry();
  const disneyPineBotGeo = createDisneyPineTierGeometry(1.62, 0.42, 2.25, 28);
  const disneyPineMidGeo = createDisneyPineTierGeometry(1.28, 0.34, 1.95, 28);
  const disneyPineTopGeo = createDisneyPineTierGeometry(0.92, 0.14, 1.55, 28);
  const disneySnowBotGeo = createDisneySnowCollarGeometry(1.52, 0.92, 28);
  const disneySnowMidGeo = createDisneySnowCollarGeometry(1.18, 0.82, 28);
  const disneySnowCapGeo = createDisneySnowCollarGeometry(0.84, 0.96, 28);

  const disneyTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x7c4324,
    roughness: 0.88,
    metalness: 0.02,
  });
  const disneyPineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, // Tinted per-instance across lush Disney evergreen hues via setColorAt!
    roughness: 0.74,
    metalness: 0.03,
    emissive: 0x0b3a2c,
    emissiveIntensity: 0.16,
  });
  const disneySnowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fcff,
    roughness: 0.78,
    metalness: 0.02,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.16,
  });
  const disneyBaubleMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.65,
  });

  const trunkInst = new THREE.InstancedMesh(disneyTrunkGeo, disneyTrunkMat, treeCount);
  const pineBotInst = new THREE.InstancedMesh(disneyPineBotGeo, disneyPineMat, treeCount);
  const pineMidInst = new THREE.InstancedMesh(disneyPineMidGeo, disneyPineMat, treeCount);
  const pineTopInst = new THREE.InstancedMesh(disneyPineTopGeo, disneyPineMat, treeCount);
  const pineSnowBotInst = new THREE.InstancedMesh(disneySnowBotGeo, disneySnowMat, treeCount);
  const pineSnowMidInst = new THREE.InstancedMesh(disneySnowMidGeo, disneySnowMat, treeCount);
  const pineSnowCapInst = new THREE.InstancedMesh(disneySnowCapGeo, disneySnowMat, treeCount);
  const pineBaubleInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    disneyBaubleMat,
    treeCount,
  );

  // Rich storybook Disney evergreen color variations (emerald, frosted spruce, mint-pine, deep fir)
  const pinePaletteBot = [0x15803d, 0x166534, 0x0f766e, 0x1b7a4a];
  const pinePaletteMid = [0x1ea355, 0x16a34a, 0x149178, 0x229954];
  const pinePaletteTop = [0x2bc46c, 0x22c55e, 0x20b28e, 0x34d399];
  const _pineTint = new THREE.Color();

  const treeCoords: Array<{ x: number; z: number; scale: number; lean: number }> = [];
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (12.4 + (i % 5) * 2.55 + Math.random() * 1.9);
    const z = -125 + (i / treeCount) * 140;
    const scale = 0.86 + (i % 4) * 0.22 + Math.random() * 0.1;
    const lean = ((i % 3) - 1) * 0.04;
    treeCoords.push({ x, z, scale, lean });

    _pineTint.setHex(pinePaletteBot[i % pinePaletteBot.length]);
    pineBotInst.setColorAt(i, _pineTint);
    _pineTint.setHex(pinePaletteMid[i % pinePaletteMid.length]);
    pineMidInst.setColorAt(i, _pineTint);
    _pineTint.setHex(pinePaletteTop[i % pinePaletteTop.length]);
    pineTopInst.setColorAt(i, _pineTint);
  }
  if (pineBotInst.instanceColor) pineBotInst.instanceColor.needsUpdate = true;
  if (pineMidInst.instanceColor) pineMidInst.instanceColor.needsUpdate = true;
  if (pineTopInst.instanceColor) pineTopInst.instanceColor.needsUpdate = true;

  for (const inst of [
    trunkInst,
    pineBotInst,
    pineMidInst,
    pineTopInst,
    pineSnowBotInst,
    pineSnowMidInst,
    pineSnowCapInst,
    pineBaubleInst,
  ]) {
    inst.frustumCulled = false;
  }
  scene.add(
    trunkInst,
    pineBotInst,
    pineMidInst,
    pineTopInst,
    pineSnowBotInst,
    pineSnowMidInst,
    pineSnowCapInst,
    pineBaubleInst,
  );

  // Instanced Soft Marshmallow Snowbank Mounds hugging the forest edges (smooth storybook grounding!)
  const moundCount = isSoftwareGl ? 24 : 40;
  const snowMoundGeo = new THREE.SphereGeometry(1.85, 22, 16);
  const snowMoundInst = new THREE.InstancedMesh(snowMoundGeo, disneySnowMat, moundCount);
  snowMoundInst.frustumCulled = false;
  const moundCoords: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
  for (let i = 0; i < moundCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    moundCoords.push({
      x: side * (11.8 + (i % 4) * 2.4 + Math.random() * 1.4),
      z: -124 + (i / moundCount) * 140,
      sx: 1.0 + (i % 3) * 0.35,
      sy: 0.34 + (i % 4) * 0.08,
      sz: 1.15 + (i % 3) * 0.4,
    });
  }
  scene.add(snowMoundInst);

  // Instanced Striped Candy-Cane Holiday Streetlights framing the flight valley
  const lanternCount = 14;
  const lanternPostInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.13, 2.8, 16),
    new THREE.MeshStandardMaterial({
      map: candyStripeTex,
      roughness: 0.35,
      metalness: 0.05,
    }),
    lanternCount,
  );
  const lanternBulbInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.34, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    lanternCount,
  );
  lanternPostInst.frustumCulled = false;
  lanternBulbInst.frustumCulled = false;
  const lanternCoords: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < lanternCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    lanternCoords.push({
      x: side * 10.9,
      z: -120 + (i / lanternCount) * 136,
    });
  }
  scene.add(lanternPostInst, lanternBulbInst);

  // Instanced Cheerful Bouncing Smooth Disney 3D Snowmen cheering along the snowy banks!
  const snowmanCount = 10;
  const snowmanWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
    emissive: 0xbfdbfe,
    emissiveIntensity: 0.14,
  });
  const snowmanBodyInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.62, 22, 18),
    snowmanWhiteMat,
    snowmanCount,
  );
  const snowmanHeadInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.42, 22, 18),
    snowmanWhiteMat,
    snowmanCount,
  );
  const snowmanScarfInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.36, 0.1, 12, 22),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.62 }),
    snowmanCount,
  );
  const snowmanNoseInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.085, 0.36, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 }),
    snowmanCount,
  );
  const snowmanHatInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.42, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }),
    snowmanCount,
  );
  for (const inst of [
    snowmanBodyInst,
    snowmanHeadInst,
    snowmanScarfInst,
    snowmanNoseInst,
    snowmanHatInst,
  ]) {
    inst.frustumCulled = false;
  }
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
    createPowerUpPoolItem("time", toonGrad, outlineMat),
    createPowerUpPoolItem("candyRain", toonGrad, outlineMat),
    createPowerUpPoolItem("mystery", toonGrad, outlineMat),
    createPowerUpPoolItem("magnet", toonGrad, outlineMat),
    createPowerUpPoolItem("shield", toonGrad, outlineMat),
    createPowerUpPoolItem("time", toonGrad, outlineMat),
    createPowerUpPoolItem("candyRain", toonGrad, outlineMat),
    createPowerUpPoolItem("mystery", toonGrad, outlineMat),
  ];
  powerUpPool.forEach((p) => scene.add(p.group));

  const birdPool: PooledWinterBird[] = Array.from({ length: 3 }, () => {
    const item = createWinterBirdPoolItem(toonGrad, outlineMat);
    scene.add(item.group);
    return item;
  });

  const holidayTrain = createHolidayTrainGroup(giftTextures, toonGrad, outlineMat);
  scene.add(holidayTrain.group);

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
      targetTrainWagonIdx: -1,
      wasBullseyeAim: false,
    };
  });

  // Pooled 3D Floating Comic Score Popups (zero per-frame allocations)
  const popupPool: FloatingPopup[] = Array.from({ length: 14 }, () => {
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

  // 3D Disney Frost Dragon Boss ("Muz Ajdahosi") + Homing Snowball Shots + Telegraphed Ice Orbs
  const BOSS_MAX_HP = 6;
  const BOSS_APPEAR_SEC = 17;
  const frostDragon = createFrostDragonBossGroup(outlineMat);
  scene.add(frostDragon.group);

  const bossIceOrbPool: BossIceOrb[] = Array.from({ length: 4 }, () => {
    const orb = createBossIceOrbItem(outlineMat);
    scene.add(orb.group);
    return orb;
  });

  const bossShotGeo = new THREE.SphereGeometry(0.46, 12, 10);
  const bossShotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.55,
    roughness: 0.14,
  });
  const bossShotPool: ActiveBossShot[] = Array.from({ length: 6 }, () => {
    const mesh = new THREE.Mesh(bossShotGeo, bossShotMat);
    addCartoonOutline(mesh, outlineMat, 1.12);
    mesh.visible = false;
    scene.add(mesh);
    return {
      mesh,
      active: false,
      x: 0,
      y: 0,
      z: 0,
      life: 0,
      targetOrbIdx: -1,
    };
  });

  // Pre-allocated scratch helpers (zero per-frame allocations)
  const _dummy = new THREE.Object3D();
  const _cGold = new THREE.Color(0xfacc15);
  const _cCyan = new THREE.Color(0x38bdf8);
  const _cEmerald = new THREE.Color(0x34d399);
  const _cRose = new THREE.Color(0xfb7185);
  const _cMagenta = new THREE.Color(0xf472b6);
  const _cViolet = new THREE.Color(0xa855f7);
  const _cWhite = new THREE.Color(0xfef9c3);
  const _cSkinTrail = new THREE.Color(0xfacc15);
  const _cFogStage1 = new THREE.Color(0x4c6cb8);
  const _cFogStage2 = new THREE.Color(0x5b4ea8);
  const _cFogStage3 = new THREE.Color(0x2b4c8c);
  const _cBgStage1 = new THREE.Color(0x28438f);
  const _cBgStage2 = new THREE.Color(0x342975);
  const _cBgStage3 = new THREE.Color(0x1b3366);
  let skinLightHex = 0xffdf9e;
  const _camTarget = new THREE.Vector3();
  const _camLook = new THREE.Vector3();
  const _camUp = new THREE.Vector3(0, 1, 0);

  // Simulation State
  let phase: CourierGamePhase = "ready";
  let timeLeft = RUN_DURATION_SEC;
  let runElapsed = 0;
  let stage: 1 | 2 | 3 = 1;
  let stageName = "1-bosqiç · Sokin Qiş";
  let stageMultiplier = 1;
  let score = 0;
  let coinsCollected = 0;
  let deliveries = 0;
  let vipDeliveries = 0;
  let perfectDeliveries = 0;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let shields = MAX_SHIELDS;
  let invulnTimer = 0;
  let boostTimer = 0;
  let magnetTimer = 0;
  let candyRainTimer = 0;
  let candyRainAccum = 0;
  let giantTimer = 0;
  let slowMoTimer = 0;
  let vacuumWaveTimer = 0;
  let hitStopTimer = 0;
  let windDir: -1 | 0 | 1 = 0;
  let windTimer = 0;
  let windCooldown = 13.5;
  let turboCharge = 0;
  let turboTimer = 0;
  let shakeTimer = 0;
  let dropCooldown = 0;
  let elapsedTime = 0;
  let lastEventLabel: string | null = null;
  let lastEventTimer = 0;
  let lastCountdownTick = 6;
  let bossActive = false;
  let bossSpawned = false;
  let bossDefeated = false;
  let bossPhase2 = false;
  let bossHp = BOSS_MAX_HP;
  let bossX = 0;
  let bossY = 7.4;
  let bossZ = -58;
  let bossHitFlash = 0;
  let bossBounce = 0;
  let bossAttackTimer = 2.6;
  let bossMouthFlash = 0;
  let trainDeliveredCount = 0;
  let jackpotFireworkTimer = 0;
  let jackpotFireworkAccum = 0;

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
  let currentGiantScale = 1;
  let targetPointerX: number | null = null;
  let targetPointerY: number | null = null;
  const keys = { left: false, right: false, up: false, down: false };

  let cottageSpawnTimer = 0.4;
  let coinWaveTimer = 0.3;
  let ringSpawnTimer = 4.2;
  let hazardSpawnTimer = 3.2;
  let birdSpawnTimer = 8.5;
  let powerUpSpawnTimer = 5.4;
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
    for (const b of birdPool) {
      b.active = false;
      b.group.visible = false;
    }
    holidayTrain.active = false;
    holidayTrain.spawned = false;
    holidayTrain.group.visible = false;
    for (const w of holidayTrain.wagons) {
      w.delivered = false;
      w.bounceTimer = 0;
      w.padMat.color.setHex(0xfacc15);
      w.padMat.emissive.setHex(0xf59e0b);
      w.giftMesh.visible = false;
      w.giftMesh.scale.setScalar(1);
    }
    for (const g of giftPool) {
      g.active = false;
      g.targetCottageIdx = -1;
      g.targetTrainWagonIdx = -1;
      g.wasBullseyeAim = false;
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
    for (const shot of bossShotPool) {
      shot.active = false;
      shot.targetOrbIdx = -1;
      shot.mesh.visible = false;
    }
    for (const orb of bossIceOrbPool) {
      orb.active = false;
      orb.reflected = false;
      orb.group.visible = false;
    }
    frostDragon.group.visible = false;
    frostDragon.group.scale.setScalar(1);
    frostDragon.bodyMat.color.setHex(0x0ea5e9);
    frostDragon.bodyMat.emissive.setHex(0x1e3a8a);
    frostDragon.wingMat.color.setHex(0x7dd3fc);
    frostDragon.wingMat.emissive.setHex(0x0284c7);
    frostDragon.eyeMat.color.setHex(0xfef08a);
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
    const stageBonus = stage === 3 ? 5.8 : stage === 2 ? 3.0 : 0;
    const base = BASE_FORWARD_SPEED + stageBonus;
    if (turboTimer > 0) return base + TURBO_EXTRA_SPEED;
    if (boostTimer > 0) return base + BOOST_EXTRA_SPEED;
    return base;
  }

  function hasIncomingBossOrb(): boolean {
    for (let i = 0; i < bossIceOrbPool.length; i++) {
      const orb = bossIceOrbPool[i];
      if (orb.active && !orb.reflected) return true;
    }
    return false;
  }

  function emitHud(force = false): void {
    if (!force && elapsedTime - lastHudEmit < 0.08) return;
    lastHudEmit = elapsedTime;
    const forwardSpeed = getForwardSpeed();

    // Determine reticle lock state against active undelivered cottages or Polar Express wagons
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
    if (!reticleLocked && holidayTrain.active) {
      for (let w = 0; w < holidayTrain.wagons.length; w++) {
        const wag = holidayTrain.wagons[w];
        if (wag.delivered) continue;
        const wz = holidayTrain.z + wag.offsetZ;
        if (Math.hypot(sleighX - holidayTrain.x, reticleZ - wz) <= 3.6) {
          reticleLocked = true;
          break;
        }
      }
    }

    callbacks.onHudUpdate({
      phase,
      timeLeft: Math.max(0, timeLeft),
      score: Math.round(score),
      coinsCollected,
      deliveries,
      vipDeliveries,
      perfectDeliveries,
      combo,
      maxCombo,
      comboTimer,
      comboMaxTimer: COMBO_MAX_DURATION,
      shields,
      maxShields: MAX_SHIELDS,
      boostTimer,
      magnetTimer,
      candyRainTimer,
      giantTimer,
      slowMoTimer,
      turboCharge: Math.round(turboCharge),
      turboTimer,
      speedKmh: Math.round(forwardSpeed * 3.8),
      dropCooldownRatio: Math.max(0, Math.min(1, dropCooldown / GIFT_DROP_COOLDOWN)),
      reticleLocked,
      isCountdownUrgent: phase === "playing" && timeLeft > 0 && timeLeft <= 5.5,
      lastEventLabel: lastEventTimer > 0 ? lastEventLabel : null,
      stage,
      stageName,
      stageMultiplier,
      windDir,
      trainActive: holidayTrain.active,
      trainDeliveredCount,
      bossActive,
      bossHp,
      bossMaxHp: BOSS_MAX_HP,
      bossDefeated,
      bossPhase2,
      bossIncomingAttack: hasIncomingBossOrb(),
    });
  }

  function startRun(): void {
    phase = "playing";
    timeLeft = RUN_DURATION_SEC;
    runElapsed = 0;
    stage = 1;
    stageName = "1-bosqiç · Sokin Qiş";
    stageMultiplier = 1;
    score = 0;
    coinsCollected = 0;
    deliveries = 0;
    vipDeliveries = 0;
    perfectDeliveries = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    shields = MAX_SHIELDS;
    invulnTimer = 0;
    boostTimer = 0;
    magnetTimer = 0;
    candyRainTimer = 0;
    candyRainAccum = 0;
    giantTimer = 0;
    slowMoTimer = 0;
    vacuumWaveTimer = 0;
    hitStopTimer = 0;
    windDir = 0;
    windTimer = 0;
    windCooldown = 13.5;
    turboCharge = 0;
    turboTimer = 0;
    shakeTimer = 0;
    dropCooldown = 0;
    lastEventLabel = null;
    lastEventTimer = 0;
    lastCountdownTick = 6;
    bossActive = false;
    bossSpawned = false;
    bossDefeated = false;
    bossPhase2 = false;
    bossHp = BOSS_MAX_HP;
    bossX = 0;
    bossY = 7.6;
    bossZ = -58;
    bossHitFlash = 0;
    bossBounce = 0;
    bossAttackTimer = 2.4;
    bossMouthFlash = 0;
    trainDeliveredCount = 0;
    jackpotFireworkTimer = 0;
    jackpotFireworkAccum = 0;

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
    currentGiantScale = 1;
    targetPointerX = null;
    targetPointerY = null;

    cottageSpawnTimer = 1.6;
    coinWaveTimer = 0.7;
    ringSpawnTimer = 3.5;
    hazardSpawnTimer = 2.6;
    birdSpawnTimer = 8.5;
    powerUpSpawnTimer = 5.2;

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_cFogStage1);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(_cBgStage1);
    }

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
    candyRainTimer = 0;
    giantTimer = 0;
    slowMoTimer = 0;
    windDir = 0;
    windTimer = 0;
    callbacks.onSoundEvent("finish");
    emitHud(true);
    callbacks.onRunEnded({
      score: Math.round(score),
      coinsCollected,
      deliveries,
      vipDeliveries,
      maxCombo,
      bossDefeated,
    });
  }

  function triggerChallengeWinBonus(): void {
    if (phase !== "playing") return;
    coinsCollected += 150;
    score += 500;
    jackpotFireworkTimer = Math.max(jackpotFireworkTimer, 1.8);
    triggerSleighBounce(1.3);
    spawnPopup("duelWin", sleighX, sleighY + 1.85, -1.6, 3.35);
    spawnVipFirework(sleighX, sleighY + 1.2, -5.5);
    setBannerEvent("ÇELLENJ YENGILDI! +150 şirinlik mukofoti!");
    callbacks.onSoundEvent("challengeWon");
    emitHud(true);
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

        // Smart cartoon rooftop homing: check Polar Express wagons & undelivered cottages
        let bestIdx = -1;
        let bestDist = 3.75;
        let bestTrainWagon = -1;
        let bestTrainDist = 3.85;

        if (holidayTrain.active) {
          for (let w = 0; w < holidayTrain.wagons.length; w++) {
            const wag = holidayTrain.wagons[w];
            if (wag.delivered) continue;
            const wz = holidayTrain.z + wag.offsetZ;
            const d = Math.hypot(sleighX - holidayTrain.x, reticleZ - wz);
            if (d < bestTrainDist) {
              bestTrainDist = d;
              bestTrainWagon = w;
            }
          }
        }

        if (bestTrainWagon === -1) {
          for (let cIdx = 0; cIdx < cottagePool.length; cIdx++) {
            const cot = cottagePool[cIdx];
            if (!cot.active || cot.delivered) continue;
            const d = Math.hypot(sleighX - cot.x, reticleZ - cot.z);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = cIdx;
            }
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
        g.targetTrainWagonIdx = bestTrainWagon;
        g.wasBullseyeAim = bestIdx >= 0 && bestDist <= 1.55;
        g.group.position.set(g.x, g.y, g.z);
        g.group.visible = true;
        dropCooldown = GIFT_DROP_COOLDOWN;
        triggerSleighBounce(0.65);

        // When the 3D Frost Dragon Boss is active, launch a homing holiday snowball (auto-targets incoming Ice Orbs for Parry!)
        if (bossActive && !bossDefeated) {
          let parryOrbIdx = -1;
          let nearestOrbZ = -18;
          for (let oIdx = 0; oIdx < bossIceOrbPool.length; oIdx++) {
            const orb = bossIceOrbPool[oIdx];
            if (!orb.active || orb.reflected) continue;
            if (orb.z > nearestOrbZ && orb.z < 1.2) {
              nearestOrbZ = orb.z;
              parryOrbIdx = oIdx;
            }
          }

          for (let sIdx = 0; sIdx < bossShotPool.length; sIdx++) {
            const shot = bossShotPool[sIdx];
            if (!shot.active) {
              shot.active = true;
              shot.x = sleighX;
              shot.y = sleighY + 0.55;
              shot.z = -1.8;
              shot.life = 0;
              shot.targetOrbIdx = parryOrbIdx;
              shot.mesh.position.set(shot.x, shot.y, shot.z);
              shot.mesh.visible = true;
              spawnBurst(shot.x, shot.y, shot.z, _cCyan, 7, 6);
              break;
            }
          }
        }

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

  function spawnRainCandy(): void {
    for (let i = 0; i < coinPool.length; i++) {
      const c = coinPool[i];
      if (!c.active) {
        c.active = true;
        c.x = Math.max(-8.4, Math.min(8.4, sleighX + (Math.random() - 0.5) * 5.6));
        c.y = Math.max(3.4, Math.min(7.4, sleighY + (Math.random() - 0.5) * 1.8));
        c.z = -46 - Math.random() * 14;
        c.value = 14;
        c.group.position.set(c.x, c.y, c.z);
        c.group.visible = true;
        return;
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
        h.baseX = (Math.random() - 0.5) * 14.2;
        h.x = h.baseX;
        h.y = 3.5 + Math.random() * 3.8;
        h.z = -118;
        h.group.position.set(h.x, h.y, h.z);
        h.group.visible = true;
        return;
      }
    }
  }

  function spawnWinterBird(): void {
    for (let i = 0; i < birdPool.length; i++) {
      const b = birdPool[i];
      if (!b.active) {
        const fromLeft = Math.random() < 0.5;
        b.active = true;
        b.x = fromLeft ? -11.5 : 11.5;
        b.y = 4.0 + Math.random() * 3.0;
        b.z = -92 - Math.random() * 16;
        b.vx = (fromLeft ? 1 : -1) * (4.6 + stage * 1.15);
        b.group.position.set(b.x, b.y, b.z);
        b.group.rotation.y = fromLeft ? Math.PI * 0.34 : -Math.PI * 0.34;
        b.group.visible = true;
        return;
      }
    }
  }

  function spawnHolidayTrain(): void {
    if (holidayTrain.spawned) return;
    holidayTrain.spawned = true;
    holidayTrain.active = true;
    holidayTrain.baseX = (Math.random() < 0.5 ? -1 : 1) * 2.6;
    holidayTrain.x = holidayTrain.baseX;
    holidayTrain.z = -118;
    trainDeliveredCount = 0;
    for (const w of holidayTrain.wagons) {
      w.delivered = false;
      w.bounceTimer = 0;
      w.padMat.color.setHex(0xfacc15);
      w.padMat.emissive.setHex(0xf59e0b);
      w.giftMesh.visible = false;
      w.giftMesh.scale.setScalar(1);
    }
    holidayTrain.group.position.set(holidayTrain.x, 0.15, holidayTrain.z);
    holidayTrain.group.visible = true;
    setBannerEvent("POLAR EXPRESS KELDI! Vagonlarga sovğa taşlang (+120 şirinlik)!");
    callbacks.onSoundEvent("trainWhistle");
    emitHud(true);
  }

  function spawnBossIceOrb(offsetX = 0): void {
    for (let i = 0; i < bossIceOrbPool.length; i++) {
      const orb = bossIceOrbPool[i];
      if (!orb.active) {
        orb.active = true;
        orb.reflected = false;
        orb.x = bossX + offsetX;
        orb.y = bossY + 0.4;
        orb.z = bossZ + 2.2;
        const targetX = Math.max(-8.2, Math.min(8.2, sleighX + offsetX * 1.15));
        const targetY = sleighY;
        const travelTime = Math.max(0.95, Math.abs(orb.z) / (bossPhase2 ? 22.5 : 19.0));
        orb.vx = (targetX - orb.x) / travelTime;
        orb.vy = (targetY - orb.y) / travelTime;
        orb.vz = Math.abs(orb.z) / travelTime;
        orb.life = 0;
        orb.coreMat.color.setHex(0x38bdf8);
        orb.coreMat.emissive.setHex(0x0284c7);
        orb.ringMat.color.setHex(0xf43f5e);
        orb.group.position.set(orb.x, orb.y, orb.z);
        orb.group.scale.setScalar(1);
        orb.group.visible = true;
        bossMouthFlash = 1.0;
        spawnBurst(orb.x, orb.y, orb.z, _cCyan, 10, 7);
        return;
      }
    }
  }

  function applyBossDamage(dmg: number, wasParry: boolean): void {
    if (!bossActive || bossDefeated) return;
    bossHp = Math.max(0, bossHp - dmg);
    bossHitFlash = 1.0;
    bossBounce = 1.0;
    shakeTimer = wasParry ? 0.28 : 0.2;
    const rewardCoins = wasParry ? 80 : 35;
    coinsCollected += rewardCoins;
    score += Math.round((wasParry ? 640 : 320) * stageMultiplier);
    spawnBurst(bossX, bossY, bossZ + 1.4, _cGold, wasParry ? 22 : 16, 14);
    spawnBurst(bossX, bossY, bossZ + 1.4, _cCyan, 14, 12);

    if (bossHp <= 0) {
      bossActive = false;
      bossDefeated = true;
      frostDragon.group.visible = false;
      for (const orb of bossIceOrbPool) {
        orb.active = false;
        orb.group.visible = false;
      }
      coinsCollected += 300;
      score += Math.round(1500 * stageMultiplier);
      shakeTimer = 0.42;
      jackpotFireworkTimer = 3.4;
      jackpotFireworkAccum = 0;
      triggerSleighBounce(1.45);
      spawnPopup("jackpot", bossX, bossY + 1.6, bossZ + 3, 4.1);
      spawnVipFirework(bossX, bossY, bossZ);
      spawnVipFirework(bossX - 4.5, bossY + 2.2, bossZ + 3);
      spawnVipFirework(bossX + 4.5, bossY + 2.2, bossZ + 3);
      setBannerEvent("JACKPOT! Muz Ajdahosi yengildi: +300 şirinlik va bayram salyuti!");
      callbacks.onSoundEvent("bossDefeat");
    } else {
      if (!bossPhase2 && bossHp <= Math.ceil(BOSS_MAX_HP / 2)) {
        bossPhase2 = true;
        frostDragon.eyeMat.color.setHex(0xf43f5e);
        frostDragon.wingMat.color.setHex(0xc084fc);
        frostDragon.wingMat.emissive.setHex(0x9333ea);
        shakeTimer = 0.3;
        setBannerEvent("MUZ AJDAHOSI ĞAZABLANDI! Endi qöş muz şari otadi!");
      } else if (!wasParry) {
        spawnPopup("bossHit", bossX, bossY + 1.8, bossZ + 2.2, 3.1);
        setBannerEvent(`MUZ AJDAHOSI! Qolgan jon: ${bossHp}/${BOSS_MAX_HP} (+35 şirinlik)`);
      }
      callbacks.onSoundEvent(wasParry ? "bossParry" : "bossHit");
    }
    emitHud(true);
  }

  function spawnPowerUp(): void {
    const roll = Math.random();
    let targetKind: PowerUpKind;
    if (shields < MAX_SHIELDS && roll < 0.28) {
      targetKind = "shield";
    } else if (roll < 0.46) {
      targetKind = "mystery";
    } else if (roll < 0.64) {
      targetKind = "candyRain";
    } else if (roll < 0.82) {
      targetKind = "time";
    } else {
      targetKind = "magnet";
    }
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

    // Lush Curved Disney Pine Trees + Marshmallow Snow Collars + Golden Star Baubles
    for (let i = 0; i < treeCount; i++) {
      const tc = treeCoords[i];
      tc.z += forwardSpeed * dt;
      if (tc.z > 16) {
        tc.z -= 140;
      }
      const baseY = Math.max(-0.08, groundHeightAt(tc.x, tc.z) - 0.16);
      const sway = Math.sin(elapsedTime * 1.8 + i * 0.65) * 0.042;
      const rotY = i * 0.85;
      const s = tc.scale;

      // Grounded root-flared cocoa trunk sitting flush on the rolling snowbank!
      _dummy.rotation.set(0, rotY, tc.lean * 0.5 + sway * 0.35);
      _dummy.scale.setScalar(s);
      _dummy.position.set(tc.x, baseY, tc.z);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(i, _dummy.matrix);

      // Tier 1 (bottom lush bell bough) + marshmallow snow collar
      _dummy.rotation.set(0, rotY, tc.lean + sway * 0.7);
      _dummy.position.set(tc.x, baseY + 1.05 * s, tc.z);
      _dummy.updateMatrix();
      pineBotInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, baseY + 1.62 * s, tc.z);
      _dummy.updateMatrix();
      pineSnowBotInst.setMatrixAt(i, _dummy.matrix);

      // Tier 2 (middle lush bell bough) + marshmallow snow collar
      _dummy.rotation.set(0, rotY + 0.55, tc.lean + sway * 0.9);
      _dummy.position.set(tc.x, baseY + 2.38 * s, tc.z);
      _dummy.updateMatrix();
      pineMidInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, baseY + 2.94 * s, tc.z);
      _dummy.updateMatrix();
      pineSnowMidInst.setMatrixAt(i, _dummy.matrix);

      // Tier 3 (top curved evergreen crown) + plush snowy crown frosting
      _dummy.rotation.set(0, rotY + 1.1, tc.lean + sway * 1.1);
      _dummy.position.set(tc.x, baseY + 3.54 * s, tc.z);
      _dummy.updateMatrix();
      pineTopInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tc.x, baseY + 4.18 * s, tc.z);
      _dummy.updateMatrix();
      pineSnowCapInst.setMatrixAt(i, _dummy.matrix);

      // Twinkling golden fairy tree topper / holiday star bauble on outer trees
      const twinkle = 0.82 + Math.sin(elapsedTime * 4.2 + i * 1.7) * 0.24;
      _dummy.rotation.set(0, elapsedTime * 1.2 + i, 0);
      _dummy.scale.setScalar(s * twinkle);
      _dummy.position.set(tc.x, baseY + 5.18 * s, tc.z);
      _dummy.updateMatrix();
      pineBaubleInst.setMatrixAt(i, _dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    pineBotInst.instanceMatrix.needsUpdate = true;
    pineMidInst.instanceMatrix.needsUpdate = true;
    pineTopInst.instanceMatrix.needsUpdate = true;
    pineSnowBotInst.instanceMatrix.needsUpdate = true;
    pineSnowMidInst.instanceMatrix.needsUpdate = true;
    pineSnowCapInst.instanceMatrix.needsUpdate = true;
    pineBaubleInst.instanceMatrix.needsUpdate = true;

    // Soft Marshmallow Snowbank Mounds scrolling along the valley banks
    for (let i = 0; i < moundCount; i++) {
      const mc = moundCoords[i];
      mc.z += forwardSpeed * dt;
      if (mc.z > 16) {
        mc.z -= 140;
      }
      const moundY = groundHeightAt(mc.x, mc.z) - 0.12;
      _dummy.rotation.set(0, i * 0.9, 0);
      _dummy.scale.set(mc.sx, mc.sy, mc.sz);
      _dummy.position.set(mc.x, moundY, mc.z);
      _dummy.updateMatrix();
      snowMoundInst.setMatrixAt(i, _dummy.matrix);
    }
    snowMoundInst.instanceMatrix.needsUpdate = true;

    // Scroll Candy-Cane Holiday Streetlights
    for (let i = 0; i < lanternCount; i++) {
      const lc = lanternCoords[i];
      lc.z += forwardSpeed * dt;
      if (lc.z > 16) {
        lc.z -= 136;
      }
      const lanternBaseY = Math.max(0, groundHeightAt(lc.x, lc.z) - 0.08);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.position.set(lc.x, lanternBaseY + 1.35, lc.z);
      _dummy.updateMatrix();
      lanternPostInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, elapsedTime * 1.4 + i, 0);
      _dummy.scale.setScalar(0.95 + Math.sin(elapsedTime * 5 + i) * 0.08);
      _dummy.position.set(lc.x, lanternBaseY + 2.86, lc.z);
      _dummy.updateMatrix();
      lanternBulbInst.setMatrixAt(i, _dummy.matrix);
    }
    lanternPostInst.instanceMatrix.needsUpdate = true;
    lanternBulbInst.instanceMatrix.needsUpdate = true;

    // Cheerful Bouncing Smooth Disney 3D Snowmen cheering along the snowy banks!
    for (let i = 0; i < snowmanCount; i++) {
      const sc = snowmanCoords[i];
      sc.z += forwardSpeed * dt;
      if (sc.z > 16) {
        sc.z -= 134;
      }
      const snowBaseY = Math.max(0, groundHeightAt(sc.x, sc.z) - 0.06);
      const hop = Math.abs(Math.sin(elapsedTime * 3.4 + sc.phase)) * 0.16;
      const tilt = Math.sin(elapsedTime * 3.4 + sc.phase) * 0.1;
      const faceYaw = sc.x > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

      _dummy.rotation.set(0, faceYaw, tilt);
      _dummy.scale.set(1 + hop * 0.18, 1 - hop * 0.12, 1 + hop * 0.18);
      _dummy.position.set(sc.x, snowBaseY + 0.58 + hop, sc.z);
      _dummy.updateMatrix();
      snowmanBodyInst.setMatrixAt(i, _dummy.matrix);

      _dummy.scale.setScalar(1);
      _dummy.position.set(sc.x, snowBaseY + 1.42 + hop * 1.15, sc.z);
      _dummy.updateMatrix();
      snowmanHeadInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(Math.PI / 2, 0, tilt);
      _dummy.position.set(sc.x, snowBaseY + 1.08 + hop * 1.05, sc.z);
      _dummy.updateMatrix();
      snowmanScarfInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, 0, sc.x > 0 ? Math.PI / 2 : -Math.PI / 2);
      _dummy.position.set(sc.x + (sc.x > 0 ? -0.45 : 0.45), snowBaseY + 1.42 + hop * 1.15, sc.z);
      _dummy.updateMatrix();
      snowmanNoseInst.setMatrixAt(i, _dummy.matrix);

      _dummy.rotation.set(0, faceYaw, tilt * 1.3);
      _dummy.position.set(sc.x, snowBaseY + 1.9 + hop * 1.25, sc.z);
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
      f.x += windDir * 7.2 * dt;
      f.z += forwardSpeed * 0.65 * dt;
      if (f.y < 0.3) f.y = 15 + Math.random() * 3;
      if (f.x > 16) f.x -= 32;
      if (f.x < -16) f.x += 32;
      if (f.z > 10) f.z -= 58;
      _dummy.position.set(f.x + Math.sin(elapsedTime * 1.4 + i) * 0.35, f.y, f.z);
      _dummy.rotation.set(elapsedTime + i, elapsedTime * 0.7, windDir * 0.35);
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

  const stepSimulation = (rawDt: number) => {
    // Brief cinematic hit-stop on Perfect 3× drops & Boss Ice Orb Parries!
    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      emitHud(false);
      return;
    }
    const dt = rawDt;
    const worldDt = slowMoTimer > 0 ? dt * 0.52 : dt;
    elapsedTime += dt;
    const isPlaying = phase === "playing";
    const forwardSpeed = isPlaying ? getForwardSpeed() : 10;
    const worldSpeed = slowMoTimer > 0 ? forwardSpeed * 0.56 : forwardSpeed;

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

    // Smooth atmospheric fog & sky tint per stage
    if (scene.fog instanceof THREE.FogExp2 && scene.background instanceof THREE.Color) {
      const targetFog = stage === 3 ? _cFogStage3 : stage === 2 ? _cFogStage2 : _cFogStage1;
      const targetBg = stage === 3 ? _cBgStage3 : stage === 2 ? _cBgStage2 : _cBgStage1;
      scene.fog.color.lerp(targetFog, 1 - Math.exp(-1.5 * dt));
      scene.background.lerp(targetBg, 1 - Math.exp(-1.5 * dt));
    }

    // Scroll snow ground texture smoothly
    snowGroundTex.offset.y = (snowGroundTex.offset.y - (worldSpeed * dt) / 18.8) % 1;

    if (isPlaying) {
      runElapsed += dt;
      timeLeft -= dt;
      const ceilSec = Math.ceil(timeLeft);
      if (ceilSec >= 1 && ceilSec <= 5 && ceilSec < lastCountdownTick) {
        lastCountdownTick = ceilSec;
        callbacks.onSoundEvent("tick", { secLeft: ceilSec });
      }
      if (timeLeft <= 0) {
        finishRun();
      }

      // 3-Stage Progressive Escalation (#5)
      if (stage === 1 && runElapsed >= 16) {
        stage = 2;
        stageName = "2-bosqiç · Tezkor Şafaq";
        stageMultiplier = 1.5;
        shakeTimer = 0.16;
        triggerSleighBounce(0.9);
        setBannerEvent("2-BOSQIÇ: Tezkor Şafaq! Ball ×1.5 va Qişki şamol!");
        callbacks.onSoundEvent("stageUp");
        emitHud(true);
      } else if (stage === 2 && runElapsed >= 33) {
        stage = 3;
        stageName = "3-bosqiç · Qor Böroni";
        stageMultiplier = 2;
        shakeTimer = 0.24;
        triggerSleighBounce(1.1);
        setBannerEvent("3-BOSQIÇ: Qor Böroni! Ball ×2 · Muz Ajdahosi yaqinlaşmoqda!");
        callbacks.onSoundEvent("stageUp");
        emitHud(true);
      }

      // Polar Express Holiday Train Spawn (#7) around 18s into run!
      if (!holidayTrain.spawned && runElapsed >= 18 && timeLeft > 10) {
        spawnHolidayTrain();
      }

      // Periodic Winter Crosswind Gusts (#3) in Stage 2 & 3
      if (stage >= 2) {
        if (windTimer > 0) {
          windTimer = Math.max(0, windTimer - dt);
          if (windTimer <= 0) {
            windDir = 0;
            windCooldown = 9.5 + Math.random() * 4.5;
          }
        } else {
          windCooldown -= dt;
          if (windCooldown <= 0) {
            windDir = Math.random() < 0.5 ? -1 : 1;
            windTimer = 5.0;
            setBannerEvent(
              windDir > 0
                ? "QIŞKI ŞAMOL (Öngga →)! Çanani muvozanatda tuting!"
                : "QIŞKI ŞAMOL (← Çapga)! Çanani muvozanatda tuting!",
            );
            callbacks.onSoundEvent("windGust");
          }
        }
      }

      if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
      if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
      if (candyRainTimer > 0) {
        candyRainTimer = Math.max(0, candyRainTimer - dt);
        candyRainAccum += dt;
        if (candyRainAccum >= 0.22) {
          candyRainAccum = 0;
          spawnRainCandy();
        }
      }
      if (giantTimer > 0) giantTimer = Math.max(0, giantTimer - dt);
      if (slowMoTimer > 0) slowMoTimer = Math.max(0, slowMoTimer - dt);
      if (vacuumWaveTimer > 0) vacuumWaveTimer = Math.max(0, vacuumWaveTimer - dt);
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
        if (windDir !== 0 && turboTimer <= 0 && giantTimer <= 0) {
          sleighX += windDir * 2.4 * worldDt;
        }
        sleighVelX = (sleighX - prevX) / Math.max(0.004, dt);
        sleighVelY = (sleighY - prevY) / Math.max(0.004, dt);
      } else if (nudgeTargetX !== null || nudgeTargetY !== null) {
        if (nudgeTargetX !== null) {
          if (windDir !== 0 && turboTimer <= 0 && giantTimer <= 0) {
            nudgeTargetX = Math.max(
              -SLEIGH_X_LIMIT,
              Math.min(SLEIGH_X_LIMIT, nudgeTargetX + windDir * 2.4 * worldDt),
            );
          }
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
        if (windDir !== 0 && turboTimer <= 0 && giantTimer <= 0) {
          sleighX += windDir * 2.8 * worldDt;
        }
        sleighY += sleighVelY * dt;
      }

      sleighX = Math.max(-SLEIGH_X_LIMIT, Math.min(SLEIGH_X_LIMIT, sleighX));
      sleighY = Math.max(SLEIGH_Y_MIN, Math.min(SLEIGH_Y_MAX, sleighY));

      const targetBank = Math.max(-0.56, Math.min(0.56, -sleighVelX * 0.036));
      const targetPitch = Math.max(-0.28, Math.min(0.28, sleighVelY * 0.028));
      sleighBank = THREE.MathUtils.damp(sleighBank, targetBank, 9.5, dt);
      sleighPitch = THREE.MathUtils.damp(sleighPitch, targetPitch, 9.5, dt);

      score += dt * 12 * combo * stageMultiplier * (turboTimer > 0 ? 2 : 1);

      // Spawners
      cottageSpawnTimer -= worldDt;
      if (cottageSpawnTimer <= 0) {
        spawnCottage();
        cottageSpawnTimer = (stage === 3 ? 1.85 : 2.05) + Math.random() * 0.95;
      }
      coinWaveTimer -= worldDt;
      if (coinWaveTimer <= 0) {
        spawnCoinArc();
        coinWaveTimer = 1.55 + Math.random() * 0.7;
      }
      ringSpawnTimer -= worldDt;
      if (ringSpawnTimer <= 0) {
        spawnRing();
        ringSpawnTimer = 5.0 + Math.random() * 2.1;
      }
      hazardSpawnTimer -= worldDt;
      if (hazardSpawnTimer <= 0) {
        spawnHazard();
        hazardSpawnTimer = Math.max(1.45, 2.95 - runElapsed * 0.028);
      }
      birdSpawnTimer -= worldDt;
      if (birdSpawnTimer <= 0) {
        spawnWinterBird();
        birdSpawnTimer = stage === 3 ? 4.4 + Math.random() * 2.2 : stage === 2 ? 5.6 + Math.random() * 2.4 : 8.2;
      }
      powerUpSpawnTimer -= dt;
      if (powerUpSpawnTimer <= 0) {
        spawnPowerUp();
        powerUpSpawnTimer = 5.6 + Math.random() * 2.6;
      }
    } else {
      // Gentle showcase hover on Start/Ended screen
      sleighX = Math.sin(elapsedTime * 0.65) * 3.5;
      sleighY = 5.0 + Math.sin(elapsedTime * 1.3) * 0.35;
      sleighBank = -Math.cos(elapsedTime * 0.65) * 0.22;
      sleighPitch = Math.cos(elapsedTime * 1.3) * 0.05;
    }

    // Damped harmonic spring for Pixar squash-and-stretch sleigh bounce + Giant Sleigh scale!
    sleighSquashVel += (-sleighSquash * 175 - sleighSquashVel * 14) * dt;
    sleighSquash = Math.max(-0.45, Math.min(0.45, sleighSquash + sleighSquashVel * dt));
    const targetGiantScale = giantTimer > 0 ? 1.42 : 1.0;
    currentGiantScale = THREE.MathUtils.damp(currentGiantScale, targetGiantScale, 7.5, dt);

    // Apply sleigh transform, elastic squash-and-stretch, bouncy hat pom & soft ground shadow
    const hoverBob = Math.sin(elapsedTime * 4.2) * 0.1;
    sleighModel.group.position.set(sleighX, sleighY + hoverBob, 0);
    sleighModel.group.rotation.set(sleighPitch, 0, sleighBank);
    sleighModel.group.scale.set(
      currentGiantScale * (1 + sleighSquash * 0.16),
      currentGiantScale * (1 - sleighSquash * 0.14),
      currentGiantScale * (1 + sleighSquash * 0.12),
    );
    const isInvincible = turboTimer > 0 || giantTimer > 0;
    sleighModel.group.visible =
      invulnTimer <= 0 || isInvincible || Math.floor(elapsedTime * 14) % 2 === 0;
    sleighModel.scarfTail.rotation.y = Math.sin(elapsedTime * (turboTimer > 0 ? 22 : 12)) * 0.36;
    sleighModel.hatPom.position.x = -sleighBank * 0.36 + Math.sin(elapsedTime * 9.5) * 0.04;
    sleighModel.hatPom.position.y = 1.98 + Math.sin(elapsedTime * 11) * 0.05 - sleighPitch * 0.22;

    // Lively 3D cartoon flying reindeer gallop, bounding flight, banking lead & Rudolph nose glow!
    const gallopRate = turboTimer > 0 ? 18 : boostTimer > 0 ? 14.5 : 11.2;
    for (let rIdx = 0; rIdx < sleighModel.reindeer.length; rIdx++) {
      const deer = sleighModel.reindeer[rIdx];
      const gPhase = elapsedTime * gallopRate + deer.phase;
      const stride = Math.sin(gPhase);
      const lift = Math.abs(Math.cos(gPhase));
      deer.group.position.x = deer.baseX - sleighBank * 0.45;
      deer.group.position.y = 0.28 + lift * 0.22;
      deer.group.rotation.x = stride * 0.14 - sleighPitch * 0.45;
      deer.group.rotation.z = sleighBank * 0.3;
      deer.headGroup.rotation.x = -stride * 0.12;
      deer.frontLeftLeg.rotation.x = stride * 0.82;
      deer.frontRightLeg.rotation.x = -stride * 0.82;
      deer.backLeftLeg.rotation.x = -stride * 0.78;
      deer.backRightLeg.rotation.x = stride * 0.78;
      if (deer.noseMat) {
        deer.noseMat.emissiveIntensity = 1.45 + Math.sin(elapsedTime * 9) * 0.55;
      }
    }

    const shadowScale = Math.max(0.55, (1.18 - (sleighY - SLEIGH_Y_MIN) * 0.1) * currentGiantScale);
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

    // Super Turbo / Giant Sleigh Aura & Magnet Field Visuals
    sleighTurboAura.visible = turboTimer > 0 || giantTimer > 0;
    if (turboTimer > 0 || giantTimer > 0) {
      turboShell.rotation.y += dt * 3.2;
      turboShell.rotation.x += dt * 1.6;
      turboRing.rotation.z -= dt * 5.2;
      turboShellMat.color.setHex(giantTimer > 0 && turboTimer <= 0 ? 0xf97316 : 0xfde047);
      turboShellMat.opacity = 0.18 + Math.sin(elapsedTime * 16) * 0.06;
    }
    magnetFieldRing.visible = magnetTimer > 0 || vacuumWaveTimer > 0;
    if (magnetTimer > 0 || vacuumWaveTimer > 0) {
      magnetFieldRing.rotation.z += dt * (vacuumWaveTimer > 0 ? 9.5 : 4.4);
      const mScale = vacuumWaveTimer > 0 ? 1.35 : 0.94 + Math.sin(elapsedTime * 9) * 0.08;
      magnetFieldRing.scale.setScalar(mScale);
    }

    sleighLight.position.set(sleighX, sleighY + 1.15, 2.2);
    sleighLight.color.setHex(
      turboTimer > 0
        ? 0xfff3b0
        : giantTimer > 0
          ? 0xfdba74
          : slowMoTimer > 0
            ? 0xddd6fe
            : magnetTimer > 0
              ? 0xfbcfe8
              : skinLightHex,
    );
    sleighLight.intensity = turboTimer > 0 || giantTimer > 0 ? 4.2 : 2.5;

    // Emit Runner Starlight Trails tinted by active skin / power-up
    trailEmitAccum += dt;
    const trailInterval = turboTimer > 0 ? 0.022 : boostTimer > 0 ? 0.035 : 0.055;
    if (trailEmitAccum >= trailInterval) {
      trailEmitAccum = 0;
      const trailCol =
        turboTimer > 0
          ? _cWhite
          : slowMoTimer > 0
            ? _cViolet
            : magnetTimer > 0 || candyRainTimer > 0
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

    // Move & animate Polar Express Holiday Train (#7)
    if (holidayTrain.active) {
      holidayTrain.z += forwardSpeed * 0.52 * worldDt;
      holidayTrain.x = holidayTrain.baseX + Math.sin(holidayTrain.z * 0.045) * 2.1;
      holidayTrain.group.position.set(holidayTrain.x, 0.15, holidayTrain.z);

      for (let sIdx = 0; sIdx < holidayTrain.smokePuffs.length; sIdx++) {
        const puff = holidayTrain.smokePuffs[sIdx];
        const cycle = (elapsedTime * 1.15 + sIdx / holidayTrain.smokePuffs.length) % 1;
        puff.position.set(
          Math.sin(cycle * Math.PI * 2) * 0.25,
          3.45 + cycle * 2.6,
          2.65 - cycle * 2.2,
        );
        const sc = 0.65 + Math.sin(cycle * Math.PI) * 1.15;
        puff.scale.setScalar(sc);
      }

      for (let w = 0; w < holidayTrain.wagons.length; w++) {
        const wag = holidayTrain.wagons[w];
        if (wag.bounceTimer > 0) {
          wag.bounceTimer = Math.max(0, wag.bounceTimer - dt * 2.5);
          const bScale = 1 + Math.sin((1 - wag.bounceTimer) * Math.PI * 2.5) * wag.bounceTimer * 0.35;
          wag.giftMesh.scale.setScalar(bScale);
        }
        if (!wag.delivered) {
          const wz = holidayTrain.z + wag.offsetZ;
          if (Math.hypot(sleighX - holidayTrain.x, reticleZ - wz) <= 3.6) {
            reticleLocked = true;
            reticleLockedVip = true;
          }
        }
      }

      if (holidayTrain.z > 32) {
        holidayTrain.active = false;
        holidayTrain.group.visible = false;
      }
    }

    // Move & check Cottages (with rising chimney smoke puffs & Pixar delivery celebration hop!)
    for (let i = 0; i < cottagePool.length; i++) {
      const cot = cottagePool[i];
      if (!cot.active) continue;
      cot.z += worldSpeed * dt;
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

    // Move & check Coins (with Candy Magnet, Perfect Vacuum Shockwave & silky near-miss pull!)
    const pickupRadius = giantTimer > 0 ? 3.15 : 2.48;
    for (let i = 0; i < coinPool.length; i++) {
      const c = coinPool[i];
      if (!c.active) continue;
      c.z += worldSpeed * dt;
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
        if (vacuumWaveTimer > 0 && dist < 24 && dist > 0.05) {
          const pull = Math.min(1, dt * 16.5);
          c.x += dx * pull;
          c.y += dy * pull;
          c.z += dz * pull;
        } else if (magnetTimer > 0 && dist < 11.5 && dist > 0.05) {
          const pull = Math.min(1, dt * (12.0 + (11.5 - dist) * 1.45));
          c.x += dx * pull;
          c.y += dy * pull;
          c.z += dz * pull * 0.65;
        } else if (dist < 3.6 && dist > 0.05) {
          const softPull = Math.min(1, dt * 8.5);
          c.x += dx * softPull;
          c.y += dy * softPull;
        }
      }

      c.group.position.set(c.x, c.y + Math.sin(elapsedTime * 4 + c.phase) * 0.2, c.z);
      c.group.rotation.y += dt * 3.2;

      if (isPlaying && Math.hypot(c.x - sleighX, c.y - sleighY, c.z) <= pickupRadius) {
        c.active = false;
        c.group.visible = false;
        const mult = turboTimer > 0 ? 2 : 1;
        const baseVal = boostTimer > 0 ? c.value + 4 : c.value;
        const gained = baseVal * mult;
        coinsCollected += gained;
        score += Math.round(gained * 5 * combo * stageMultiplier);
        addTurboCharge(6);
        triggerSleighBounce(0.38);
        spawnPopup(turboTimer > 0 ? "candyTurbo" : "candy", c.x, c.y + 0.8, c.z, 1.95);
        spawnBurst(c.x, c.y, c.z, turboTimer > 0 ? _cWhite : i % 2 === 0 ? _cRose : _cGold, 10);
        setBannerEvent(turboTimer > 0 ? `+${gained} şirinlik (2× TURBO!)` : `+${gained} şirinlik!`);
        callbacks.onSoundEvent("coin", { combo });
      }
    }

    // Move & check Power-Ups (Magnet, Shield, +5s Time Hourglass, Candy Rain, Mystery Chest!)
    for (let i = 0; i < powerUpPool.length; i++) {
      const p = powerUpPool[i];
      if (!p.active) continue;
      p.z += worldSpeed * dt;
      if (p.z > 13) {
        p.active = false;
        p.group.visible = false;
        continue;
      }
      p.group.position.set(p.x, p.y + Math.sin(elapsedTime * 3.6 + p.phase) * 0.24, p.z);
      p.group.rotation.y += dt * 2.6;

      if (isPlaying && Math.hypot(p.x - sleighX, p.y - sleighY, p.z) <= 2.75) {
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
        } else if (p.kind === "time") {
          timeLeft += 5;
          lastCountdownTick = Math.max(lastCountdownTick, Math.ceil(timeLeft) + 1);
          addTurboCharge(14);
          spawnPopup("timeBonus", p.x, p.y + 1.1, p.z, 2.75);
          spawnBurst(p.x, p.y, p.z, _cGold, 18, 12);
          spawnBurst(p.x, p.y, p.z, _cCyan, 10, 10);
          setBannerEvent("OLTIN SOAT! +5 soniya qöşildi!");
          callbacks.onSoundEvent("timeBonus");
        } else if (p.kind === "candyRain") {
          candyRainTimer = CANDY_RAIN_DURATION_SEC;
          candyRainAccum = 0;
          addTurboCharge(18);
          spawnPopup("candyRain", p.x, p.y + 1.1, p.z, 2.85);
          spawnBurst(p.x, p.y, p.z, _cMagenta, 18, 13);
          spawnBurst(p.x, p.y, p.z, _cGold, 14, 12);
          setBannerEvent("ŞIRINLIK YOMĞIRI! 6 soniya oltin şirinliklar!");
          callbacks.onSoundEvent("candyRain");
        } else if (p.kind === "mystery") {
          callbacks.onSoundEvent("mysteryBox");
          const mysteryRoll = Math.floor(Math.random() * 3);
          if (mysteryRoll === 0) {
            giantTimer = GIANT_DURATION_SEC;
            addTurboCharge(24);
            spawnPopup("giant", p.x, p.y + 1.15, p.z, 2.95);
            spawnBurst(p.x, p.y, p.z, _cGold, 20, 14);
            setBannerEvent("SIRLI SANDIQ: GIGANT ÇANA! Tösiqlarni parçalang (6.5s)!");
          } else if (mysteryRoll === 1) {
            slowMoTimer = SLOW_MO_DURATION_SEC;
            addTurboCharge(22);
            spawnPopup("slowMo", p.x, p.y + 1.15, p.z, 2.9);
            spawnBurst(p.x, p.y, p.z, _cViolet, 20, 14);
            setBannerEvent("SIRLI SANDIQ: SEKIN VAQT! Tösiqlar sekinlaşdi (5.5s)!");
          } else {
            coinsCollected += 100;
            score += Math.round(600 * stageMultiplier);
            addTurboCharge(35);
            spawnPopup("jackpot100", p.x, p.y + 1.15, p.z, 3.05);
            spawnVipFirework(p.x, p.y, p.z - 2);
            setBannerEvent("SIRLI SANDIQ: +100 OLTIN ŞIRINLIK FAVVORASI!");
          }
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
            score += Math.round(240 * combo * stageMultiplier);
            boostTimer = Math.max(boostTimer, 2.6);
            addTurboCharge(38);
            spawnBurst(p.x, p.y, p.z, _cGold, 18, 12);
            setBannerEvent(`Qalqon töla! +${bonus} şirinlik + Turbo quvvati!`);
            callbacks.onSoundEvent("shield");
          }
        }
        emitHud(true);
      }
    }

    // Move & check Boost Rings
    for (let i = 0; i < ringPool.length; i++) {
      const r = ringPool[i];
      if (!r.active) continue;
      r.z += worldSpeed * dt;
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
        Math.hypot(r.x - sleighX, r.y - sleighY) <= 2.75
      ) {
        r.passed = true;
        boostTimer = Math.max(boostTimer, 3.4);
        combo = Math.min(5, combo + 1);
        maxCombo = Math.max(maxCombo, combo);
        comboTimer = COMBO_MAX_DURATION;
        const bonusCoins = 18 * (turboTimer > 0 ? 2 : 1);
        coinsCollected += bonusCoins;
        score += Math.round(130 * combo * stageMultiplier * (turboTimer > 0 ? 2 : 1));
        addTurboCharge(18);
        triggerSleighBounce(1.0);
        spawnPopup("ring", r.x, r.y + 1.25, r.z, 2.65);
        spawnBurst(r.x, r.y, r.z, _cCyan, 16, 11);
        setBannerEvent(`Tezkor xalqa! x${combo} (+${bonusCoins} şirinlik)`);
        callbacks.onSoundEvent("ring");
      }
    }

    // Move & check Grumpy 3D Cartoon Storm Clouds (Weaving in Stage 2/3, Shattered in Turbo/Giant!)
    const hazardHitRadius = giantTimer > 0 ? 2.45 : 1.78;
    for (let i = 0; i < hazardPool.length; i++) {
      const h = hazardPool[i];
      if (!h.active) continue;
      h.z += worldSpeed * dt;
      if (h.z > 13) {
        h.active = false;
        h.group.visible = false;
        continue;
      }
      const weaveAmp = stage === 3 ? 2.3 : stage === 2 ? 1.35 : 0;
      h.x = h.baseX + Math.sin(elapsedTime * 1.85 + h.phase) * weaveAmp;
      const bobY = Math.sin(elapsedTime * 3.1 + h.phase) * 0.24;
      h.group.position.set(h.x, h.y + bobY, h.z);
      h.group.rotation.set(
        Math.sin(elapsedTime * 2.4 + h.phase) * 0.08,
        Math.sin(elapsedTime * 1.9 + h.phase) * 0.24,
        Math.sin(elapsedTime * 3.6 + h.phase) * 0.14,
      );

      if (isPlaying && Math.hypot(h.x - sleighX, h.y - sleighY, h.z) <= hazardHitRadius) {
        if (isInvincible) {
          h.active = false;
          h.group.visible = false;
          const smashBonus = giantTimer > 0 ? 30 : 25;
          coinsCollected += smashBonus;
          score += Math.round(260 * combo * stageMultiplier);
          shakeTimer = 0.12;
          triggerSleighBounce(1.1);
          spawnPopup("smash", h.x, h.y + 1.1, h.z, 2.7);
          spawnBurst(h.x, h.y, h.z, _cCyan, 16, 13);
          spawnBurst(h.x, h.y, h.z, _cGold, 10, 11);
          setBannerEvent(`Muz buluti parçalandi! +${smashBonus} şirinlik!`);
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

    // Move & check Flying Disney Snowy Owls (#3 dynamic cross-lane obstacle)
    for (let i = 0; i < birdPool.length; i++) {
      const b = birdPool[i];
      if (!b.active) continue;
      b.x += b.vx * worldDt;
      b.z += worldSpeed * 0.88 * dt;
      if (b.z > 13 || Math.abs(b.x) > 15) {
        b.active = false;
        b.group.visible = false;
        continue;
      }
      const flap = Math.sin(elapsedTime * 11.5 + b.phase) * 0.58;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
      const glideY = Math.sin(elapsedTime * 4.5 + b.phase) * 0.25;
      b.group.position.set(b.x, b.y + glideY, b.z);

      if (isPlaying && Math.hypot(b.x - sleighX, b.y - sleighY, b.z) <= hazardHitRadius) {
        if (isInvincible) {
          b.active = false;
          b.group.visible = false;
          coinsCollected += 30;
          score += Math.round(280 * combo * stageMultiplier);
          shakeTimer = 0.12;
          triggerSleighBounce(1.0);
          spawnPopup("smash", b.x, b.y + 1.1, b.z, 2.6);
          spawnBurst(b.x, b.y, b.z, _cWhite, 14, 11);
          setBannerEvent("Qor boyquşi quvildi! +30 şirinlik!");
          callbacks.onSoundEvent("smash");
        } else if (invulnTimer <= 0) {
          b.active = false;
          b.group.visible = false;
          shields -= 1;
          combo = 1;
          comboTimer = 0;
          invulnTimer = 1.45;
          shakeTimer = 0.28;
          triggerSleighBounce(-1.2);
          spawnPopup("hit", b.x, b.y + 1.1, b.z, 2.5);
          spawnBurst(b.x, b.y, b.z, _cRose, 14, 10);
          setBannerEvent("Uçayotgan boyquşga urildingiz! -1 qalqon");
          callbacks.onSoundEvent("hit");
          if (shields <= 0) {
            finishRun();
          }
        }
      }
    }

    // Move & check Active Dropped Gifts (with smart Polar Express + Cottage homing & Perfect 3×!)
    for (let i = 0; i < giftPool.length; i++) {
      const g = giftPool[i];
      if (!g.active) continue;

      if (g.targetTrainWagonIdx >= 0 && holidayTrain.active) {
        const wag = holidayTrain.wagons[g.targetTrainWagonIdx];
        if (wag && !wag.delivered) {
          g.x = THREE.MathUtils.damp(g.x, holidayTrain.x, 8.2, dt);
          g.z = THREE.MathUtils.damp(g.z, holidayTrain.z + wag.offsetZ, 3.8, dt);
        }
      } else if (g.targetCottageIdx >= 0) {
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

      let hitDelivery = false;

      // Check delivery hit against Polar Express wagons (#7)
      if (holidayTrain.active && g.y <= 3.6 && g.y >= 1.1) {
        for (let w = 0; w < holidayTrain.wagons.length; w++) {
          const wag = holidayTrain.wagons[w];
          if (wag.delivered) continue;
          const wz = holidayTrain.z + wag.offsetZ;
          if (Math.hypot(g.x - holidayTrain.x, g.z - wz) <= 3.35) {
            wag.delivered = true;
            wag.bounceTimer = 1.0;
            wag.padMat.color.setHex(0x34d399);
            wag.padMat.emissive.setHex(0x10b981);
            wag.giftMesh.visible = true;
            trainDeliveredCount += 1;
            deliveries += 1;
            combo = Math.min(5, combo + 1);
            maxCombo = Math.max(maxCombo, combo);
            comboTimer = COMBO_MAX_DURATION;

            const turboMult = turboTimer > 0 ? 2 : 1;
            const trainCoins = 120 * turboMult;
            coinsCollected += trainCoins;
            score += Math.round(550 * combo * stageMultiplier * turboMult);
            addTurboCharge(32);
            triggerSleighBounce(1.1);
            spawnVipFirework(holidayTrain.x, 2.5, wz);

            if (trainDeliveredCount >= 3) {
              coinsCollected += 250;
              score += Math.round(1200 * stageMultiplier);
              jackpotFireworkTimer = Math.max(jackpotFireworkTimer, 2.0);
              spawnPopup("trainMega", holidayTrain.x, 4.8, wz, 3.6);
              setBannerEvent("POLAR EXPRESS TÖLIQ YETKAZILDI! +250 MEGA BONUS!");
              callbacks.onSoundEvent("vipDelivery");
            } else {
              spawnPopup("trainHit", holidayTrain.x, 4.4, wz, 3.15);
              setBannerEvent(`Polar Express vagoni (${trainDeliveredCount}/3)! +${trainCoins} şirinlik!`);
              callbacks.onSoundEvent("trainHit");
            }

            g.active = false;
            g.targetCottageIdx = -1;
            g.targetTrainWagonIdx = -1;
            g.group.visible = false;
            hitDelivery = true;
            emitHud(true);
            break;
          }
        }
      }

      // Check delivery hit against cottages (with Bullseye PERFECT 3× & Vacuum Shockwave #4!)
      if (!hitDelivery && g.y <= ROOF_TARGET_HEIGHT + 1.35 && g.y >= 1.0) {
        for (let cIdx = 0; cIdx < cottagePool.length; cIdx++) {
          const cot = cottagePool[cIdx];
          if (!cot.active || cot.delivered) continue;
          const landDist = Math.hypot(g.x - cot.x, g.z - cot.z);
          if (landDist <= 3.4) {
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

            const isPerfect = g.wasBullseyeAim || landDist <= 1.35;
            const vipMult = cot.isVip ? 2 : 1;
            const turboMult = turboTimer > 0 ? 2 : 1;
            const perfectScoreMult = isPerfect ? 3 : 1;
            const perfectCoinBonus = isPerfect ? 25 : 0;
            const deliveryCoins = (35 + (combo - 1) * 10) * vipMult * turboMult + perfectCoinBonus;
            coinsCollected += deliveryCoins;
            score += Math.round(220 * combo * vipMult * turboMult * stageMultiplier * perfectScoreMult);

            if (isPerfect) {
              perfectDeliveries += 1;
              vacuumWaveTimer = 0.95;
              hitStopTimer = 0.055;
              shakeTimer = Math.max(shakeTimer, 0.16);
              addTurboCharge(cot.isVip ? 42 : 30);
              spawnPopup("perfect", cot.x, cot.roofY + 2.4, cot.z, 3.4);
              spawnVipFirework(cot.x, cot.roofY, cot.z);
              setBannerEvent(
                `PERFECT 3×! +${deliveryCoins} şirinlik + Şirinlik vakuumi!`,
              );
              callbacks.onSoundEvent("perfectDrop");
              if (cot.isVip) vipDeliveries += 1;
            } else if (cot.isVip) {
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
            g.targetTrainWagonIdx = -1;
            g.group.visible = false;
            hitDelivery = true;
            break;
          }
        }
      }

      if (!hitDelivery && (g.y <= 0.25 || g.z > 15)) {
        g.active = false;
        g.targetCottageIdx = -1;
        g.targetTrainWagonIdx = -1;
        g.group.visible = false;
        spawnBurst(g.x, 0.35, g.z, _cCyan, 6);
      }
    }

    // 3D Disney Frost Dragon Boss ("Muz Ajdahosi") Entrance, Wing Flap, Ice Orb Attacks & Phase 2 (#1 & #9)
    if (
      isPlaying &&
      !bossSpawned &&
      (timeLeft <= BOSS_APPEAR_SEC || stage === 3) &&
      timeLeft > 2.0
    ) {
      bossSpawned = true;
      bossActive = true;
      bossDefeated = false;
      bossPhase2 = false;
      bossHp = BOSS_MAX_HP;
      bossX = 0;
      bossY = 13.5;
      bossZ = -64;
      bossAttackTimer = 2.3;
      frostDragon.group.position.set(bossX, bossY, bossZ);
      frostDragon.group.visible = true;
      shakeTimer = 0.24;
      setBannerEvent("MUZ AJDAHOSI KELDI! Qor töpi oting va muz şarini qaytaring (2×)!");
      callbacks.onSoundEvent("bossAppear");
      emitHud(true);
    }

    if (bossActive && !bossDefeated) {
      bossZ = THREE.MathUtils.damp(bossZ, -22.0, 2.6, dt);
      const weaveSpeed = bossPhase2 ? 1.55 : 1.12;
      const targetBossX = Math.sin(elapsedTime * weaveSpeed) * 6.8;
      const targetBossY = 7.0 + Math.cos(elapsedTime * 1.65) * 1.25;
      bossX = THREE.MathUtils.damp(bossX, targetBossX, 4.2, dt);
      bossY = THREE.MathUtils.damp(bossY, targetBossY, 4.2, dt);

      // Articulated majestic wing flapping, head breathing & sinuous tail sway
      const wingFreq = bossPhase2 ? 7.8 : 5.2;
      const wingAngle = Math.sin(elapsedTime * wingFreq) * 0.56;
      frostDragon.leftWingPivot.rotation.z = wingAngle;
      frostDragon.rightWingPivot.rotation.z = -wingAngle;
      frostDragon.headGroup.rotation.x = Math.sin(elapsedTime * 3.0) * 0.09;
      frostDragon.tailGroup.rotation.y = Math.sin(elapsedTime * 4.2) * 0.28;

      if (bossMouthFlash > 0) {
        bossMouthFlash = Math.max(0, bossMouthFlash - dt * 2.4);
      }
      frostDragon.mouthGlowMat.emissiveIntensity = 1.1 + bossMouthFlash * 2.8;

      if (bossHitFlash > 0) {
        bossHitFlash = Math.max(0, bossHitFlash - dt * 4.5);
        frostDragon.bodyMat.color.setHex(bossHitFlash > 0.35 ? 0xfef08a : bossPhase2 ? 0x6366f1 : 0x0ea5e9);
        frostDragon.bodyMat.emissive.setHex(bossHitFlash > 0.35 ? 0xf97316 : bossPhase2 ? 0x4c1d95 : 0x1e3a8a);
      }
      if (bossBounce > 0) {
        bossBounce = Math.max(0, bossBounce - dt * 3.4);
      }
      const bSquash = Math.sin((1 - bossBounce) * Math.PI * 2) * bossBounce * 0.22;
      frostDragon.group.position.set(bossX, bossY, bossZ);
      frostDragon.group.rotation.y = Math.sin(elapsedTime * 1.4) * 0.22;
      frostDragon.group.rotation.z = Math.cos(elapsedTime * weaveSpeed) * 0.14;
      frostDragon.group.scale.set(1 + bSquash, 1 - bSquash * 0.85, 1 + bSquash);
      frostDragon.crownGroup.rotation.y += dt * 1.8;
      frostDragon.orbitGroup.rotation.y -= dt * (bossPhase2 ? 4.2 : 2.6);

      // Dragon fires telegraphed Ice Orbs at the player (dual orbs in Phase 2!)
      if (isPlaying && bossZ > -26) {
        bossAttackTimer -= worldDt;
        if (bossAttackTimer <= 0) {
          if (bossPhase2) {
            spawnBossIceOrb(-1.7);
            spawnBossIceOrb(1.7);
            bossAttackTimer = 2.45;
          } else {
            spawnBossIceOrb(0);
            bossAttackTimer = 3.05;
          }
          emitHud(true);
        }
      }
    }

    // Move & check Boss Ice Orbs (Parry / Reflect back for 2× Damage! #9)
    for (let i = 0; i < bossIceOrbPool.length; i++) {
      const orb = bossIceOrbPool[i];
      if (!orb.active) continue;
      orb.life += dt;
      if (orb.reflected) {
        // Golden parried orb rockets right back into the Frost Dragon!
        if (bossActive && !bossDefeated) {
          orb.x = THREE.MathUtils.damp(orb.x, bossX, 11.5, dt);
          orb.y = THREE.MathUtils.damp(orb.y, bossY, 11.5, dt);
        }
        orb.z -= 56 * dt;
        orb.group.position.set(orb.x, orb.y, orb.z);
        orb.group.rotation.x -= dt * 14;
        orb.group.rotation.y += dt * 11;

        if (
          bossActive &&
          !bossDefeated &&
          Math.hypot(orb.x - bossX, orb.y - bossY, orb.z - bossZ) <= 3.7
        ) {
          orb.active = false;
          orb.group.visible = false;
          applyBossDamage(2, true);
          continue;
        }
        if (orb.z < -68 || orb.life > 2.4) {
          orb.active = false;
          orb.group.visible = false;
        }
      } else {
        orb.x += orb.vx * worldDt;
        orb.y += orb.vy * worldDt;
        orb.z += orb.vz * worldDt;
        orb.group.position.set(orb.x, orb.y, orb.z);
        orb.group.rotation.x += dt * 6;
        orb.group.rotation.z += dt * 5;
        const pulse = 1 + Math.sin(elapsedTime * 16 + i) * 0.14;
        orb.group.scale.setScalar(pulse);

        if (isPlaying && Math.hypot(orb.x - sleighX, orb.y - sleighY, orb.z) <= (giantTimer > 0 ? 2.65 : 1.95)) {
          if (isInvincible) {
            // Super Turbo / Giant Sleigh auto-parries incoming Ice Orb back at the Dragon!
            orb.reflected = true;
            orb.life = 0;
            orb.coreMat.color.setHex(0xfef08a);
            orb.coreMat.emissive.setHex(0xf59e0b);
            orb.ringMat.color.setHex(0x34d399);
            hitStopTimer = 0.05;
            triggerSleighBounce(1.2);
            spawnPopup("parry", orb.x, orb.y + 1.2, orb.z, 3.15);
            spawnBurst(orb.x, orb.y, orb.z, _cGold, 16, 12);
            setBannerEvent("QAYTARILDI! 2× ZARBA Muz Ajdahosiga uçdi!");
            callbacks.onSoundEvent("bossParry");
          } else if (invulnTimer <= 0) {
            orb.active = false;
            orb.group.visible = false;
            shields -= 1;
            combo = 1;
            comboTimer = 0;
            invulnTimer = 1.45;
            shakeTimer = 0.34;
            triggerSleighBounce(-1.35);
            spawnPopup("hit", orb.x, orb.y + 1.1, orb.z, 2.6);
            spawnBurst(orb.x, orb.y, orb.z, _cRose, 16, 11);
            setBannerEvent("Ajdaho muz şari tegdi! -1 qalqon (Space = Qaytarib ot!)");
            callbacks.onSoundEvent("hit");
            if (shields <= 0) {
              finishRun();
            }
          }
          continue;
        }
        if (orb.z > 12 || orb.life > 4.0) {
          orb.active = false;
          orb.group.visible = false;
        }
      }
    }

    // Move & check Homing Holiday Snowball Shots (Parries incoming Ice Orbs OR hits Frost Dragon!)
    for (let i = 0; i < bossShotPool.length; i++) {
      const shot = bossShotPool[i];
      if (!shot.active) continue;
      shot.life += dt;

      let homingToOrb = false;
      if (shot.targetOrbIdx >= 0) {
        const tOrb = bossIceOrbPool[shot.targetOrbIdx];
        if (tOrb && tOrb.active && !tOrb.reflected) {
          homingToOrb = true;
          shot.x = THREE.MathUtils.damp(shot.x, tOrb.x, 14.0, dt);
          shot.y = THREE.MathUtils.damp(shot.y, tOrb.y, 14.0, dt);
          shot.z -= 48 * dt;
        } else {
          shot.targetOrbIdx = -1;
        }
      }
      if (!homingToOrb) {
        if (bossActive && !bossDefeated) {
          shot.x = THREE.MathUtils.damp(shot.x, bossX, 9.5, dt);
          shot.y = THREE.MathUtils.damp(shot.y, bossY, 9.5, dt);
          shot.z -= 52 * dt;
        } else {
          shot.z -= 58 * dt;
        }
      }
      shot.mesh.position.set(shot.x, shot.y, shot.z);
      shot.mesh.rotation.x -= dt * 10;

      // Check Parry collision against any active incoming Boss Ice Orb!
      let parriedOrb = false;
      for (let oIdx = 0; oIdx < bossIceOrbPool.length; oIdx++) {
        const orb = bossIceOrbPool[oIdx];
        if (!orb.active || orb.reflected) continue;
        if (Math.hypot(shot.x - orb.x, shot.y - orb.y, shot.z - orb.z) <= 2.75) {
          shot.active = false;
          shot.targetOrbIdx = -1;
          shot.mesh.visible = false;
          orb.reflected = true;
          orb.life = 0;
          orb.coreMat.color.setHex(0xfef08a);
          orb.coreMat.emissive.setHex(0xf59e0b);
          orb.ringMat.color.setHex(0x34d399);
          hitStopTimer = 0.055;
          triggerSleighBounce(1.1);
          spawnPopup("parry", orb.x, orb.y + 1.25, orb.z, 3.2);
          spawnBurst(orb.x, orb.y, orb.z, _cGold, 18, 13);
          spawnBurst(orb.x, orb.y, orb.z, _cCyan, 12, 11);
          setBannerEvent("QAYTARILDI! 2× ZARBA (+80 şirinlik) Ajdahoga uçdi!");
          callbacks.onSoundEvent("bossParry");
          parriedOrb = true;
          break;
        }
      }
      if (parriedOrb) continue;

      if (
        bossActive &&
        !bossDefeated &&
        Math.hypot(shot.x - bossX, shot.y - bossY, shot.z - bossZ) <= 3.55
      ) {
        shot.active = false;
        shot.targetOrbIdx = -1;
        shot.mesh.visible = false;
        applyBossDamage(1, false);
        continue;
      }

      if (shot.life > 1.35 || shot.z < -70) {
        shot.active = false;
        shot.targetOrbIdx = -1;
        shot.mesh.visible = false;
      }
    }

    // Multi-Wave Sky Jackpot Fireworks Celebration!
    if (jackpotFireworkTimer > 0) {
      jackpotFireworkTimer = Math.max(0, jackpotFireworkTimer - dt);
      jackpotFireworkAccum += dt;
      if (jackpotFireworkAccum >= 0.34) {
        jackpotFireworkAccum = 0;
        const fx = (Math.random() - 0.5) * 18;
        const fy = 6.5 + Math.random() * 5.2;
        const fz = -16 - Math.random() * 14;
        spawnVipFirework(fx, fy, fz);
      }
    }

    updateTreesAndSnow(worldSpeed, dt);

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
    triggerChallengeWinBonus,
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
