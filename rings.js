// A gold ring and a silver ring, linked, turning slowly under showroom light.
// Rendered with three.js; if WebGL is unavailable the CSS spotlight stays on its own.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const host = document.getElementById("rings");

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) {
    return; // no WebGL: keep the CSS fallback
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.03).texture;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0.35, 9.2);
  camera.lookAt(0, 0, 0);

  // warm key light and a cool rim, like a jeweller's display case
  const key = new THREE.DirectionalLight(0xffe2b0, 2.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd8ff, 1.1);
  rim.position.set(-4, -1, -3);
  scene.add(rim);

  // ring band: a rounded "comfort fit" cross-section revolved around the Y axis
  function band(radius, width, thickness) {
    const pts = [];
    const steps = 64;
    const a = width / 2;
    const b = thickness / 2;
    const n = 3.2; // superellipse: >2 gives the flat-sided, rounded-edge profile of a band
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const x = radius + b * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
      const y = a * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      pts.push(new THREE.Vector2(x, y));
    }
    const geo = new THREE.LatheGeometry(pts, 180);
    geo.computeVertexNormals();
    return geo;
  }

  const R = 1.18;
  const gold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#ffc65a"),
    metalness: 1,
    roughness: 0.16,
    clearcoat: 0.4,
    clearcoatRoughness: 0.08
  });
  const silver = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#eef1f4"),
    metalness: 1,
    roughness: 0.12,
    clearcoat: 0.3,
    clearcoatRoughness: 0.06
  });

  // Two rings linked like a Hopf link: each passes through the other's centre.
  const group = new THREE.Group();
  const goldRing = new THREE.Mesh(band(R, 0.42, 0.17), gold);
  goldRing.rotation.x = Math.PI / 2; // axis along Z
  goldRing.position.x = -R / 2;
  const silverRing = new THREE.Mesh(band(R, 0.34, 0.14), silver);
  silverRing.position.x = R / 2;   // axis along Y
  group.add(goldRing, silverRing);
  group.rotation.set(0.35, -0.5, 0.18);
  scene.add(group);

  // ---------- sizing ----------
  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the pair fully in frame on narrow screens
    camera.position.z = w / h < 1.1 ? 10.6 : 9.2;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(host);

  // ---------- motion ----------
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let tiltX = 0, tiltY = 0, targetX = 0, targetY = 0;
  window.addEventListener("pointermove", (e) => {
    targetY = (e.clientX / window.innerWidth - 0.5) * 0.5;
    targetX = (e.clientY / window.innerHeight - 0.5) * 0.3;
  }, { passive: true });

  let visible = true;
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) loop();
  }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loop(); });

  const clock = new THREE.Clock();
  let running = false;
  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    const t = clock.getElapsedTime();
    tiltX += (targetX - tiltX) * 0.04;
    tiltY += (targetY - tiltY) * 0.04;
    group.rotation.y = -0.5 + t * 0.32 + tiltY;
    group.rotation.x = 0.35 + Math.sin(t * 0.6) * 0.08 + tiltX;
    group.position.y = Math.sin(t * 0.9) * 0.06;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function loop() {
    if (reduce) { renderer.render(scene, camera); return; }
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  renderer.render(scene, camera);
  host.classList.add("is-3d");
  loop();
}

start();
