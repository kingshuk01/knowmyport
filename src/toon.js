import * as THREE from 'three';

// Shared "paper and ink" look: toon shading plus inverted-hull outlines.

export const COLORS = {
  paper: 0xf4f1e8,
  paper2: 0xe6e0cf,
  ink: 0x161616,
  accent: 0xff5a36,
  ok: 0x2fb67c,
  gold: 0xf2b705,
  bug: 0xe23b3b,
  blue: 0x4f7cff,
};

const gradient = (() => {
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

const matCache = new Map();
export function toon(color) {
  if (!matCache.has(color)) {
    matCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: gradient }));
  }
  return matCache.get(color);
}

export const inkMat = new THREE.MeshBasicMaterial({ color: COLORS.ink, side: THREE.BackSide });

/** Adds a black back-face shell around a mesh (geometry should be centred). */
export function outline(mesh, thickness = 0.06) {
  const shell = new THREE.Mesh(mesh.geometry, inkMat);
  shell.scale.setScalar(1 + thickness);
  shell.castShadow = false;
  shell.receiveShadow = false;
  shell.userData.isOutline = true;
  mesh.add(shell);
  return mesh;
}

/** Toon mesh with outline and shadows in one call. */
export function inked(geometry, color, thickness = 0.06) {
  const m = new THREE.Mesh(geometry, toon(color));
  m.castShadow = true;
  m.receiveShadow = true;
  return thickness > 0 ? outline(m, thickness) : m;
}

/** Canvas-drawn label sprite in the site's boxed-button style. */
export function labelSprite(text, { accent = false, height = 1.15 } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = '700 54px "Space Mono", ui-monospace, monospace';
  g.font = font;
  const pad = 14;
  // size the canvas to the text so long labels never clip
  const H = 144;
  const W = Math.ceil(g.measureText(text).width + 64 + pad * 2 + 12);
  c.width = W;
  c.height = H;
  // drop shadow
  g.fillStyle = accent ? '#ff5a36' : '#161616';
  g.fillRect(pad + 12, pad + 12, W - pad * 2 - 12, H - pad * 2 - 12);
  // box
  g.fillStyle = '#f4f1e8';
  g.fillRect(pad, pad, W - pad * 2 - 12, H - pad * 2 - 12);
  g.lineWidth = 8;
  g.strokeStyle = '#161616';
  g.strokeRect(pad, pad, W - pad * 2 - 12, H - pad * 2 - 12);
  g.fillStyle = '#161616';
  g.font = font; // resizing the canvas resets context state
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, (W - 12) / 2, (H - 12) / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set((height * W) / H, height, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/** Dashed ring lying flat on the ground. */
export function dashedRing(radius, { segments = 64, dash = 0.4, gap = 0.3, color = COLORS.ink, opacity = 1 } = {}) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({ color, dashSize: dash, gapSize: gap, transparent: opacity < 1, opacity });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}
