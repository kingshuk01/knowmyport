import * as THREE from 'three';
import { COLORS, inked } from './toon.js';
import { WORLD_RADIUS, PAD_RADIUS, PAD_HEIGHT } from './world.js';

const SPEED = 7.5;
const PLAYER_R = 0.55;

export function createPlayer(scene) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = inked(new THREE.BoxGeometry(1.0, 1.0, 0.75), COLORS.paper);
  torso.position.y = 1.15;
  const belly = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ color: COLORS.accent }));
  belly.position.set(0, 1.08, 0.38);

  const head = inked(new THREE.BoxGeometry(0.9, 0.7, 0.8), COLORS.paper);
  head.position.y = 2.0;
  const visor = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), new THREE.MeshBasicMaterial({ color: COLORS.ink }));
  visor.position.set(0, 2.02, 0.405);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7dffcf });
  const eyeL = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.14), eyeMat);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.16, 2.03, 0.41);
  eyeR.position.set(0.16, 2.03, 0.41);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), new THREE.MeshBasicMaterial({ color: COLORS.ink }));
  antenna.position.set(0, 2.55, 0);
  const bulb = inked(new THREE.SphereGeometry(0.1, 10, 10), COLORS.accent, 0.2);
  bulb.position.set(0, 2.78, 0);

  const legGeo = new THREE.BoxGeometry(0.3, 0.6, 0.34);
  legGeo.translate(0, -0.3, 0);
  const legL = inked(legGeo, COLORS.ink, 0.0);
  const legR = inked(legGeo, COLORS.ink, 0.0);
  legL.position.set(-0.25, 0.65, 0);
  legR.position.set(0.25, 0.65, 0);

  const armGeo = new THREE.BoxGeometry(0.22, 0.65, 0.26);
  armGeo.translate(0, -0.28, 0);
  const armL = inked(armGeo, COLORS.blue, 0.08);
  const armR = inked(armGeo, COLORS.blue, 0.08);
  armL.position.set(-0.63, 1.5, 0);
  armR.position.set(0.63, 1.5, 0);

  body.add(torso, belly, head, visor, eyeL, eyeR, antenna, bulb, legL, legR, armL, armR);

  // soft blob shadow helps read height when jumping onto pads
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 24),
    new THREE.MeshBasicMaterial({ color: COLORS.ink, transparent: true, opacity: 0.12, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.015;
  scene.add(blob);

  root.position.set(0, 0, 3);
  scene.add(root);

  const state = {
    root,
    blob,
    velocity: new THREE.Vector3(),
    target: null, // Vector3 for click-to-move
    targetStation: null,
    walkPhase: 0,
    heading: 0, // facing the camera (+z)
    bounds: null, // { center, radius } override (arcade arena)
    celebrate: 0,
  };

  function setTarget(point, station = null) {
    state.target = point ? point.clone() : null;
    state.targetStation = station;
  }

  function clearTarget() {
    state.target = null;
    state.targetStation = null;
  }

  function teleport(v) {
    root.position.set(v.x, 0, v.z);
    state.velocity.set(0, 0, 0);
    clearTarget();
  }

  function resolveCollisions(pos, colliders) {
    for (const c of colliders) {
      if (c.type === 'circle') {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + PLAYER_R;
        if (d < min && d > 1e-4) {
          pos.x = c.x + (dx / d) * min;
          pos.z = c.z + (dz / d) * min;
        }
      } else if (c.type === 'box') {
        if (pos.x > c.minX - PLAYER_R && pos.x < c.maxX + PLAYER_R && pos.z > c.minZ - PLAYER_R && pos.z < c.maxZ + PLAYER_R) {
          // push out along the shallowest axis
          const pushes = [
            [c.minX - PLAYER_R - pos.x, 0],
            [c.maxX + PLAYER_R - pos.x, 0],
            [0, c.minZ - PLAYER_R - pos.z],
            [0, c.maxZ + PLAYER_R - pos.z],
          ];
          pushes.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          pos.x += pushes[0][0];
          pos.z += pushes[0][1];
        }
      }
    }
    const b = state.bounds || { center: new THREE.Vector3(), radius: WORLD_RADIUS - 1 };
    const dx = pos.x - b.center.x;
    const dz = pos.z - b.center.z;
    const d = Math.hypot(dx, dz);
    if (d > b.radius) {
      pos.x = b.center.x + (dx / d) * b.radius;
      pos.z = b.center.z + (dz / d) * b.radius;
    }
  }

  /**
   * input: { x, z } in world axes from keyboard (-1..1). Keyboard overrides click target.
   * returns the station the player arrived at via click, if any.
   */
  function update(dt, input, colliders, stations) {
    const desired = new THREE.Vector3();
    let arrivedStation = null;

    if (input.x || input.z) {
      clearTarget();
      desired.set(input.x, 0, input.z);
      if (desired.lengthSq() > 1) desired.normalize();
    } else if (state.target) {
      const to = new THREE.Vector3(state.target.x - root.position.x, 0, state.target.z - root.position.z);
      const dist = to.length();
      const stopAt = state.targetStation ? PAD_RADIUS * 0.55 : 0.15;
      if (dist < stopAt) {
        arrivedStation = state.targetStation;
        clearTarget();
      } else {
        desired.copy(to.normalize()).multiplyScalar(Math.min(1, dist / 0.8));
      }
    }

    desired.multiplyScalar(SPEED);
    const k = 1 - Math.exp(-dt * 14);
    state.velocity.lerp(desired, k);

    const pos = root.position;
    pos.x += state.velocity.x * dt;
    pos.z += state.velocity.z * dt;
    resolveCollisions(pos, colliders);

    // stand on top of pads
    let floor = 0;
    for (const s of stations) {
      if (Math.hypot(pos.x - s.center.x, pos.z - s.center.z) < PAD_RADIUS) floor = PAD_HEIGHT;
    }
    pos.y += (floor - pos.y) * (1 - Math.exp(-dt * 18));

    // face movement direction
    const speed = Math.hypot(state.velocity.x, state.velocity.z);
    if (speed > 0.3) {
      const targetHeading = Math.atan2(state.velocity.x, state.velocity.z);
      let diff = targetHeading - state.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      state.heading += diff * (1 - Math.exp(-dt * 12));
    }
    root.rotation.y = state.heading;

    // walk cycle
    const moving = speed / SPEED;
    state.walkPhase += dt * (4 + speed * 1.4);
    const swing = Math.sin(state.walkPhase) * 0.7 * moving;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armL.rotation.x = -swing * 0.9;
    armR.rotation.x = swing * 0.9;
    body.position.y = Math.abs(Math.sin(state.walkPhase)) * 0.12 * moving;
    head.rotation.z = Math.sin(state.walkPhase * 0.5) * 0.04 * moving;

    // celebration hop (after catching things)
    if (state.celebrate > 0) {
      state.celebrate = Math.max(0, state.celebrate - dt);
      const p = state.celebrate / 0.35;
      body.position.y += Math.sin(p * Math.PI) * 0.35;
      armL.rotation.z = -p * 1.4;
      armR.rotation.z = p * 1.4;
    } else {
      armL.rotation.z = 0;
      armR.rotation.z = 0;
    }

    blob.position.x = pos.x;
    blob.position.z = pos.z;
    blob.position.y = pos.y + 0.015;
    blob.scale.setScalar(1 - body.position.y * 0.5);

    return arrivedStation;
  }

  return {
    state,
    root,
    update,
    setTarget,
    clearTarget,
    teleport,
    hop: () => (state.celebrate = 0.35),
    get position() {
      return root.position;
    },
  };
}
