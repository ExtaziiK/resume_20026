import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import { anchorOf, CAREER_KEYS } from '../data/anchors';
import { CORE } from '../data/planets';
import { clamp, damp, dampAngle, forwardFromYaw } from '../lib/math';
import { cam, input, ship, world } from '../state/runtime';
import { getState, setState } from '../state/store';
import { destination } from '../systems/destination';
import { bindCamera } from '../systems/director';
import { computeProximity, FLIGHT, stepFlight } from '../systems/flight';
import {
  baseFov,
  FOLLOW,
  followLookUp,
  FRAME_LIST,
  FRAMES,
  fromSpherical,
  landedPose,
  panelLayout,
  planetLocalToWorld,
  toSpherical,
  UP,
  viewport,
} from '../systems/frames';
import { formatDistance, overlay, setData, setVisible } from '../ui/overlayRegistry';
import { PRIORITY } from './priorities';

// ---------------------------------------------------------------------------
// Flight loop: clocks, physics, proximity → store.

export function FlightLoop() {
  const last = useRef({ nearbyAt: 0, boundary: false });
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = getState();
    world.time += dt;
    world.motion = s.reducedMotion ? 0.25 : 1;
    world.anim += dt * world.motion;

    let boundary = false;
    if (s.phase === 'flying') {
      if (ship.controlled && !s.autopilot) boundary = stepFlight(dt, world.time).boundary;
      ship.shake = Math.max(0, ship.shake - dt * 2.2);

      const { focus, list } = computeProximity(s.focused);
      if (focus !== s.focused) setState({ focused: focus });
      if (world.time - last.current.nearbyAt > 0.25) {
        last.current.nearbyAt = world.time;
        const nearby = list.slice(0, 3).map(({ id, dist }) => ({ id, dist: Math.max(0, Math.round(dist)) }));
        const prev = s.nearby;
        const changed = nearby.length !== prev.length || nearby.some((n, i) => n.id !== prev[i]?.id || n.dist !== prev[i]?.dist);
        if (changed) setState({ nearby });
      }
    }
    if (boundary !== last.current.boundary) {
      last.current.boundary = boundary;
      setState({ boundary });
    }
  }, PRIORITY.flight);
  return null;
}

// ---------------------------------------------------------------------------
// Camera rig: intro orbit, scripted shots, chase camera, landed close-up.

const tmp = new Vector3();
function keepOutOfBodies(p: Vector3) {
  for (const f of FRAME_LIST) {
    tmp.subVectors(p, f.center);
    const min = f.R * 1.22 + 1.6;
    const d = tmp.length();
    if (d < min && d > 1e-4) p.copy(f.center).addScaledVector(tmp, min / d);
  }
  const dc = p.length();
  const minC = CORE.radius + 5;
  if (dc < minC && dc > 1e-4) p.multiplyScalar(minC / dc);
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  useLayoutEffect(() => {
    bindCamera(camera);
    camera.fov = baseFov(camera.aspect);
    camera.position.copy(cam.pos);
    camera.updateProjectionMatrix();
  }, [camera]);
  const v = useMemo(
    () => ({ pos: new Vector3(), look: new Vector3(), center: new Vector3(), tgt: new Vector3(), shake: new Vector3(), focus: new Vector3() }),
    [],
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = getState();
    const reduced = s.reducedMotion;
    viewport.aspect = camera.aspect;
    const fov0 = baseFov(camera.aspect);
    let fov = fov0;
    let roll = 0;

    switch (cam.mode) {
      case 'intro': {
        const a = 0.62 + world.anim * 0.018;
        camera.position.set(Math.cos(a) * 232, 108, Math.sin(a) * 232);
        cam.look.set(0, -10, 0);
        break;
      }
      case 'cinematic': {
        camera.position.copy(cam.pos);
        cam.look.copy(cam.target);
        break;
      }
      case 'follow': {
        v.center.copy(ship.pos).addScaledVector(UP, FOLLOW.height);
        if (cam.needsSync) {
          const [az, el, r] = toSpherical(camera.position, v.center);
          cam.yaw = az;
          cam.pitch = el;
          cam.dist = r;
          cam.dragYaw = 0;
          cam.dragPitch = 0;
          cam.needsSync = false;
        }
        if (!cam.dragging && world.time - cam.lastDrag > 1.4) {
          cam.dragYaw = damp(cam.dragYaw, 0, 1.6, dt);
          cam.dragPitch = damp(cam.dragPitch, 0, 1.6, dt);
        }
        const parallax = input.pointerInside && !s.isTouch && !reduced && !s.mapOpen ? 1 : 0;
        const speed01 = clamp(ship.speed / FLIGHT.boostSpeed, 0, 1);
        const yawT = ship.yaw + cam.dragYaw - input.pointerX * 0.17 * parallax;
        const pitchT = clamp(FOLLOW.pitch + cam.dragPitch + input.pointerY * 0.08 * parallax - speed01 * 0.06, -0.3, 1.15);
        const distT = FOLLOW.dist * cam.zoom * (1 + 0.18 * ship.boost + 0.08 * speed01);
        const fast = cam.dragging ? 14 : 1;
        cam.yaw = dampAngle(cam.yaw, yawT, Math.max(4.2, fast), dt);
        cam.pitch = damp(cam.pitch, pitchT, Math.max(3.5, fast), dt);
        cam.dist = damp(cam.dist, distT, 2.5, dt);
        fromSpherical(cam.yaw, cam.pitch, cam.dist, v.center, v.pos);
        keepOutOfBodies(v.pos);
        camera.position.copy(v.pos);
        forwardFromYaw(cam.yaw, cam.look).multiplyScalar(FOLLOW.lookAhead).add(ship.pos);
        cam.look.y += followLookUp();
        if (!reduced) {
          fov = fov0 + 7 * ship.boost + 3 * speed01;
          roll = ship.bank * 0.12;
        }
        break;
      }
      case 'landed': {
        const f = s.active ? FRAMES[s.active] : null;
        if (!f) break;
        cam.drift += dt;
        if (!cam.dragging && world.time - cam.lastDrag > 3.5) {
          cam.dragYaw = damp(cam.dragYaw, 0, 1.1, dt);
          cam.dragPitch = damp(cam.dragPitch, 0, 1.1, dt);
        }
        let yawOff = clamp(cam.dragYaw, -1.3, 1.3) + (reduced ? 0 : Math.sin(cam.drift * 0.12) * 0.12);
        const pitchOff = clamp(cam.dragPitch, -0.3, 0.55);
        let focus: Vector3 | undefined;
        if (f.id === 'career') {
          const a = anchorOf('career', CAREER_KEYS[s.careerStep] ?? CAREER_KEYS[CAREER_KEYS.length - 1]);
          yawOff += Math.atan2(a.pos.x, a.pos.z) * 0.55;
          focus = v.focus.copy(a.pos).applyAxisAngle(UP, f.groupYaw).multiplyScalar(0.28);
        }
        landedPose(f, camera.aspect, fov0, panelLayout(state.size.width, state.size.height), yawOff, pitchOff, v.pos, v.tgt, focus);
        const k = 1 - Math.exp(-(cam.dragging ? 9 : 2.6) * dt);
        camera.position.lerp(v.pos, k);
        cam.look.lerp(v.tgt, k);
        break;
      }
    }

    if (ship.shake > 0.001 && !reduced) {
      const t = world.time;
      v.shake.set(Math.sin(t * 37.3), Math.sin(t * 41.9 + 1.3), Math.sin(t * 33.1 + 2.1)).multiplyScalar(ship.shake * 0.2);
      camera.position.add(v.shake);
    }
    camera.lookAt(cam.look);
    if (roll) camera.rotateZ(roll);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = damp(camera.fov, fov, 3, dt);
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }, PRIORITY.camera);

  return null;
}

// ---------------------------------------------------------------------------
// Pointer: drag to look around, wheel to zoom, mouse position for parallax.

export function PointerControls() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    let down = false;
    let id = -1;
    let lx = 0;
    let ly = 0;
    let moved = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      down = true;
      id = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      moved = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        const r = el.getBoundingClientRect();
        input.pointerX = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        input.pointerY = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        input.pointerInside = e.target === el;
      }
      if (!down || e.pointerId !== id) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 5) {
        cam.dragging = true;
        cam.dragYaw = clamp(cam.dragYaw - dx * 0.0055, -2.8, 2.8);
        cam.dragPitch = clamp(cam.dragPitch + dy * 0.0042, -0.4, 0.8);
        cam.lastDrag = world.time;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      down = false;
      id = -1;
      if (cam.dragging) cam.lastDrag = world.time;
      cam.dragging = false;
    };
    const onLeave = () => {
      input.pointerInside = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (cam.mode !== 'follow') return;
      e.preventDefault();
      cam.zoom = clamp(cam.zoom * Math.exp(e.deltaY * 0.0011), 0.7, 1.7);
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('wheel', onWheel);
    };
  }, [gl]);
  return null;
}

// ---------------------------------------------------------------------------
// Screen projector: pins HTML labels, the edge arrow and hotspots to 3D points.

export function ScreenProjector() {
  const v = useMemo(() => ({ p: new Vector3(), fwd: new Vector3(), d: new Vector3(), n: new Vector3() }), []);
  const lastText = useRef(0);

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const s = getState();
    const W = state.size.width;
    const H = state.size.height;
    camera.getWorldDirection(v.fwd);
    const overlaysOpen = s.mapOpen || s.classic.open;
    const showLabels = (s.phase === 'flying' || s.phase === 'launching') && !overlaysOpen;
    const updateText = world.time - lastText.current > 0.25;
    if (updateText) lastText.current = world.time;
    const target = s.phase === 'flying' || s.phase === 'intro' ? destination(s) : null;

    // edge arrow towards the destination when it is off-screen
    const arrow = overlay.arrow;
    let arrowShown = false;
    if (arrow) {
      let show = false;
      if (target && s.phase === 'flying' && !overlaysOpen) {
        const f = FRAMES[target];
        v.d.subVectors(f.center, camera.position);
        const behind = v.d.dot(v.fwd) < 0;
        v.p.copy(f.center).project(camera);
        let nx = behind ? -v.p.x : v.p.x;
        let ny = behind ? -v.p.y : v.p.y;
        const onScreen = !behind && Math.abs(nx) < 0.97 && Math.abs(ny) < 0.95;
        if (!onScreen) {
          show = true;
          let len = Math.hypot(nx, ny);
          if (len < 1e-4) {
            nx = 0;
            ny = -1;
            len = 1;
          }
          nx /= len;
          ny /= len;
          const k = Math.min(0.84 / Math.max(Math.abs(nx), 1e-4), 0.74 / Math.max(Math.abs(ny), 1e-4));
          const ex = nx * k;
          const ey = ny * k;
          const x = clamp((ex * 0.5 + 0.5) * W, 84, W - 84);
          const y = clamp((-ey * 0.5 + 0.5) * H, 120, H - (s.isTouch ? 250 : 120));
          arrow.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`;
          arrow.style.setProperty('--angle', `${Math.atan2(-ey, ex).toFixed(3)}rad`);
          if (updateText && overlay.arrowDist) overlay.arrowDist.textContent = formatDistance(ship.pos.distanceTo(f.center) - f.R);
        }
      }
      setVisible(arrow, show);
      arrowShown = show;
    }

    // planet labels
    for (const f of FRAME_LIST) {
      const slot = overlay.labels.get(f.id);
      if (!slot) continue;
      v.p.copy(f.center);
      v.p.y += f.R * 1.28 + 1.8;
      v.d.subVectors(v.p, camera.position);
      const dist = v.d.length();
      let vis = showLabels && v.d.dot(v.fwd) > 0 && !(arrowShown && target === f.id);
      if (vis) {
        v.p.project(camera);
        const x = (v.p.x * 0.5 + 0.5) * W;
        const y = (-v.p.y * 0.5 + 0.5) * H;
        vis = x > -120 && x < W + 120 && y > -60 && y < H + 60;
        if (vis) {
          const scale = clamp(80 / dist, 0.74, 1.06);
          slot.root.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%) scale(${scale.toFixed(3)})`;
          const fade = s.phase === 'flying' ? clamp((360 - dist) / 140, 0.45, 1) : 0.85;
          slot.root.style.opacity = fade.toFixed(2);
          if (updateText && slot.dist) slot.dist.textContent = formatDistance(ship.pos.distanceTo(f.center) - f.R);
        }
      }
      setVisible(slot.root, vis);
      setData(slot.root, 'focused', s.focused === f.id && s.phase === 'flying');
      setData(slot.root, 'target', target === f.id);
    }

    // hotspots on the landed planet
    const showHot = s.phase === 'landed' && !!s.active && !overlaysOpen;
    const layout = panelLayout(W, H);
    const freeL = W * layout.left + 16;
    const freeR = W * (1 - layout.right) - 16;
    const freeT = Math.max(H * layout.top, 84);
    const freeB = H * (1 - layout.bottom) - 10;
    for (const { el, anchor } of overlay.hotspots.values()) {
      let vis = false;
      if (showHot && anchor.planet === s.active) {
        const f = FRAMES[anchor.planet];
        planetLocalToWorld(f, anchor.label, v.p);
        v.n.copy(v.p).sub(f.center).normalize();
        v.d.subVectors(camera.position, v.p).normalize();
        if (v.n.dot(v.d) > -0.08) {
          v.p.project(camera);
          const x = (v.p.x * 0.5 + 0.5) * W;
          const y = (-v.p.y * 0.5 + 0.5) * H;
          vis = v.p.z < 1 && x > freeL && x < freeR && y > freeT && y < freeB;
          if (vis) el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`;
        }
      }
      setVisible(el, vis);
    }
  }, PRIORITY.projector);

  return null;
}
