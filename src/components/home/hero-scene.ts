/**
 * Escena 3D del hero (Three.js). Se carga con import() solo en el navegador.
 * Joyas modeladas a partir de piezas reales de la tienda: topo huggie con circones,
 * pulsera de balines dorados y cuentas rojas, y set de candongas con circones,
 * sobre pedestales de travertino con luz cálida de ventana y polvo dorado.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type HeroScene = { dispose: () => void };

type Options = {
  /** Elemento que recibe el puntero (toda la sección del hero) */
  pointerTarget: HTMLElement;
  /** Sin animación: dibuja un único cuadro estático */
  reducedMotion: boolean;
  onReady: () => void;
};

const GOLD = 0xe2b35c;
const RED = 0xa3142c;

function travertineTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e3cfae';
  g.fillRect(0, 0, size, size);
  // Vetas horizontales suaves
  for (let i = 0; i < 110; i++) {
    const y = Math.random() * size;
    g.fillStyle = `rgba(${150 + Math.random() * 50}, ${115 + Math.random() * 35}, ${75 + Math.random() * 30}, ${0.06 + Math.random() * 0.12})`;
    g.fillRect(0, y, size, 1 + Math.random() * 7);
  }
  // Poros del travertino
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 0.6 + Math.random() * (Math.random() < 0.1 ? 7 : 2.4);
    g.fillStyle = `rgba(105, 78, 48, ${0.25 + Math.random() * 0.4})`;
    g.beginPath();
    g.ellipse(x, y, w, w * (0.4 + Math.random() * 0.4), 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function dustSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,240,200,1)');
  grad.addColorStop(0.35, 'rgba(240,200,120,0.55)');
  grad.addColorStop(1, 'rgba(240,200,120,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeroScene(container: HTMLElement, { pointerTarget, reducedMotion, onReady }: Options): HeroScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const lookAt = new THREE.Vector3(-0.2, -0.15, 0);

  // ── Luces ────────────────────────────────────────────────────────────
  scene.add(new THREE.HemisphereLight(0xfff3df, 0xc8a27a, 0.55));
  const sun = new THREE.DirectionalLight(0xffdcaa, 2.1);
  sun.position.set(-6, 6.5, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.camera.far = 30;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const rim = new THREE.PointLight(0xffc77a, 6, 12, 2);
  rim.position.set(3, 2, -1.5);
  scene.add(rim);

  // ── Materiales ───────────────────────────────────────────────────────
  const gold = new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });
  const red = new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const zircon = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.02,
    clearcoat: 1,
    iridescence: 0.7,
    iridescenceIOR: 1.8,
    envMapIntensity: 3,
  });
  const stoneTex = travertineTexture();
  const stone = new THREE.MeshStandardMaterial({ color: 0xf2e4cc, map: stoneTex, roughness: 0.9, bumpMap: stoneTex, bumpScale: 1.2 });
  const shadowCatcher = new THREE.ShadowMaterial({ opacity: 0.14 });
  const wallShadow = new THREE.ShadowMaterial({ opacity: 0.09 });

  const disposables: { dispose: () => void }[] = [gold, red, zircon, stone, stoneTex, shadowCatcher, wallShadow, envTarget, pmrem];
  const geo = <T extends THREE.BufferGeometry>(g: T) => (disposables.push(g), g);

  const world = new THREE.Group();
  scene.add(world);

  // ── Pedestales y fondo ───────────────────────────────────────────────
  const pedestalA = new THREE.Mesh(geo(new THREE.CylinderGeometry(1.35, 1.35, 0.9, 72)), stone);
  pedestalA.position.set(0.35, -1.15, 0);
  const pedestalB = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.82, 0.82, 1.9, 72)), stone);
  pedestalB.position.set(-1.3, -0.65, -0.95);
  for (const p of [pedestalA, pedestalB]) {
    p.castShadow = true;
    p.receiveShadow = true;
    world.add(p);
  }
  const floor = new THREE.Mesh(geo(new THREE.PlaneGeometry(30, 30)), shadowCatcher);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.6;
  floor.receiveShadow = true;
  scene.add(floor);
  const wall = new THREE.Mesh(geo(new THREE.PlaneGeometry(30, 20)), wallShadow);
  wall.position.set(0, 2, -3);
  wall.receiveShadow = true;
  scene.add(wall);

  // ── Topo huggie con circones ─────────────────────────────────────────
  const huggie = new THREE.Group();
  const band = new THREE.Mesh(geo(new THREE.TorusGeometry(0.42, 0.12, 40, 120)), gold);
  band.scale.z = 1.9;
  band.castShadow = true;
  huggie.add(band);
  const studGeo = geo(new THREE.SphereGeometry(0.034, 12, 10));
  const paveGeo = geo(new THREE.SphereGeometry(0.024, 10, 8));
  const rows = [-0.17, -0.085, 0, 0.085, 0.17];
  const perRow = 34;
  const studs = new THREE.InstancedMesh(paveGeo, zircon, rows.length * perRow);
  const m4 = new THREE.Matrix4();
  rows.forEach((z, r) => {
    for (let k = 0; k < perRow; k++) {
      const a = ((k + (r % 2) * 0.5) / perRow) * Math.PI * 2;
      const rad = 0.545 - z * z * 1.6;
      m4.makeTranslation(Math.cos(a) * rad, Math.sin(a) * rad, z);
      studs.setMatrixAt(r * perRow + k, m4);
    }
  });
  huggie.add(studs);
  huggie.position.set(-1.3, 0.95, -0.95);
  huggie.rotation.set(0.25, -0.6, 0.15);
  world.add(huggie);

  // ── Pulsera de balines dorados y cuentas rojas ───────────────────────
  const bracelet = new THREE.Group();
  const thread = new THREE.Mesh(geo(new THREE.TorusGeometry(0.62, 0.012, 8, 120)), red);
  bracelet.add(thread);
  const beadCount = 17;
  const goldBead = geo(new THREE.SphereGeometry(0.085, 28, 20));
  const redBead = geo(new THREE.SphereGeometry(0.1, 28, 20));
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    const isGold = i < 7 || i % 4 === 0;
    const bead = new THREE.Mesh(isGold ? goldBead : redBead, isGold ? gold : red);
    bead.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
    bead.castShadow = true;
    bracelet.add(bead);
  }
  bracelet.position.set(0.85, 0.55, 0.15);
  bracelet.rotation.set(-1.05, 0.2, 0);
  world.add(bracelet);

  // ── Set de 3 candongas con circones ──────────────────────────────────
  const hoops: { group: THREE.Group; baseY: number; phase: number }[] = [];
  [0.29, 0.24, 0.19].forEach((R, i) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(R, 0.055, 28, 96)), gold);
    ring.scale.z = 1.6;
    ring.castShadow = true;
    g.add(ring);
    for (const deg of [-125, -90, -55]) {
      const a = THREE.MathUtils.degToRad(deg);
      const s = new THREE.Mesh(studGeo, zircon);
      s.scale.setScalar(1.15);
      s.position.set(Math.cos(a) * (R + 0.035), Math.sin(a) * (R + 0.035), 0.06);
      g.add(s);
    }
    const baseY = -0.7 + R + 0.06;
    g.position.set(-0.45 + i * 0.62, baseY, 0.75);
    g.rotation.y = -0.35;
    world.add(g);
    hoops.push({ group: g, baseY, phase: i * 1.3 });
  });

  // ── Polvo dorado ─────────────────────────────────────────────────────
  const dustCount = window.innerWidth < 768 ? 120 : 220;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSpeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 7;
    dustPos[i * 3 + 1] = -1.5 + Math.random() * 4.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
    dustSpeed[i] = 0.05 + Math.random() * 0.12;
  }
  const dustGeo = geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustTex = dustSprite();
  const dustMat = new THREE.PointsMaterial({
    size: 0.05,
    map: dustTex,
    color: 0xf6d38c,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(dustTex, dustMat);
  scene.add(new THREE.Points(dustGeo, dustMat));

  // ── Tamaño y cámara ──────────────────────────────────────────────────
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // En pantallas estrechas se aleja la cámara para que entren todas las piezas
    const dist = 8.2 * Math.max(1, 1.62 / aspect);
    camera.position.set(0, 0.6, dist);
    camera.lookAt(lookAt);
    camera.updateProjectionMatrix();
    if (reducedMotion) renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ── Interacción con el puntero ───────────────────────────────────────
  const target = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    const r = pointerTarget.getBoundingClientRect();
    target.y = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    target.x = ((e.clientY - r.top) / r.height - 0.5) * 0.18;
  };
  const onLeave = () => {
    target.x = 0;
    target.y = 0;
  };
  pointerTarget.addEventListener('pointermove', onPointer);
  pointerTarget.addEventListener('pointerleave', onLeave);

  // ── Bucle de animación (se pausa fuera de pantalla o con la pestaña oculta) ──
  let raf = 0;
  let visible = true;
  let last = performance.now();
  let t = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;

    world.rotation.y += (target.y + Math.sin(t * 0.25) * 0.1 - world.rotation.y) * 0.04;
    world.rotation.x += (target.x - world.rotation.x) * 0.04;
    world.position.y = Math.sin(t * 0.6) * 0.03;

    huggie.rotation.y += dt * 0.45;
    huggie.position.y = 0.95 + Math.sin(t * 1.1) * 0.08;
    bracelet.rotation.z += dt * 0.22;
    bracelet.position.y = 0.55 + Math.sin(t * 0.9 + 1) * 0.07;
    for (const h of hoops) {
      h.group.rotation.y = -0.35 + Math.sin(t * 0.8 + h.phase) * 0.35;
      h.group.position.y = h.baseY + (Math.sin(t * 1.3 + h.phase) * 0.5 + 0.5) * 0.06;
    }
    for (let i = 0; i < dustCount; i++) {
      let y = dustPos[i * 3 + 1] + dustSpeed[i] * dt;
      if (y > 2.7) y = -1.5;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.02;
    }
    dustGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  };
  const start = () => {
    if (raf || reducedMotion || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  });
  io.observe(container);
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  renderer.render(scene, camera);
  start();
  onReady();

  return {
    dispose() {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      pointerTarget.removeEventListener('pointermove', onPointer);
      pointerTarget.removeEventListener('pointerleave', onLeave);
      disposables.forEach(d => d.dispose());
      studs.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
