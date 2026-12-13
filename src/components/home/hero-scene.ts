/**
 * Escena 3D del hero (Three.js). Se carga con import() solo en el navegador.
 *
 * La moneda con el logo RM sale lanzada, gira en el aire y cae en un pedestal:
 * rebota, tambalea y se levanta mostrando el logo. Con el golpe salta polvo dorado y
 * la modelo aparece de abajo hacia arriba dentro de un arco claro. Luego llegan las
 * joyas de la tienda (fotos recortadas) y quedan quietas.
 *
 * Para no marear, lo único que sigue en movimiento es el vaivén suave de la moneda.
 * Al pasar el puntero la escena se inclina un poco y cada joya se levanta y muestra
 * su nombre y precio; al tocarla se abre el producto. Tocar la moneda la relanza.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type HeroScene = { dispose: () => void };

type Options = {
  /** Elemento que recibe el puntero para inclinar la escena (toda la sección del hero) */
  pointerTarget: HTMLElement;
  /** Sin animación: se muestra directamente el cuadro final */
  reducedMotion: boolean;
  /** Joya bajo el puntero (null al salir) con su posición en pantalla, para la etiqueta */
  onJewelHover?: (hover: { file: string; x: number; y: number } | null) => void;
  /** Toque o clic en una joya, con el punto de pantalla donde ocurrió */
  onJewelSelect?: (file: string, point: { x: number; y: number }) => void;
  onReady: () => void;
  onError: (error: unknown) => void;
};

const ASSETS = '/img/hero';
const MODEL_IMAGE = `${ASSETS}/modelo.webp`;
const COIN_FACE = `${ASSETS}/moneda-rm.jpg`;

/**
 * Joyas flotantes: imagen, ancho en la escena y posición (lienzo ancho / angosto).
 * En el lienzo angosto (celular, tablet vertical) la composición es la misma, pero más alta
 * que ancha: las joyas suben y bajan para no tapar la cara y la pulsera negra queda
 * bien separada del collar.
 */
const JEWELS = [
  { file: 'candongas-gruesas', width: 1.25, wide: [-2.05, 1.65, 0.3], narrow: [-1.75, 2.45, 0.3] },
  { file: 'collar-tulipan', width: 1.17, wide: [2.05, 2.2, 0.1], narrow: [1.75, 2.75, 0.1] },
  { file: 'pulsera-negra', width: 1.6, wide: [2.55, 0.8, 0.4], narrow: [2.05, 0.75, 0.6] },
  { file: 'pulsera-roja', width: 1.55, wide: [-1.95, -1.05, 1.1], narrow: [-1.6, -1.15, 1.2] },
] as const;

const ease = {
  outCubic: (t: number) => 1 - (1 - t) ** 3,
  outBack: (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// ── Texturas generadas ─────────────────────────────────────────────────
/** Piedra marfil casi lisa, con vetas apenas visibles (arco y pedestal) */
function ivoryStoneMaterial() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4ead8';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(${190 + Math.random() * 30},${160 + Math.random() * 25},${120 + Math.random() * 25},${0.04 + Math.random() * 0.06})`;
    g.fillRect(0, Math.random() * size, size, 1 + Math.random() * 6);
  }
  for (let i = 0; i < 260; i++) {
    const w = 0.5 + Math.random() * 1.6;
    g.fillStyle = `rgba(150,120,85,${0.08 + Math.random() * 0.14})`;
    g.beginPath();
    g.ellipse(Math.random() * size, Math.random() * size, w, w * 0.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ color: 0xfbf4e8, map: tex, roughness: 0.75, bumpMap: tex, bumpScale: 0.35 });
}

function sparkleSprite() {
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

function coinEdgeBump() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 16;
  const g = c.getContext('2d')!;
  for (let x = 0; x < 512; x += 4) {
    g.fillStyle = x % 8 ? '#777' : '#fff';
    g.fillRect(x, 0, 4, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

/** Foto de la modelo con el borde inferior difuminado para que no se note el corte */
function fadedModelTexture(img: HTMLImageElement) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, img.height * 0.62, 0, img.height);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, img.width, img.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function archShape(w: number, h: number) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(-r, 0);
  return s;
}

// ── Lanzamiento de la moneda ───────────────────────────────────────────
type Phase = 'flight' | 'bounce' | 'wobble' | 'rest';
const tmpQ = new THREE.Quaternion();
const tmpAxis = new THREE.Vector3();

/** Sube girando, cae, rebota y tambalea antes de quedar plana (cara arriba) */
function tossPose(coin: THREE.Object3D, t: number, from: THREE.Vector3, to: THREE.Vector3, radius: number, restY: number): Phase {
  const flight = 1.25;
  if (t < flight) {
    const p = t / flight;
    const peak = Math.max(from.y, restY) + 2.5;
    const y = (1 - p) ** 2 * from.y + 2 * (1 - p) * p * (2 * peak - (from.y + restY) / 2) + p * p * restY;
    coin.position.set(THREE.MathUtils.lerp(from.x, to.x, ease.outCubic(p)), y, THREE.MathUtils.lerp(from.z, to.z, ease.outCubic(p)));
    coin.rotation.set(p * 5 * Math.PI * 2, 0, Math.sin(p * Math.PI) * 0.6);
    return 'flight';
  }
  const tb = t - flight;
  if (tb < 0.32) {
    const k = Math.sin((tb / 0.32) * Math.PI);
    coin.position.set(to.x, restY + k * 0.16, to.z);
    coin.rotation.set(k * 0.25, 0, 0);
    return 'bounce';
  }
  const p = (tb - 0.32) / 1.5;
  if (p < 1) {
    const tilt = 0.32 * (1 - p) ** 2;
    const phi = Math.PI * 2 * (p * 3 + p * p * 7); // precesión que se acelera
    tmpQ.setFromAxisAngle(tmpAxis.set(Math.cos(phi), 0, Math.sin(phi)), tilt);
    coin.quaternion.copy(tmpQ);
    coin.position.set(to.x, restY + Math.sin(tilt) * radius, to.z);
    return 'wobble';
  }
  coin.quaternion.identity();
  coin.position.set(to.x, restY, to.z);
  return 'rest';
}

export function createHeroScene(container: HTMLElement, opts: Options): HeroScene {
  const { pointerTarget, reducedMotion, onJewelHover, onJewelSelect } = opts;
  let disposed = false;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const look = new THREE.Vector3(0, 0.3, 0);
  /** Centro del encuadre: en lienzos angostos se corre a la derecha y arriba para centrar la composición */
  const frame = { x: 0, y: 0.3 };
  const CAMERA_DISTANCE = 8.6;

  // ── Luces ─────────────────────────────────────────────────────────────
  scene.add(new THREE.HemisphereLight(0xfff8ec, 0xd9bf98, 0.8));
  const sun = new THREE.DirectionalLight(0xffe6c2, 1.8);
  sun.position.set(-6, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const rim = new THREE.PointLight(0xffd59a, 4, 12, 2);
  rim.position.set(3, 2.5, -1.5);
  scene.add(rim);
  const flash = new THREE.PointLight(0xffd27a, 0, 7, 2);
  scene.add(flash);

  // Piso y pared invisibles que solo reciben sombra
  // depthWrite apagado: si no, el piso invisible tapa lo que baja de su nivel (p. ej. la pulsera)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.3;
  floor.receiveShadow = true;
  scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.ShadowMaterial({ opacity: 0.1 }));
  wall.position.set(0, 3, -3.2);
  wall.receiveShadow = true;
  scene.add(wall);

  // ── Arcos detrás de la modelo: uno marfil al frente y otro dorado suave detrás ──
  const stone = ivoryStoneMaterial();
  const backArch = new THREE.Mesh(
    new THREE.ShapeGeometry(archShape(2.5, 3.5), 48),
    new THREE.MeshStandardMaterial({ color: 0xe9d29c, roughness: 1 }),
  );
  backArch.position.set(0.75, -1.3, -2.3);
  backArch.receiveShadow = true;
  scene.add(backArch);
  const frameShape = archShape(2.7, 3.7);
  frameShape.holes.push(archShape(2.2, 3.45));
  const arch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(frameShape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 48 }),
    stone,
  );
  arch.position.set(-0.15, -1.3, -1.7);
  arch.castShadow = arch.receiveShadow = true;
  scene.add(arch);
  const archInside = new THREE.Mesh(
    new THREE.ShapeGeometry(archShape(2.2, 3.45), 48),
    new THREE.MeshStandardMaterial({ color: 0xf1e3c8, roughness: 1 }),
  );
  archInside.position.set(-0.15, -1.3, -1.72);
  archInside.receiveShadow = true;
  scene.add(archInside);

  // ── Polvo dorado: solo una ráfaga cuando cae la moneda ─────────────────
  const DUST = window.innerWidth < 768 ? 70 : 110;
  const dustPos = new Float32Array(DUST * 3);
  const dustVel = new Float32Array(DUST * 3);
  const dustLife = new Float32Array(DUST).fill(-1);
  // Las partículas en reposo quedan fuera de vista
  const resetDust = (i: number) => dustPos.set([0, -50, 0], i * 3);
  for (let i = 0; i < DUST; i++) resetDust(i);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.05,
    map: sparkleSprite(),
    color: 0xf6d38c,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(dustGeo, dustMat));
  const burst = (origin: THREE.Vector3, count: number) => {
    for (let i = 0, k = 0; i < DUST && k < count; i++) {
      if (dustLife[i] >= 0) continue;
      const a = Math.random() * Math.PI * 2;
      const s = 1.5 * (0.5 + Math.random());
      dustPos.set([origin.x, origin.y, origin.z], i * 3);
      dustVel.set([Math.cos(a) * s, 0.6 + Math.random() * 1.6, Math.sin(a) * s], i * 3);
      dustLife[i] = 0;
      k++;
    }
  };
  const updateDust = (dt: number) => {
    for (let i = 0; i < DUST; i++) {
      if (dustLife[i] >= 0) {
        dustLife[i] += dt;
        dustVel[i * 3 + 1] -= 1.2 * dt;
        for (let a = 0; a < 3; a++) {
          dustPos[i * 3 + a] += dustVel[i * 3 + a] * dt;
          dustVel[i * 3 + a] *= 0.985;
        }
        if (dustLife[i] > 2.2) {
          dustLife[i] = -1;
          resetDust(i);
        }
      }
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  // ── Moneda con el logo y su pedestal ───────────────────────────────────
  const COIN_R = 0.42;
  const COIN_T = 0.075;
  const coinEdge = new THREE.MeshPhysicalMaterial({ color: 0xd2a24c, metalness: 1, roughness: 0.25, bumpMap: coinEdgeBump(), bumpScale: 2 });
  const coinFace = new THREE.MeshPhysicalMaterial({ metalness: 0.35, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.6 });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_T, 128, 1), coinEdge);
  coin.castShadow = true;
  // Caras como discos aparte: su UV es la estándar, así "RM" se lee derecho y sin espejo.
  // La de atrás lleva la imagen girada media vuelta para que al girar también se lea derecho.
  const disc = new THREE.CircleGeometry(COIN_R * 0.995, 128);
  const backDisc = disc.clone();
  const uv = backDisc.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i));
  for (const side of [1, -1]) {
    const face = new THREE.Mesh(side === 1 ? disc : backDisc, coinFace);
    face.rotation.x = -side * (Math.PI / 2);
    face.position.y = side * (COIN_T / 2 + 0.001);
    coin.add(face);
  }
  coin.position.set(0, -20, 0); // fuera de vista hasta que cargue todo
  coin.rotation.order = 'YXZ'; // así el giro en reposo es alrededor del eje vertical
  scene.add(coin);
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.7, 96),
    new THREE.MeshStandardMaterial({ color: 0xf1e5cb, roughness: 0.4 }),
  );
  pedestal.castShadow = pedestal.receiveShadow = true;
  scene.add(pedestal);
  const coinRest = new THREE.Vector3();
  const coinFrom = new THREE.Vector3(-2.8, -2.6, 2.6);

  // ── La modelo (se crea al cargar la foto) ──────────────────────────────
  const MODEL_H = 3.75;
  const MODEL_BASE = -1.75; // la foto se difumina abajo, a la altura de la base del arco
  const reveal = new THREE.Plane(new THREE.Vector3(0, -1, 0), MODEL_BASE);
  let model: THREE.Mesh | undefined;
  const revealLineMat = new THREE.MeshBasicMaterial({
    color: 0xffd98a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const revealLine = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.03), revealLineMat);
  revealLine.position.set(-0.05, MODEL_BASE, -0.85);
  scene.add(revealLine);

  type Jewel = { file: string; group: THREE.Group; lift: number; wide: readonly number[]; narrow: readonly number[] };
  const jewels: Jewel[] = [];

  // ── Interacción: inclinar la escena, señalar joyas, relanzar la moneda ──
  const view = { rx: 0, ry: 0 };
  const target = { rx: 0, ry: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitTest = (e: PointerEvent): 'coin' | Jewel | undefined => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.intersectObject(coin, true).length) return 'coin';
    return jewels.find(j => j.group.scale.x > 0.5 && raycaster.intersectObject(j.group, true).length);
  };
  let hovered: Jewel | undefined;
  const setHovered = (j: Jewel | undefined, e?: PointerEvent) => {
    if (j === hovered && !j) return;
    hovered = j;
    if (!j || !e) return onJewelHover?.(null);
    const r = renderer.domElement.getBoundingClientRect();
    onJewelHover?.({ file: j.file, x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const onSectionMove = (e: PointerEvent) => {
    const r = pointerTarget.getBoundingClientRect();
    target.ry = ((e.clientX - r.left) / r.width - 0.5) * 0.28;
    target.rx = ((e.clientY - r.top) / r.height - 0.5) * 0.14;
  };
  const onSectionLeave = () => {
    target.rx = 0;
    target.ry = 0;
    setHovered(undefined);
  };
  const onCanvasMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const hit = hitTest(e);
    renderer.domElement.style.cursor = hit ? 'pointer' : '';
    setHovered(hit && hit !== 'coin' ? hit : undefined, e);
    if (!raf && !reducedMotion) start();
  };
  const onCanvasDown = (e: PointerEvent) => {
    const hit = hitTest(e);
    if (hit === 'coin') restart();
    else if (hit) onJewelSelect?.(hit.file, { x: e.clientX, y: e.clientY });
  };
  pointerTarget.addEventListener('pointermove', onSectionMove);
  pointerTarget.addEventListener('pointerleave', onSectionLeave);
  renderer.domElement.addEventListener('pointermove', onCanvasMove);
  renderer.domElement.addEventListener('pointerdown', onCanvasDown);

  // ── Animación ──────────────────────────────────────────────────────────
  let t = 0;
  let landed = false;
  let revealT = -1;
  let restT = 0;
  let spin = 0;
  let narrow = false;
  const flashOffset = new THREE.Vector3(0, 0.5, 0.3);
  const restart = () => {
    t = 0;
    landed = false;
  };

  const update = (dt: number) => {
    t += dt;
    const phase = tossPose(coin, t, coinFrom, coinRest, COIN_R, coinRest.y + COIN_T / 2);
    if (!landed && phase === 'bounce') {
      landed = true;
      burst(coin.position, 90);
      if (revealT < 0) revealT = 0;
    }
    if (phase === 'rest') {
      // La moneda se levanta y se pone de frente para mostrar el logo
      // y queda girando sobre su eje vertical (lo único que se mueve todo el tiempo)
      restT += dt;
      const k = ease.inOut(clamp01((restT - 0.35) / 1.1));
      spin += dt * 1.25 * k;
      coin.position.y += 0.38 * k;
      coin.rotation.set((Math.PI / 2) * k, spin, 0);
    } else {
      restT = 0;
      spin = 0;
    }

    // Revelación de la modelo, de abajo hacia arriba
    const k = revealT < 0 ? 0 : ease.inOut(clamp01((revealT - 0.15) / 1.5));
    const edge = MODEL_BASE + k * (MODEL_H + 0.05);
    reveal.constant = edge;
    revealLine.position.y = edge;
    revealLineMat.opacity = k > 0 && k < 1 ? 0.9 : Math.max(0, revealLineMat.opacity - dt * 2);
    if (revealT >= 0) {
      revealT += dt;
      flash.position.copy(coin.position).add(flashOffset);
      flash.intensity = revealT < 1.1 ? Math.sin((revealT / 1.1) * Math.PI) * 26 : 0;
    }
    if (model) model.position.y = MODEL_BASE + MODEL_H / 2;

    // Joyas: entran una tras otra y quedan quietas; la señalada se levanta un poco
    jewels.forEach((j, i) => {
      const appear = revealT < 0 ? 0 : clamp01((revealT - 1.0 - i * 0.14) / 0.8);
      j.lift += ((j === hovered ? 1 : 0) - j.lift) * Math.min(1, dt * 10);
      const size = (narrow ? 0.92 : 1) * (1 + j.lift * 0.1);
      j.group.scale.setScalar(Math.max(0.0001, ease.outBack(appear) * size));
      const [x, y, z] = narrow ? j.narrow : j.wide;
      j.group.position.set(x, y + j.lift * 0.08, z + j.lift * 0.15);
      j.group.rotation.set(0, j.lift * 0.12, 0);
    });

    view.ry += (target.ry - view.ry) * 0.05;
    view.rx += (target.rx - view.rx) * 0.05;
    updateDust(dt);
  };

  const render = () => {
    look.set(frame.x, frame.y, 0);
    camera.position.set(frame.x + Math.sin(view.ry) * CAMERA_DISTANCE, frame.y + 0.25 + view.rx * 3, Math.cos(view.ry) * CAMERA_DISTANCE);
    camera.lookAt(look);
    renderer.render(scene, camera);
  };

  // ── Encuadre según el tamaño del lienzo ────────────────────────────────
  let loaded = false;
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = camera.aspect < 1.15;
    // En lienzos angostos (tablet, laptop pequeño, celular) se abre el encuadre para que
    // entre toda la escena; en pantallas anchas (aspecto ≥ 1,55) queda igual
    // En angostos el zoom sale del ancho: así la escena escala pareja con el lienzo y nada se sale
    camera.zoom = narrow ? Math.min(1, camera.aspect / 1.2) : Math.min(1, camera.aspect / 1.55);
    camera.updateProjectionMatrix();
    frame.x = narrow ? 0.2 : 0;
    frame.y = narrow ? 0.55 : 0.3;
    // El pedestal va más a la derecha para que ni él ni la moneda tapen el cuello o el hombro
    const cx = narrow ? 1.6 : 1.55;
    pedestal.position.set(cx, -0.92, 0.95);
    coinRest.set(cx, -0.545, 0.95);
    if (reducedMotion && loaded) {
      for (let i = 0; i < 6 * 60; i++) update(1 / 60);
      render();
    }
  };

  // ── Bucle (se pausa fuera de pantalla o con la pestaña oculta) ─────────
  let raf = 0;
  let visible = true;
  let last = performance.now();
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    render();
  };
  const start = () => {
    if (raf || !loaded || reducedMotion || !visible || document.hidden) return;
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
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ── Carga de imágenes ──────────────────────────────────────────────────
  const loader = new THREE.TextureLoader();
  const loadTexture = async (url: string) => {
    const tex = await loader.loadAsync(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  Promise.all([
    new THREE.ImageLoader().loadAsync(MODEL_IMAGE),
    loadTexture(COIN_FACE),
    Promise.all(JEWELS.map(j => loadTexture(`${ASSETS}/joyas/${j.file}.webp`))),
  ])
    .then(([modelImg, faceTex, jewelTex]) => {
      if (disposed) {
        faceTex.dispose();
        jewelTex.forEach(tx => tx.dispose());
        return;
      }
      coinFace.map = faceTex;
      coinFace.needsUpdate = true;

      const modelTex = fadedModelTexture(modelImg);
      const modelW = MODEL_H * (modelImg.width / modelImg.height);
      model = new THREE.Mesh(
        new THREE.PlaneGeometry(modelW, MODEL_H),
        new THREE.MeshBasicMaterial({ map: modelTex, transparent: true, alphaTest: 0.04, toneMapped: false, clippingPlanes: [reveal] }),
      );
      model.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: modelTex,
        alphaTest: 0.5,
        clippingPlanes: [reveal],
      });
      model.castShadow = true;
      model.position.set(-0.05, MODEL_BASE + MODEL_H / 2, -0.9);
      scene.add(model);
      revealLine.scale.x = modelW * 1.05;

      jewelTex.forEach((tex, i) => {
        const { width, wide, narrow: narrowPos } = JEWELS[i];
        const { width: iw, height: ih } = tex.image as HTMLImageElement;
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(width, width * (ih / iw)),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, toneMapped: false }),
        );
        mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
        mesh.castShadow = true;
        const group = new THREE.Group();
        group.add(mesh);
        group.scale.setScalar(0.0001);
        scene.add(group);
        jewels.push({ file: JEWELS[i].file, group, lift: 0, wide, narrow: narrowPos });
      });

      loaded = true;
      if (reducedMotion) {
        // Sin animación: se avanza hasta el cuadro final y se dibuja una vez
        for (let i = 0; i < 6 * 60; i++) update(1 / 60);
        render();
      } else {
        render();
        start();
      }
      opts.onReady();
    })
    .catch(error => {
      if (!disposed) opts.onError(error);
    });

  return {
    dispose() {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      pointerTarget.removeEventListener('pointermove', onSectionMove);
      pointerTarget.removeEventListener('pointerleave', onSectionLeave);
      scene.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats: THREE.Material[] = mesh.material ? ([] as THREE.Material[]).concat(mesh.material) : [];
        if (mesh.customDepthMaterial) mats.push(mesh.customDepthMaterial);
        for (const m of mats) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
          m.dispose();
        }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
