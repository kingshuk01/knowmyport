import './style.css';
import * as THREE from 'three';
import { buildWorld, updateWorld, ARENA, PAD_RADIUS } from './world.js';
import { createPlayer } from './player.js';
import { createGame } from './game.js';
import { createUI } from './ui.js';

const loaderFill = document.getElementById('loader-fill');
const setProgress = (p) => (loaderFill.style.width = `${Math.round(p * 100)}%`);

// UI first: it has no WebGL dependency, so the resume view works even if 3D fails
const ui = createUI();

async function boot() {
  setProgress(0.15);
  // labels are drawn to canvas, so the font must be ready first
  try {
    await Promise.race([
      Promise.all([document.fonts.load('700 54px "Space Mono"'), document.fonts.load('400 16px "Space Mono"')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    /* fall back to system mono */
  }
  setProgress(0.45);

  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 42, 60);

  const world = buildWorld(scene);
  setProgress(0.75);
  const player = createPlayer(scene);
  const game = createGame(scene, player, world, ui);
  setProgress(1);

  // ---------- input ----------
  const keys = new Set();
  const typing = (e) => /input|textarea|select/i.test(e.target.tagName);
  let nearStation = null;
  let openedFrom = null; // station id whose pad opened the current panel

  function openSection(id, { fromNav = false } = {}) {
    const station = world.stations.find((s) => s.id === id);
    if (id === 'arcade') {
      if (game.running) return;
      ui.showGameMenu();
      openedFrom = null;
      if (fromNav && station) player.setTarget(station.center);
      return;
    }
    if (game.running) game.stop();
    ui.openPanel(id);
    openedFrom = fromNav ? null : id;
    if (fromNav && station) player.setTarget(station.center);
  }

  ui.handlers.open = openSection;
  ui.handlers.startGame = () => {
    ui.closePanel();
    game.start();
  };
  ui.handlers.quitGame = () => {
    game.stop();
  };

  window.addEventListener('keydown', (e) => {
    if (typing(e) || ui.resumeMode) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      if (ui.overlayOpen) return;
      keys.add(k);
      ui.hideIntro();
      if (k.startsWith('arrow')) e.preventDefault();
    } else if (k === 'e' || (k === 'enter' && document.activeElement === document.body)) {
      if (nearStation && !game.running && !ui.overlayOpen) openSection(nearStation.id);
    } else if (k === 'escape') {
      if (ui.overlayOpen) ui.closeOverlay();
      else if (ui.panelOpen) ui.closePanel();
      else if (game.running) game.stop();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  function keyAxis() {
    let x = 0;
    let z = 0;
    if (keys.has('w') || keys.has('arrowup')) z -= 1;
    if (keys.has('s') || keys.has('arrowdown')) z += 1;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    return { x, z };
  }

  // click / tap / drag to walk
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  let dragging = false;

  function pointerToGround(e) {
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.ray.intersectPlane(groundPlane, hit) ? hit : null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (ui.overlayOpen) return;
    ui.hideIntro();
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (!game.running) {
      const picks = raycaster.intersectObjects(world.pickables, true);
      const st = picks.find((p) => p.object.userData.station)?.object.userData.station;
      if (st) {
        player.setTarget(st.center, st);
        return;
      }
    }
    const p = pointerToGround(e);
    if (p) {
      player.setTarget(p);
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const p = pointerToGround(e);
    if (p) player.setTarget(p);
  });
  const endDrag = () => (dragging = false);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // hover cursor over stations
  canvas.addEventListener('mousemove', (e) => {
    if (dragging) return;
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const over = !game.running && raycaster.intersectObjects(world.pickables, true).some((p) => p.object.userData.station);
    canvas.style.cursor = over ? 'pointer' : 'crosshair';
  });

  // ---------- resize ----------
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 62 : 40; // portrait phones need a wider view
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  if (matchMedia('(pointer: coarse)').matches) {
    document.querySelector('.intro-help').innerHTML = '<b>Tap</b> or <b>drag</b> on the ground to walk. Step onto a pad, then tap the prompt.';
  }

  // ---------- loop ----------
  const clock = new THREE.Clock();
  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const look = new THREE.Vector3(0, 1, 0);
  let introT = 0;

  let simTime = 0;

  function frame() {
    requestAnimationFrame(frame);
    if (ui.resumeMode) return; // no rendering while reading the plain resume
    step(Math.min(clock.getDelta(), 0.05));
    renderer.render(scene, camera);
  }

  function step(dt) {
    simTime += dt;
    const t = simTime;
    introT = Math.min(1, introT + dt * 0.55);

    const input = ui.overlayOpen ? { x: 0, z: 0 } : keyAxis();
    const arrived = player.update(dt, input, world.colliders, world.stations);
    if (arrived && !game.running) openSection(arrived.id);

    // proximity prompt
    nearStation = null;
    if (!game.running) {
      for (const s of world.stations) {
        if (Math.hypot(player.position.x - s.center.x, player.position.z - s.center.z) < PAD_RADIUS + 0.2) nearStation = s;
      }
    }
    ui.setPrompt(ui.overlayOpen ? null : nearStation);

    // walking away from a pad closes the panel it opened
    if (openedFrom && ui.panelOpen) {
      const s = world.stations.find((x) => x.id === openedFrom);
      if (Math.hypot(player.position.x - s.center.x, player.position.z - s.center.z) > PAD_RADIUS + 3.5) {
        ui.closePanel();
        openedFrom = null;
      }
    }

    updateWorld(world, t, dt);
    game.update(dt);

    // camera: follow player; frame the whole arena while playing
    const portrait = camera.aspect < 0.8;
    const dist = (game.running ? 1.25 : 1) * (portrait ? 1.15 : 1);
    if (game.running) camTarget.lerpVectors(player.position, ARENA.center, 0.6);
    else camTarget.copy(player.position);
    camPos.set(camTarget.x, camTarget.y + 12 * dist, camTarget.z + 17 * dist);
    const ease = introT < 1 ? 1 - Math.pow(1 - introT, 3) : 1;
    const k = 1 - Math.exp(-dt * (introT < 1 ? 1.5 + ease * 4 : 5));
    camera.position.lerp(camPos, k);
    look.lerp(new THREE.Vector3(camTarget.x, 1, camTarget.z - (game.running ? 0 : 2.5)), k);
    camera.lookAt(look);

    // keep the shadow frustum centred on the action
    world.sun.position.set(camTarget.x + 12, 22, camTarget.z + 10);
    world.sun.target.position.set(camTarget.x, 0, camTarget.z);
  }

  frame();
  setTimeout(() => document.getElementById('loader').classList.add('done'), 60);

  // expose a tiny debug handle (handy in devtools, harmless otherwise)
  window.__portfolio = {
    scene,
    camera,
    player,
    game,
    world,
    renderer,
    // advance the simulation by `seconds` in fixed steps (for testing in throttled tabs)
    simulate(seconds, dt = 1 / 60) {
      for (let s = 0; s < seconds; s += dt) step(dt);
      renderer.render(scene, camera);
    },
  };
}

boot().catch((err) => {
  console.error(err);
  // WebGL unavailable or something broke: fall back to the plain resume
  document.getElementById('loader').classList.add('done');
  ui.hideIntro();
  ui.setResume(true);
  document.getElementById('resume-toggle').hidden = true;
});
