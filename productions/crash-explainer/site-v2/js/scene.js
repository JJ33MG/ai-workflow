// The intersection in three.js, loaded lazily after first paint. It renders only when the story changes (no idle loop).
// World units are metres as in crashkit.py: x east, y north. three.js is y-up, so world (x, y) -> three (x, 0, -y).
import {
  Scene, Color, Fog, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Group, Mesh,
  PlaneGeometry, BoxGeometry, CylinderGeometry, RingGeometry, BufferGeometry, Float32BufferAttribute,
  MeshStandardMaterial, MeshBasicMaterial, InstancedMesh, Object3D, Vector3, CanvasTexture, SRGBColorSpace,
  DoubleSide, RoundedBoxGeometry,
} from "three";
import { carAt } from "./story.js";

const W = (x, y, z = 0) => new Vector3(x, z, -y);

const COL = {
  paper: 0xe3e8ec, ground: 0x8e9a8c, walk: 0xb9bdbf, asphalt: 0x50555c, white: 0xf2f3f4, yellow: 0xe0b23a,
  cross: 0xdadcdf, building: 0xc7ccd1, glass: 0x1e2732, tyre: 0x1a1c1f, pole: 0x3b4047, impact: 0xd9480f,
};

function quadsGeometry(rects, y) {
  // rects: [x0, y0, x1, y1] in world metres -> one flat geometry (one draw call per colour)
  const pos = [];
  for (const [x0, y0, x1, y1] of rects) {
    const a = W(x0, y0, y), b = W(x1, y0, y), c = W(x1, y1, y), d = W(x0, y1, y);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

function flat(color, rects, y) {
  return new Mesh(quadsGeometry(rects, y), new MeshStandardMaterial({ color, roughness: 0.95 }));
}

function roadMarkings(HALF, LANE) {
  const big = 260, white = [], yellow = [], cross = [];
  const lw = 0.15;
  for (const x of [-0.12, 0.12]) {          // double yellow centre lines outside the box
    for (const [a, b] of [[HALF + 3.5, big], [-big, -HALF - 3.5]]) {
      yellow.push([x - lw / 2, a, x + lw / 2, b], [a, x - lw / 2, b, x + lw / 2]);
    }
  }
  for (const sgn of [-1, 1]) {              // dashed lane lines
    for (let along = Math.floor(HALF + 4); along < big; along += 9) {
      for (const a0 of [along, -along - 3]) {
        white.push([sgn * LANE - lw / 2, a0, sgn * LANE + lw / 2, a0 + 3], [a0, sgn * LANE - lw / 2, a0 + 3, sgn * LANE + lw / 2]);
      }
    }
  }
  const sb = 0.45, s = HALF + 3.8;          // stop bars, right-hand traffic
  white.push([0.2, -s - sb / 2, HALF, -s + sb / 2], [-HALF, s - sb / 2, -0.2, s + sb / 2],
    [-s - sb / 2, -HALF, -s + sb / 2, -0.2], [s - sb / 2, 0.2, s + sb / 2, HALF]);
  for (let i = -6; i <= 6; i++) {           // crosswalks
    const a = i * 1.1;
    cross.push([a - 0.3, HALF + 0.6, a + 0.3, HALF + 3.0], [a - 0.3, -HALF - 3.0, a + 0.3, -HALF - 0.6],
      [HALF + 0.6, a - 0.3, HALF + 3.0, a + 0.3], [-HALF - 3.0, a - 0.3, -HALF - 0.6, a + 0.3]);
  }
  const g = new Group();
  g.add(flat(COL.white, white, 0.03), flat(COL.yellow, yellow, 0.03), flat(COL.cross, cross, 0.03));
  return g;
}

function streetName(text, [x, y], angle) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(245,246,247,0.85)";
  ctx.font = "600 56px 'Public Sans', system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text.split("").join(String.fromCharCode(8202)), 256, 50);
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
  const m = new Mesh(new PlaneGeometry(10.5, 2), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = (angle * Math.PI) / 180;
  m.position.copy(W(x, y, 0.05));
  return m;
}

function signal({ at: [x, y], state }, faceDeg) {
  const g = new Group();
  const pole = new Mesh(new CylinderGeometry(0.09, 0.11, 4.6, 10), new MeshStandardMaterial({ color: COL.pole, roughness: 0.6 }));
  pole.position.y = 2.3;
  const head = new Mesh(new BoxGeometry(0.42, 1.25, 0.36), new MeshStandardMaterial({ color: 0x23272c, roughness: 0.7 }));
  head.position.y = 4.85;
  g.add(pole, head);
  const colors = { red: 0xe64038, amber: 0xf5aa28, green: 0x46cd78 };
  ["red", "amber", "green"].forEach((name, j) => {
    const on = state === name;
    const lamp = new Mesh(new CylinderGeometry(0.12, 0.12, 0.06, 14),
      new MeshBasicMaterial({ color: on ? colors[name] : 0x3a3d42 }));
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 5.25 - j * 0.38, 0.19);
    g.add(lamp);
  });
  // a soft green disc on the ground, so the signal state also reads from straight above
  const halo = new Mesh(new RingGeometry(0.0, 0.7, 28), new MeshBasicMaterial({ color: colors[state] || 0x888888, transparent: true, opacity: 0.4, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.06;
  g.add(halo);
  g.position.copy(W(x, y));
  g.rotation.y = (faceDeg * Math.PI) / 180;
  return g;
}

function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const grd = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, "rgba(0,0,0,0.55)"); grd.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

function vehicle(car, shadowTex) {
  const L = car.length, Wd = car.width, suv = car.name === "SUV";
  const bodyH = suv ? 0.95 : 0.72, cabH = suv ? 0.72 : 0.55;
  const g = new Group();
  const paint = new MeshStandardMaterial({ color: new Color(car.color), roughness: 0.42, metalness: 0.15 });
  const body = new Mesh(new RoundedBoxGeometry(L, bodyH, Wd, 3, 0.16), paint);
  body.position.y = 0.34 + bodyH / 2;
  const cabL = L * (suv ? 0.62 : 0.5);
  const cabin = new Mesh(new RoundedBoxGeometry(cabL, cabH, Wd * 0.86, 3, 0.14),
    new MeshStandardMaterial({ color: COL.glass, roughness: 0.25, metalness: 0.3 }));
  cabin.position.set(suv ? -L * 0.08 : -L * 0.06, 0.34 + bodyH + cabH / 2 - 0.04, 0);
  const roof = new Mesh(new RoundedBoxGeometry(cabL * 0.86, 0.06, Wd * 0.8, 2, 0.03), paint);
  roof.position.set(cabin.position.x, cabin.position.y + cabH / 2, 0);
  g.add(body, cabin, roof);
  const tyre = new MeshStandardMaterial({ color: COL.tyre, roughness: 0.9 });
  const wGeo = new CylinderGeometry(0.34, 0.34, 0.26, 16);
  for (const sx of [L * 0.32, -L * 0.32]) for (const sz of [Wd / 2 - 0.08, -Wd / 2 + 0.08]) {
    const w = new Mesh(wGeo, tyre); w.rotation.x = Math.PI / 2; w.position.set(sx, 0.34, sz); g.add(w);
  }
  const lightGeo = new BoxGeometry(0.06, 0.14, 0.36);
  for (const sz of [Wd / 2 - 0.32, -Wd / 2 + 0.32]) {
    const head = new Mesh(lightGeo, new MeshBasicMaterial({ color: 0xfdf6e3 })); head.position.set(L / 2 + 0.01, 0.34 + bodyH * 0.62, sz);
    const tail = new Mesh(lightGeo, new MeshBasicMaterial({ color: 0xc62f2f })); tail.position.set(-L / 2 - 0.01, 0.34 + bodyH * 0.62, sz);
    g.add(head, tail);
  }
  const sh = new Mesh(new PlaneGeometry(L * 1.35, Wd * 1.6), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045;
  g.add(sh);
  return g;
}

function trail(data, car) {
  // a thin ribbon on the road along the path driven; drawRange reveals it up to the current time
  const pts = car.samples, half = 0.16, pos = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1e-6, nx = -(y1 - y0) / len * half, ny = (x1 - x0) / len * half;
    const a = W(x0 + nx, y0 + ny, 0.04), b = W(x0 - nx, y0 - ny, 0.04), c = W(x1 - nx, y1 - ny, 0.04), d = W(x1 + nx, y1 + ny, 0.04);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  const m = new Mesh(g, new MeshBasicMaterial({ color: new Color(car.color), transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide }));
  m.frustumCulled = false;
  return m;
}

function buildings() {
  // low, quiet blocks set back from the corners: depth for the 3D view, never in the way of the cameras
  const spots = [
    [24, 26, 14, 12, 7], [44, 24, 16, 10, 11], [26, 48, 12, 16, 9],
    [-26, 28, 14, 14, 6], [-46, 30, 16, 12, 10], [-28, 52, 12, 14, 8],
    [28, -26, 14, 12, 6], [48, -30, 14, 14, 9], [30, -50, 12, 14, 7],
    [-30, -44, 12, 10, 4], [-52, -30, 14, 12, 5],
  ];
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: COL.building, roughness: 0.9 }), spots.length);
  const o = new Object3D();
  spots.forEach(([x, y, w, d, h], i) => {
    o.position.copy(W(x, y, h / 2)); o.scale.set(w, h, d); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  });
  return mesh;
}

export function createScene(canvas, data, { maxDpr = 2 } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  const scene = new Scene();
  scene.background = new Color(COL.paper);
  scene.fog = new Fog(COL.paper, 90, 260);
  const camera = new PerspectiveCamera(38, 1, 0.5, 400);

  scene.add(new HemisphereLight(0xf4f7fa, 0x6b7466, 1.6));
  const sun = new DirectionalLight(0xfff4e2, 1.5); sun.position.set(-30, 60, 25); scene.add(sun);

  const { half: HALF, lane: LANE } = data;
  const ground = new Mesh(new PlaneGeometry(700, 700), new MeshStandardMaterial({ color: COL.ground, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const big = 300;
  scene.add(flat(COL.walk, [[-HALF - 3.5, -big, HALF + 3.5, big], [-big, -HALF - 3.5, big, HALF + 3.5]], 0.01));
  scene.add(flat(COL.asphalt, [[-HALF, -big, HALF, big], [-big, -HALF, big, HALF]], 0.02));
  scene.add(roadMarkings(HALF, LANE));
  scene.add(buildings());
  data.streets.forEach((s) => scene.add(streetName(s.name, s.at, s.angle)));
  // NB signal faces south (towards northbound traffic), SB faces north
  data.signals.forEach((s) => scene.add(signal(s, s.label === "NB" ? 0 : 180)));

  const shadowTex = shadowTexture();
  const cars = data.cars.map((car) => {
    const obj = vehicle(car, shadowTex), tr = trail(data, car);
    scene.add(obj, tr);
    return { car, obj, tr };
  });

  const [cx, cy] = data.contact;
  const ring = new Mesh(new RingGeometry(0.8, 1.05, 40), new MeshBasicMaterial({ color: COL.impact, transparent: true, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(W(cx, cy, 0.07));
  scene.add(ring);

  // named camera shots: [position, target], world metres
  const shots = {
    establish: [W(-70, -98, 52), W(0, -2, 0)],
    oblique: [W(-38, -52, 26), W(2, 0, 0)],
    top: [W(cx + 0.5, cy + 2.99, 78), W(cx + 0.5, cy + 3, 0)],
    topClose: [W(cx + 1.5, cy + 1.49, 50), W(cx + 1.5, cy + 1.5, 0)],
    final: [W(48, -46, 32), W(1.5, 1, 0)],
  };
  const UP_SKY = new Vector3(0, 1, 0), UP_NORTH = new Vector3(0, 0, -1);
  const tmpP = new Vector3(), tmpT = new Vector3(), up = new Vector3();

  let width = 1, height = 1, offsetX = 0;
  function resize(w, h, panelWidth = 0) {
    width = w; height = h; offsetX = panelWidth;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // shift the picture left by half the panel, so the crash sits in the free part of the stage
    if (panelWidth > 0) camera.setViewOffset(w + panelWidth, h, panelWidth, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  const projected = new Vector3();
  /** Sets the scene to a story state; returns the screen positions of the cars for the HTML tags. */
  function update(state) {
    const { t, shot, top } = state;
    const [p0, t0] = shots[shot.from], [p1, t1] = shots[shot.to];
    tmpP.lerpVectors(p0, p1, shot.k); tmpT.lerpVectors(t0, t1, shot.k);
    camera.position.copy(tmpP);
    up.lerpVectors(UP_SKY, UP_NORTH, top).normalize();
    camera.up.copy(up);
    camera.lookAt(tmpT);
    camera.updateMatrixWorld();

    const tags = cars.map(({ car, obj, tr }) => {
      const [x, y, h, mph] = carAt(data, car, t);
      obj.position.copy(W(x, y)); obj.rotation.y = h;
      const n = Math.max(0, Math.min(car.samples.length - 1, Math.round((t - data.t0) * data.rate)));
      tr.geometry.setDrawRange(0, n * 6);
      projected.copy(obj.position); projected.project(camera);
      return { label: car.label, mph, x: (projected.x * 0.5 + 0.5) * width, y: (-projected.y * 0.5 + 0.5) * height, visible: projected.z < 1 };
    });
    const k = t < 0 ? 0 : Math.min(1, t / 0.6);
    ring.visible = t >= 0;
    ring.scale.setScalar(1 + k * 2.2);
    ring.material.opacity = t < 0 ? 0 : 0.95 - k * 0.55;
    renderer.render(scene, camera);
    return tags;
  }

  function dispose() {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { for (const v of Object.values(o.material)) if (v && v.isTexture) v.dispose(); o.material.dispose(); }
    });
    renderer.dispose();
  }

  return { update, resize, dispose, renderer };
}
