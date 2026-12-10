"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { auth } from "@/lib/firebase-client";
import { syncWinterGameWalletToFirestore } from "@/lib/firebase-sync";
import {
  SNOWMAN_BUILT_EVENT,
  grantSnowmanBonusRun,
} from "@/lib/winter-game-store";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  crystal: boolean;
  rotation: number;
  rotSpeed: number;
  tint: "white" | "ice";
}

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: "puff" | "glint" | "star";
  color?: string;
}

interface CardSnowState {
  el: HTMLElement;
  clipParent: HTMLElement | null;
  buckets: Float32Array;
  borderRadius: number;
  sparklePhase: number;
  dirtyShape: boolean;
  svgEl: SVGSVGElement | null;
  pathEl: SVGPathElement | null;
  lastRelX: number;
  lastRelY: number;
  lastW: number;
  lastClipKey: string;
  lastThemeDark: boolean | null;
}

interface CardRectInfo {
  state: CardSnowState;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  clipLeft: number;
  clipRight: number;
}

interface SnowBallPart {
  radius: number;
}

interface SnowmanStack {
  id: number;
  routePath: string;
  anchorCard: HTMLElement | null;
  clipParent: HTMLElement | null;
  offsetX: number;
  pageRelX: number;
  pageRelY: number;
  balls: SnowBallPart[];
  hatStyle: "tophat" | "beanie";
  scarfColor: string;
  scarfStripe: string;
  bounceAmp: number;
  bouncePhase: number;
  wavePhase: number;
  lastTouchedAt: number;
  dirtySvg: boolean;
  svgEl: SVGSVGElement | null;
  lastRelX: number;
  lastRelY: number;
  lastClipKey: string;
  lastShowBadge: boolean;
  lastThemeDark: boolean | null;
}

interface HoldCandidate {
  pointerId: number;
  isTouch: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  downAt: number;
  sourceStackId: number | null;
  initialRadius: number;
}

interface RollingBallState {
  pointerId: number;
  isTouch: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  radius: number;
  rollAngle: number;
  hoveredStackId: number | null;
  snapX: number;
  snapY: number;
  hasSnapTarget: boolean;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const BUCKET_COUNT = 28;
const MAX_CARD_SNOW = 13.5;
const MAX_BALL_RADIUS = 28;
const HOLD_DELAY_MOUSE_MS = 140;
const HOLD_DELAY_TOUCH_MS = 170;
const MAX_STACKS = 14;
const CARD_SVG_TOP_PAD = 18;
const CARD_SVG_HEIGHT = 25;
const SNOWMAN_SVG_W = 112;
const SNOWMAN_SVG_H = 144;
const SNOWMAN_ORIGIN_X = 48;
const SNOWMAN_ORIGIN_Y = 128;

const CARD_SELECTOR = [
  "[data-snow-surface]",
  ".floating-note",
  ".intro-content",
  ".course-marquee-card",
  ".course-deck-card.is-front",
  ".course-mobile-search-list .course-deck-card",
  ".course-card",
  ".bundle-card",
  ".corporate-compact-card",
  ".corporate-form-card",
  ".platform-features-heading",
  ".platform-feature-card",
  ".join-card",
  ".home-search-panel",
  ".teacher-portrait-card",
  ".teacher-stat-card",
  ".teachers-mentor-card",
  ".teachers-method-card",
  ".teachers-art-panel",
  ".teachers-subject-tile",
  ".leaderboard-hero-head",
  ".leaderboard-podium-card",
  ".leaderboard-my-card",
  ".leaderboard-board-card",
  ".xp-hero-head",
  ".xp-stage-card",
  ".xp-diagram-card",
  ".xp-simulator-card",
  ".xp-progress-card",
  ".gamification-subcard",
  ".quiz-hero-head",
  ".quiz-setup-controls-card",
  ".quiz-hud-card",
  ".quiz-question-stage-card",
  ".quiz-builder-card",
  ".quiz-bank-panel",
  ".quiz-result-panel",
  ".cert-hero-head",
  ".cert-verify-panel",
  ".cert-owned-card",
  ".cert-step-card",
  ".cert-readiness-card",
  ".verify-result-card",
  ".profile-kpi-card",
  ".profile-identity-card",
  ".profile-settings-panel",
  ".profile-referral-card",
  ".profile-voucher-card",
  ".profile-cert-card",
  ".profile-bookmark-card",
  ".portal-stage-card",
  ".portal-auth-card",
  ".portal-trial-studio-card",
  ".lesson-summary-box",
  ".admin-hero-bar",
  ".admin-kpi-card",
  ".admin-card-panel",
  ".admin-course-row-card",
  ".course-trial-video-card",
  ".reviews-summary-card",
  ".review-card",
  ".forum-composer-card",
  ".forum-post-card",
  ".auth-form-card",
  ".auth-showcase-card",
  ".auth-review-card",
  ".auth-success-panel",
  ".faq-item",
].join(",");

const AUTO_CARD_CANDIDATE_SELECTOR =
  'article, [class*="-card"], [class*="_card"], [class*="panel"]';

const SCARF_PALETTES = [
  { main: "#e63946", stripe: "#fff3f4" },
  { main: "#0284c7", stripe: "#e0f2fe" },
  { main: "#0d9488", stripe: "#ccfbf1" },
  { main: "#d97706", stripe: "#fef3c7" },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, tag);
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  strokeStyle: string,
  glowColor: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeStyle;
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1, r * 0.19);
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = r * 0.9;

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    const branchStart = -r * 0.56;
    const branchLen = r * 0.28;
    ctx.moveTo(0, branchStart);
    ctx.lineTo(-branchLen * 0.72, branchStart - branchLen * 0.72);
    ctx.moveTo(0, branchStart);
    ctx.lineTo(branchLen * 0.72, branchStart - branchLen * 0.72);
    ctx.stroke();
  }

  ctx.restore();
}

function findClipParent(el: HTMLElement): HTMLElement | null {
  let curr = el.parentElement;
  let depth = 0;
  while (curr && depth < 5) {
    if (
      curr.classList.contains("course-marquee-viewport") ||
      curr.classList.contains("profile-tabs-scroll")
    ) {
      return curr;
    }
    const style = window.getComputedStyle(curr);
    if (
      style.overflowX === "hidden" ||
      style.overflowX === "clip" ||
      style.overflowX === "auto" ||
      style.overflowX === "scroll"
    ) {
      return curr;
    }
    curr = curr.parentElement;
    depth++;
  }
  return null;
}

function drawSnowballSphereCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  isDark: boolean,
  rollAngle = 0,
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88, r * 0.85, Math.max(2, r * 0.24), 0, 0, Math.PI * 2);
  ctx.fillStyle = isDark
    ? "rgba(8, 22, 38, 0.48)"
    : "rgba(38, 102, 148, 0.22)";
  ctx.fill();
  ctx.restore();

  const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.14, 0, 0, r);
  if (isDark) {
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.58, "#e6f6ff");
    grad.addColorStop(1, "#89cbe9");
  } else {
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.62, "#eef8ff");
    grad.addColorStop(1, "#b8ddf5");
  }

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.shadowColor = isDark
    ? "rgba(108, 222, 255, 0.26)"
    : "rgba(56, 134, 186, 0.22)";
  ctx.shadowBlur = Math.max(4, r * 0.32);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.lineWidth = 1;
  ctx.strokeStyle = isDark
    ? "rgba(198, 240, 255, 0.62)"
    : "rgba(104, 174, 220, 0.56)";
  ctx.stroke();

  if (r >= 9) {
    ctx.save();
    ctx.rotate(rollAngle);
    ctx.fillStyle = isDark
      ? "rgba(148, 212, 246, 0.45)"
      : "rgba(130, 186, 222, 0.38)";
    const spots = [
      { a: 0.4, d: 0.46, sr: 0.12 },
      { a: 2.3, d: 0.56, sr: 0.1 },
      { a: 4.1, d: 0.4, sr: 0.09 },
    ];
    for (const s of spots) {
      ctx.beginPath();
      ctx.arc(
        Math.cos(s.a) * r * s.d,
        Math.sin(s.a) * r * s.d,
        Math.max(1.1, r * s.sr),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(-r * 0.32, -r * 0.34, Math.max(1.8, r * 0.22), 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fill();

  ctx.restore();
}

function buildSharedSnowDefsSvg(): SVGSVGElement {
  const svg = createSvgEl("svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.style.pointerEvents = "none";

  const defs = createSvgEl("defs");

  const mkLinear = (id: string, stops: Array<[string, string]>) => {
    const g = createSvgEl("linearGradient");
    g.setAttribute("id", id);
    g.setAttribute("x1", "0");
    g.setAttribute("y1", "0");
    g.setAttribute("x2", "0");
    g.setAttribute("y2", "1");
    for (const [offset, color] of stops) {
      const s = createSvgEl("stop");
      s.setAttribute("offset", offset);
      s.setAttribute("stop-color", color);
      g.appendChild(s);
    }
    return g;
  };

  const mkRadial = (id: string, stops: Array<[string, string]>) => {
    const g = createSvgEl("radialGradient");
    g.setAttribute("id", id);
    g.setAttribute("cx", "34%");
    g.setAttribute("cy", "32%");
    g.setAttribute("r", "68%");
    for (const [offset, color] of stops) {
      const s = createSvgEl("stop");
      s.setAttribute("offset", offset);
      s.setAttribute("stop-color", color);
      g.appendChild(s);
    }
    return g;
  };

  defs.appendChild(
    mkLinear("ws-drift-light", [
      ["0%", "#ffffff"],
      ["58%", "#eef8ff"],
      ["100%", "#bfe2f8"],
    ]),
  );
  defs.appendChild(
    mkLinear("ws-drift-dark", [
      ["0%", "#ffffff"],
      ["60%", "#dff5ff"],
      ["100%", "#84c8ec"],
    ]),
  );
  defs.appendChild(
    mkRadial("ws-ball-light", [
      ["0%", "#ffffff"],
      ["62%", "#eef8ff"],
      ["100%", "#b4dcf5"],
    ]),
  );
  defs.appendChild(
    mkRadial("ws-ball-dark", [
      ["0%", "#ffffff"],
      ["58%", "#e2f5ff"],
      ["100%", "#82c8ea"],
    ]),
  );

  svg.appendChild(defs);
  return svg;
}

function buildCardDriftPath(
  buckets: Float32Array,
  cardWidth: number,
  borderRadius: number,
): { d: string; maxH: number } {
  let maxH = 0;
  for (let i = 0; i < BUCKET_COUNT; i++) {
    if (buckets[i] > maxH) maxH = buckets[i];
  }
  if (maxH < 0.22) return { d: "", maxH: 0 };

  const inset = Math.min(Math.max(10, borderRadius * 0.72), cardWidth * 0.08);
  const span = Math.max(24, cardWidth - inset * 2);
  const startX = inset;
  const baseY = CARD_SVG_TOP_PAD + 1.5;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < BUCKET_COUNT; i++) {
    const t = i / (BUCKET_COUNT - 1);
    const edgeFade = t < 0.08 ? t / 0.08 : t > 0.92 ? (1 - t) / 0.08 : 1;
    const h = buckets[i] * edgeFade;
    pts.push({
      x: startX + t * span,
      y: baseY - h,
    });
  }

  const parts: string[] = [
    `M${pts[0].x.toFixed(1)} ${(baseY + 1.1).toFixed(1)}`,
    `L${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`,
  ];

  for (let i = 1; i < pts.length - 1; i++) {
    const xc = (pts[i].x + pts[i + 1].x) * 0.5;
    const yc = (pts[i].y + pts[i + 1].y) * 0.5;
    parts.push(
      `Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${xc.toFixed(1)} ${yc.toFixed(1)}`,
    );
  }
  const lastPt = pts[pts.length - 1];
  parts.push(`L${lastPt.x.toFixed(1)} ${lastPt.y.toFixed(1)}`);

  const lipDepth = Math.min(3.3, 0.9 + maxH * 0.19);
  parts.push(
    `Q${(lastPt.x - 4).toFixed(1)} ${(baseY + lipDepth).toFixed(1)} ${(startX + span * 0.72).toFixed(1)} ${(baseY + lipDepth * 0.88).toFixed(1)}`,
  );
  parts.push(
    `Q${(startX + span * 0.48).toFixed(1)} ${(baseY + lipDepth * 0.5).toFixed(1)} ${(startX + span * 0.24).toFixed(1)} ${(baseY + lipDepth * 0.92).toFixed(1)}`,
  );
  parts.push(
    `Q${(startX + 4).toFixed(1)} ${(baseY + lipDepth).toFixed(1)} ${pts[0].x.toFixed(1)} ${(baseY + 1.1).toFixed(1)} Z`,
  );

  return { d: parts.join(" "), maxH };
}

function buildSnowmanSvgContent(
  svg: SVGSVGElement,
  stack: SnowmanStack,
  isDark: boolean,
  showBadge: boolean,
) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const g = createSvgEl("g");
  svg.appendChild(g);

  const positions: Array<{ x: number; y: number; r: number }> = [];
  let currY = SNOWMAN_ORIGIN_Y;
  for (let i = 0; i < stack.balls.length; i++) {
    const r = stack.balls[i].radius;
    if (i === 0) {
      currY = SNOWMAN_ORIGIN_Y - r * 0.78;
    } else {
      const prevR = stack.balls[i - 1].radius;
      currY = currY - prevR * 0.78 - r * 0.78;
    }
    positions.push({ x: SNOWMAN_ORIGIN_X, y: currY, r });
  }

  // Balls
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    const shadow = createSvgEl("ellipse");
    shadow.setAttribute("cx", `${p.x}`);
    shadow.setAttribute("cy", `${p.y + p.r * 0.86}`);
    shadow.setAttribute("rx", `${p.r * 0.86}`);
    shadow.setAttribute("ry", `${Math.max(2, p.r * 0.23)}`);
    shadow.setAttribute(
      "fill",
      isDark ? "rgba(8,22,38,0.45)" : "rgba(38,102,148,0.22)",
    );
    g.appendChild(shadow);

    const sphere = createSvgEl("circle");
    sphere.setAttribute("cx", `${p.x}`);
    sphere.setAttribute("cy", `${p.y}`);
    sphere.setAttribute("r", `${p.r}`);
    sphere.setAttribute(
      "fill",
      isDark ? "url(#ws-ball-dark)" : "url(#ws-ball-light)",
    );
    sphere.setAttribute(
      "stroke",
      isDark ? "rgba(198,240,255,0.65)" : "rgba(104,174,220,0.58)",
    );
    sphere.setAttribute("stroke-width", "1");
    g.appendChild(sphere);

    const glint = createSvgEl("circle");
    glint.setAttribute("cx", `${p.x - p.r * 0.32}`);
    glint.setAttribute("cy", `${p.y - p.r * 0.34}`);
    glint.setAttribute("r", `${Math.max(1.8, p.r * 0.21)}`);
    glint.setAttribute("fill", "rgba(255,255,255,0.85)");
    g.appendChild(glint);
  }

  if (positions.length === 2) {
    const torso = positions[1];
    for (const dy of [-torso.r * 0.25, torso.r * 0.22]) {
      const btn = createSvgEl("circle");
      btn.setAttribute("cx", `${torso.x}`);
      btn.setAttribute("cy", `${torso.y + dy}`);
      btn.setAttribute("r", `${Math.max(1.5, torso.r * 0.12)}`);
      btn.setAttribute("fill", "#1e293b");
      g.appendChild(btn);
    }
  } else if (positions.length >= 3) {
    const torso = positions[1];
    const head = positions[2];

    const twigColor = isDark ? "#a16207" : "#78350f";
    const armStrokeW = Math.max(1.6, torso.r * 0.11);

    const leftArm = createSvgEl("path");
    leftArm.setAttribute(
      "d",
      `M${torso.x - torso.r * 0.82} ${torso.y - torso.r * 0.12} L${torso.x - torso.r * 1.66} ${torso.y - torso.r * 0.72} M${torso.x - torso.r * 1.36} ${torso.y - torso.r * 0.5} L${torso.x - torso.r * 1.46} ${torso.y - torso.r * 0.88}`,
    );
    leftArm.setAttribute("stroke", twigColor);
    leftArm.setAttribute("stroke-width", `${armStrokeW}`);
    leftArm.setAttribute("stroke-linecap", "round");
    leftArm.setAttribute("fill", "none");
    leftArm.setAttribute("class", "winter-snowman-arm-left");
    g.appendChild(leftArm);

    const rightArm = createSvgEl("path");
    rightArm.setAttribute(
      "d",
      `M${torso.x + torso.r * 0.82} ${torso.y - torso.r * 0.12} L${torso.x + torso.r * 1.66} ${torso.y - torso.r * 0.72} M${torso.x + torso.r * 1.36} ${torso.y - torso.r * 0.5} L${torso.x + torso.r * 1.46} ${torso.y - torso.r * 0.88}`,
    );
    rightArm.setAttribute("stroke", twigColor);
    rightArm.setAttribute("stroke-width", `${armStrokeW}`);
    rightArm.setAttribute("stroke-linecap", "round");
    rightArm.setAttribute("fill", "none");
    rightArm.setAttribute("class", "winter-snowman-arm-right");
    g.appendChild(rightArm);

    for (const dy of [-torso.r * 0.24, torso.r * 0.14, torso.r * 0.5]) {
      const btn = createSvgEl("circle");
      btn.setAttribute("cx", `${torso.x}`);
      btn.setAttribute("cy", `${torso.y + dy}`);
      btn.setAttribute("r", `${Math.max(1.6, torso.r * 0.12)}`);
      btn.setAttribute("fill", "#1e293b");
      g.appendChild(btn);
    }

    // Scarf tail & collar
    const neckY = head.y + head.r * 0.72;
    const scarfW = head.r * 1.78;
    const scarfH = Math.max(4.5, head.r * 0.36);

    const tail = createSvgEl("rect");
    tail.setAttribute("x", `${head.x + head.r * 0.24}`);
    tail.setAttribute("y", `${neckY}`);
    tail.setAttribute("width", `${scarfH * 0.92}`);
    tail.setAttribute("height", `${torso.r * 0.96}`);
    tail.setAttribute("rx", "3");
    tail.setAttribute("fill", stack.scarfColor);
    tail.setAttribute(
      "transform",
      `rotate(9 ${head.x + head.r * 0.4} ${neckY})`,
    );
    g.appendChild(tail);

    const scarfWrap = createSvgEl("rect");
    scarfWrap.setAttribute("x", `${head.x - scarfW * 0.5}`);
    scarfWrap.setAttribute("y", `${neckY - scarfH * 0.45}`);
    scarfWrap.setAttribute("width", `${scarfW}`);
    scarfWrap.setAttribute("height", `${scarfH}`);
    scarfWrap.setAttribute("rx", `${scarfH * 0.48}`);
    scarfWrap.setAttribute("fill", stack.scarfColor);
    g.appendChild(scarfWrap);

    const scarfStripe = createSvgEl("rect");
    scarfStripe.setAttribute("x", `${head.x - scarfW * 0.18}`);
    scarfStripe.setAttribute("y", `${neckY - scarfH * 0.45}`);
    scarfStripe.setAttribute("width", `${scarfW * 0.16}`);
    scarfStripe.setAttribute("height", `${scarfH}`);
    scarfStripe.setAttribute("fill", stack.scarfStripe);
    g.appendChild(scarfStripe);

    // Eyes & cheeks
    const eyeY = head.y - head.r * 0.18;
    const eyeSpread = head.r * 0.34;
    const eyeR = Math.max(1.3, head.r * 0.11);
    for (const sx of [-1, 1]) {
      const eye = createSvgEl("circle");
      eye.setAttribute("cx", `${head.x + sx * eyeSpread}`);
      eye.setAttribute("cy", `${eyeY}`);
      eye.setAttribute("r", `${eyeR}`);
      eye.setAttribute("fill", "#0f172a");
      g.appendChild(eye);

      const cheek = createSvgEl("circle");
      cheek.setAttribute("cx", `${head.x + sx * head.r * 0.48}`);
      cheek.setAttribute("cy", `${head.y + head.r * 0.08}`);
      cheek.setAttribute("r", `${head.r * 0.15}`);
      cheek.setAttribute("fill", "rgba(251,113,133,0.44)");
      g.appendChild(cheek);
    }

    // Carrot nose
    const nose = createSvgEl("polygon");
    nose.setAttribute(
      "points",
      `${head.x},${head.y - head.r * 0.02} ${head.x + head.r * 0.72},${head.y + head.r * 0.12} ${head.x},${head.y + head.r * 0.22}`,
    );
    nose.setAttribute("fill", "#f97316");
    g.appendChild(nose);

    // Smile
    for (const sx of [-0.28, -0.1, 0.1, 0.28]) {
      const sy = 0.34 + (1 - Math.abs(sx) * 2.1) * 0.08;
      const dot = createSvgEl("circle");
      dot.setAttribute("cx", `${head.x + head.r * sx}`);
      dot.setAttribute("cy", `${head.y + head.r * sy}`);
      dot.setAttribute("r", `${Math.max(1.0, head.r * 0.07)}`);
      dot.setAttribute("fill", "#0f172a");
      g.appendChild(dot);
    }

    // Hat
    const hatBaseY = head.y - head.r * 0.76;
    if (stack.hatStyle === "tophat") {
      const brim = createSvgEl("rect");
      brim.setAttribute("x", `${head.x - head.r * 0.92}`);
      brim.setAttribute("y", `${hatBaseY - 2}`);
      brim.setAttribute("width", `${head.r * 1.84}`);
      brim.setAttribute("height", `${Math.max(3.5, head.r * 0.26)}`);
      brim.setAttribute("rx", "3");
      brim.setAttribute("fill", "#172554");
      g.appendChild(brim);

      const crownW = head.r * 1.18;
      const crownH = head.r * 0.92;
      const crown = createSvgEl("rect");
      crown.setAttribute("x", `${head.x - crownW * 0.5}`);
      crown.setAttribute("y", `${hatBaseY - crownH}`);
      crown.setAttribute("width", `${crownW}`);
      crown.setAttribute("height", `${crownH}`);
      crown.setAttribute("rx", "3");
      crown.setAttribute("fill", "#172554");
      g.appendChild(crown);

      const band = createSvgEl("rect");
      band.setAttribute("x", `${head.x - crownW * 0.5}`);
      band.setAttribute("y", `${hatBaseY - Math.max(4, head.r * 0.28)}`);
      band.setAttribute("width", `${crownW}`);
      band.setAttribute("height", `${Math.max(3, head.r * 0.22)}`);
      band.setAttribute("fill", stack.scarfColor);
      g.appendChild(band);
    } else {
      const dome = createSvgEl("path");
      const rx = head.r * 0.78;
      const domeY = hatBaseY + head.r * 0.06;
      dome.setAttribute(
        "d",
        `M${head.x - rx} ${domeY} A${rx} ${rx} 0 0 1 ${head.x + rx} ${domeY} Z`,
      );
      dome.setAttribute("fill", stack.scarfColor);
      g.appendChild(dome);

      const cuff = createSvgEl("rect");
      cuff.setAttribute("x", `${head.x - head.r * 0.86}`);
      cuff.setAttribute("y", `${hatBaseY - head.r * 0.08}`);
      cuff.setAttribute("width", `${head.r * 1.72}`);
      cuff.setAttribute("height", `${Math.max(4, head.r * 0.28)}`);
      cuff.setAttribute("rx", "4");
      cuff.setAttribute("fill", stack.scarfStripe);
      g.appendChild(cuff);

      const pom = createSvgEl("circle");
      pom.setAttribute("cx", `${head.x}`);
      pom.setAttribute("cy", `${hatBaseY - head.r * 0.76}`);
      pom.setAttribute("r", `${Math.max(2.6, head.r * 0.24)}`);
      pom.setAttribute("fill", "#ffffff");
      g.appendChild(pom);
    }
  }

  if (showBadge) {
    const topCenter = positions[positions.length - 1] ?? {
      x: SNOWMAN_ORIGIN_X,
      y: SNOWMAN_ORIGIN_Y,
      r: 12,
    };
    const bx = SNOWMAN_ORIGIN_X + Math.max(22, (positions[0]?.r ?? 18) + 14);
    const by = topCenter.y - topCenter.r * 0.65;

    const badgeBg = createSvgEl("circle");
    badgeBg.setAttribute("cx", `${bx}`);
    badgeBg.setAttribute("cy", `${by}`);
    badgeBg.setAttribute("r", "9");
    badgeBg.setAttribute(
      "fill",
      isDark ? "rgba(15,29,46,0.9)" : "rgba(255,255,255,0.96)",
    );
    badgeBg.setAttribute(
      "stroke",
      isDark ? "rgba(148,224,255,0.55)" : "rgba(96,165,210,0.6)",
    );
    badgeBg.setAttribute("stroke-width", "1");
    g.appendChild(badgeBg);

    const xIcon = createSvgEl("path");
    xIcon.setAttribute(
      "d",
      `M${bx - 3} ${by - 3} L${bx + 3} ${by + 3} M${bx + 3} ${by - 3} L${bx - 3} ${by + 3}`,
    );
    xIcon.setAttribute("stroke", isDark ? "#bae6fd" : "#1e4e6e");
    xIcon.setAttribute("stroke-width", "1.6");
    xIcon.setAttribute("stroke-linecap", "round");
    g.appendChild(xIcon);
  }
}

export default function WinterSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pathname = usePathname();
  const routeSyncRef = useRef<((path: string) => void) | null>(null);

  useEffect(() => {
    const fn = routeSyncRef.current;
    if (!fn) return;
    fn(pathname);
    const t1 = window.setTimeout(() => fn(pathname), 90);
    const t2 = window.setTimeout(() => fn(pathname), 380);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/winter-game") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;
    let isDark =
      document.documentElement.getAttribute("data-theme") === "dark";
    let currentRoute = window.location.pathname;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Flake[] = [];
    const puffs: PuffParticle[] = [];
    const cardMap = new Map<HTMLElement, CardSnowState>();
    let stacks: SnowmanStack[] = [];
    let nextStackId = 1;

    let layerHost: HTMLElement =
      document.querySelector<HTMLElement>("main") ?? document.body;
    const pageLayer = document.createElement("div");
    pageLayer.className = "winter-snow-page-layer";
    pageLayer.setAttribute("aria-hidden", "true");
    pageLayer.appendChild(buildSharedSnowDefsSvg());
    layerHost.appendChild(pageLayer);

    let holdCandidate: HoldCandidate | null = null;
    let rollingBall: RollingBallState | null = null;
    const activeTouchIds = new Set<number>();
    let suppressNextClickUntil = 0;
    let hoveredStackForBadge: number | null = null;
    let lastMousePos = { x: -999, y: -999, time: 0 };
    let rafId = 0;
    let lastTime = performance.now();
    let lastScanAt = 0;

    const ensurePageLayerAttached = () => {
      const targetHost =
        document.querySelector<HTMLElement>("main") ?? document.body;
      if (!pageLayer.isConnected || layerHost !== targetHost) {
        layerHost = targetHost;
        layerHost.appendChild(pageLayer);
        // Reset cached positions so SVGs re-align immediately to new host
        for (const state of cardMap.values()) {
          state.lastRelX = NaN;
          state.lastRelY = NaN;
        }
        for (const st of stacks) {
          st.lastRelX = NaN;
          st.lastRelY = NaN;
        }
      }
    };

    const createFlake = (randomY: boolean): Flake => {
      const crystal = Math.random() < 0.28;
      const radius = crystal
        ? 4.0 + Math.random() * 4.4
        : 1.5 + Math.random() * 2.9;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -14 - Math.random() * 28,
        radius,
        speedY: crystal
          ? 24 + Math.random() * 26
          : 20 + Math.random() * 34,
        speedX: -5 + Math.random() * 14,
        swayAmp: 10 + Math.random() * 20,
        swayFreq: 0.45 + Math.random() * 0.78,
        phase: Math.random() * Math.PI * 2,
        alpha: crystal
          ? 0.56 + Math.random() * 0.34
          : 0.42 + Math.random() * 0.46,
        crystal,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.65,
        tint: Math.random() < 0.42 ? "ice" : "white",
      };
    };

    const spawnPuffs = (
      x: number,
      y: number,
      count: number,
      baseVx: number,
      baseVy: number,
      kind: "puff" | "glint" | "star" = "puff",
      color?: string,
    ) => {
      for (let i = 0; i < count; i++) {
        if (puffs.length >= 160) puffs.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed =
          kind === "glint"
            ? 8 + Math.random() * 18
            : kind === "star"
              ? 35 + Math.random() * 85
              : 18 + Math.random() * 68;
        puffs.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 4,
          vx: baseVx + Math.cos(angle) * speed,
          vy: baseVy + Math.sin(angle) * speed - (kind === "puff" ? 22 : 12),
          radius:
            kind === "glint"
              ? 1.5 + Math.random() * 1.6
              : kind === "star"
                ? 2.8 + Math.random() * 2.6
                : 1.8 + Math.random() * 3.0,
          alpha: 0.92,
          life: 0,
          maxLife:
            kind === "glint"
              ? 0.36 + Math.random() * 0.2
              : kind === "star"
                ? 0.68 + Math.random() * 0.35
                : 0.45 + Math.random() * 0.38,
          kind,
          color,
        });
      }
    };

    const isModalOpen = () =>
      Boolean(
        document.querySelector(
          '[aria-modal="true"], .academy-modal-backdrop, .global-search-backdrop',
        ),
      );

    const hasCardChrome = (el: HTMLElement): boolean => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") {
        return false;
      }
      if (parseFloat(style.opacity || "1") < 0.08) return false;
      const bg = style.backgroundColor;
      const hasBg = Boolean(
        bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)",
      );
      const borderW = parseFloat(style.borderTopWidth || "0");
      const hasShadow = Boolean(style.boxShadow && style.boxShadow !== "none");
      return hasBg || borderW >= 0.8 || hasShadow;
    };

    const isExcludedEl = (el: HTMLElement): boolean => {
      if (
        el.closest(
          '[aria-modal="true"], .academy-modal-backdrop, .global-search-backdrop, header, .site-header, .mobile-bottom-nav, .mobile-nav, footer, .winter-snow-page-layer',
        )
      ) {
        return true;
      }
      if (
        el.classList.contains("course-deck-card") &&
        !el.classList.contains("is-front") &&
        el.closest(".course-mobile-deck")
      ) {
        return true;
      }
      if (!el.matches(CARD_SELECTOR)) {
        const cls = el.className;
        if (typeof cls === "string") {
          if (
            /(-head$|-top$|-footer$|-copy$|-meta$|-actions$|-znachoks$|-media$|-skeleton-|-toolbar|-bar-fill|-bar-track)/.test(
              cls,
            ) &&
            !cls.includes("-hero-head")
          ) {
            return true;
          }
        }
      }
      return false;
    };

    const scanCards = () => {
      lastScanAt = performance.now();
      ensurePageLayerAttached();

      for (const [el, state] of cardMap) {
        if (!el.isConnected || isExcludedEl(el)) {
          state.svgEl?.remove();
          cardMap.delete(el);
        }
      }

      stacks = stacks.filter((st) => {
        const keep =
          st.routePath === currentRoute &&
          (!st.anchorCard || st.anchorCard.isConnected);
        if (!keep) {
          st.svgEl?.remove();
        }
        return keep;
      });

      const candidateSet = new Set<HTMLElement>();
      document.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach((el) => {
        candidateSet.add(el);
      });
      document
        .querySelectorAll<HTMLElement>(AUTO_CARD_CANDIDATE_SELECTOR)
        .forEach((el) => {
          candidateSet.add(el);
        });

      let addedOrKept = 0;
      for (const el of candidateSet) {
        if (addedOrKept >= 160) break;
        if (isExcludedEl(el)) continue;

        const rect = el.getBoundingClientRect();
        if (rect.width < 110 || rect.height < 42) continue;

        if (!cardMap.has(el)) {
          const isExplicit = el.matches(CARD_SELECTOR);
          if (!isExplicit && !hasCardChrome(el)) continue;
          const computed = window.getComputedStyle(el);
          const br = parseFloat(computed.borderTopLeftRadius || "16") || 16;
          cardMap.set(el, {
            el,
            clipParent: findClipParent(el),
            buckets: new Float32Array(BUCKET_COUNT),
            borderRadius: clamp(br, 6, 30),
            sparklePhase: Math.random() * Math.PI * 2,
            dirtyShape: false,
            svgEl: null,
            pathEl: null,
            lastRelX: NaN,
            lastRelY: NaN,
            lastW: 0,
            lastClipKey: "",
            lastThemeDark: null,
          });
        }
        addedOrKept++;
      }
    };

    routeSyncRef.current = (newPath: string) => {
      currentRoute = newPath;
      holdCandidate = null;
      if (rollingBall) {
        rollingBall = null;
        document.documentElement.classList.remove("is-snowball-rolling");
      }
      scanCards();
    };

    const getVisibleCardRects = (includeBufferForRender: boolean): CardRectInfo[] => {
      const headerEl = document.querySelector<HTMLElement>(".site-header");
      const headerBottom = headerEl
        ? Math.max(0, headerEl.getBoundingClientRect().bottom)
        : 0;
      const minTop = includeBufferForRender ? -160 : headerBottom + 2;
      const maxTop = includeBufferForRender ? height + 160 : height - 6;

      const list: CardRectInfo[] = [];
      for (const state of cardMap.values()) {
        const rect = state.el.getBoundingClientRect();
        if (
          rect.width < 110 ||
          rect.height < 42 ||
          rect.top < minTop ||
          rect.top > maxTop ||
          rect.right < 8 ||
          rect.left > width - 8
        ) {
          continue;
        }

        let clipLeft = Math.max(-40, rect.left);
        let clipRight = Math.min(width + 40, rect.right);
        if (state.clipParent && state.clipParent.isConnected) {
          const pRect = state.clipParent.getBoundingClientRect();
          clipLeft = Math.max(clipLeft, pRect.left);
          clipRight = Math.min(clipRight, pRect.right);
        }
        if (clipRight - clipLeft < 28) continue;

        list.push({
          state,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
          width: rect.width,
          clipLeft,
          clipRight,
        });
      }
      return list;
    };

    const getCardSnowHeightAtX = (card: CardRectInfo, x: number): number => {
      const t = clamp((x - card.left) / card.width, 0, 0.999);
      const exact = t * (BUCKET_COUNT - 1);
      const i0 = Math.floor(exact);
      const i1 = Math.min(BUCKET_COUNT - 1, i0 + 1);
      const f = exact - i0;
      return card.state.buckets[i0] * (1 - f) + card.state.buckets[i1] * f;
    };

    const getStackScreenGeometry = (stack: SnowmanStack) => {
      const hostRect = layerHost.getBoundingClientRect();
      let baseX = hostRect.left + stack.pageRelX;
      let baseY = hostRect.top + stack.pageRelY;
      let clipLeft = 0;
      let clipRight = width;
      let visible = true;

      if (stack.anchorCard) {
        if (!stack.anchorCard.isConnected) {
          visible = false;
        } else {
          const rect = stack.anchorCard.getBoundingClientRect();
          baseX =
            rect.left +
            clamp(stack.offsetX, 18, Math.max(20, rect.width - 18));
          baseY = rect.top + 1;
          clipLeft = Math.max(0, rect.left - 24);
          clipRight = Math.min(width, rect.right + 24);
          if (stack.clipParent && stack.clipParent.isConnected) {
            const pRect = stack.clipParent.getBoundingClientRect();
            clipLeft = Math.max(clipLeft, pRect.left);
            clipRight = Math.min(clipRight, pRect.right);
          }
          if (
            rect.top < -120 ||
            rect.top > height + 140 ||
            baseX < clipLeft ||
            baseX > clipRight
          ) {
            visible = false;
          }
        }
      } else {
        if (baseY < -120 || baseY > height + 140) {
          visible = false;
        }
      }

      const positions: Array<{ x: number; y: number; r: number }> = [];
      let currY = baseY;
      for (let i = 0; i < stack.balls.length; i++) {
        const r = stack.balls[i].radius;
        if (i === 0) {
          currY = baseY - r * 0.78;
        } else {
          const prevR = stack.balls[i - 1].radius;
          currY = currY - prevR * 0.78 - r * 0.78;
        }
        positions.push({ x: baseX, y: currY, r });
      }

      const last = positions[positions.length - 1];
      const nextSnapY = last ? last.y - last.r * 1.48 : baseY - 14;
      const topCenter = last ?? { x: baseX, y: baseY, r: 12 };
      const clearBadgeX = baseX + Math.max(22, (positions[0]?.r ?? 18) + 14);
      const clearBadgeY = topCenter.y - topCenter.r * 0.65;

      return {
        visible,
        baseX,
        baseY,
        clipLeft,
        clipRight,
        positions,
        nextSnapY,
        clearBadgeX,
        clearBadgeY,
      };
    };

    const syncCardSvgElement = (
      card: CardRectInfo,
      hostRect: DOMRect,
    ) => {
      const state = card.state;
      let maxH = 0;
      for (let i = 0; i < BUCKET_COUNT; i++) {
        if (state.buckets[i] > maxH) maxH = state.buckets[i];
      }

      if (maxH < 0.22) {
        if (state.svgEl) {
          state.svgEl.style.display = "none";
        }
        return;
      }

      if (!state.svgEl) {
        const svg = createSvgEl("svg");
        svg.setAttribute("class", "winter-card-snow-svg");
        svg.setAttribute("aria-hidden", "true");
        const path = createSvgEl("path");
        path.setAttribute("stroke-width", "1");
        svg.appendChild(path);
        pageLayer.appendChild(svg);
        state.svgEl = svg;
        state.pathEl = path;
        state.dirtyShape = true;
      }

      const svg = state.svgEl;
      const path = state.pathEl!;
      svg.style.display = "block";

      if (state.lastThemeDark !== isDark) {
        state.lastThemeDark = isDark;
        path.setAttribute(
          "fill",
          isDark ? "url(#ws-drift-dark)" : "url(#ws-drift-light)",
        );
        path.setAttribute(
          "stroke",
          isDark ? "rgba(176,236,255,0.48)" : "rgba(104,178,224,0.58)",
        );
      }

      const relX = card.left - hostRect.left;
      const relY = card.top - hostRect.top - CARD_SVG_TOP_PAD;

      if (
        !Number.isFinite(state.lastRelX) ||
        !Number.isFinite(state.lastRelY) ||
        Math.abs(relX - state.lastRelX) > 0.2 ||
        Math.abs(relY - state.lastRelY) > 0.2
      ) {
        svg.style.transform = `translate3d(${relX.toFixed(1)}px, ${relY.toFixed(1)}px, 0)`;
        state.lastRelX = relX;
        state.lastRelY = relY;
      }

      if (Math.abs(card.width - state.lastW) > 0.8) {
        state.lastW = card.width;
        svg.setAttribute("width", `${card.width.toFixed(1)}`);
        svg.setAttribute("height", `${CARD_SVG_HEIGHT}`);
        svg.setAttribute(
          "viewBox",
          `0 0 ${card.width.toFixed(1)} ${CARD_SVG_HEIGHT}`,
        );
        state.dirtyShape = true;
      }

      const leftClip = Math.max(0, card.clipLeft - card.left);
      const rightClip = Math.max(0, card.right - card.clipRight);
      const clipKey =
        leftClip > 0.5 || rightClip > 0.5
          ? `inset(-6px ${rightClip.toFixed(1)}px -6px ${leftClip.toFixed(1)}px)`
          : "";
      if (clipKey !== state.lastClipKey) {
        state.lastClipKey = clipKey;
        svg.style.clipPath = clipKey;
      }

      if (state.dirtyShape) {
        state.dirtyShape = false;
        const { d } = buildCardDriftPath(
          state.buckets,
          card.width,
          state.borderRadius,
        );
        path.setAttribute("d", d);
      }
    };

    const syncStackSvgElement = (
      stack: SnowmanStack,
      now: number,
      dt: number,
      hostRect: DOMRect,
    ) => {
      if (!stack.svgEl) {
        const svg = createSvgEl("svg");
        svg.setAttribute("class", "winter-snowman-svg");
        svg.setAttribute("width", `${SNOWMAN_SVG_W}`);
        svg.setAttribute("height", `${SNOWMAN_SVG_H}`);
        svg.setAttribute("viewBox", `0 0 ${SNOWMAN_SVG_W} ${SNOWMAN_SVG_H}`);
        pageLayer.appendChild(svg);
        stack.svgEl = svg;
        stack.dirtySvg = true;
      }

      const svg = stack.svgEl;
      let relX = stack.pageRelX;
      let relY = stack.pageRelY;
      let clipKey = "";

      if (stack.anchorCard) {
        if (!stack.anchorCard.isConnected) {
          svg.style.display = "none";
          return;
        }
        const rect = stack.anchorCard.getBoundingClientRect();
        const clampedOffsetX = clamp(
          stack.offsetX,
          18,
          Math.max(20, rect.width - 18),
        );
        relX = rect.left - hostRect.left + clampedOffsetX;
        relY = rect.top - hostRect.top + 1;

        if (stack.clipParent && stack.clipParent.isConnected) {
          const pRect = stack.clipParent.getBoundingClientRect();
          const baseScreenX = rect.left + clampedOffsetX;
          const svgLeftScreen = baseScreenX - SNOWMAN_ORIGIN_X;
          const svgRightScreen = svgLeftScreen + SNOWMAN_SVG_W;
          const leftCut = Math.max(0, pRect.left - svgLeftScreen);
          const rightCut = Math.max(0, svgRightScreen - pRect.right);
          if (leftCut > 0.5 || rightCut > 0.5) {
            clipKey = `inset(0px ${rightCut.toFixed(1)}px 0px ${leftCut.toFixed(1)}px)`;
          }
        }
      }

      svg.style.display = "block";

      if (stack.bounceAmp > 0.01) {
        stack.bouncePhase += dt * 16;
        stack.bounceAmp *= Math.pow(0.08, dt);
      } else {
        stack.bounceAmp = 0;
      }
      const squash =
        stack.bounceAmp > 0.01
          ? 1 - Math.sin(stack.bouncePhase) * stack.bounceAmp * 0.16
          : 1;
      const scaleX = 1 + (1 - squash) * 0.45;

      const svgX = relX - SNOWMAN_ORIGIN_X;
      const svgY = relY - SNOWMAN_ORIGIN_Y;

      if (
        !Number.isFinite(stack.lastRelX) ||
        !Number.isFinite(stack.lastRelY) ||
        Math.abs(svgX - stack.lastRelX) > 0.2 ||
        Math.abs(svgY - stack.lastRelY) > 0.2 ||
        stack.bounceAmp > 0.01
      ) {
        svg.style.transform = `translate3d(${svgX.toFixed(1)}px, ${svgY.toFixed(1)}px, 0) scale(${scaleX.toFixed(3)}, ${squash.toFixed(3)})`;
        stack.lastRelX = svgX;
        stack.lastRelY = svgY;
      }

      if (clipKey !== stack.lastClipKey) {
        stack.lastClipKey = clipKey;
        svg.style.clipPath = clipKey;
      }

      const showBadge =
        hoveredStackForBadge === stack.id || now - stack.lastTouchedAt < 3400;
      if (
        stack.dirtySvg ||
        stack.lastShowBadge !== showBadge ||
        stack.lastThemeDark !== isDark
      ) {
        stack.dirtySvg = false;
        stack.lastShowBadge = showBadge;
        stack.lastThemeDark = isDark;
        buildSnowmanSvgContent(svg, stack, isDark, showBadge);
      }
    };

    const scoopSnowFromCard = (
      card: CardRectInfo,
      x: number,
      radiusPx: number,
      strength: number,
      vxHint: number,
      vyHint: number,
      emitPuffs: boolean,
    ): number => {
      let totalScooped = 0;
      let hitX = x;
      let hitY = card.top;
      for (let b = 1; b < BUCKET_COUNT - 1; b++) {
        const bx = card.left + (b / (BUCKET_COUNT - 1)) * card.width;
        const dist = Math.abs(bx - x);
        if (dist > radiusPx) continue;
        const falloff = 1 - dist / radiusPx;
        const current = card.state.buckets[b];
        if (current <= 0.04) continue;
        const take = Math.min(current, strength * (0.45 + 0.55 * falloff));
        card.state.buckets[b] = Math.max(0, current - take);
        card.state.dirtyShape = true;
        totalScooped += take;
        hitX = bx;
        hitY = card.top - current * 0.5;
      }

      if (emitPuffs && totalScooped > 0.35) {
        const puffCount = clamp(Math.round(totalScooped * 1.15), 1, 5);
        spawnPuffs(hitX, hitY, puffCount, vxHint, vyHint, "puff");
      }
      return totalScooped;
    };

    const brushAtPoint = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      isTouch: boolean,
      cards: CardRectInfo[],
    ) => {
      const yPad = isTouch ? 26 : 22;
      const radiusPx = isTouch ? 34 : 28;
      const speed = Math.hypot(vx, vy);
      const strength = clamp(0.9 + speed * 0.015, 1.1, 4.6);

      for (const card of cards) {
        if (
          x >= card.clipLeft - 10 &&
          x <= card.clipRight + 10 &&
          y >= card.top - yPad &&
          y <= card.top + yPad
        ) {
          scoopSnowFromCard(
            card,
            x,
            radiusPx,
            strength,
            clamp(vx * 0.24, -65, 65),
            clamp(vy * 0.14 - 18, -55, 20),
            true,
          );
        }
      }
    };

    const syncSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width <= 760 ? 60 : 98;
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      } else {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true));
        }
      }
      scanCards();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const nowSec = now / 1000;

      if (now - lastScanAt > 900) {
        scanCards();
      } else {
        ensurePageLayerAttached();
      }

      const hostRect = layerHost.getBoundingClientRect();
      const renderCards = getVisibleCardRects(true);
      const landingCards = getVisibleCardRects(false);
      const modalBlocked = isModalOpen();

      ctx.clearRect(0, 0, width, height);

      // Transition hold candidate -> active rolling snowball
      if (holdCandidate && !rollingBall && !modalBlocked) {
        const delay = holdCandidate.isTouch
          ? HOLD_DELAY_TOUCH_MS
          : HOLD_DELAY_MOUSE_MS;
        const heldMs = now - holdCandidate.downAt;
        if (heldMs >= delay) {
          let initialR = holdCandidate.initialRadius;
          for (const card of landingCards) {
            if (
              holdCandidate.currentX >= card.clipLeft &&
              holdCandidate.currentX <= card.clipRight &&
              Math.abs(holdCandidate.currentY - card.top) <= 30
            ) {
              const scooped = scoopSnowFromCard(
                card,
                holdCandidate.currentX,
                22,
                3.5,
                0,
                -14,
                true,
              );
              initialR = Math.max(initialR, 8.2 + Math.min(4.5, scooped * 0.45));
            }
          }

          if (holdCandidate.sourceStackId !== null) {
            const stIdx = stacks.findIndex(
              (s) => s.id === holdCandidate?.sourceStackId,
            );
            if (stIdx >= 0) {
              const st = stacks[stIdx];
              const popped = st.balls.pop();
              if (popped) initialR = popped.radius;
              st.dirtySvg = true;
              if (st.balls.length === 0) {
                st.svgEl?.remove();
                stacks.splice(stIdx, 1);
              }
            }
          }

          rollingBall = {
            pointerId: holdCandidate.pointerId,
            isTouch: holdCandidate.isTouch,
            x: holdCandidate.currentX,
            y: holdCandidate.currentY,
            prevX: holdCandidate.currentX,
            prevY: holdCandidate.currentY,
            radius: clamp(initialR, 8, MAX_BALL_RADIUS),
            rollAngle: 0,
            hoveredStackId: null,
            snapX: holdCandidate.currentX,
            snapY: holdCandidate.currentY,
            hasSnapTarget: false,
          };
          holdCandidate = null;
          suppressNextClickUntil = now + 450;
          document.documentElement.classList.add("is-snowball-rolling");
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
              navigator.vibrate(10);
            } catch {
              // ignore
            }
          }
        }
      }

      // Sync card-locked snow drift SVGs inside <main>
      for (const card of renderCards) {
        syncCardSvgElement(card, hostRect);
      }

      // Sync card-locked / page-locked snowman SVGs inside <main>
      for (const stack of stacks) {
        syncStackSvgElement(stack, now, dt, hostRect);

        // Draw magnetic snap ring preview on fixed canvas while rolling a snowball nearby
        if (rollingBall && stack.balls.length < 3) {
          const geom = getStackScreenGeometry(stack);
          if (!geom.visible) continue;
          const dist = Math.hypot(
            rollingBall.x - geom.baseX,
            rollingBall.y - geom.nextSnapY,
          );
          if (dist < 115) {
            const isLocked = rollingBall.hoveredStackId === stack.id;
            const previewR =
              stack.balls.length === 1
                ? clamp(
                    Math.min(rollingBall.radius, stack.balls[0].radius * 0.84),
                    11,
                    22,
                  )
                : clamp(
                    Math.min(rollingBall.radius, stack.balls[1].radius * 0.8),
                    9,
                    17,
                  );
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([4, 4]);
            ctx.arc(geom.baseX, geom.nextSnapY, previewR, 0, Math.PI * 2);
            ctx.strokeStyle = isLocked
              ? isDark
                ? "#5ce1ff"
                : "#0284c7"
              : isDark
                ? "rgba(186, 230, 253, 0.58)"
                : "rgba(56, 146, 200, 0.58)";
            ctx.lineWidth = isLocked ? 2 : 1.3;
            ctx.fillStyle = isLocked
              ? isDark
                ? "rgba(92, 225, 255, 0.2)"
                : "rgba(56, 189, 248, 0.18)"
              : "transparent";
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Draw hold progress ring while pressing
      if (holdCandidate && !rollingBall) {
        const delay = holdCandidate.isTouch
          ? HOLD_DELAY_TOUCH_MS
          : HOLD_DELAY_MOUSE_MS;
        const pct = clamp((now - holdCandidate.downAt) / delay, 0, 1);
        ctx.save();
        ctx.beginPath();
        ctx.arc(
          holdCandidate.currentX,
          holdCandidate.currentY,
          18,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * pct,
        );
        ctx.strokeStyle = isDark ? "#7dd3fc" : "#0284c7";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw falling snowflakes (gradually landing on cards!)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const prevY = f.y;

        if (!reduceMotion) {
          f.y += f.speedY * dt;
          f.x +=
            (f.speedX + Math.sin(nowSec * f.swayFreq + f.phase) * f.swayAmp) *
            dt;
          f.rotation += f.rotSpeed * dt;

          if (f.x > width + 20) f.x = -16;
          if (f.x < -20) f.x = width + 16;

          if (rollingBall && !modalBlocked) {
            const distBall = Math.hypot(
              f.x - rollingBall.x,
              f.y - rollingBall.y,
            );
            if (distBall <= rollingBall.radius + 12) {
              rollingBall.radius = Math.min(
                MAX_BALL_RADIUS,
                rollingBall.radius + 0.45,
              );
              flakes[i] = createFlake(false);
              continue;
            }
          }

          let landed = false;
          if (!modalBlocked && prevY <= f.y) {
            for (let c = 0; c < landingCards.length; c++) {
              const card = landingCards[c];
              if (f.x < card.clipLeft + 8 || f.x > card.clipRight - 8) {
                continue;
              }
              const currH = getCardSnowHeightAtX(card, f.x);
              const surfaceY = card.top + 1.5 - currH;
              if (prevY <= surfaceY + 2 && f.y >= surfaceY - 1) {
                const passChance = currH < 2.2 ? 0.28 : 0.44;
                if (
                  currH >= MAX_CARD_SNOW - 0.3 ||
                  Math.random() < passChance
                ) {
                  continue;
                }
                const t = clamp((f.x - card.left) / card.width, 0, 0.999);
                const idx = clamp(
                  Math.round(t * (BUCKET_COUNT - 1)),
                  1,
                  BUCKET_COUNT - 2,
                );
                const room = Math.max(
                  0.12,
                  1 - card.state.buckets[idx] / (MAX_CARD_SNOW + 1.5),
                );
                const deposit = (f.crystal ? 1.5 : 1.02) * room;
                card.state.buckets[idx] = Math.min(
                  MAX_CARD_SNOW,
                  card.state.buckets[idx] + deposit * 0.64,
                );
                if (idx > 1) {
                  card.state.buckets[idx - 1] = Math.min(
                    MAX_CARD_SNOW,
                    card.state.buckets[idx - 1] + deposit * 0.18,
                  );
                }
                if (idx < BUCKET_COUNT - 2) {
                  card.state.buckets[idx + 1] = Math.min(
                    MAX_CARD_SNOW,
                    card.state.buckets[idx + 1] + deposit * 0.18,
                  );
                }
                card.state.dirtyShape = true;

                spawnPuffs(f.x, surfaceY, 1, 0, -4, "glint");
                flakes[i] = createFlake(false);
                landed = true;
                break;
              }
            }
          }
          if (landed) continue;

          if (f.y > height + 18) {
            flakes[i] = createFlake(false);
            continue;
          }
        }

        if (f.crystal) {
          const stroke = isDark
            ? f.tint === "ice"
              ? `rgba(176, 236, 255, ${f.alpha})`
              : `rgba(255, 255, 255, ${f.alpha})`
            : f.tint === "ice"
              ? `rgba(68, 162, 220, ${Math.min(0.8, f.alpha * 0.92)})`
              : `rgba(255, 255, 255, ${Math.min(0.95, f.alpha + 0.12)})`;
          const glow = isDark
            ? "rgba(126, 228, 255, 0.45)"
            : "rgba(56, 152, 204, 0.36)";
          drawCrystal(ctx, f.x, f.y, f.radius, f.rotation, stroke, glow);
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          if (isDark) {
            ctx.fillStyle =
              f.tint === "ice"
                ? `rgba(184, 238, 255, ${f.alpha})`
                : `rgba(255, 255, 255, ${f.alpha})`;
            ctx.shadowColor = "rgba(116, 222, 255, 0.45)";
            ctx.shadowBlur = f.radius * 2.2;
          } else {
            ctx.fillStyle =
              f.tint === "ice"
                ? `rgba(110, 188, 234, ${f.alpha * 0.78})`
                : `rgba(255, 255, 255, ${Math.min(0.96, f.alpha + 0.14)})`;
            ctx.shadowColor = "rgba(56, 146, 198, 0.36)";
            ctx.shadowBlur = f.radius * 2;
          }
          ctx.fill();
          ctx.restore();
        }
      }

      // Active rolling snowball drawn smoothly at cursor/finger
      if (rollingBall) {
        if (rollingBall.hasSnapTarget && rollingBall.hoveredStackId === null) {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(
            rollingBall.snapX,
            rollingBall.snapY,
            rollingBall.radius * 0.95,
            5,
            0,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = isDark
            ? "rgba(92, 225, 255, 0.24)"
            : "rgba(14, 165, 233, 0.22)";
          ctx.fill();
          ctx.restore();
        }

        drawSnowballSphereCanvas(
          ctx,
          rollingBall.x,
          rollingBall.y,
          rollingBall.radius,
          isDark,
          rollingBall.rollAngle,
        );
      }

      // Update & draw snow puff/sparkle particles
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          puffs.splice(i, 1);
          continue;
        }
        const progress = p.life / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.kind === "glint" ? 28 : 185) * dt;
        const alpha = (1 - progress) * p.alpha;

        ctx.save();
        if (p.kind === "star") {
          ctx.fillStyle = p.color ?? (isDark ? "#7dd3fc" : "#0284c7");
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(progress * 4);
          ctx.fillRect(-p.radius * 0.5, -p.radius * 0.5, p.radius, p.radius);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * (1 - progress * 0.35), 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(224, 247, 255, ${alpha})`
            : `rgba(255, 255, 255, ${alpha})`;
          ctx.shadowColor = isDark
            ? "rgba(92, 225, 255, 0.35)"
            : "rgba(74, 168, 224, 0.32)";
          ctx.shadowBlur = 4;
          ctx.fill();
        }
        ctx.restore();
      }

      if (!reduceMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      window.cancelAnimationFrame(rafId);
      lastTime = performance.now();
      renderFrame(lastTime);
    };

    const findStackHit = (x: number, y: number, extraPad: number) => {
      for (let i = stacks.length - 1; i >= 0; i--) {
        const st = stacks[i];
        const geom = getStackScreenGeometry(st);
        if (!geom.visible) continue;

        if (Math.hypot(x - geom.clearBadgeX, y - geom.clearBadgeY) <= 17) {
          return { stack: st, hitClear: true, topRadius: 12 };
        }

        for (let b = geom.positions.length - 1; b >= 0; b--) {
          const p = geom.positions[b];
          if (Math.hypot(x - p.x, y - p.y) <= p.r + extraPad) {
            return {
              stack: st,
              hitClear: false,
              topRadius: geom.positions[geom.positions.length - 1].r,
            };
          }
        }
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (isModalOpen()) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const x = e.clientX;
      const y = e.clientY;
      const isTouch = e.pointerType !== "mouse";
      if (isTouch) activeTouchIds.add(e.pointerId);

      // 1) Hit placed snowball / snowman or melt badge
      const hit = findStackHit(x, y, isTouch ? 18 : 10);
      if (hit) {
        hit.stack.lastTouchedAt = performance.now();
        if (hit.hitClear) {
          const geom = getStackScreenGeometry(hit.stack);
          const origin = geom.positions[0] ?? { x, y };
          spawnPuffs(origin.x, origin.y - 12, 22, 0, -40, "puff");
          hit.stack.svgEl?.remove();
          stacks = stacks.filter((s) => s.id !== hit.stack.id);
          suppressNextClickUntil = performance.now() + 400;
          e.preventDefault();
          e.stopPropagation();
          return;
        }

        if (hit.stack.balls.length >= 3) {
          hit.stack.bounceAmp = 1;
          hit.stack.bouncePhase = 0;
          const head = getStackScreenGeometry(hit.stack).positions[2];
          if (head) {
            spawnPuffs(head.x, head.y - head.r, 6, 0, -24, "star");
          }
          suppressNextClickUntil = performance.now() + 300;
          e.stopPropagation();
          return;
        }

        holdCandidate = {
          pointerId: e.pointerId,
          isTouch,
          startX: x,
          startY: y,
          currentX: x,
          currentY: y,
          downAt: performance.now(),
          sourceStackId: hit.stack.id,
          initialRadius: hit.topRadius,
        };
        e.stopPropagation();
        return;
      }

      if (
        target.closest(
          "input, textarea, select, option, button, .site-header, .mobile-bottom-nav, .mobile-nav",
        )
      ) {
        return;
      }

      // 2) Hit a tracked card's snow top ridge
      const cards = getVisibleCardRects(false);
      for (const card of cards) {
        if (
          x >= card.clipLeft - 6 &&
          x <= card.clipRight + 6 &&
          y >= card.top - 26 &&
          y <= card.top + 30
        ) {
          if (
            y <= card.top + 14 &&
            card.state.el.classList.contains("course-marquee-card") &&
            getCardSnowHeightAtX(card, x) >= 0.35
          ) {
            e.stopPropagation();
          }
          holdCandidate = {
            pointerId: e.pointerId,
            isTouch,
            startX: x,
            startY: y,
            currentX: x,
            currentY: y,
            downAt: performance.now(),
            sourceStackId: null,
            initialRadius: 8.2,
          };
          return;
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isModalOpen()) return;
      const x = e.clientX;
      const y = e.clientY;
      const now = performance.now();
      const dtMove = Math.max(0.008, (now - lastMousePos.time) / 1000);
      const isTouch = e.pointerType !== "mouse";

      if (!isTouch && !rollingBall) {
        const hoverHit = findStackHit(x, y, 24);
        hoveredStackForBadge = hoverHit ? hoverHit.stack.id : null;
      }

      if (rollingBall && e.pointerId === rollingBall.pointerId) {
        const dx = x - rollingBall.x;
        const dy = y - rollingBall.y;
        const dist = Math.hypot(dx, dy);

        rollingBall.prevX = rollingBall.x;
        rollingBall.prevY = rollingBall.y;
        rollingBall.x = x;
        rollingBall.y = y;
        rollingBall.rollAngle += dist / Math.max(8, rollingBall.radius);

        const cards = getVisibleCardRects(false);
        let scoopedTotal = 0;
        for (const card of cards) {
          if (
            x >= card.clipLeft - 14 &&
            x <= card.clipRight + 14 &&
            Math.abs(y - card.top) <= rollingBall.radius + 26
          ) {
            scoopedTotal += scoopSnowFromCard(
              card,
              x,
              rollingBall.radius + 16,
              3.2,
              -dx * 1.4,
              -14,
              dist > 3,
            );
          }
        }

        if (dist > 0.5) {
          const cardGrowth = scoopedTotal * 0.34;
          const packGrowth = Math.min(0.45, dist * 0.024);
          rollingBall.radius = Math.min(
            MAX_BALL_RADIUS,
            rollingBall.radius + cardGrowth + packGrowth,
          );
          if (dist > 6 && Math.random() < 0.45) {
            spawnPuffs(
              x,
              y + rollingBall.radius * 0.65,
              1,
              -dx * 2,
              -10,
              "puff",
            );
          }
        }

        let bestStackId: number | null = null;
        let bestDist = 72;
        for (const st of stacks) {
          if (st.balls.length >= 3) continue;
          const geom = getStackScreenGeometry(st);
          if (!geom.visible) continue;
          const d = Math.hypot(x - geom.baseX, y - geom.nextSnapY);
          if (d < bestDist) {
            bestDist = d;
            bestStackId = st.id;
          }
        }
        rollingBall.hoveredStackId = bestStackId;

        if (bestStackId === null) {
          let foundSnap = false;
          for (const card of cards) {
            if (
              x >= card.clipLeft + 10 &&
              x <= card.clipRight - 10 &&
              y >= card.top - 52 &&
              y <= card.top + 48
            ) {
              rollingBall.snapX = x;
              rollingBall.snapY = card.top + 1;
              foundSnap = true;
              break;
            }
          }
          rollingBall.hasSnapTarget = foundSnap;
        } else {
          rollingBall.hasSnapTarget = true;
        }
        return;
      }

      if (holdCandidate && e.pointerId === holdCandidate.pointerId) {
        holdCandidate.currentX = x;
        holdCandidate.currentY = y;
        if (Math.hypot(x - holdCandidate.startX, y - holdCandidate.startY) > 15) {
          holdCandidate = null;
        }
      }

      if (!isTouch || activeTouchIds.has(e.pointerId)) {
        const vx = lastMousePos.time > 0 ? (x - lastMousePos.x) / dtMove : 0;
        const vy = lastMousePos.time > 0 ? (y - lastMousePos.y) / dtMove : 0;
        const moved = Math.hypot(x - lastMousePos.x, y - lastMousePos.y);
        if (moved >= 2 && moved < 260) {
          if (
            !isTouch ||
            Math.abs(x - lastMousePos.x) >= Math.abs(y - lastMousePos.y) * 0.85
          ) {
            const cards = getVisibleCardRects(false);
            brushAtPoint(x, y, vx, vy, isTouch, cards);
          }
        }
      }

      lastMousePos = { x, y, time: now };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (rollingBall) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (rollingBall || performance.now() < suppressNextClickUntil) {
        e.stopPropagation();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (holdCandidate || rollingBall) {
        e.preventDefault();
      }
    };

    const finalizeRollingBall = () => {
      document.documentElement.classList.remove("is-snowball-rolling");
      if (!rollingBall) return;
      const ball = rollingBall;
      rollingBall = null;
      suppressNextClickUntil = performance.now() + 380;

      // 1) Snap onto existing incomplete snowman stack
      if (ball.hoveredStackId !== null) {
        const targetStack = stacks.find((s) => s.id === ball.hoveredStackId);
        if (targetStack && targetStack.balls.length < 3) {
          const prevR = targetStack.balls[targetStack.balls.length - 1].radius;
          const nextR =
            targetStack.balls.length === 1
              ? clamp(Math.min(ball.radius, prevR * 0.85), 11, 22)
              : clamp(Math.min(ball.radius, prevR * 0.82), 9, 17);
          targetStack.balls.push({ radius: nextR });
          targetStack.bounceAmp = 1;
          targetStack.bouncePhase = 0;
          targetStack.lastTouchedAt = performance.now();
          targetStack.dirtySvg = true;

          const geom = getStackScreenGeometry(targetStack);
          const topBall = geom.positions[geom.positions.length - 1];
          if (topBall) {
            if (targetStack.balls.length >= 3) {
              spawnPuffs(
                topBall.x,
                topBall.y - 6,
                18,
                0,
                -35,
                "star",
                targetStack.scarfColor,
              );
              spawnPuffs(topBall.x, topBall.y, 10, 0, -25, "puff");
              const bonusRes = grantSnowmanBonusRun();
              if (bonusRes.granted && auth.currentUser) {
                syncWinterGameWalletToFirestore(bonusRes.wallet).catch(() => {});
              }
              window.dispatchEvent(new CustomEvent(SNOWMAN_BUILT_EVENT));
            } else {
              spawnPuffs(topBall.x, topBall.y, 7, 0, -18, "puff");
            }
          }
          return;
        }
      }

      // 2) Anchor onto nearest card top edge (always attached to card or document scroll coords!)
      const cards = getVisibleCardRects(false);
      let bestCard: CardRectInfo | null = null;
      let bestScore = Infinity;
      for (const card of cards) {
        if (ball.x >= card.clipLeft + 6 && ball.x <= card.clipRight - 6) {
          const dyTop = Math.abs(ball.y - card.top);
          const insideCard =
            ball.y >= card.top - 72 && ball.y <= card.bottom + 24;
          if (insideCard && dyTop < bestScore) {
            bestScore = dyTop;
            bestCard = card;
          }
        }
      }

      const hostRect = layerHost.getBoundingClientRect();
      const palette = SCARF_PALETTES[nextStackId % SCARF_PALETTES.length];
      const baseRadius = clamp(ball.radius, 11, MAX_BALL_RADIUS);

      if (bestCard) {
        stacks.push({
          id: nextStackId++,
          routePath: currentRoute,
          anchorCard: bestCard.state.el,
          clipParent: bestCard.state.clipParent,
          offsetX: clamp(
            ball.x - bestCard.left,
            18,
            Math.max(20, bestCard.width - 18),
          ),
          pageRelX: ball.x - hostRect.left,
          pageRelY: bestCard.top - hostRect.top + 1,
          balls: [{ radius: baseRadius }],
          hatStyle: nextStackId % 2 === 0 ? "tophat" : "beanie",
          scarfColor: palette.main,
          scarfStripe: palette.stripe,
          bounceAmp: 0.85,
          bouncePhase: 0,
          wavePhase: Math.random() * Math.PI * 2,
          lastTouchedAt: performance.now(),
          dirtySvg: true,
          svgEl: null,
          lastRelX: NaN,
          lastRelY: NaN,
          lastClipKey: "",
          lastShowBadge: false,
          lastThemeDark: null,
        });
        spawnPuffs(ball.x, bestCard.top, 6, 0, -16, "puff");
      } else {
        // Anchor cleanly in page/document coordinates so it scrolls with the page and never sticks to screen bottom!
        stacks.push({
          id: nextStackId++,
          routePath: currentRoute,
          anchorCard: null,
          clipParent: null,
          offsetX: 0,
          pageRelX: ball.x - hostRect.left,
          pageRelY: ball.y - hostRect.top + baseRadius * 0.72,
          balls: [{ radius: baseRadius }],
          hatStyle: nextStackId % 2 === 0 ? "tophat" : "beanie",
          scarfColor: palette.main,
          scarfStripe: palette.stripe,
          bounceAmp: 0.85,
          bouncePhase: 0,
          wavePhase: Math.random() * Math.PI * 2,
          lastTouchedAt: performance.now(),
          dirtySvg: true,
          svgEl: null,
          lastRelX: NaN,
          lastRelY: NaN,
          lastClipKey: "",
          lastShowBadge: false,
          lastThemeDark: null,
        });
        spawnPuffs(ball.x, ball.y, 6, 0, -16, "puff");
      }

      if (stacks.length > MAX_STACKS) {
        const removed = stacks.shift();
        removed?.svgEl?.remove();
      }
    };

    const handlePointerUpOrCancel = (e: PointerEvent) => {
      activeTouchIds.delete(e.pointerId);
      if (holdCandidate && e.pointerId === holdCandidate.pointerId) {
        holdCandidate = null;
      }
      if (rollingBall && e.pointerId === rollingBall.pointerId) {
        finalizeRollingBall();
      } else {
        document.documentElement.classList.remove("is-snowball-rolling");
      }
    };

    const handleCaptureClick = (e: MouseEvent) => {
      if (performance.now() < suppressNextClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        suppressNextClickUntil = 0;
      }
    };

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (reduceMotion) renderFrame(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const domObserver = new MutationObserver(() => {
      if (performance.now() - lastScanAt > 300) {
        scanCards();
      }
    });
    domObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    const handleVisibility = () => {
      if (!document.hidden && !reduceMotion) {
        startLoop();
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reduceMotion = e.matches;
      startLoop();
    };

    syncSize();
    startLoop();

    window.addEventListener("resize", syncSize);
    window.addEventListener("pointerdown", handlePointerDown, { capture: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUpOrCancel, {
      capture: true,
    });
    window.addEventListener("pointercancel", handlePointerUpOrCancel, {
      capture: true,
    });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { capture: true });
    window.addEventListener("dragstart", handleDragStart, { capture: true });
    window.addEventListener("click", handleCaptureClick, { capture: true });
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      document.documentElement.classList.remove("is-snowball-rolling");
      window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      domObserver.disconnect();
      pageLayer.remove();
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUpOrCancel, {
        capture: true,
      });
      window.removeEventListener("pointercancel", handlePointerUpOrCancel, {
        capture: true,
      });
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd, { capture: true });
      window.removeEventListener("dragstart", handleDragStart, {
        capture: true,
      });
      window.removeEventListener("click", handleCaptureClick, { capture: true });
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, [pathname]);

  if (pathname === "/winter-game") {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      className="winter-snow-canvas"
      aria-hidden="true"
    />
  );
}
