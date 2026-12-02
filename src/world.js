import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import fontJson from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { COLORS, toon, inked, outline, labelSprite, dashedRing } from './toon.js';

export const WORLD_RADIUS = 34;
export const PAD_RADIUS = 2.4;
export const PAD_HEIGHT = 0.25;

export const STATIONS = [
  { id: 'about', label: 'ABOUT', pos: [-11, -6] },
  { id: 'experience', label: 'EXPERIENCE', pos: [0, -11] },
  { id: 'projects', label: 'PROJECTS', pos: [11, -6] },
  { id: 'skills', label: 'SKILLS', pos: [11, 7] },
  { id: 'contact', label: 'CONTACT', pos: [-11, 7] },
  { id: 'arcade', label: '▶ ARCADE', pos: [0, 17], accent: true },
];

export const ARENA = { center: new THREE.Vector3(0, 0, 17), radius: 8 };

function groundTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f1e8';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(22,22,22,0.22)';
  for (let x = 0; x < 256; x += 32) {
    for (let y = 0; y < 256; y += 32) {
      g.beginPath();
      g.arc(x + 16, y + 16, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 20);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- station icons ----------
function iconAbout() {
  const g = new THREE.Group();
  const head = inked(new THREE.SphereGeometry(0.75, 24, 16), COLORS.paper);
  const ring = inked(new THREE.TorusGeometry(1.15, 0.08, 8, 48), COLORS.accent, 0.12);
  ring.rotation.x = Math.PI / 2.4;
  const eyeGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: COLORS.ink });
  const e1 = new THREE.Mesh(eyeGeo, eyeMat);
  const e2 = e1.clone();
  e1.position.set(-0.24, 0.12, 0.68);
  e2.position.set(0.24, 0.12, 0.68);
  g.add(head, ring, e1, e2);
  return g;
}

function iconExperience() {
  const g = new THREE.Group();
  const sizes = [
    [1.6, 0.5, 1.2, COLORS.paper],
    [1.3, 0.5, 1.0, COLORS.blue],
    [1.0, 0.5, 0.8, COLORS.paper],
    [0.7, 0.5, 0.6, COLORS.accent],
  ];
  sizes.forEach(([w, h, d, col], i) => {
    const b = inked(new THREE.BoxGeometry(w, h, d), col);
    b.position.y = i * 0.52 - 0.7;
    b.rotation.y = i * 0.18;
    g.add(b);
  });
  return g;
}

function iconProjects() {
  const g = new THREE.Group();
  const knot = inked(new THREE.TorusKnotGeometry(0.55, 0.18, 96, 12), COLORS.ok, 0.08);
  g.add(knot);
  return g;
}

function iconSkills() {
  const g = new THREE.Group();
  const core = inked(new THREE.IcosahedronGeometry(0.7, 0), COLORS.gold, 0.08);
  g.add(core);
  const orbit = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const s = inked(new THREE.BoxGeometry(0.22, 0.22, 0.22), i % 2 ? COLORS.paper : COLORS.blue, 0.15);
    const a = (i / 6) * Math.PI * 2;
    s.position.set(Math.cos(a) * 1.25, Math.sin(a * 2) * 0.2, Math.sin(a) * 1.25);
    orbit.add(s);
  }
  g.add(orbit);
  g.userData.spin = orbit;
  return g;
}

function iconContact() {
  const g = new THREE.Group();
  const env = inked(new THREE.BoxGeometry(1.7, 1.1, 0.25), COLORS.paper);
  g.add(env);
  // envelope flap lines
  const pts = [
    new THREE.Vector3(-0.85, 0.55, 0.13),
    new THREE.Vector3(0, -0.05, 0.13),
    new THREE.Vector3(0.85, 0.55, 0.13),
  ];
  const flap = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COLORS.ink }));
  g.add(flap);
  const seal = inked(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), COLORS.accent, 0.15);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, -0.02, 0.16);
  g.add(seal);
  return g;
}

function iconArcade() {
  const g = new THREE.Group();
  const body = inked(new THREE.BoxGeometry(1.3, 1.9, 1.0), COLORS.accent);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), new THREE.MeshBasicMaterial({ color: COLORS.ink }));
  screen.position.set(0, 0.35, 0.51);
  const pixelMat = new THREE.MeshBasicMaterial({ color: COLORS.ok });
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), pixelMat);
    p.position.set(-0.25 + i * 0.25, 0.35 + (i === 1 ? 0.12 : 0), 0.52);
    g.add(p);
  }
  const panel = inked(new THREE.BoxGeometry(1.3, 0.12, 0.5), COLORS.paper, 0.1);
  panel.position.set(0, -0.25, 0.6);
  panel.rotation.x = 0.3;
  const stick = inked(new THREE.SphereGeometry(0.1, 10, 10), COLORS.ink, 0.1);
  stick.position.set(-0.3, -0.12, 0.62);
  g.add(body, screen, panel, stick);
  return g;
}

const ICONS = {
  about: iconAbout,
  experience: iconExperience,
  projects: iconProjects,
  skills: iconSkills,
  contact: iconContact,
  arcade: iconArcade,
};

// ---------- decorations ----------
function tree(scale = 1) {
  const g = new THREE.Group();
  const trunk = inked(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), COLORS.ink, 0.0);
  trunk.position.y = 0.4;
  const top = inked(new THREE.ConeGeometry(0.75, 1.6, 7), COLORS.ok, 0.07);
  top.position.y = 1.5;
  g.add(trunk, top);
  g.scale.setScalar(scale);
  return g;
}

function rock(scale = 1) {
  const r = inked(new THREE.DodecahedronGeometry(0.6, 0), COLORS.paper2, 0.08);
  r.scale.set(scale, scale * 0.7, scale);
  r.position.y = 0.25 * scale;
  return r;
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildWorld(scene) {
  const world = { stations: [], colliders: [], floaters: [], pickables: [] };

  scene.background = new THREE.Color(COLORS.paper);
  scene.fog = new THREE.Fog(COLORS.paper, 34, 70);

  // lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0bc, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(12, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -26;
  sc.right = 26;
  sc.top = 26;
  sc.bottom = -26;
  sc.near = 1;
  sc.far = 70;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  world.sun = sun;

  // ground disc
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(WORLD_RADIUS + 30, 96),
    new THREE.MeshLambertMaterial({ map: groundTexture() }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  world.ground = ground;

  // world edge rings
  const edge = dashedRing(WORLD_RADIUS, { segments: 180, dash: 0.8, gap: 0.6 });
  edge.position.y = 0.02;
  scene.add(edge);
  const edge2 = dashedRing(WORLD_RADIUS + 3, { segments: 180, dash: 0.3, gap: 0.9, opacity: 0.5 });
  edge2.position.y = 0.02;
  scene.add(edge2);

  // spawn marker
  const spawn = dashedRing(1.6, { dash: 0.25, gap: 0.2 });
  spawn.position.y = 0.02;
  scene.add(spawn);

  // big 3D name
  const font = new FontLoader().parse(fontJson);
  const textGeo = new TextGeometry('KINGSHUK', {
    font,
    size: 4.2,
    depth: 1.4,
    curveSegments: 4,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  textGeo.computeBoundingBox();
  const tw = textGeo.boundingBox.max.x - textGeo.boundingBox.min.x;
  textGeo.translate(-tw / 2, 0, 0);
  const name = new THREE.Mesh(textGeo, toon(COLORS.ink));
  name.castShadow = true;
  name.receiveShadow = true;
  name.position.set(0, 0, -22);
  const nameShadow = new THREE.Mesh(textGeo, toon(COLORS.accent));
  nameShadow.position.set(0.45, -0.001, -22.9);
  nameShadow.receiveShadow = true;
  scene.add(name, nameShadow);
  world.colliders.push({ type: 'box', minX: -tw / 2 - 0.6, maxX: tw / 2 + 0.6, minZ: -23.6, maxZ: -20.0 });

  const sub = labelSprite('SOFTWARE ENGINEER', { height: 1.5 });
  sub.position.set(0, 6.6, -21.6);
  scene.add(sub);

  // stations
  for (const def of STATIONS) {
    const [x, z] = def.pos;
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const pad = inked(new THREE.CylinderGeometry(PAD_RADIUS, PAD_RADIUS + 0.1, PAD_HEIGHT, 40), def.accent ? COLORS.accent : COLORS.paper2, 0.03);
    pad.position.y = PAD_HEIGHT / 2;
    group.add(pad);

    const ring = dashedRing(PAD_RADIUS + 0.9, { dash: 0.35, gap: 0.25 });
    ring.position.y = 0.02;
    group.add(ring);

    const icon = ICONS[def.id]();
    icon.position.y = 3;
    group.add(icon);

    const label = labelSprite(def.label, { accent: def.accent });
    label.position.y = 5.2;
    group.add(label);

    // a path of stepping stones from the centre
    const dir = new THREE.Vector2(x, z);
    const len = dir.length();
    dir.normalize();
    for (let d = 2.8; d < len - PAD_RADIUS - 0.8; d += 1.3) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), toon(COLORS.paper2));
      stone.position.set(dir.x * d, 0.02, dir.y * d);
      stone.rotation.y = Math.atan2(dir.x, dir.y);
      stone.receiveShadow = true;
      outline(stone, 0.12);
      scene.add(stone);
    }

    scene.add(group);
    const station = { ...def, group, pad, icon, ring, labelSprite: label, center: new THREE.Vector3(x, 0, z) };
    pad.userData.station = station;
    icon.traverse((o) => {
      if (o.isMesh) o.userData.station = station;
    });
    world.pickables.push(pad, icon);
    world.stations.push(station);
  }

  // arena boundary for the arcade game
  const arenaRing = dashedRing(ARENA.radius, { segments: 120, dash: 0.6, gap: 0.4, color: COLORS.accent });
  arenaRing.position.set(ARENA.center.x, 0.03, ARENA.center.z);
  arenaRing.visible = false;
  scene.add(arenaRing);
  world.arenaRing = arenaRing;

  // scattered trees / rocks, kept away from stations, paths and the arena
  const rand = seeded(42);
  const blocked = (x, z) => {
    if (Math.hypot(x, z) < 6) return true;
    if (Math.hypot(x - ARENA.center.x, z - ARENA.center.z) < ARENA.radius + 2) return true;
    if (z < -19 && Math.abs(x) < 18) return true;
    if (z > 20 && Math.abs(x) < 14) return true; // camera foreground of the arena
    for (const s of STATIONS) {
      const [sx, sz] = s.pos;
      if (Math.hypot(x - sx, z - sz) < 5) return true;
      // distance to the path segment from origin to station
      const t = Math.max(0, Math.min(1, (x * sx + z * sz) / (sx * sx + sz * sz)));
      if (Math.hypot(x - sx * t, z - sz * t) < 2.2) return true;
    }
    return false;
  };
  let placed = 0;
  for (let i = 0; i < 400 && placed < 46; i++) {
    const a = rand() * Math.PI * 2;
    const r = 7 + rand() * (WORLD_RADIUS - 9);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    const isTree = rand() > 0.35;
    const s = 0.7 + rand() * 0.8;
    const obj = isTree ? tree(s) : rock(s);
    obj.position.x = x;
    obj.position.z = z;
    obj.rotation.y = rand() * Math.PI;
    scene.add(obj);
    world.colliders.push({ type: 'circle', x, z, r: isTree ? 0.6 * s : 0.55 * s });
    placed++;
  }

  // floating confetti blocks for depth
  for (let i = 0; i < 18; i++) {
    const colors = [COLORS.accent, COLORS.blue, COLORS.gold, COLORS.paper];
    const m = inked(new THREE.BoxGeometry(0.5, 0.5, 0.5), colors[i % colors.length], 0.12);
    const a = rand() * Math.PI * 2;
    const r = 22 + rand() * 12;
    m.position.set(Math.cos(a) * r, 8 + rand() * 8, Math.sin(a) * r);
    m.castShadow = false;
    m.userData.base = m.position.y;
    m.userData.phase = rand() * 10;
    scene.add(m);
    world.floaters.push(m);
  }

  return world;
}

export function updateWorld(world, t, dt) {
  for (const s of world.stations) {
    s.icon.rotation.y += dt * 0.6;
    s.icon.position.y = 3 + Math.sin(t * 1.6 + s.center.x) * 0.18;
    if (s.icon.userData.spin) s.icon.userData.spin.rotation.y -= dt * 1.4;
    s.ring.rotation.y += dt * 0.15;
  }
  for (const f of world.floaters) {
    f.position.y = f.userData.base + Math.sin(t * 0.8 + f.userData.phase) * 0.6;
    f.rotation.x += dt * 0.3;
    f.rotation.y += dt * 0.4;
  }
}
