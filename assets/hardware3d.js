// Mimamori Sun · interactive 3D models of the Panel Hub and the Load Manager.
// Built procedurally with three.js from the deck renders (yellow lid, dark base).
// Units are centimetres; the models are design concepts, not engineering drawings.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const C = {
  sun: 0xF2B705, base: 0x2B3034, night: 0x062F2B, forest: 0x1F5C55, teal: 0x3C8D83,
  black: 0x141618, red: 0xC62828, silver: 0xC9CED3, pcb: 0x0F5E45, blue: 0x2A63B8,
  green: 0x2E8B57, copper: 0xB87333, cream: 0xE9E2CF,
};

const viewer = document.getElementById('viewer');

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  } catch (e) {
    viewer.classList.add('no-webgl');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewer.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.1;
  controls.minDistance = 12;
  controls.maxDistance = 90;
  controls.maxPolarAngle = Math.PI * 0.49;

  const sunLight = new THREE.DirectionalLight(0xffffff, 2.2);
  sunLight.position.set(18, 30, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  sunLight.shadow.radius = 6;
  scene.add(sunLight);
  scene.add(new THREE.HemisphereLight(0xE8F1EF, 0x062F2B, 0.6));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const models = { hub: buildPanelHub(), lm: buildLoadManager() };
  Object.values(models).forEach(m => { m.group.visible = false; scene.add(m.group); });

  let current = 'hub';
  let explodeTarget = 0, explode = 0;

  function show(key) {
    current = key;
    Object.entries(models).forEach(([k, m]) => { m.group.visible = k === key; });
    const m = models[key];
    camera.position.copy(m.camera);
    controls.target.copy(m.target);
    controls.update();
    renderParts(m.info);
    document.querySelectorAll('#modelSeg button').forEach(b => b.classList.toggle('on', b.dataset.model === key));
  }

  function renderParts(info) {
    document.getElementById('partsTitle').textContent = info.title;
    document.getElementById('partsLead').textContent = info.lead;
    document.getElementById('parts').innerHTML = info.parts.map(([n, d]) => `<li><b>${n}</b><span class="muted">${d}</span></li>`).join('');
  }

  document.querySelectorAll('#modelSeg button').forEach(b => b.addEventListener('click', () => show(b.dataset.model)));
  const explodeBtn = document.getElementById('explode');
  explodeBtn.addEventListener('click', () => {
    explodeTarget = explodeTarget ? 0 : 1;
    explodeBtn.textContent = explodeTarget ? 'Close the unit' : 'Open the unit';
  });
  const spinBtn = document.getElementById('spin');
  spinBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    spinBtn.textContent = controls.autoRotate ? 'Pause rotation' : 'Resume rotation';
  });
  renderer.domElement.addEventListener('pointerdown', () => {
    if (controls.autoRotate) { controls.autoRotate = false; spinBtn.textContent = 'Resume rotation'; }
  });
  document.getElementById('glb').addEventListener('click', () => exportGLB(models[current]));

  function resize() {
    const w = viewer.clientWidth, h = viewer.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewer);
  resize();

  // Render only while the viewer is on screen.
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.01 }).observe(viewer);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    explode += (explodeTarget - explode) * Math.min(1, dt * 5);
    const t = clock.elapsedTime;
    Object.values(models).forEach(m => m.update(explode, t));
    controls.target.y = models[current].target.y + explode * 2.5; // keep the lifted lid in frame
    controls.update();
    renderer.render(scene, camera);
  });

  // Deep links: ?model=lm opens on the Load Manager, ?open=1 shows the inside.
  const q = new URLSearchParams(location.search);
  show(q.get('model') === 'lm' ? 'lm' : 'hub');
  if (q.get('open') === '1') { explode = explodeTarget = 1; explodeBtn.textContent = 'Close the unit'; }
  if (q.get('spin') === '0') { controls.autoRotate = false; spinBtn.textContent = 'Resume rotation'; }
  viewer.classList.add('ready');
}

/* ---------- helpers ---------- */

function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map ?? null });
}
function mesh(geo, m, shadow = true) {
  const x = new THREE.Mesh(geo, m);
  x.castShadow = shadow; x.receiveShadow = shadow;
  return x;
}
const rbox = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), m);
const box = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
function cylZ(r, len, m, seg = 32) { // cylinder along +z
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateX(Math.PI / 2);
  return mesh(g, m);
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function decal(w, d, tex, rough = 0.6) { // flat plane on a top surface, readable from +z
  const p = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: rough }), false);
  p.rotation.x = -Math.PI / 2;
  p.receiveShadow = true;
  return p;
}
function labelTex(title, subtitle) {
  return canvasTex(1024, 360, (g, w, h) => {
    g.strokeStyle = '#1b1f22'; g.lineWidth = 10;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#1b1f22';
    g.font = 'bold 120px Cambria, Georgia, serif';
    g.fillText('MIMAMORI SUN', 60, 160);
    g.font = 'bold 62px Cambria, Georgia, serif';
    g.fillText(title, 64, 250);
    g.font = '38px Cambria, Georgia, serif';
    g.fillText(subtitle, 66, 315);
  });
}
function led(color) {
  const g = new THREE.Group();
  g.add(cylY(0.34, 0.12, mat(C.black, { rough: 0.4 })));
  const bulb = mesh(new THREE.SphereGeometry(0.24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { emissive: color, ei: 1.6, rough: 0.2 }), false);
  bulb.position.y = 0.06;
  g.add(bulb);
  g.userData.bulb = bulb;
  return g;
}
function cylY(r, h, m, seg = 24) { return mesh(new THREE.CylinderGeometry(r, r, h, seg), m); }
function screw(r = 0.28) {
  const s = cylY(r, 0.12, mat(C.silver, { metal: 0.9, rough: 0.3 }));
  const slot = box(r * 1.5, 0.05, 0.07, mat(0x555555));
  slot.position.y = 0.06;
  s.add(slot);
  return s;
}
function cable(points, r, m) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(new THREE.TubeGeometry(curve, 48, r, 12, false), m);
}

// MC4 connector pointing along +z from origin, with a red ring and a cable.
function mc4(cableColor) {
  const g = new THREE.Group();
  const blk = mat(C.black, { rough: 0.45 });
  g.add(at(cylZ(0.62, 0.5, blk, 6), 0, 0, 0.25));           // gland nut
  g.add(at(cylZ(0.48, 2.2, blk), 0, 0, 1.6));               // body
  g.add(at(cylZ(0.51, 0.22, mat(C.red, { rough: 0.35 })), 0, 0, 2.5)); // red seal ring
  g.add(at(cylZ(0.56, 0.9, blk, 8), 0, 0, 3.1));            // locking sleeve
  g.add(at(cylZ(0.4, 0.8, blk), 0, 0, 3.9));                // tail nut
  g.add(cable([[0, 0, 4.2], [0, 0, 6.5], [0, -0.6, 9], [0, -1.4, 10.5], [0, -1.5, 13]], 0.22, mat(cableColor, { rough: 0.6 })));
  return g;
}

function esp32Module() {
  const g = new THREE.Group();
  g.add(box(1.8, 0.1, 2.55, mat(0x1d2a44, { rough: 0.6 })));
  const shield = box(1.6, 0.32, 1.75, mat(C.silver, { metal: 0.85, rough: 0.35 }));
  shield.position.set(0, 0.21, 0.32);
  g.add(shield);
  const txt = decal(1.5, 1.6, canvasTex(256, 272, (c, w, h) => {
    c.fillStyle = '#1b1f22';
    c.font = 'bold 40px Arial'; c.fillText('ESPRESSIF', 22, 70);
    c.font = 'bold 50px Arial'; c.fillText('ESP32', 50, 150);
    c.font = '24px Arial'; c.fillText('Wi-Fi · ESP-NOW', 40, 210);
  }), 0.4);
  txt.position.set(0, 0.375, 0.32);
  g.add(txt);
  const ant = decal(1.6, 0.6, canvasTex(256, 96, (c) => {
    c.strokeStyle = '#c9a227'; c.lineWidth = 8; c.beginPath();
    c.moveTo(20, 80); c.lineTo(20, 20); c.lineTo(80, 20); c.lineTo(80, 70); c.lineTo(140, 70); c.lineTo(140, 20); c.lineTo(200, 20); c.lineTo(200, 70); c.lineTo(236, 70); c.stroke();
  }));
  ant.position.set(0, 0.056, -0.9);
  g.add(ant);
  return g;
}
function chip(w, d, h = 0.18) { return box(w, h, d, mat(0x111111, { rough: 0.5 })); }
function cap(r, h, color = 0x1f3f8f) {
  const g = new THREE.Group();
  g.add(at(cylY(r, h, mat(color, { rough: 0.35 })), 0, h / 2, 0));
  g.add(at(cylY(r * 0.98, 0.02, mat(C.silver, { metal: 0.8, rough: 0.3 })), 0, h + 0.01, 0));
  return g;
}
function terminal(n, color = C.blue) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const b = box(0.5, 0.75, 0.8, mat(color, { rough: 0.5 }));
    b.position.set(i * 0.52 - (n - 1) * 0.26, 0.375, 0);
    g.add(b);
    g.add(at(screw(0.15), i * 0.52 - (n - 1) * 0.26, 0.76, -0.08));
  }
  return g;
}
function pcbBoard(w, d) {
  const t = canvasTex(1024, Math.round(1024 * d / w), (g, W, H) => {
    g.fillStyle = '#0f5e45'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(201,162,39,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * W, y = Math.random() * H;
      g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 260, y); g.lineTo(x + (Math.random() - 0.5) * 260, y + (Math.random() - 0.5) * 200);
      g.stroke();
    }
    g.fillStyle = 'rgba(232,241,239,.85)'; g.font = 'bold 30px Arial';
    g.fillText('MIMAMORI SUN', 24, H - 26);
  });
  const g = new THREE.Group();
  const b = mesh(new THREE.BoxGeometry(w, 0.16, d), [mat(C.pcb), mat(C.pcb), mat(0xffffff, { map: t, rough: 0.5 }), mat(C.pcb), mat(C.pcb), mat(C.pcb)]);
  g.add(b);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(at(cylY(0.25, 0.17, mat(C.silver, { metal: 0.9, rough: 0.3 })), sx * (w / 2 - 0.5), 0, sz * (d / 2 - 0.5))));
  return g;
}

/* ---------- Panel Hub ---------- */
function buildPanelHub() {
  const group = new THREE.Group();
  const W = 18, H = 3.6, D = 11;

  const base = rbox(W, H, D, 0.5, mat(C.base, { rough: 0.6 }));
  base.position.y = H / 2;
  group.add(base);
  const lip = rbox(W - 0.6, 0.25, D - 0.6, 0.1, mat(0x1d2124));
  lip.position.y = H + 0.05;
  group.add(lip);

  // Lid (moves up when the unit opens)
  const lid = new THREE.Group();
  lid.add(rbox(W + 0.2, 0.7, D + 0.2, 0.3, mat(C.sun, { rough: 0.42 })));
  const label = decal(9.5, 3.35, labelTex('PANEL HUB', 'Watching over every panel'), 0.5);
  label.position.set(-2.4, 0.36, 1.2);
  lid.add(label);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => lid.add(at(screw(), sx * (W / 2 - 0.7), 0.36, sz * (D / 2 - 0.7))));
  const leds = [0x37d67a, 0x37d67a, 0xF2B705, 0xE5534B].map((c, i) => at(led(c), 4.6 + i * 1.05, 0.36, -3.6));
  leds.forEach(l => lid.add(l));
  const ledTxt = decal(4.4, 0.7, canvasTex(512, 80, (g) => { g.fillStyle = '#1b1f22'; g.font = 'bold 34px Arial'; ['PWR', 'NET', 'WARN', 'FAULT'].forEach((s, i) => g.fillText(s, 8 + i * 122, 54)); }));
  ledTxt.position.set(6.2, 0.365, -2.75);
  lid.add(ledTxt);
  const lidY = H + 0.42;
  lid.position.y = lidY;
  group.add(lid);

  // Antenna (back-left corner)
  const antenna = new THREE.Group();
  antenna.add(cylY(0.45, 0.6, mat(C.black)));
  const rod = cylY(0.2, 7.5, mat(C.black, { rough: 0.5 }));
  rod.position.y = 3.9;
  antenna.add(rod);
  antenna.position.set(-W / 2 + 0.9, H - 0.3, -D / 2 - 0.35);
  antenna.rotation.set(-0.35, 0, 0.12);
  group.add(antenna);

  // MC4 inputs on the front face: four panels, alternating cable colours
  [-6, -2, 2, 6].forEach((x, i) => {
    const m = mc4(i % 2 ? 0x2a2a2a : 0x8b1d1d);
    m.position.set(x, 1.7, D / 2);
    group.add(m);
  });
  // Output to the charge controller on the right end
  const out = new THREE.Group();
  out.add(at(cylZ(0.7, 0.6, mat(C.black), 6), 0, 0, 0.3));
  out.add(cable([[0, 0, 0.5], [0, 0, 3], [0, -1.2, 5.5], [0, -1.65, 8]], 0.32, mat(0x1b1b1b)));
  out.rotation.y = Math.PI / 2;
  out.position.set(W / 2, 1.65, -1.5);
  group.add(out);

  // Inside: the board
  const pcb = new THREE.Group();
  pcb.add(pcbBoard(W - 2, D - 2));
  const esp = esp32Module(); esp.position.set(-5.2, 0.1, -2.2); pcb.add(esp);
  [-6, -2, 2, 6].forEach(x => {
    pcb.add(at(chip(0.7, 0.55), x, 0.17, 1.4));                               // current / voltage sensor
    pcb.add(at(box(1.4, 0.35, 0.45, mat(0xC9A227, { metal: 0.6, rough: 0.3 })), x, 0.25, 2.3)); // shunt
    const tb = terminal(2); tb.position.set(x, 0.08, 3.6); pcb.add(tb);       // MC4 inputs
  });
  pcb.add(at(chip(1.2, 1.2, 0.25), 0.5, 0.2, -2.4));                          // ADC
  pcb.add(at(chip(1.0, 0.8, 0.3), 3.2, 0.2, -2.6));                           // regulator
  [4.6, 5.5].forEach(x => pcb.add(at(cap(0.38, 0.9), x, 0.08, -2.4)));
  pcb.add(at(cap(0.28, 0.6, 0x333333), 6.4, 0.08, -2.4));
  [[-2.2, -2.6], [-1.2, -2.6]].forEach(([x, z]) => pcb.add(at(chip(0.45, 0.3, 0.12), x, 0.15, z)));
  const pcbY = 2.1;
  pcb.position.y = pcbY;
  group.add(pcb);

  return {
    group,
    camera: new THREE.Vector3(20, 17, 26),
    target: new THREE.Vector3(0, 2.6, 1.5),
    update(e, t) {
      lid.position.y = lidY + e * 5.5;
      lid.rotation.x = -e * 0.12;
      pcb.position.y = pcbY + e * 2.8;
      leds[3].userData.bulb.material.emissiveIntensity = 0.6 + 1.2 * (0.5 + 0.5 * Math.sin(t * 4));
    },
    info: {
      title: 'Panel Hub · 見守る Watch',
      lead: 'One hub per array, on any brand. It measures every panel and finds the one that failed.',
      parts: [
        ['MC4 inputs', 'Standard solar connectors, with protection, one pair per panel'],
        ['Sensing per channel', 'Current and voltage of each panel, through a shunt and a sensor chip'],
        ['ESP32 module', 'Reads the sensors and compares panels'],
        ['ESP-NOW antenna', 'Local radio link to the Load Manager'],
        ['Status LEDs', 'Power, network, warning and fault'],
        ['Sealed enclosure', 'Yellow lid on a dark base, for outdoor use'],
      ],
    },
  };
}

/* ---------- Load Manager ---------- */
function buildLoadManager() {
  const group = new THREE.Group();
  const W = 22, H = 5.4, D = 14;

  const base = rbox(W, H, D, 0.6, mat(C.base, { rough: 0.6 }));
  base.position.y = H / 2;
  group.add(base);
  const lip = rbox(W - 0.7, 0.25, D - 0.7, 0.1, mat(0x1d2124));
  lip.position.y = H + 0.05;
  group.add(lip);

  const lid = new THREE.Group();
  lid.add(rbox(W + 0.2, 0.8, D + 0.2, 0.35, mat(C.sun, { rough: 0.42 })));
  const label = decal(10, 3.5, labelTex('LOAD MANAGER', 'Keeps essentials on'), 0.5);
  label.position.set(-4.6, 0.41, 2.6);
  lid.add(label);
  // Display
  const bezel = rbox(6.4, 0.2, 3.4, 0.08, mat(C.black, { rough: 0.3 }));
  bezel.position.set(5.2, 0.45, -3.2);
  lid.add(bezel);
  const lcdTex = canvasTex(640, 320, (g, w, h) => {
    g.fillStyle = '#0b1f1c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7CF2B4'; g.font = 'bold 46px "Courier New", monospace';
    g.fillText('PV   1.42 kW', 30, 70);
    g.fillText('BAT  78 %', 30, 140);
    g.fillStyle = '#F2B705';
    g.fillText('FRIDGE  ON', 30, 210);
    g.fillStyle = '#B5CCC7'; g.font = '30px "Courier New", monospace';
    g.fillText('Forecast: sunny', 30, 275);
  });
  const lcd = mesh(new THREE.PlaneGeometry(5.8, 2.9), new THREE.MeshStandardMaterial({ map: lcdTex, emissive: 0xffffff, emissiveMap: lcdTex, emissiveIntensity: 0.9, roughness: 0.15 }), false);
  lcd.rotation.x = -Math.PI / 2;
  lcd.position.set(5.2, 0.56, -3.2);
  lid.add(lcd);
  const leds = [0x37d67a, 0xF2B705, 0xE5534B].map((c, i) => at(led(c), -0.6 + i * 1.1, 0.41, -3.9));
  leds.forEach(l => lid.add(l));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => lid.add(at(screw(), sx * (W / 2 - 0.8), 0.41, sz * (D / 2 - 0.8))));
  const lidY = H + 0.45;
  lid.position.y = lidY;
  group.add(lid);

  // 2G antenna, back-right
  const ant = new THREE.Group();
  ant.add(cylY(0.5, 0.7, mat(C.black)));
  const stub = cylY(0.32, 4.2, mat(C.black, { rough: 0.5 }));
  stub.position.y = 2.4;
  ant.add(stub);
  ant.add(at(mesh(new THREE.SphereGeometry(0.32, 16, 8), mat(C.black)), 0, 4.5, 0));
  ant.position.set(W / 2 - 1.2, H - 0.4, -D / 2 - 0.4);
  ant.rotation.x = -0.25;
  group.add(ant);

  // Cable glands on the front: loads out (fridge first)
  [-7.5, -2.5, 2.5, 7.5].forEach((x, i) => {
    const g = new THREE.Group();
    g.add(at(cylZ(0.95, 0.7, mat(C.black, { rough: 0.45 }), 6), 0, 0, 0.35));
    g.add(at(cylZ(0.75, 0.9, mat(0x222222, { rough: 0.5 })), 0, 0, 1.1));
    const dome = at(mesh(new THREE.SphereGeometry(0.62, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x222222)), 0, 0, 1.55);
    dome.rotation.x = Math.PI / 2;
    g.add(dome);
    g.add(cable([[0, 0, 1.6], [0, 0, 4], [x * 0.06, -1.4, 7], [x * 0.12, -2.4, 9.5], [x * 0.18, -2.45, 13]], 0.38, mat(0x1b1b1b)));
    g.position.set(x, 2.5, D / 2);
    group.add(g);
  });
  // Input from the battery, left end
  const inp = new THREE.Group();
  inp.add(at(cylZ(0.9, 0.7, mat(C.black), 6), 0, 0, 0.35));
  inp.add(cable([[0, 0, 0.6], [0, 0, 3], [0, -1.5, 6], [0, -2.45, 9]], 0.42, mat(0x7a1717)));
  inp.rotation.y = -Math.PI / 2;
  inp.position.set(-W / 2, 2.5, -3);
  group.add(inp);

  // Inside
  const pcb = new THREE.Group();
  pcb.add(pcbBoard(W - 2.4, D - 2.4));
  const esp = esp32Module(); esp.position.set(-6.5, 0.1, -3); pcb.add(esp);
  [-7.5, -2.5, 2.5, 7.5].forEach((x, i) => {
    const relay = box(2.0, 1.5, 1.6, mat(C.blue, { rough: 0.45 }));
    relay.position.set(x, 0.83, 1.6);
    pcb.add(relay);
    const rl = decal(1.8, 1.4, canvasTex(200, 160, (g) => { g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.fillText('RELAY', 40, 60); g.font = '22px Arial'; g.fillText(['FRIDGE', 'LIGHTS', 'SOCKETS', 'OTHER'][i], 36, 110); }));
    rl.position.set(x, 1.59, 1.6);
    pcb.add(rl);
    const tb = terminal(3, C.green); tb.position.set(x, 0.08, 4.4); pcb.add(tb);
  });
  // 2G modem daughter board with SIM
  const modem = new THREE.Group();
  modem.add(box(4.2, 0.1, 3.2, mat(0x174a3a)));
  modem.add(at(box(2.2, 0.35, 2.0, mat(C.silver, { metal: 0.85, rough: 0.35 })), -0.6, 0.22, 0));
  modem.add(at(box(1.4, 0.18, 1.6, mat(0xBFC4C9, { metal: 0.7, rough: 0.4 })), 1.35, 0.14, 0));
  const mt = decal(2.1, 1.9, canvasTex(220, 200, (g) => { g.fillStyle = '#1b1f22'; g.font = 'bold 44px Arial'; g.fillText('2G', 70, 90); g.font = '26px Arial'; g.fillText('GSM modem', 36, 140); }));
  mt.position.set(-0.6, 0.405, 0);
  modem.add(mt);
  for (let i = 0; i < 4; i++) modem.add(at(cylY(0.06, 0.9, mat(C.silver, { metal: 0.9 })), -1.8 + i * 1.2, -0.45, -1.4));
  modem.position.set(5.6, 1.0, -3.2);
  pcb.add(modem);
  pcb.add(at(chip(1.4, 1.4, 0.3), -2.8, 0.22, -3.2));   // clock / memory
  pcb.add(at(chip(1.2, 0.9, 0.35), 0.0, 0.22, -3.4));   // buck regulator
  [1.4, 2.4].forEach(x => pcb.add(at(cap(0.55, 1.3), x, 0.08, -3.3)));
  pcb.add(at(cylY(0.7, 0.7, mat(0x2b2b2b, { rough: 0.4 })), -0.8, 0.43, -1.4)); // inductor
  const pcbY = 2.2;
  pcb.position.y = pcbY;
  group.add(pcb);

  return {
    group,
    camera: new THREE.Vector3(26, 21, 31),
    target: new THREE.Vector3(0, 3.2, 2),
    update(e, t) {
      lid.position.y = lidY + e * 6.2;
      lid.rotation.x = -e * 0.12;
      pcb.position.y = pcbY + e * 3.4;
      leds[0].userData.bulb.material.emissiveIntensity = 0.8 + 0.8 * (0.5 + 0.5 * Math.sin(t * 2));
    },
    info: {
      title: 'Load Manager · 守る Protect',
      lead: 'It forecasts solar from the weather and powers the fridge first. It works offline and reports over 2G.',
      parts: [
        ['Display and LEDs', 'Solar power, battery level and what stays on'],
        ['Four relays', 'Essential loads first: fridge, lights, then the rest'],
        ['ESP32 module', 'Runs the forecast and load rules, even offline'],
        ['2G modem', 'Sends alerts and data to the cloud'],
        ['Cable glands', 'Battery in, loads out, sealed'],
        ['Sealed enclosure', 'Same yellow lid and dark base as the Panel Hub'],
      ],
    },
  };
}

/* ---------- export ---------- */
function exportGLB(model) {
  model.update(0, 0);
  const name = model === undefined ? 'mimamori-sun' : (model.info.title.startsWith('Panel') ? 'mimamori-sun-panel-hub' : 'mimamori-sun-load-manager');
  new GLTFExporter().parse(model.group, (buf) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
    a.download = name + '.glb';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, (err) => alert('Export failed: ' + err.message), { binary: true });
}

// Start once every helper above is defined.
if (viewer) init();
