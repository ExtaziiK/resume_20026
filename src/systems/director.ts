/**
 * Director — the animation state machine.
 *
 * High-level actions (launch, travel, land, take off, tour) are async flows
 * built from deterministic GSAP sequences. Every sequence only tweens plain
 * progress values; the ship and camera poses are pure functions of those
 * values, so any sequence can be reversed (landing ⇄ cancel, take-off ⇄ re-land).
 * A job counter makes the most recent request win.
 */
import gsap from 'gsap';
import { CubicBezierCurve3, Vector3, type PerspectiveCamera } from 'three';
import { DOCK, PLANET_BY_ID, TOUR } from '../data/planets';
import type { PlanetId } from '../data/types';
import { ui } from '../data/ui';
import { angleDelta, clamp, DEG, forwardFromYaw, hermiteEase, lerp, lerpAngle, rotY, yawFromDir } from '../lib/math';
import { cam, nav, resetInput, ship, world } from '../state/runtime';
import { closeClassic, getState, markVisited, setState, showToast } from '../state/store';
import { baseFov, FOLLOW, FRAMES, followPose, fromSpherical, landedAim, landedPose, panelLayout, toSpherical, UP } from './frames';
import { ensureClearance, planPath } from './navigation';

let camera: PerspectiveCamera | null = null;
export function bindCamera(c: PerspectiveCamera) {
  camera = c;
}

type SeqKind = 'launch' | 'landing' | 'takeoff' | 'autopilot';
interface Seq {
  kind: SeqKind;
  anim: gsap.core.Animation;
  done: Promise<boolean>;
  finish: (ok: boolean) => void;
}

let current: Seq | null = null;
let jobId = 0;
const newJob = () => ++jobId;
const alive = (j: number) => j === jobId;

export const currentSequence = () => current?.kind ?? null;

function run(kind: SeqKind, anim: gsap.core.Animation): Promise<boolean> {
  let resolve!: (ok: boolean) => void;
  const done = new Promise<boolean>((res) => {
    resolve = res;
  });
  const seq: Seq = {
    kind,
    anim,
    done,
    finish: (ok) => {
      if (current === seq) current = null;
      resolve(ok);
    },
  };
  current = seq;
  anim.eventCallback('onComplete', () => seq.finish(true));
  anim.eventCallback('onReverseComplete', () => seq.finish(false));
  // Pose the ship and camera for the first frame right now. GSAP only calls
  // onUpdate on its next tick, and the camera rig can render before that: in
  // 'cinematic' mode it would then show the pose the previous sequence left in
  // cam.pos / cam.target (after an autopilot flight, the launch pad on the far
  // side of the galaxy), a one-frame flash of another view.
  const pose = anim.eventCallback('onUpdate') as gsap.Callback | undefined;
  pose?.();
  anim.play();
  return done;
}

const lang = () => getState().lang;
/** Duration multiplier: reduced motion turns long camera moves into short ones. */
const dur = () => (getState().reducedMotion ? 0.38 : 1);
const shakeAmount = () => (getState().reducedMotion ? 0 : 1);

/**
 * Hands the camera from a finished sequence to the chase rig. The rig's orbit
 * is taken from the pose the sequence ended on, round the ship where it is
 * now: syncing later, in the rig, would pair last frame's camera with the
 * ship's next position and stall the camera for a frame.
 */
function enterFollow() {
  cam.mode = 'follow';
  const [az, el, r] = toSpherical(cam.pos, tmpA.copy(ship.pos).addScaledVector(UP, FOLLOW.height));
  cam.yaw = az;
  cam.pitch = el;
  cam.dist = r;
  cam.dragYaw = 0;
  cam.dragPitch = 0;
  cam.needsSync = false;
}

const tmpA = new Vector3();
const tmpB = new Vector3();
const tmpC = new Vector3();

// ---------------------------------------------------------------------------
// Initial pose: parked on the launch pad, nose towards the Identity planet.

export function initShipAtDock() {
  // Face the Identity planet at a slight angle: it sits ahead-right and the ship
  // coasts past it after launch instead of drifting into it.
  const id = FRAMES.identity.center;
  ship.yaw = yawFromDir(id.x - DOCK.position[0], id.z - DOCK.position[2]) + 0.42;
  ship.vel.set(0, 0, 0);
  ship.gear = 1;
  ship.engine = 0;
  ship.hover = 0;
}
initShipAtDock();

// ---------------------------------------------------------------------------
// Launch: camera swoops to the ship, engines start, take-off, chase camera.

function buildLaunch(fast: boolean) {
  const cameraRef = camera!;
  const m = dur() * (fast ? 0.62 : 1);
  const shake = shakeAmount();
  const rest = ship.pos.clone();
  const yaw = ship.yaw;
  const fwd = forwardFromYaw(yaw);
  const lift = rest.clone().setY(0.3);
  const travel = 9;

  const center0 = rest.clone().addScaledVector(UP, FOLLOW.height);
  const [az0, el0, r0] = toSpherical(cameraRef.position, center0);
  const look0 = cam.look.clone();
  const closeAz = yaw + Math.PI - 0.9;
  const closeEl = 0.3;
  const closeR = 12;
  const closePos = fromSpherical(closeAz, closeEl, closeR, center0);
  const [az1, el1, r1] = toSpherical(closePos, lift.clone().addScaledVector(UP, FOLLOW.height));

  const st = { camIn: 0, eng: 0, lift: 0, gear: 1, hover: 0, fwd: 0, camOut: 0, shake: 0 };
  const followPos = new Vector3();
  const followLook = new Vector3();
  const center = new Vector3();

  const apply = () => {
    ship.pos.lerpVectors(rest, lift, st.lift).addScaledVector(fwd, travel * st.fwd);
    ship.yaw = yaw;
    ship.bank = 0;
    ship.engine = st.eng;
    ship.gear = st.gear;
    ship.hover = st.hover;
    ship.shake = st.shake * 0.45 * shake;
    ship.pitch = 0.08 * st.lift * (1 - st.fwd) - 0.04 * st.fwd;
    ship.speed = st.fwd > 0 ? (travel * 2 * st.fwd) / (1.5 * m) : 0;

    if (st.camOut <= 0) {
      const e = st.camIn;
      const r = Math.exp(lerp(Math.log(r0), Math.log(closeR), e));
      fromSpherical(lerpAngle(az0, closeAz, e), lerp(el0, closeEl, e) + Math.sin(Math.PI * e) * 0.28, r, center0, cam.pos);
      tmpA.copy(ship.pos).addScaledVector(UP, 0.25);
      cam.target.lerpVectors(look0, tmpA, e);
    } else {
      const e = st.camOut;
      center.copy(ship.pos).addScaledVector(UP, FOLLOW.height);
      fromSpherical(lerpAngle(az1, yaw, e), lerp(el1, FOLLOW.pitch, e), lerp(r1, FOLLOW.dist, e), center, cam.pos);
      followPose(ship.pos, yaw, followPos, followLook);
      tmpA.copy(ship.pos).addScaledVector(UP, 0.25);
      cam.target.lerpVectors(tmpA, followLook, e);
    }
  };

  const tl = gsap.timeline({ paused: true, onUpdate: apply });
  tl.to(st, { camIn: 1, duration: 2.6 * m, ease: 'power3.inOut' }, 0)
    .to(st, { eng: 0.35, duration: 0.6 * m, ease: 'power1.out' }, 1.6 * m)
    .to(st, { eng: 0.9, duration: 0.5 * m, ease: 'power2.in' }, 2.4 * m)
    .to(st, { shake: 1, duration: 0.25 * m, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.4 * m)
    .to(st, { lift: 1, duration: 1.3 * m, ease: 'power2.inOut' }, 2.6 * m)
    .to(st, { hover: 1, duration: 1.2 * m }, 2.8 * m)
    .to(st, { gear: 0, duration: 0.6 * m, ease: 'power2.inOut' }, 3.0 * m)
    .to(st, { camOut: 1, duration: 1.6 * m, ease: 'power2.inOut' }, 3.6 * m)
    .to(st, { fwd: 1, duration: 1.5 * m, ease: 'power2.in' }, 3.7 * m);

  const endVel = fwd.clone().multiplyScalar((2 * travel) / (1.5 * m));
  return { tl, endVel };
}

// ---------------------------------------------------------------------------
// Landing: arc up and over to the pad, turn to face the camera, touch down.

function buildLanding(id: PlanetId) {
  const cameraRef = camera!;
  const f = FRAMES[id];
  const m = dur();
  const S = ship.pos.clone();
  const yaw0 = ship.yaw;
  const fwd0 = forwardFromYaw(yaw0);
  const H = f.hover.clone();
  const dist = S.distanceTo(H);

  const p1 = S.clone().addScaledVector(fwd0, Math.min(8, dist * 0.3)).addScaledVector(UP, f.R * 0.45);
  const p2 = H.clone().addScaledVector(f.front, f.R * 0.9).addScaledVector(UP, f.R * 0.5);
  const curve = new CubicBezierCurve3(S, p1, p2, H.clone());
  ensureClearance(curve, f.center, f.R * 1.15 + 2);
  const L = curve.getLength();
  const tA = clamp(L / 15, 1.2, 2.3) * m;
  const v0 = Math.max(0, ship.vel.dot(fwd0));
  const easeA = hermiteEase((v0 * tA) / Math.max(L, 1));

  const yawAt = (t: number) => {
    curve.getTangent(clamp(t, 0.001, 0.999), tmpC);
    return Math.hypot(tmpC.x, tmpC.z) > 0.05 ? yawFromDir(tmpC.x, tmpC.z) : yaw0;
  };
  // Unwrap so the yaw interpolation along the arc never spins the long way round.
  const yawArrive = yaw0 + angleDelta(yaw0, yawAt(1));
  const low = H.clone().addScaledVector(UP, -0.7);
  const rest = f.rest.clone();

  const camStart = cameraRef.position.clone();
  const look0 = cam.look.clone();
  const endPos = new Vector3();
  const endTarget = new Vector3();
  // End exactly on the framing the landed camera holds, so nothing swings once down.
  const focus = new Vector3();
  const aimYaw = landedAim(f, getState().careerStep, focus);
  landedPose(f, cameraRef.aspect, baseFov(cameraRef.aspect), panelLayout(window.innerWidth, window.innerHeight), aimYaw, 0, endPos, endTarget, focus);
  const [caz0, cel0, cr0] = toSpherical(camStart, f.center);
  const [caz1, cel1, cr1] = toSpherical(endPos, f.center);

  const st = { a: 0, b: 0, c: 0, gear: ship.gear, eng: ship.engine, hover: ship.hover, sq: 0, cam: 0 };

  const apply = () => {
    curve.getPoint(st.a, ship.pos);
    ship.pos.addScaledVector(tmpA.copy(low).sub(H), st.b).addScaledVector(tmpB.copy(rest).sub(low), st.c);
    if (st.b > 0) {
      ship.yaw = lerpAngle(yawArrive, f.landYaw, st.b);
      ship.bank = 0;
    } else {
      const ya = yaw0 + angleDelta(yaw0, yawAt(st.a));
      ship.yaw = ya;
      const ahead = yawAt(st.a + 0.04);
      ship.bank = clamp(angleDelta(ya, ahead) * 5, -0.5, 0.5) * Math.sin(Math.PI * st.a);
    }
    ship.pitch = -0.1 * Math.sin(Math.PI * st.a) * (1 - st.b);
    ship.gear = st.gear;
    ship.engine = st.eng;
    ship.hover = st.hover;
    ship.squash = 1 - 0.09 * st.sq;
    ship.speed = (1 - st.b) * (st.a < 1 ? L / tA : 0);

    const e = st.cam;
    fromSpherical(lerpAngle(caz0, caz1, e), lerp(cel0, cel1, e) + Math.sin(Math.PI * e) * 0.1, lerp(cr0, cr1, e), f.center, cam.pos);
    cam.target.lerpVectors(look0, endTarget, e);
  };

  const tl = gsap.timeline({ paused: true, onUpdate: apply });
  tl.to(st, { a: 1, duration: tA, ease: easeA }, 0)
    .to(st, { eng: 0.7, duration: tA * 0.6 }, 0)
    .to(st, { cam: 1, duration: tA + 0.8 * m, ease: 'power2.inOut' }, 0)
    .to(st, { b: 1, duration: 0.75 * m, ease: 'power2.inOut' }, tA)
    .to(st, { gear: 1, duration: 0.55 * m, ease: 'back.out(1.7)' }, tA + 0.1 * m)
    .to(st, { c: 1, duration: 0.85 * m, ease: 'power2.out' }, tA + 0.7 * m)
    .to(st, { eng: 0.12, duration: 0.85 * m }, tA + 0.75 * m)
    .to(st, { hover: 0, duration: 0.6 * m }, tA + 0.9 * m)
    .to(st, { sq: 1, duration: 0.13 * m, ease: 'power2.out', yoyo: true, repeat: 1 }, tA + 1.5 * m)
    .call(
      () => {
        world.touchdownAt = world.time;
        world.touchdownPlanet = id;
      },
      undefined,
      tA + 1.52 * m,
    );
  return tl;
}

// ---------------------------------------------------------------------------
// Take-off: spool up, lift, turn, fly out tangentially; camera returns to chase.

function buildTakeoff(id: PlanetId) {
  const cameraRef = camera!;
  const f = FRAMES[id];
  const m = dur();
  const shake = shakeAmount();
  const departDir = rotY(f.front, 62 * DEG).normalize();
  const D = f.center.clone().addScaledVector(departDir, f.R + 15);
  D.y = f.center.y + 0.5;
  const yaw0 = ship.yaw;
  const yawD = yaw0 + angleDelta(yaw0, yawFromDir(departDir.x, departDir.z));
  const P = ship.pos.clone();
  const H = P.clone().addScaledVector(UP, 2.6);
  const curve = new CubicBezierCurve3(
    H.clone(),
    H.clone().addScaledVector(departDir, f.R * 0.55).addScaledVector(UP, 1.2),
    D.clone().addScaledVector(departDir, -7).addScaledVector(UP, 2.5),
    D.clone(),
  );
  ensureClearance(curve, f.center, f.R * 1.15 + 2);
  const outDur = 1.5 * m;
  const L = curve.getLength();

  // The camera orbits the moving ship (not the planet), from the landed view in
  // to the chase position, so the ship stays in frame however the curve bends.
  const look0 = cam.look.clone();
  const [caz0, cel0, cr0] = toSpherical(cameraRef.position, P.clone().addScaledVector(UP, FOLLOW.height));
  const center = new Vector3();
  const followPos = new Vector3();
  const followLook = new Vector3();

  const st = { eng: ship.engine, lift: 0, gear: 1, turn: 0, out: 0, cam: 0, hover: 0, shake: 0 };
  const apply = () => {
    if (st.out > 0) curve.getPoint(st.out, ship.pos);
    else ship.pos.lerpVectors(P, H, st.lift);
    ship.yaw = lerpAngle(yaw0, yawD, st.turn);
    ship.bank = Math.sin(Math.PI * st.turn) * 0.25;
    ship.pitch = 0.08 * st.lift * (1 - st.out) - 0.12 * Math.sin(Math.PI * st.out);
    ship.engine = st.eng;
    ship.gear = st.gear;
    ship.hover = st.hover;
    ship.shake = st.shake * 0.35 * shake;
    ship.squash = 1;
    ship.speed = st.out > 0 ? (L * 2 * st.out) / outDur : 0;

    const e = st.cam;
    center.copy(ship.pos).addScaledVector(UP, FOLLOW.height);
    const r = Math.exp(lerp(Math.log(cr0), Math.log(FOLLOW.dist), e));
    fromSpherical(lerpAngle(caz0, ship.yaw, e), lerp(cel0, FOLLOW.pitch, e) + Math.sin(Math.PI * e) * 0.12, r, center, cam.pos);
    followPose(ship.pos, ship.yaw, followPos, followLook);
    // look from the panel framing to the ship itself, then ahead of it
    tmpA.copy(ship.pos).addScaledVector(UP, 0.4);
    cam.target.lerpVectors(look0, tmpA, clamp(e * 1.8, 0, 1)).lerp(followLook, clamp((e - 0.5) / 0.5, 0, 1));
  };

  const tl = gsap.timeline({ paused: true, onUpdate: apply });
  tl.to(st, { eng: 0.75, duration: 0.55 * m, ease: 'power2.in' }, 0)
    .to(st, { shake: 1, duration: 0.28 * m, yoyo: true, repeat: 1 }, 0.15 * m)
    .to(st, { lift: 1, duration: 0.9 * m, ease: 'power2.out' }, 0.4 * m)
    .to(st, { hover: 1, duration: 0.8 * m }, 0.5 * m)
    .to(st, { gear: 0, duration: 0.5 * m, ease: 'power2.inOut' }, 0.7 * m)
    .to(st, { turn: 1, duration: 0.8 * m, ease: 'power2.inOut' }, 0.95 * m)
    .to(st, { out: 1, duration: outDur, ease: 'power2.in' }, 1.4 * m)
    .to(st, { eng: 1, duration: 0.6 * m }, 1.4 * m)
    .to(st, { cam: 1, duration: 2.6 * m, ease: 'power2.inOut' }, 0.3 * m);

  curve.getTangent(1, tmpA);
  const endVel = tmpA.clone().normalize().multiplyScalar((2 * L) / outDur);
  return { tl, endVel };
}

// ---------------------------------------------------------------------------
// Autopilot: deterministic flight along an obstacle-free curve.

function buildAutopilot(id: PlanetId) {
  const f = FRAMES[id];
  const start = ship.pos.clone();
  const endDir = f.front.clone().negate();
  const curve = planPath(start, ship.yaw, f.approach, endDir);
  const L = Math.max(curve.getLength(), 1);
  const T = clamp(L / 32, 2.6, 9) * (getState().reducedMotion ? 0.7 : 1);
  const v0 = Math.max(0, ship.vel.dot(forwardFromYaw(ship.yaw)));
  const m0 = clamp((v0 * T) / L, 0, 2.6);
  const ease = hermiteEase(m0);
  const st = { p: 0 };
  const tan = new Vector3();
  const tan2 = new Vector3();
  nav.path = curve;
  nav.version += 1;
  nav.progress = 0;

  const tween = gsap.to(st, {
    p: 1,
    duration: T,
    ease: 'none',
    paused: true,
    onUpdate: () => {
      const x = st.p;
      const u = ease(x);
      nav.progress = u;
      curve.getPointAt(u, ship.pos);
      curve.getTangentAt(clamp(u, 0, 0.9999), tan);
      curve.getTangentAt(clamp(u + 0.01, 0, 0.9999), tan2);
      const yawT = yawFromDir(tan.x, tan.z);
      // keep the yaw continuous (no 2π jumps) for the camera and later sequences
      ship.yaw += angleDelta(ship.yaw, yawT);
      // derivative of the Hermite ease → speed along the path
      const de = m0 * (3 * x * x - 4 * x + 1) + (-6 * x * x + 6 * x);
      const speed = (L / T) * Math.max(0, de);
      ship.speed = speed;
      ship.vel.copy(tan).multiplyScalar(speed);
      const turn = angleDelta(yawT, yawFromDir(tan2.x, tan2.z)) / Math.max(0.01 * L, 0.01);
      ship.bank = clamp(turn * speed * 0.42, -0.6, 0.6);
      ship.pitch = clamp(tan.y * 0.6, -0.25, 0.25);
      ship.engine = 0.3 + 0.7 * clamp(speed / 40, 0, 1);
      ship.boost = clamp((speed - 30) / 18, 0, 1);
      ship.hover = 1;
    },
  });
  return tween;
}

// ---------------------------------------------------------------------------
// Primitive flows

async function launch(fast = false): Promise<boolean> {
  if (getState().phase !== 'intro' || !camera) return false;
  setState({ phase: 'launching' });
  ship.controlled = false;
  cam.mode = 'cinematic';
  const { tl, endVel } = buildLaunch(fast);
  await run('launch', tl);
  ship.vel.copy(endVel);
  ship.controlled = true;
  setState({ phase: 'flying' });
  enterFollow();
  maybeStartTutorial();
  return true;
}

async function land(id: PlanetId): Promise<boolean> {
  if (!camera) return false;
  // Career opens on the newest role; set it now so the landing ends framed on its station.
  setState({ phase: 'landing', active: id, focused: id, autopilot: null, ...(id === 'career' ? { careerStep: 3 } : {}) });
  ship.controlled = false;
  resetInput();
  cam.mode = 'cinematic';
  const ok = await run('landing', buildLanding(id));
  if (ok) {
    markVisited(id);
    const patch: Partial<ReturnType<typeof getState>> = { phase: 'landed' };
    if (getState().mode === 'guided') patch.tourIndex = TOUR.indexOf(id);
    setState(patch);
    cam.mode = 'landed';
    cam.drift = 0;
    cam.dragYaw = 0;
    cam.dragPitch = 0;
    ship.speed = 0;
    ship.vel.set(0, 0, 0);
  } else {
    setState({ phase: 'flying', active: null });
    ship.vel.set(0, 0, 0);
    ship.controlled = true;
    enterFollow();
  }
  return ok;
}

async function takeoff(): Promise<boolean> {
  const id = getState().active;
  if (!id || !camera) return false;
  setState({ phase: 'takingOff' });
  cam.mode = 'cinematic';
  const { tl, endVel } = buildTakeoff(id);
  const ok = await run('takeoff', tl);
  if (ok) {
    setState({ phase: 'flying', active: null, focused: null });
    ship.vel.copy(endVel);
    ship.controlled = true;
    enterFollow();
  } else {
    setState({ phase: 'landed' });
    cam.mode = 'landed';
  }
  return ok;
}

async function autopilotTo(id: PlanetId): Promise<boolean> {
  setState({ autopilot: id });
  ship.controlled = false;
  const ok = await run('autopilot', buildAutopilot(id));
  nav.path = null;
  if (getState().autopilot === id) setState({ autopilot: null });
  ship.controlled = true;
  if (ok) ship.vel.set(0, 0, 0);
  return ok;
}

/** Bring any running sequence to a stable state (flying or landed). */
async function settle() {
  for (let guard = 0; guard < 4 && current; guard++) {
    const seq = current;
    if (seq.kind === 'autopilot') {
      seq.anim.kill();
      seq.finish(false);
      setState({ autopilot: null });
      ship.controlled = true;
    } else if (seq.kind === 'landing') {
      seq.anim.timeScale(2.4).reverse();
      await seq.done;
    } else {
      seq.anim.timeScale(2.2);
      await seq.done;
    }
  }
}

// ---------------------------------------------------------------------------
// Public actions

/** Travel to a planet from wherever we are (intro, flying, landed elsewhere) and land. */
export async function goToPlanet(id: PlanetId, opts: { tour?: boolean } = {}) {
  if (!FRAMES[id]) return;
  const j = newJob();
  const s0 = getState();
  if (s0.mode === 'guided' && !opts.tour) setState({ tourIndex: TOUR.indexOf(id) });
  if (s0.mapOpen) setState({ mapOpen: false });
  if (s0.classic.open) closeClassic();
  await settle();
  if (!alive(j)) return;
  if (getState().phase === 'intro') {
    await launch(true);
    if (!alive(j)) return;
  }
  if (getState().phase === 'landed') {
    if (getState().active === id) return;
    const ok = await takeoff();
    if (!ok || !alive(j)) return;
  }
  if (getState().phase !== 'flying') return;
  const f = FRAMES[id];
  if (ship.pos.distanceTo(f.center) > f.range + 1) {
    const ok = await autopilotTo(id);
    if (!ok || !alive(j)) return;
  }
  await land(id);
}

export async function startExploration(fast = false) {
  newJob();
  setState({ mode: 'manual' });
  await launch(fast);
}

export function skipLaunch() {
  if (current?.kind === 'launch') current.anim.progress(1);
}

/** E key / Explore button. */
export function explore() {
  const s = getState();
  if (s.phase === 'intro') {
    void startExploration();
    return;
  }
  if (s.phase === 'takingOff' && current?.kind === 'takeoff') {
    newJob();
    current.anim.timeScale(1.6).reverse();
    return;
  }
  if (s.phase === 'flying' && s.focused && !s.autopilot) void goToPlanet(s.focused);
}

export async function backToGalaxy() {
  const s = getState();
  if (s.phase === 'landing' && current?.kind === 'landing') {
    newJob();
    current.anim.timeScale(1.7).reverse();
    return;
  }
  if (s.phase !== 'landed') return;
  newJob();
  if (s.mode === 'guided') setState({ mode: 'manual' });
  await takeoff();
}

/** Movement input during autopilot hands control back to the pilot. */
export function takeManualControl() {
  if (current?.kind !== 'autopilot') return;
  newJob();
  const seq = current;
  seq.anim.kill();
  seq.finish(false);
  setState({ autopilot: null, mode: 'manual' });
  ship.controlled = true;
  showToast(ui.hud.manualToast[lang()]);
}

export function escapeAction() {
  const s = getState();
  if (s.classic.open) return closeClassic();
  if (s.mapOpen) return setState({ mapOpen: false });
  if (s.phase === 'landed' || s.phase === 'landing') return void backToGalaxy();
  if (s.phase === 'launching') return skipLaunch();
  setState({ mapOpen: true });
}

// ---------------------------------------------------------------------------
// Guided tour

function firstUnvisited() {
  const { visited } = getState();
  const i = TOUR.findIndex((id) => !visited.includes(id));
  return i === -1 ? 0 : i;
}

export function startTour(from?: number) {
  const s = getState();
  endTutorial();
  if (from === undefined && s.phase === 'landed' && s.active) {
    setState({ mode: 'guided', tourIndex: TOUR.indexOf(s.active), tourFinished: false });
    return;
  }
  const idx = from ?? (s.tourFinished ? 0 : firstUnvisited());
  setState({ mode: 'guided', tourIndex: idx, tourFinished: false });
  void goToPlanet(TOUR[idx], { tour: true });
}

export function tourNext() {
  const s = getState();
  const i = s.tourIndex + 1;
  if (i >= TOUR.length) {
    setState({ tourFinished: true });
    return;
  }
  setState({ tourIndex: i, mode: 'guided' });
  void goToPlanet(TOUR[i], { tour: true });
}

export function tourGoTo(i: number) {
  const idx = clamp(i, 0, TOUR.length - 1);
  setState({ tourIndex: idx, mode: 'guided' });
  void goToPlanet(TOUR[idx], { tour: true });
}

export function endTour() {
  setState({ mode: 'manual' });
  if (current?.kind === 'autopilot') {
    newJob();
    const seq = current;
    seq.anim.kill();
    seq.finish(false);
    setState({ autopilot: null });
    ship.controlled = true;
  }
}

export function setNavMode(mode: 'manual' | 'guided') {
  if (mode === getState().mode) return;
  if (mode === 'guided') startTour();
  else endTour();
}

// ---------------------------------------------------------------------------
// Tutorial

const TUTORIAL_KEY = 'km-tutorial-done';

function maybeStartTutorial() {
  let done = false;
  try {
    done = localStorage.getItem(TUTORIAL_KEY) === '1';
  } catch {
    /* ignore */
  }
  if (!done && getState().mode === 'manual') setState({ tutorial: 0 });
}

export function endTutorial() {
  if (getState().tutorial === null) return;
  setState({ tutorial: null });
  try {
    localStorage.setItem(TUTORIAL_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function restartTutorial() {
  try {
    localStorage.removeItem(TUTORIAL_KEY);
  } catch {
    /* ignore */
  }
  setState({ tutorial: 0, mapOpen: false });
}

/** Planet name helper for toasts and HUD. */
export const planetName = (id: PlanetId) => PLANET_BY_ID[id].name[lang()];
