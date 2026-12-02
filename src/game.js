import * as THREE from 'three';
import { COLORS, inked } from './toon.js';
import { ARENA } from './world.js';

// PACKET PANIC — messages rain into the arena; catch them before they hit the
// floor, grab golden commits, dodge bugs. Three dropped/corrupted = game over.

const SPAWN_Y = 16;
const CATCH_RADIUS = 1.35;
const CATCH_TOP = 2.6;
const MAX_LIVES = 3;
const BEST_KEY = 'km-packet-panic-best';

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}
function writeBest(v) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch {
    /* storage blocked: best score lasts for this visit only */
  }
}

// tiny WebAudio blips, created lazily on the first user gesture
let audio = null;
function blip(freq, dur = 0.08, type = 'square', vol = 0.06, slide = 0) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {
    /* audio unavailable */
  }
}
const sfx = {
  catch: () => blip(660, 0.07, 'square', 0.05, 300),
  gold: () => {
    blip(880, 0.08, 'square', 0.05);
    setTimeout(() => blip(1320, 0.12, 'square', 0.05), 70);
  },
  hurt: () => blip(220, 0.25, 'sawtooth', 0.07, -160),
  start: () => {
    [440, 550, 660, 880].forEach((f, i) => setTimeout(() => blip(f, 0.08), i * 80));
  },
  over: () => {
    [440, 330, 220].forEach((f, i) => setTimeout(() => blip(f, 0.18, 'triangle', 0.07), i * 160));
  },
};

const KINDS = {
  ok: { color: COLORS.ok, points: 1 },
  gold: { color: COLORS.gold, points: 5 },
  bug: { color: COLORS.bug, points: 0 },
};

function makeDrop(kind) {
  let mesh;
  if (kind === 'bug') {
    mesh = new THREE.Group();
    const core = inked(new THREE.IcosahedronGeometry(0.42, 0), COLORS.bug, 0.1);
    mesh.add(core);
    const legMat = new THREE.MeshBasicMaterial({ color: COLORS.ink });
    for (let i = 0; i < 6; i++) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), legMat);
      const a = (i / 6) * Math.PI * 2;
      leg.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
      leg.rotation.y = -a;
      mesh.add(leg);
    }
  } else {
    // message = an envelope-ish block with a header stripe
    mesh = new THREE.Group();
    const s = kind === 'gold' ? 0.75 : 0.6;
    const block = inked(new THREE.BoxGeometry(s, s * 0.7, s), KINDS[kind].color, 0.1);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(s * 1.01, s * 0.14, s * 1.01), new THREE.MeshBasicMaterial({ color: COLORS.ink }));
    stripe.position.y = s * 0.22;
    mesh.add(block, stripe);
  }
  return mesh;
}

function makeMarker(color) {
  const geo = new THREE.RingGeometry(0.55, 0.75, 28);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

export function createGame(scene, player, world, ui) {
  const drops = [];
  const particles = [];
  const particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

  const g = {
    running: false,
    score: 0,
    lives: MAX_LIVES,
    best: readBest(),
    elapsed: 0,
    spawnTimer: 0,
    caught: 0,
  };

  function burst(pos, color, n = 10) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(particleGeo, mat);
      p.position.copy(pos);
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 4;
      p.userData.v = new THREE.Vector3(Math.cos(a) * sp, 3 + Math.random() * 4, Math.sin(a) * sp);
      p.userData.life = 0.6 + Math.random() * 0.3;
      scene.add(p);
      particles.push(p);
    }
  }

  function clearDrops() {
    for (const d of drops) {
      scene.remove(d.mesh);
      scene.remove(d.marker);
    }
    drops.length = 0;
  }

  function spawn() {
    const difficulty = Math.min(1, g.elapsed / 75);
    const r = Math.random();
    const bugChance = 0.18 + difficulty * 0.17;
    const kind = r < 0.06 ? 'gold' : r < 0.06 + bugChance ? 'bug' : 'ok';
    const a = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (ARENA.radius - 1.2);
    const x = ARENA.center.x + Math.cos(a) * rad;
    const z = ARENA.center.z + Math.sin(a) * rad;
    const mesh = makeDrop(kind);
    mesh.position.set(x, SPAWN_Y, z);
    const marker = makeMarker(KINDS[kind].color);
    marker.position.set(x, 0.04, z);
    scene.add(mesh, marker);
    const fall = 4.2 + difficulty * 4.5 + Math.random() * 1.2;
    drops.push({ kind, mesh, marker, vy: fall, spin: (Math.random() - 0.5) * 6 });
  }

  function updateHud() {
    ui.setHud({ score: g.score, lives: g.lives, max: MAX_LIVES, best: g.best });
  }

  function start() {
    clearDrops();
    g.running = true;
    g.score = 0;
    g.lives = MAX_LIVES;
    g.elapsed = 0;
    g.spawnTimer = 0.8;
    g.caught = 0;
    player.teleport(ARENA.center);
    player.state.bounds = { center: ARENA.center, radius: ARENA.radius - 0.6 };
    world.arenaRing.visible = true;
    const arcade = world.stations.find((s) => s.id === 'arcade');
    arcade.icon.visible = false;
    arcade.labelSprite.visible = false;
    world.floaters.forEach((f) => (f.visible = false)); // don't confuse decor with drops
    updateHud();
    ui.showHud(true);
    sfx.start();
  }

  function stop() {
    g.running = false;
    clearDrops();
    player.state.bounds = null;
    world.arenaRing.visible = false;
    const arcade = world.stations.find((s) => s.id === 'arcade');
    arcade.icon.visible = true;
    arcade.labelSprite.visible = true;
    world.floaters.forEach((f) => (f.visible = true));
    ui.showHud(false);
  }

  function gameOver() {
    const isBest = g.score > g.best;
    if (isBest) {
      g.best = g.score;
      writeBest(g.best);
    }
    stop();
    sfx.over();
    ui.showGameOver({ score: g.score, best: g.best, isBest, caught: g.caught, seconds: Math.round(g.elapsed) });
  }

  function hurt(reason, pos) {
    g.lives -= 1;
    sfx.hurt();
    burst(pos, COLORS.bug, 14);
    ui.toast(reason);
    ui.shake();
    updateHud();
    if (g.lives <= 0) gameOver();
  }

  function update(dt) {
    // particles always animate (so the last burst finishes after game over)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.userData.life -= dt;
      p.userData.v.y -= 18 * dt;
      p.position.addScaledVector(p.userData.v, dt);
      p.rotation.x += dt * 8;
      p.scale.setScalar(Math.max(0.01, p.userData.life * 1.6));
      if (p.userData.life <= 0 || p.position.y < 0) {
        scene.remove(p);
        particles.splice(i, 1);
      }
    }
    if (!g.running) return;

    g.elapsed += dt;
    g.spawnTimer -= dt;
    if (g.spawnTimer <= 0) {
      spawn();
      const interval = Math.max(0.32, 1.05 - g.elapsed * 0.011);
      g.spawnTimer = interval * (0.7 + Math.random() * 0.6);
    }

    const ppos = player.position;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.mesh.position.y -= d.vy * dt;
      d.mesh.rotation.y += d.spin * dt;
      d.mesh.rotation.x += d.spin * 0.4 * dt;

      // landing marker fades in and tightens as the drop approaches
      const h = d.mesh.position.y / SPAWN_Y;
      d.marker.material.opacity = 0.25 + (1 - h) * 0.6;
      d.marker.scale.setScalar(0.7 + h * 1.6);

      const y = d.mesh.position.y;
      const horiz = Math.hypot(d.mesh.position.x - ppos.x, d.mesh.position.z - ppos.z);
      let remove = false;

      if (y < CATCH_TOP && y > 0.2 && horiz < CATCH_RADIUS) {
        if (d.kind === 'bug') {
          hurt('BUG IN PROD!', d.mesh.position);
        } else {
          const pts = KINDS[d.kind].points;
          g.score += pts;
          g.caught += 1;
          burst(d.mesh.position, KINDS[d.kind].color, d.kind === 'gold' ? 18 : 8);
          player.hop();
          if (d.kind === 'gold') {
            sfx.gold();
            ui.toast('+5 COMMIT');
          } else {
            sfx.catch();
            if (g.caught % 10 === 0) ui.toast(`${g.caught} ACKED!`);
          }
          updateHud();
        }
        remove = true;
      } else if (y <= 0.2) {
        if (d.kind === 'ok') hurt('MESSAGE DROPPED', d.mesh.position);
        else burst(d.mesh.position, d.kind === 'bug' ? COLORS.ink : COLORS.gold, 6);
        remove = true;
      }

      if (remove) {
        scene.remove(d.mesh);
        scene.remove(d.marker);
        drops.splice(i, 1);
        if (!g.running) return;
      }
    }
  }

  return {
    state: g,
    start,
    stop,
    update,
    get running() {
      return g.running;
    },
  };
}
