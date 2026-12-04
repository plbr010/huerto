/**
 * Original pose illustrations for exercises, drawn in code. Each exercise gets a figure in
 * the real start and end positions of its movement (start ghosted, end solid, arrow for the
 * direction), plus the equipment it lists (chair, wall, step, mat, dumbbells, band, towel).
 *
 * Skeleton angles are absolute, in degrees: 0 points straight down, 90 points forward (+x),
 * 180 points up, -90 points backward. The trunk angle is the lean from vertical (0 = upright,
 * 90 = horizontal with the head forward, -90 = lying with the head backward).
 */
import type { Exercise } from "../schema";

type Limb = [number, number]; // [upper segment angle, lower segment angle]
interface Pose {
  hip: [number, number];
  t: number;
  a1: Limb;
  a2: Limb;
  l1: Limb;
  l2: Limb;
  /** Foot angle overrides (absolute); default is shin + 90 (toes forward). */
  f1?: number;
  f2?: number;
  /** Spine bend: + arches the back (belly down), - rounds it. */
  bend?: number;
  head?: number;
}
type Prop = "chair" | "chairBehind" | "wall" | "wallFront" | "step" | "mat" | "door" | "couch" | "stairs";
interface Spec {
  frames: Pose[];
  props?: Prop[];
  db?: 1 | 2;
  band?: "hands" | "knees" | "feet" | "anchorFront" | "anchorHigh" | "anchorSide";
  towel?: boolean;
  arrow?: "w1" | "f1" | "f2" | "k1" | "k2" | "hip" | "sh" | "w2" | "circle";
  front?: boolean;
}

const L = { trunk: 84, neck: 30, ua: 44, fa: 42, th: 54, sh: 52, foot: 17 };
const rad = (d: number) => (d * Math.PI) / 180;
const step = (p: [number, number], ang: number, len: number): [number, number] => [p[0] + Math.sin(rad(ang)) * len, p[1] + Math.cos(rad(ang)) * len];
const f1 = (n: number) => Math.round(n * 10) / 10;

function joints(p: Pose) {
  const hip = p.hip;
  const sh = step(hip, 180 - p.t, L.trunk);
  const head = step(sh, 180 - p.t - (p.head ?? 0), L.neck);
  const e1 = step(sh, p.a1[0], L.ua), w1 = step(e1, p.a1[1], L.fa);
  const e2 = step(sh, p.a2[0], L.ua), w2 = step(e2, p.a2[1], L.fa);
  const k1 = step(hip, p.l1[0], L.th), a1 = step(k1, p.l1[1], L.sh);
  const k2 = step(hip, p.l2[0], L.th), a2 = step(k2, p.l2[1], L.sh);
  const t1 = step(a1, p.f1 ?? p.l1[1] + 90, L.foot), t2 = step(a2, p.f2 ?? p.l2[1] + 90, L.foot);
  return { hip, sh, head, e1, w1, e2, w2, k1, a1, k2, a2, t1, t2 };
}

const NEAR = "#1f4a33", FAR = "#86a993", SKIN = "#e8b48a";
function figure(p: Pose, ghost: boolean, front: boolean, db: 0 | 1 | 2): string {
  const j = joints(p);
  const line = (pts: [number, number][], c: string, w: number) => `<polyline points="${pts.map((q) => `${f1(q[0])},${f1(q[1])}`).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const far = front ? NEAR : FAR;
  const mid: [number, number] = [(j.hip[0] + j.sh[0]) / 2, (j.hip[1] + j.sh[1]) / 2];
  const bend = p.bend ?? 0;
  const ang = rad(p.t + 90);
  const ctrl: [number, number] = [mid[0] + Math.sin(ang) * bend, mid[1] + Math.cos(ang) * bend];
  const dumbbell = (w: [number, number], e: [number, number]) => {
    const a = Math.atan2(w[1] - e[1], w[0] - e[0]) + Math.PI / 2;
    const dx = Math.cos(a) * 13, dy = Math.sin(a) * 13;
    return `<line x1="${f1(w[0] - dx)}" y1="${f1(w[1] - dy)}" x2="${f1(w[0] + dx)}" y2="${f1(w[1] + dy)}" stroke="#4a4f57" stroke-width="5" stroke-linecap="round"/><circle cx="${f1(w[0] - dx)}" cy="${f1(w[1] - dy)}" r="7" fill="#4a4f57"/><circle cx="${f1(w[0] + dx)}" cy="${f1(w[1] + dy)}" r="7" fill="#4a4f57"/>`;
  };
  let s = "";
  s += line([j.hip, j.k2, j.a2, j.t2], far, 15) + line([j.sh, j.e2, j.w2], far, 13);
  if (db === 2) s += dumbbell(j.w2, j.e2);
  s += `<path d="M${f1(j.hip[0])} ${f1(j.hip[1])} Q${f1(ctrl[0])} ${f1(ctrl[1])} ${f1(j.sh[0])} ${f1(j.sh[1])}" stroke="${NEAR}" stroke-width="26" fill="none" stroke-linecap="round"/>`;
  s += line([j.sh, j.head], NEAR, 10);
  s += `<circle cx="${f1(j.head[0])}" cy="${f1(j.head[1])}" r="17" fill="${SKIN}" stroke="${NEAR}" stroke-width="3"/>`;
  s += line([j.hip, j.k1, j.a1, j.t1], NEAR, 15) + line([j.sh, j.e1, j.w1], NEAR, 13);
  s += `<circle cx="${f1(j.w1[0])}" cy="${f1(j.w1[1])}" r="6" fill="${SKIN}"/><circle cx="${f1(j.w2[0])}" cy="${f1(j.w2[1])}" r="6" fill="${SKIN}"/>`;
  if (db >= 1) s += dumbbell(j.w1, j.e1);
  return `<g opacity="${ghost ? 0.25 : 1}">${s}</g>`;
}

const FLOOR = 332;
function props(list: Prop[]): string {
  let s = "";
  for (const p of list) {
    if (p === "mat") s += `<rect x="90" y="${FLOOR - 4}" width="460" height="10" rx="5" fill="#7fb3a1"/>`;
    if (p === "chair" || p === "chairBehind") {
      const x = p === "chair" ? 218 : 222;
      s += `<g fill="none" stroke="#9a6b45" stroke-width="7" stroke-linecap="round"><path d="M${x} ${FLOOR} V255 H${x + 80} V${FLOOR}"/><path d="M${x} 255 V165"/></g><rect x="${x - 4}" y="248" width="90" height="12" rx="4" fill="#b78452"/>`;
    }
    if (p === "wall") s += `<rect x="196" y="60" width="18" height="${FLOOR - 60}" fill="#d7cfc0"/>`;
    if (p === "wallFront") s += `<rect x="470" y="60" width="18" height="${FLOOR - 60}" fill="#d7cfc0"/>`;
    if (p === "door") s += `<rect x="440" y="70" width="70" height="${FLOOR - 70}" fill="none" stroke="#c9b89a" stroke-width="12"/>`;
    if (p === "step") s += `<rect x="330" y="${FLOOR - 42}" width="120" height="42" rx="6" fill="#c9b89a"/>`;
    if (p === "stairs") s += `<path d="M300 ${FLOOR} V${FLOOR - 36} H360 V${FLOOR - 72} H420 V${FLOOR - 108} H520 V${FLOOR}Z" fill="#c9b89a"/>`;
    if (p === "couch") s += `<rect x="120" y="230" width="120" height="${FLOOR - 230}" rx="14" fill="#b9a7c9"/><rect x="110" y="200" width="40" height="${FLOOR - 200}" rx="12" fill="#a893bb"/>`;
  }
  return s;
}

// Building blocks -------------------------------------------------------------------
const P = (hip: [number, number], t: number, a1: Limb, a2: Limb, l1: Limb, l2: Limb, x: Partial<Pose> = {}): Pose => ({ hip, t, a1, a2, l1, l2, ...x });
const STAND = P([320, 226], 0, [8, 14], [-6, 4], [2, 0], [-2, 0]);
const standArms = (a1: Limb, a2: Limb = a1, x: Partial<Pose> = {}) => ({ ...STAND, a1, a2, ...x });
const SQUAT = P([292, 268], 32, [80, 88], [76, 86], [82, -14], [78, -16]);
const HINGE = P([300, 228], 72, [2, 0], [-2, -2], [10, -4], [6, -6]);
const SUPINE_KNEES = P([330, 320], -90, [92, 92], [90, 90], [140, 20], [135, 18], { f1: 100, f2: 100 });
const SUPINE_FLAT = P([330, 322], -90, [92, 92], [90, 90], [90, 90], [92, 92], { f1: 180, f2: 180 });
const PRONE = P([300, 322], 90, [-88, -88], [-90, -90], [-90, -90], [-92, -92], { f1: 0, f2: 0 });
const QUAD = P([262, 250], 90, [0, 0], [2, 2], [0, -90], [2, -90], { f1: 0, f2: 0 });
const PLANK = P([280, 270], 98, [0, 0], [2, 2], [-80, -80], [-82, -82], { f1: 10, f2: 10 });
const FOREARM_PLANK = P([280, 296], 94, [0, 90], [2, 92], [-84, -84], [-86, -86], { f1: 10, f2: 10 });
const SIDE_LYING = P([330, 318], -90, [100, 60], [-150, -100], [92, 92], [90, 90], { f1: 180, f2: 180 });
const SEATED_LONG = P([290, 318], -8, [60, 90], [55, 85], [90, 90], [92, 92], { f1: 180, f2: 180 });
const CHAIR_SIT = P([272, 250], 4, [40, 20], [30, 15], [88, 2], [86, 0]);
const KNEEL = P([300, 276], 0, [10, 8], [-8, -4], [0, -90], [2, -90], { f1: 0, f2: 0 });
const LUNGE = P([318, 262], 2, [10, 10], [-10, -6], [70, -4], [-40, -86], { f2: 0 });
const FRONT = (hip: [number, number], a1: Limb, a2: Limb, l1: Limb, l2: Limb, x: Partial<Pose> = {}) => P(hip, 0, a1, a2, l1, l2, x);
const FSTAND = FRONT([320, 226], [20, 10], [-20, -10], [8, 2], [-8, -2], { f1: 90, f2: -90 });

const SPECS: Record<string, Spec> = {
  "sit-to-stand": { frames: [CHAIR_SIT, { ...STAND, hip: [300, 226], a1: [150, 120], a2: [150, 120] }], props: ["chair"], arrow: "hip" },
  "bodyweight-squat": { frames: [standArms([88, 90], [86, 88]), SQUAT], arrow: "hip" },
  "wide-stance-squat": { frames: [FRONT([320, 236], [150, 200], [-150, -200], [30, 0], [-30, 0], { f1: 90, f2: -90 }), FRONT([320, 280], [150, 200], [-150, -200], [70, -10], [-70, 10], { f1: 90, f2: -90 })], front: true, arrow: "hip" },
  "goblet-squat": { frames: [standArms([30, 160], [25, 160]), { ...SQUAT, a1: [40, 170], a2: [36, 168] }], db: 1, arrow: "hip" },
  "split-squat": { frames: [P([318, 236], 2, [10, 10], [-10, -6], [30, 0], [-30, -40]), LUNGE], arrow: "hip" },
  "reverse-lunge": { frames: [STAND, LUNGE], arrow: "f2" },
  "forward-lunge": { frames: [STAND, { ...LUNGE, hip: [345, 262] }], arrow: "f1" },
  "lateral-lunge": { frames: [FSTAND, FRONT([300, 262], [150, 200], [-150, -200], [-62, 10], [-140, -20], { t: -8, f1: -90, f2: 90 })], front: true, arrow: "f2" },
  "curtsy-lunge": { frames: [FSTAND, FRONT([320, 262], [40, 30], [-40, -30], [20, -10], [40, 10], { f1: 90, f2: 90 })], front: true, arrow: "f2" },
  "rear-foot-elevated-split-squat": { frames: [P([330, 236], 6, [8, 8], [-8, -4], [20, 0], [-40, -95], { f2: -10 }), P([330, 266], 8, [8, 8], [-8, -4], [72, -6], [-14, -100], { f2: -10 })], props: ["chair"], arrow: "hip" },
  "cossack-squat": { frames: [FRONT([320, 246], [150, 200], [-150, -200], [40, 0], [-40, 0], { f1: 90, f2: -90 }), FRONT([290, 288], [150, 200], [-150, -200], [-80, 20], [-148, -100], { t: -10, f1: -90, f2: 180 })], front: true, arrow: "hip" },
  "glute-bridge": { frames: [SUPINE_KNEES, { ...SUPINE_KNEES, hip: [330, 286], t: -114, head: 24, l1: [110, 15], l2: [108, 14] }], props: ["mat"], arrow: "hip" },
  "single-leg-bridge": { frames: [SUPINE_KNEES, { ...SUPINE_KNEES, hip: [330, 288], t: -112, head: 22, l1: [110, 15], l2: [112, 112], f2: 200 }], props: ["mat"], arrow: "hip" },
  "bridge-march": { frames: [{ ...SUPINE_KNEES, hip: [330, 286], t: -114, head: 24, l1: [110, 15], l2: [108, 14] }, { ...SUPINE_KNEES, hip: [330, 286], t: -114, head: 24, l1: [110, 15], l2: [150, 70] }], props: ["mat"], arrow: "k2" },
  "hip-thrust-chair": { frames: [P([250, 312], -40, [-170, -170], [-168, -168], [125, 20], [120, 18], { f1: 100, f2: 100 }), P([290, 258], -88, [-170, -170], [-168, -168], [96, 4], [94, 2], { f1: 100, f2: 100 })], props: ["couch"], arrow: "hip" },
  "wall-sit": { frames: [{ ...STAND, hip: [234, 226], a1: [10, 10], a2: [-4, 0] }, P([234, 270], 0, [10, 10], [-4, 0], [90, 0], [88, 0])], props: ["wall"], arrow: "hip" },
  "calf-raise": { frames: [STAND, { ...STAND, hip: [320, 214], f1: 50, f2: 50 }], arrow: "hip" },
  "single-leg-calf-raise": { frames: [{ ...STAND, hip: [340, 226], a1: [120, 100], l2: [-30, -70] }, { ...STAND, hip: [340, 214], a1: [120, 100], l2: [-30, -70], f1: 50 }], props: ["wallFront"], arrow: "hip" },
  "tibialis-raise": { frames: [P([240, 226], -8, [-10, -10], [-14, -14], [20, 20], [18, 18]), P([240, 226], -8, [-10, -10], [-14, -14], [20, 20], [18, 18], { f1: 150, f2: 150 })], props: ["wall"], arrow: "f1" },
  "step-up": { frames: [{ ...STAND, hip: [290, 226], l1: [60, -10] }, { ...STAND, hip: [372, 190], l2: [-20, -40] }], props: ["step"], arrow: "hip" },
  "romanian-deadlift": { frames: [{ ...STAND, a1: [2, 2], a2: [-2, -2] }, HINGE], db: 2, arrow: "w1" },
  "hip-hinge": { frames: [STAND, HINGE], arrow: "sh" },
  "single-leg-rdl": { frames: [STAND, P([300, 226], 88, [2, 0], [-2, -2], [6, -2], [-94, -94], { f2: 0 })], arrow: "f2" },
  "band-lateral-walk": { frames: [FRONT([330, 250], [30, 60], [-30, -60], [30, 0], [-20, -4], { f1: 90, f2: -90 }), FRONT([310, 250], [30, 60], [-30, -60], [20, 0], [-40, -6], { f1: 90, f2: -90 })], front: true, band: "knees", arrow: "f2" },
  clamshell: { frames: [P([330, 316], -90, [180, 120], [175, 60], [140, -100], [138, -100], { f1: -10, f2: -10 }), P([330, 316], -90, [180, 120], [175, 60], [160, -100], [138, -100], { f1: -10, f2: -10 })], props: ["mat"], arrow: "k1" },
  "side-leg-raise": { frames: [SIDE_LYING, { ...SIDE_LYING, l1: [70, 70] }], props: ["mat"], arrow: "f1" },
  "quadruped-hip-extension": { frames: [QUAD, { ...QUAD, l2: [-100, 170], f2: -80 }], props: ["mat"], arrow: "f2" },
  "fire-hydrant": { frames: [QUAD, { ...QUAD, l2: [-40, -100], f2: -10 }], props: ["mat"], arrow: "k2" },
  "wall-push-up": { frames: [P([360, 226], 18, [96, 90], [94, 88], [-8, -8], [-10, -10]), P([380, 226], 30, [140, 60], [138, 58], [-12, -12], [-14, -14])], props: ["wallFront"], arrow: "sh" },
  "incline-push-up": { frames: [P([318, 260], 48, [0, 0], [2, 2], [-48, -48], [-50, -50]), P([326, 280], 58, [60, -20], [62, -18], [-52, -52], [-54, -54])], props: ["step"], arrow: "sh" },
  "knee-push-up": { frames: [P([290, 276], 102, [0, 0], [2, 2], [-60, -96], [-62, -96], { f1: 0, f2: 0 }), P([290, 296], 96, [60, -20], [62, -18], [-70, -94], [-72, -94], { f1: 0, f2: 0 })], props: ["mat"], arrow: "sh" },
  "push-up": { frames: [PLANK, { ...PLANK, hip: [280, 300], t: 92, a1: [60, -20], a2: [62, -18] }], arrow: "sh" },
  "pike-push-up": { frames: [P([300, 190], 140, [-20, -20], [-18, -18], [-40, -40], [-42, -42], { f1: 30, f2: 30 }), P([300, 200], 150, [40, -30], [42, -28], [-40, -40], [-42, -42], { f1: 30, f2: 30 })], arrow: "sh" },
  "chair-dip": { frames: [P([330, 264], 0, [-22, -22], [-20, -20], [85, 0], [83, 0]), P([334, 290], 0, [-100, 30], [-98, 32], [95, 0], [93, 0])], props: ["chairBehind"], arrow: "hip" },
  "overhead-press": { frames: [standArms([100, 175], [96, 172]), standArms([175, 180], [172, 178])], db: 2, arrow: "w1" },
  "floor-press": { frames: [{ ...SUPINE_KNEES, a1: [-90, 180], a2: [-88, 178] }, { ...SUPINE_KNEES, a1: [180, 180], a2: [178, 178] }], props: ["mat"], db: 2, arrow: "w1" },
  "lateral-raise": { frames: [FRONT([320, 226], [10, 6], [-10, -6], [6, 0], [-6, 0], { f1: 90, f2: -90 }), FRONT([320, 226], [88, 92], [-88, -92], [6, 0], [-6, 0], { f1: 90, f2: -90 })], front: true, db: 2, arrow: "w1" },
  "front-raise": { frames: [standArms([10, 10], [6, 6]), standArms([90, 90], [88, 88])], db: 2, arrow: "w1" },
  "overhead-triceps-extension": { frames: [standArms([170, 175], [168, 174]), standArms([170, -10], [168, -12])], db: 1, arrow: "w1" },
  "bent-over-row": { frames: [HINGE, { ...HINGE, a1: [-60, 0], a2: [-58, 2] }], db: 2, arrow: "w1" },
  "single-arm-row": { frames: [P([330, 236], 80, [0, 0], [60, 0], [10, -6], [-30, -90], { f2: 0 }), P([330, 236], 80, [-70, 2], [60, 0], [10, -6], [-30, -90], { f2: 0 })], props: ["chair"], db: 1, arrow: "w1" },
  "band-pull-apart": { frames: [FRONT([320, 226], [96, 92], [-96, -92], [6, 0], [-6, 0], { f1: 90, f2: -90 }), FRONT([320, 226], [96, 92], [-96, -92], [6, 0], [-6, 0], { f1: 90, f2: -90, a1: [80, 90], a2: [-80, -90] })], front: true, band: "hands", arrow: "w1" },
  "band-seated-row": { frames: [{ ...SEATED_LONG, a1: [92, 92], a2: [90, 90] }, { ...SEATED_LONG, a1: [-20, 90], a2: [-22, 88] }], props: ["mat"], band: "feet", arrow: "w1" },
  "band-face-pull": { frames: [standArms([92, 92], [90, 90]), standArms([110, 190], [108, 188])], props: ["door"], band: "anchorHigh", arrow: "w1" },
  "band-pulldown": { frames: [{ ...KNEEL, a1: [170, 172], a2: [168, 170] }, { ...KNEEL, a1: [30, 160], a2: [28, 158] }], props: ["door"], band: "anchorHigh", arrow: "w1" },
  "biceps-curl": { frames: [standArms([4, 4], [-2, -2]), standArms([4, 170], [-2, 168])], db: 2, arrow: "w1" },
  "reverse-fly": { frames: [HINGE, { ...HINGE, a1: [90, 90], a2: [-80, -80] }], db: 2, arrow: "w1" },
  "prone-y-raise": { frames: [{ ...PRONE, a1: [90, 90], a2: [92, 92] }, { ...PRONE, a1: [104, 104], a2: [102, 102] }], props: ["mat"], arrow: "w1" },
  superman: { frames: [PRONE, { ...PRONE, t: 80, l1: [-100, -100], l2: [-98, -98], a1: [-100, -100], a2: [-98, -98] }], props: ["mat"], arrow: "sh" },
  "pelvic-tilt": { frames: [SUPINE_KNEES, { ...SUPINE_KNEES, bend: -12 }], props: ["mat"], arrow: "hip" },
  "dead-bug": { frames: [{ ...SUPINE_KNEES, a1: [180, 180], a2: [178, 178], l1: [180, 90], l2: [178, 90], f1: 180, f2: 180 }, { ...SUPINE_KNEES, a1: [-120, -120], a2: [178, 178], l1: [180, 90], l2: [110, 110], f1: 180, f2: 200 }], props: ["mat"], arrow: "w1" },
  "bird-dog": { frames: [QUAD, { ...QUAD, a1: [92, 92], l2: [-92, -92], f2: 0 }], props: ["mat"], arrow: "w1" },
  "forearm-plank": { frames: [FOREARM_PLANK], props: ["mat"] },
  "knee-plank": { frames: [P([290, 296], 98, [0, 90], [2, 92], [-60, -96], [-62, -96], { f1: 0, f2: 0 })], props: ["mat"] },
  "high-plank": { frames: [PLANK] },
  "side-plank": { frames: [FRONT([300, 300], [180, 90], [0, 90], [-78, -78], [-80, -80], { t: 72, f1: 10, f2: 10 }), FRONT([300, 270], [180, 178], [0, 90], [-74, -74], [-76, -76], { t: 74, f1: 10, f2: 10 })], props: ["mat"], arrow: "hip" },
  "plank-shoulder-tap": { frames: [PLANK, { ...PLANK, a1: [40, 160] }], arrow: "w1" },
  "hollow-hold": { frames: [P([320, 318], -80, [-150, -150], [-148, -148], [80, 80], [78, 78], { f1: 170, f2: 170, bend: -10 })], props: ["mat"] },
  crunch: { frames: [{ ...SUPINE_KNEES, a1: [-150, 40], a2: [-148, 40] }, { ...SUPINE_KNEES, t: -66, a1: [-140, 40], a2: [-138, 40] }], props: ["mat"], arrow: "sh" },
  "reverse-crunch": { frames: [{ ...SUPINE_KNEES, l1: [180, 90], l2: [178, 90] }, { ...SUPINE_KNEES, hip: [330, 312], t: -96, l1: [-150, 80], l2: [-152, 78] }], props: ["mat"], arrow: "k1" },
  "heel-taps": { frames: [{ ...SUPINE_KNEES, l1: [180, 90], l2: [178, 90], f1: 180, f2: 180 }, { ...SUPINE_KNEES, l1: [140, 20], l2: [178, 90], f2: 180 }], props: ["mat"], arrow: "f1" },
  "leg-lowering": { frames: [{ ...SUPINE_FLAT, l1: [180, 180], l2: [178, 178], f1: 90, f2: 90 }, { ...SUPINE_FLAT, l1: [120, 120], l2: [118, 118], f1: 210, f2: 210 }], props: ["mat"], arrow: "f1" },
  "pallof-press": { frames: [standArms([30, 160], [26, 158]), standArms([90, 90], [88, 88])], band: "anchorSide", arrow: "w1" },
  "bear-plank": { frames: [QUAD, { ...QUAD, hip: [262, 236], l1: [10, -90], l2: [12, -90], f1: 10, f2: 10 }], props: ["mat"], arrow: "k1" },
  "seated-rotation": { frames: [P([300, 314], -30, [60, 90], [55, 85], [130, 10], [128, 8]), P([300, 314], -30, [10, 60], [5, 55], [130, 10], [128, 8])], props: ["mat"], arrow: "w1" },
  "suitcase-carry": { frames: [{ ...STAND, hip: [300, 226], l1: [20, 0], l2: [-14, -10] }, { ...STAND, hip: [360, 226], l1: [-14, -10], l2: [20, 0] }], db: 1, arrow: "hip" },
  "farmer-carry": { frames: [{ ...STAND, hip: [300, 226], l1: [20, 0], l2: [-14, -10] }, { ...STAND, hip: [360, 226], l1: [-14, -10], l2: [20, 0] }], db: 2, arrow: "hip" },
  "mountain-climber": { frames: [PLANK, { ...PLANK, l1: [80, -10] }], arrow: "k1" },
  "single-leg-stance": { frames: [{ ...STAND, l2: [-10, -60], a1: [40, 40], a2: [-30, -30] }] },
  "tandem-walk": { frames: [{ ...STAND, hip: [300, 226], l1: [14, 4], l2: [-6, -4] }, { ...STAND, hip: [330, 226], l1: [10, 0], l2: [-12, -40] }], props: ["wall"], arrow: "hip" },
  "clock-reach": { frames: [{ ...STAND, a1: [150, 150], a2: [-150, -150] }, { ...STAND, hip: [312, 236], t: -6, l1: [-4, 0], l2: [60, 60], f2: 150, a1: [150, 150] }], arrow: "f2" },
  "standing-march": { frames: [STAND, { ...STAND, l1: [90, 0], a1: [-30, 20], a2: [30, 60] }], arrow: "k1" },
  "lateral-weight-shift": { frames: [FRONT([320, 230], [20, 10], [-20, -10], [16, 0], [-16, 0], { f1: 90, f2: -90 }), FRONT([290, 230], [20, 10], [-20, -10], [36, 10], [-4, 0], { f1: 90, f2: -90 })], front: true, arrow: "hip" },
  "heel-raise-balance": { frames: [STAND, { ...STAND, hip: [320, 214], f1: 50, f2: 50, a1: [60, 60], a2: [-50, -50] }], arrow: "hip" },
  "cat-cow": { frames: [{ ...QUAD, bend: 18, head: 25 }, { ...QUAD, bend: -18, head: -40 }], props: ["mat"], arrow: "hip" },
  "childs-pose": { frames: [P([230, 300], 100, [100, 92], [98, 90], [70, -90], [72, -90], { f1: 0, f2: 0, head: 20 })], props: ["mat"] },
  "thread-the-needle": { frames: [QUAD, { ...QUAD, t: 100, a1: [-80, -84], head: 30 }], props: ["mat"], arrow: "w1" },
  "half-kneeling-hip-flexor": { frames: [P([300, 280], 0, [10, 6], [-8, -4], [90, 0], [-10, -90], { f2: 0 }), P([316, 284], -4, [10, 6], [-8, -4], [96, -4], [-24, -90], { f2: 0 })], props: ["mat"], arrow: "hip" },
  "hip-90-90": { frames: [P([300, 318], -10, [-40, -20], [-36, -18], [135, 20], [128, 18], { f1: 100, f2: 100 }), P([300, 318], -10, [-40, -20], [-36, -18], [100, 10], [96, 8], { f1: 100, f2: 100 })], props: ["mat"], arrow: "k1" },
  "lunge-rotation": { frames: [P([300, 280], 50, [30, 10], [24, 6], [90, -6], [-40, -90], { f2: 0 }), P([300, 280], 50, [170, 170], [24, 6], [90, -6], [-40, -90], { f2: 0 })], props: ["mat"], arrow: "w1" },
  "open-book": { frames: [P([330, 316], -90, [90, 90], [92, 92], [130, 40], [128, 40], { f1: 130, f2: 130 }), P([330, 316], -90, [90, 90], [-120, -120], [130, 40], [128, 40], { f1: 130, f2: 130 })], props: ["mat"], arrow: "w2" },
  "supine-hamstring-towel": { frames: [{ ...SUPINE_KNEES, l1: [170, 170], f1: 260, a1: [150, 160], a2: [148, 158] }], props: ["mat"], towel: true },
  "figure-four": { frames: [{ ...SUPINE_KNEES, l2: [160, 80], l1: [150, 30], a1: [140, 100] }], props: ["mat"] },
  "knee-to-wall-ankle": { frames: [P([380, 236], 4, [80, 90], [76, 88], [30, 0], [-30, -20]), P([388, 248], 6, [80, 90], [76, 88], [60, 20], [-30, -20])], props: ["wallFront"], arrow: "k1" },
  "arm-circles": { frames: [FRONT([320, 226], [92, 92], [-92, -92], [6, 0], [-6, 0], { f1: 90, f2: -90 })], front: true, arrow: "circle" },
  "wall-slide": { frames: [{ ...STAND, hip: [232, 226], a1: [-80, -170], a2: [-82, -172] }, { ...STAND, hip: [232, 226], a1: [-150, -170], a2: [-152, -172] }], props: ["wall"], arrow: "w1" },
  "neck-half-circles": { frames: [{ ...STAND, head: 0 }, { ...STAND, head: 40 }], arrow: "sh" },
  "doorway-chest-stretch": { frames: [P([396, 226], 6, [90, 180], [88, 178], [20, 0], [-14, -4])], props: ["door"] },
  "standing-quad-stretch": { frames: [{ ...STAND, a1: [-30, -60], l1: [0, 170], f1: 260, a2: [120, 100] }], props: ["wallFront"] },
  "standing-hip-circles": { frames: [{ ...STAND, a1: [-30, 70], a2: [-30, 70] }], arrow: "circle" },
  "downward-dog": { frames: [P([290, 236], 128, [60, 60], [62, 62], [-28, -28], [-26, -26], { f1: 60, f2: 60 })], props: ["mat"] },
  sphinx: { frames: [{ ...PRONE, t: 74, a1: [0, 90], a2: [2, 92] }], props: ["mat"] },
  "seated-twist": { frames: [{ ...CHAIR_SIT, a1: [60, 90], a2: [50, 80] }, { ...CHAIR_SIT, a1: [-60, -40], a2: [80, 100], head: -20 }], props: ["chair"], arrow: "w1" },
  "leg-swings": { frames: [{ ...STAND, hip: [380, 226], a1: [130, 110], l2: [-40, -40] }, { ...STAND, hip: [380, 226], a1: [130, 110], l2: [60, 60], f2: 150 }], props: ["wallFront"], arrow: "f2" },
  inchworm: { frames: [P([280, 210], 120, [-20, -20], [-18, -18], [-10, -10], [-8, -8], { f1: 80, f2: 80 }), PLANK], arrow: "w1" },
  "march-in-place": { frames: [{ ...STAND, l1: [70, 0], a1: [-40, 40], a2: [40, 120] }] },
  "step-touch": { frames: [FSTAND, FRONT([290, 226], [60, 30], [-60, -30], [20, 4], [-20, -4], { f1: 90, f2: -90 })], front: true, arrow: "hip" },
  "step-jack": { frames: [FSTAND, FRONT([320, 226], [160, 170], [-160, -170], [8, 2], [-30, -30], { f1: 90, f2: -90 })], front: true, arrow: "w1" },
  "skater-step": { frames: [FRONT([340, 240], [-40, -40], [60, 40], [-14, 0], [40, 60], { t: 16, f1: -90, f2: 90 }), FRONT([300, 240], [40, 40], [-60, -40], [14, 0], [-40, -60], { t: -16, f1: 90, f2: -90 })], front: true, arrow: "hip" },
  "standing-punches": { frames: [{ ...STAND, a1: [40, 160], a2: [40, 160], l1: [12, 0], l2: [-10, 0] }, { ...STAND, a1: [92, 90], a2: [40, 160], l1: [12, 0], l2: [-10, 0] }], arrow: "w1" },
  "butt-kicks": { frames: [{ ...STAND, l2: [-10, -160], f2: -70, a1: [40, 120], a2: [-30, 40] }] },
  "high-knees": { frames: [{ ...STAND, hip: [320, 216], l1: [100, 10], a1: [-30, 50], a2: [40, 130] }] },
  "jumping-jack": { frames: [FSTAND, FRONT([320, 210], [160, 170], [-160, -170], [24, 18], [-24, -18], { f1: 90, f2: -90 })], front: true, arrow: "w1" },
  "jump-squat": { frames: [SQUAT, { ...STAND, hip: [320, 196], a1: [-20, -20], a2: [-24, -24], f1: 40, f2: 40 }], arrow: "hip" },
  "walkout-burpee": { frames: [SQUAT, PLANK], arrow: "f1" },
  "shadow-shuffle": { frames: [FRONT([340, 252], [40, 90], [-40, -90], [30, 0], [-30, 0], { t: 8, f1: 90, f2: -90 }), FRONT([290, 252], [40, 90], [-40, -90], [30, 0], [-30, 0], { t: 8, f1: 90, f2: -90 })], front: true, arrow: "hip" },
  "stair-climb": { frames: [{ ...STAND, hip: [322, 190], l1: [50, -6], l2: [-10, -6], a1: [20, 40] }], props: ["stairs"] },
  "standing-crunch": { frames: [{ ...STAND, a1: [150, 30], a2: [150, 30] }, { ...STAND, t: 14, a1: [100, 20], a2: [150, 30], l1: [100, 0] }], arrow: "k1" },
};

const BG: Record<string, string> = { strength: "#e8efe7", core: "#efeadf", balance: "#e6edf1", mobility: "#f1e9e4", cardio: "#f3e6df" };

export function exerciseSvg(e: Exercise): string {
  const spec = SPECS[e.pattern] ?? { frames: [STAND] };
  const props_ = [...(spec.props ?? [])];
  if (e.equipment.includes("mat") && !props_.includes("mat")) props_.push("mat");
  const front = !!spec.front;
  const db = (spec.db ?? 0) as 0 | 1 | 2;
  let figs = "";
  spec.frames.forEach((p, i) => (figs += figure(p, spec.frames.length > 1 && i === 0, front, db)));
  let extra = "";
  const last = joints(spec.frames[spec.frames.length - 1]);
  const first = joints(spec.frames[0]);
  if (spec.band) {
    const w = last.w1, w2 = last.w2;
    const target: Record<string, [number, number]> = { anchorFront: [480, 200], anchorHigh: [470, 110], anchorSide: [520, 180], feet: last.t1, knees: last.k2, hands: last.w2 };
    const from = spec.band === "knees" ? last.k1 : w;
    const to = target[spec.band];
    extra += `<path d="M${f1(from[0])} ${f1(from[1])} L${f1(to[0])} ${f1(to[1])}${spec.band === "anchorHigh" || spec.band === "anchorFront" || spec.band === "anchorSide" ? ` M${f1(w2[0])} ${f1(w2[1])} L${f1(to[0])} ${f1(to[1])}` : ""}" stroke="#d9534f" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  }
  if (spec.towel) extra += `<path d="M${f1(last.w1[0])} ${f1(last.w1[1])} L${f1(last.t1[0])} ${f1(last.t1[1])} M${f1(last.w2[0])} ${f1(last.w2[1])} L${f1(last.a1[0])} ${f1(last.a1[1])}" stroke="#e9a23b" stroke-width="7" stroke-linecap="round"/>`;
  if (spec.arrow && spec.frames.length > 1) {
    const key = { w1: "w1", w2: "w2", f1: "t1", f2: "t2", k1: "k1", k2: "k2", hip: "hip", sh: "sh" }[spec.arrow as string] as keyof typeof last | undefined;
    if (key) {
      const a = first[key], b = last[key];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len > 12) {
        const ox = (-dy / len) * 34, oy = (dx / len) * 34;
        const sx = a[0] + ox + dx * 0.1, sy = a[1] + oy + dy * 0.1, ex = a[0] + ox + dx * 0.9, ey = a[1] + oy + dy * 0.9;
        extra += `<path d="M${f1(sx)} ${f1(sy)} Q${f1((sx + ex) / 2 + ox * 0.4)} ${f1((sy + ey) / 2 + oy * 0.4)} ${f1(ex)} ${f1(ey)}" stroke="#c8643b" stroke-width="4" fill="none" stroke-linecap="round" marker-end="url(#ar)"/>`;
      }
    }
  }
  if (spec.arrow === "circle") extra += `<path d="M260 70 A60 26 0 1 1 250 82" stroke="#c8643b" stroke-width="4" fill="none" marker-end="url(#ar)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400"><defs><marker id="ar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#c8643b"/></marker></defs><rect width="640" height="400" fill="${BG[e.category] ?? "#eef0ea"}"/><rect y="${FLOOR}" width="640" height="${400 - FLOOR}" fill="#ddd5c6"/>${props(props_)}${figs}${extra}</svg>`;
}

export const EXERCISE_PATTERNS_WITH_ART = Object.keys(SPECS);
