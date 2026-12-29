// The six service icons as real 3D objects: modelled here in three.js, rendered offline by
// scripts/render-service-icons.mjs into transparent images (public/services/<id>.webp).
// Lighting is the site's: a violet key, a lime rim, a purple back light, a neutral room for
// reflections. Parts flagged `glow` also go through a second pass that is blurred into a bloom.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const LIME = 0xd4e160;
const VIOLET = 0xa594ff;
const PURPLE = 0x544da1;
const V2 = THREE.Vector2;
const V3 = THREE.Vector3;

const SIZE = 1024;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE, SIZE);
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.NeutralToneMapping; // keeps the lime lime (ACES bleaches it to cream)
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// ---- materials ------------------------------------------------------------------------------
const mat = {
  darkMetal: () => new THREE.MeshPhysicalMaterial({ color: 0x2b2650, metalness: 0.85, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  violetMetal: () => new THREE.MeshPhysicalMaterial({ color: PURPLE, metalness: 0.7, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
  limeMetal: () => new THREE.MeshPhysicalMaterial({ color: 0xd4e160, metalness: 0.55, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6 }),
  paper: () => new THREE.MeshPhysicalMaterial({ color: 0xe9e4f4, roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color(VIOLET) }),
  glass: (tint = 0xbfb4ff, opacity = 0.26) =>
    new THREE.MeshPhysicalMaterial({
      color: tint, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02,
      transparent: true, opacity, depthWrite: false, envMapIntensity: 2.2, iridescence: 0.35, side: THREE.DoubleSide,
    }),
  gem: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xc6dc3c, emissive: 0x7d8f14, emissiveIntensity: 0.8, metalness: 0.05, roughness: 0.05, clearcoat: 1,
      transparent: true, opacity: 0.5, flatShading: true, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false,
    }),
  glow: (color = LIME, intensity = 2.2) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity * 0.55, roughness: 0.4 });
    m.userData.glow = color;
    return m;
  },
};

// Animation helpers: t runs 0 → 1 over one loop.
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;

const mesh = (geo, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.scale.setScalar(scale);
  return m;
};
const extrude = (shape, depth, bevel = 0.03, curveSegments = 24) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments }).center();
const tube = (points, r, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), 96, r, 12, closed);
const roundedRect = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
// Small floating sparks around an object.
const sparks = (group, list) =>
  list.forEach(([x, y, z, s, c]) => group.add(mesh(new THREE.OctahedronGeometry(s), mat.glow(c ?? LIME, 2.6), [x, y, z], [0.3, x, 0.2])));

// ---- the six objects ------------------------------------------------------------------------
const MODELS = {
  // The site cursor's wand (not a service): a lime crystal in a silver collar, a tapered shaft
  // of polished walnut with carved rings, a brass ferrule, a leather-wrapped grip, a brass pommel.
  // Upright, tip at the top; the cursor tilts it. userData.tip / .grip give the hotspot and the
  // hand, in world space, for render-service-icons.mjs to report in image pixels.
  wand() {
    const g = new THREE.Group();
    // walnut: a warm base with long, slightly wavy grain lines along the shaft
    const wood = (() => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 1024;
      const x = c.getContext("2d");
      x.fillStyle = "#4a2c18";
      x.fillRect(0, 0, 256, 1024);
      for (let i = 0; i < 140; i++) {
        const u = Math.random() * 256, w = 0.6 + Math.random() * 2.4, dark = Math.random() < 0.7;
        x.strokeStyle = dark ? `rgba(20,10,4,${0.25 + Math.random() * 0.35})` : `rgba(120,78,44,${0.18 + Math.random() * 0.25})`;
        x.lineWidth = w;
        x.beginPath();
        for (let v = 0; v <= 1024; v += 16) x.lineTo(u + Math.sin(v * 0.012 + i) * 3 + Math.sin(v * 0.05 + i * 2) * 0.8, v);
        x.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      return t;
    })();
    const walnut = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25, sheen: 0.2 });
    const walnutDark = new THREE.MeshPhysicalMaterial({ color: 0x24150b, roughness: 0.5, clearcoat: 0.4 });
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8b46a, metalness: 1, roughness: 0.28, envMapIntensity: 1.8 });
    const silver = new THREE.MeshPhysicalMaterial({ color: 0xd8dbe6, metalness: 1, roughness: 0.2, envMapIntensity: 1.8 });
    const leather = new THREE.MeshPhysicalMaterial({ color: 0x2a1a11, roughness: 0.8, sheen: 0.35, sheenColor: new THREE.Color(0x8a6a4a) });
    const leatherDark = new THREE.MeshPhysicalMaterial({ color: 0x120a06, roughness: 0.85 });

    // shaft: tapered, from the collar down to the ferrule
    const shaft = new THREE.LatheGeometry([new V2(0.026, 1.12), new V2(0.03, 0.95), new V2(0.038, 0.6), new V2(0.046, 0.3), new V2(0.05, 0.2)].reverse(), 48);
    g.add(mesh(shaft, walnut));
    [0.52, 0.56].forEach((y) => g.add(mesh(new THREE.TorusGeometry(0.041, 0.0065, 10, 40), walnutDark, [0, y, 0], [Math.PI / 2, 0, 0])));
    // ferrule
    g.add(mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.07, 40), brass, [0, 0.17, 0]));
    g.add(mesh(new THREE.TorusGeometry(0.058, 0.007, 10, 40), brass, [0, 0.205, 0], [Math.PI / 2, 0, 0]));
    // grip: leather over a core, a spiral of wrap
    g.add(mesh(new THREE.CylinderGeometry(0.058, 0.055, 0.62, 40), leather, [0, -0.17, 0]));
    const helix = [];
    for (let i = 0; i <= 220; i++) {
      const t = i / 220;
      helix.push(new V3(Math.cos(t * Math.PI * 2 * 9) * 0.06, 0.13 - t * 0.6, Math.sin(t * Math.PI * 2 * 9) * 0.06));
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 400, 0.0055, 6), leatherDark));
    // pommel
    g.add(mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.05, 40), brass, [0, -0.5, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.052, 32, 20), brass, [0, -0.55, 0]));
    g.add(mesh(new THREE.OctahedronGeometry(0.02), mat.glow(LIME, 2), [0, -0.605, 0]));
    // crystal in a silver collar
    g.add(mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.05, 32), silver, [0, 1.14, 0]));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const prong = mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.09, 8), silver, [Math.cos(a) * 0.03, 1.2, Math.sin(a) * 0.03]);
      prong.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
      g.add(prong);
    }
    const gem = new THREE.LatheGeometry([new V2(0, 1.15), new V2(0.036, 1.2), new V2(0.04, 1.25), new V2(0.022, 1.33), new V2(0, 1.36)], 6);
    g.add(mesh(gem, mat.gem()));
    g.add(mesh(new THREE.OctahedronGeometry(0.018), mat.glow(0xf4ffb0, 2.6), [0, 1.25, 0]));
    g.userData = { tip: new V3(0, 1.25, 0), grip: new V3(0, -0.17, 0), front: true, glow: [[18, 0.7], [6, 0.7]], maxSize: 480 };
    g.rotation.set(0, 0.5, 0); // a little turn so the grain and the facets catch the light
    return g;
  },

  // The Enchanter: a faceted lime crystal held in dark claws, </> burning inside it.
  development() {
    const g = new THREE.Group();
    const core = new THREE.Group();
    const gem = new THREE.LatheGeometry([new V2(0, -1.2), new V2(0.46, -0.42), new V2(0.6, 0.18), new V2(0.4, 0.86), new V2(0, 1.2)], 6);
    const gemMesh = mesh(gem, mat.gem(), [0, 0.2, 0]);
    core.add(gemMesh);
    const code = new THREE.Group();
    code.position.set(0, 0.21, 0);
    const bar = (x, y, rz, len = 0.3) => mesh(new THREE.BoxGeometry(0.07, len, 0.07), mat.glow(0xf4ffb0, 2.8), [x, y - 0.21, 0], [0, 0, rz]);
    code.add(bar(-0.24, 0.29, -0.75, 0.22), bar(-0.24, 0.13, 0.75, 0.22)); // <
    code.add(bar(0.24, 0.29, 0.75, 0.22), bar(0.24, 0.13, -0.75, 0.22)); // >
    code.add(bar(0, 0.21, -0.35, 0.42));
    core.add(code);
    g.add(core);
    g.userData.animate = (t) => {
      gemMesh.rotation.y = t * (TAU / 6);
      code.scale.setScalar(1 + 0.12 * Math.sin(TAU * t) ** 2);
      core.position.y = 0.05 * Math.sin(TAU * t);
    };
    // claws + collar
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const claw = tube([new V3(0, -1.25, 0), new V3(0.5, -0.9, 0), new V3(0.66, -0.45, 0), new V3(0.52, -0.05, 0)], 0.055);
      const m = mesh(claw, mat.darkMetal());
      m.rotation.y = a;
      g.add(m);
    }
    g.add(mesh(new THREE.TorusGeometry(0.5, 0.07, 20, 64), mat.violetMetal(), [0, -0.78, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.TorusGeometry(0.5, 0.018, 12, 64), mat.glow(), [0, -0.7, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.2, 0.55, 6), mat.darkMetal(), [0, -1.45, 0], [Math.PI, 0, 0]));
    sparks(g, [[-0.95, 0.9, 0.2, 0.07], [0.9, 0.55, -0.1, 0.05, VIOLET], [0.8, -0.6, 0.3, 0.06], [-0.8, -0.35, -0.2, 0.045, VIOLET]]);
    g.rotation.set(0.12, 0.35, 0.08);
    return g;
  },

  // The Pathfinder: a pocket compass, its north needle burning lime, circled by an orbit.
  seo() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(1, 1, 0.26, 72), mat.darkMetal(), [0, 0, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.TorusGeometry(1, 0.085, 24, 96), mat.violetMetal(), [0, 0, 0.13]));
    g.add(mesh(new THREE.CircleGeometry(0.92, 72), new THREE.MeshPhysicalMaterial({ color: 0x17132c, roughness: 0.7 }), [0, 0, 0.132]));
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const major = i % 9 === 0;
      const t = mesh(new THREE.BoxGeometry(0.03, major ? 0.16 : 0.08, 0.02), major ? mat.glow() : mat.glow(VIOLET, 0.9));
      t.position.set(Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.145);
      t.rotation.z = -a;
      g.add(t);
    }
    const diamond = (len, w) => {
      const s = new THREE.Shape();
      s.moveTo(0, len); s.lineTo(w, 0); s.lineTo(0, -0.06); s.lineTo(-w, 0); s.closePath();
      return s;
    };
    const north = mesh(extrude(diamond(0.72, 0.14), 0.05, 0.02), mat.glow(LIME, 1.8), [0, 0.34, 0.2]);
    const south = mesh(extrude(diamond(0.72, 0.14), 0.05, 0.02), mat.violetMetal(), [0, -0.34, 0.2], [0, 0, Math.PI]);
    const east = mesh(extrude(diamond(0.42, 0.1), 0.04, 0.015), mat.limeMetal(), [0.2, 0, 0.18], [0, 0, -Math.PI / 2]);
    const west = mesh(extrude(diamond(0.42, 0.1), 0.04, 0.015), mat.limeMetal(), [-0.2, 0, 0.18], [0, 0, Math.PI / 2]);
    const needle = new THREE.Group();
    needle.add(north, south, east, west);
    needle.add(mesh(new THREE.SphereGeometry(0.075, 24, 16), mat.limeMetal(), [0, 0, 0.26]));
    g.add(needle);
    g.add(mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.02, 72), mat.glass(0xd9d2ff, 0.18), [0, 0, 0.3], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 24), mat.violetMetal(), [0, 1.08, 0]));
    g.add(mesh(new THREE.TorusGeometry(0.17, 0.045, 16, 48), mat.violetMetal(), [0, 1.3, 0], [0, Math.PI / 2, 0]));
    const orbit = new THREE.Group();
    orbit.rotation.set(1.25, 0.25, 0);
    orbit.add(mesh(new THREE.TorusGeometry(1.42, 0.014, 12, 160), mat.glow(LIME, 2)));
    const bead = new THREE.Group();
    bead.add(mesh(new THREE.SphereGeometry(0.06, 20, 14), mat.glow(0xf4ffb0, 3), [1.42, 0, 0]));
    orbit.add(bead);
    g.add(orbit);
    sparks(g, [[1.3, 0.5, 0.4, 0.06], [-1.35, -0.3, 0.1, 0.05, VIOLET], [-0.6, 1.2, -0.2, 0.045]]);
    g.rotation.set(-0.28, 0.5, 0.05);
    g.userData.animate = (t) => {
      needle.rotation.z = 0.42 * Math.sin(TAU * t) + 0.14 * Math.sin(TAU * 3 * t + 0.6);
      bead.rotation.z = TAU * t;
    };
    return g;
  },

  // The Illusionist: a clapperboard, its arm open, a strip of film curling around it and a play
  // button burning in front.
  video() {
    const g = new THREE.Group();
    const board = new THREE.Group();
    board.add(mesh(new THREE.BoxGeometry(1.7, 1.15, 0.14), mat.darkMetal(), [0, -0.3, 0]));
    // chalk lines on the slate
    [0.05, -0.25, -0.55].forEach((y, i) => board.add(mesh(new THREE.BoxGeometry(i ? 1.3 : 1.45, 0.025, 0.01), mat.glow(VIOLET, 1.2), [0, y, 0.08])));
    const stripes = (w, y, z) => {
      const bar = new THREE.Group();
      bar.add(mesh(new THREE.BoxGeometry(w, 0.26, 0.12), mat.violetMetal()));
      for (let k = 0; k < 5; k++) {
        const st = mesh(new THREE.BoxGeometry(0.16, 0.34, 0.125), mat.glow(LIME, 1.6), [-w / 2 + 0.2 + k * (w - 0.3) / 4.4, 0, 0.002], [0, 0, -0.6]);
        bar.add(st);
      }
      bar.position.set(0, y, z);
      return bar;
    };
    board.add(stripes(1.7, 0.4, 0));
    const arm = stripes(1.7, 0, 0);
    const hinge = new THREE.Group(); // the open arm pivots on its left end
    hinge.position.set(-0.85, 0.56, 0.02);
    arm.position.set(0.85, 0.13, 0);
    hinge.add(arm);
    hinge.rotation.z = 0.42;
    board.add(hinge);
    const playBtn = new THREE.Group();
    board.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 20), mat.limeMetal(), [-0.85, 0.54, 0.02], [Math.PI / 2, 0, 0]));
    board.rotation.set(0.05, 0.38, -0.06);
    g.add(board);
    // film strip: a ribbon swept along a curve, sprocket holes lit along both edges
    const curve = new THREE.CatmullRomCurve3([new V3(-1.35, -1.1, -0.4), new V3(-0.6, -1.35, 0.6), new V3(0.7, -1.05, 0.7), new V3(1.3, -0.2, 0.1), new V3(1.0, 0.75, -0.6)]);
    const SEG = 200, HALF = 0.17;
    const frames = curve.computeFrenetFrames(SEG, false);
    const verts = [], idx = [];
    for (let k = 0; k <= SEG; k++) {
      const p = curve.getPointAt(k / SEG);
      const side = frames.binormals[k];
      verts.push(...p.clone().addScaledVector(side, HALF).toArray(), ...p.clone().addScaledVector(side, -HALF).toArray());
      if (k < SEG) idx.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2);
    }
    const ribbon = new THREE.BufferGeometry();
    ribbon.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    ribbon.setIndex(idx);
    ribbon.computeVertexNormals();
    g.add(mesh(ribbon, new THREE.MeshPhysicalMaterial({ color: 0x241f45, metalness: 0.4, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })));
    for (let k = 0; k < 30; k++) {
      const t = 0.02 + k * 0.032;
      const i = Math.round(t * SEG);
      const p = curve.getPointAt(t);
      for (const e of [-1, 1]) {
        const hole = mesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), mat.glow(LIME, 1.3));
        hole.position.copy(p).addScaledVector(frames.binormals[i], e * HALF * 0.72).addScaledVector(frames.normals[i], 0.012);
        hole.lookAt(hole.position.clone().add(frames.tangents[i]));
        g.add(hole);
      }
    }
    // play button
    const tri = new THREE.Shape();
    tri.moveTo(-0.2, -0.26); tri.lineTo(0.3, 0); tri.lineTo(-0.2, 0.26); tri.closePath();
    playBtn.position.set(0.55, -0.35, 0.75);
    playBtn.add(mesh(new THREE.TorusGeometry(0.42, 0.035, 16, 64), mat.glow(LIME, 2.2)));
    playBtn.add(mesh(new THREE.CircleGeometry(0.4, 48), mat.glass(0xcfc6ff, 0.35), [0, 0, -0.01]));
    playBtn.add(mesh(extrude(tri, 0.06, 0.03), mat.glow(0xf4ffb0, 2.4), [0.03, 0, 0.03]));
    g.add(playBtn);
    g.userData.animate = (t) => {
      let a;
      if (t < 0.58) a = 0.02 + 0.53 * smooth(t / 0.58); // lifting
      else if (t < 0.64) a = 0.55 * (1 - ((t - 0.58) / 0.06) ** 2); // the snap
      else if (t < 0.74) a = 0.07 * Math.sin(Math.PI * ((t - 0.64) / 0.1)); // bounce
      else a = 0.02 * smooth((t - 0.74) / 0.26);
      hinge.rotation.z = Math.max(0, a);
      // the play button jumps at the clack
      const k = t > 0.6 && t < 0.8 ? Math.sin(Math.PI * ((t - 0.6) / 0.2)) : 0;
      playBtn.scale.setScalar(1 + 0.12 * k);
    };
    sparks(g, [[-1.2, 0.9, 0.2, 0.06], [1.3, 1.05, -0.2, 0.05, VIOLET], [-0.2, -1.45, 0.5, 0.05]]);
    g.rotation.set(0.08, -0.15, 0);
    return g;
  },

  // The Artificer: a lime pen nib drawing a glowing bezier, its anchors and handles floating.
  design() {
    const g = new THREE.Group();
    const half = (side) => {
      const s = new THREE.Shape();
      const k = side;
      s.moveTo(0.02 * k, -1.1);
      s.bezierCurveTo(0.2 * k, -0.7, 0.55 * k, -0.25, 0.52 * k, 0.3);
      s.lineTo(0.44 * k, 0.95);
      s.lineTo(0.02 * k, 0.95);
      s.lineTo(0.02 * k, 0.28);
      s.lineTo(0.02 * k, -1.1);
      return s;
    };
    const nib = new THREE.Group();
    const left = mesh(new THREE.ExtrudeGeometry(half(-1), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 4, curveSegments: 32 }), mat.limeMetal());
    const right = mesh(new THREE.ExtrudeGeometry(half(1), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 4, curveSegments: 32 }), mat.limeMetal());
    left.rotation.y = 0.12; // a slight fold, like a real nib
    right.rotation.y = -0.12;
    nib.add(left, right);
    nib.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 32), mat.darkMetal(), [0, 0.28, 0.05], [Math.PI / 2, 0, 0]));
    nib.add(mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.5, 48), mat.darkMetal(), [0, 1.2, 0.04]));
    nib.add(mesh(new THREE.TorusGeometry(0.44, 0.03, 12, 64), mat.glow(), [0, 0.98, 0.04], [Math.PI / 2, 0, 0]));
    nib.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 48), mat.violetMetal(), [0, 1.7, 0.04]));
    nib.rotation.z = -0.5;
    nib.position.set(0.25, 0.3, 0);
    g.add(nib);
    const curve = new THREE.CubicBezierCurve3(new V3(-1.3, -1.0, 0.35), new V3(-0.7, 0.9, 0.5), new V3(0.4, -1.5, 0.5), new V3(1.25, -0.35, 0.3));
    const stroke = new THREE.TubeGeometry(curve, 128, 0.038, 14);
    g.add(mesh(stroke, mat.glow(LIME, 2.4)));
    const perSeg = 14 * 6, segs = 128;
    const nibHome = nib.position.clone();
    // from the nib's origin to its tip, in its (rotated) frame: (0, -1.1) turned by -0.5 rad
    const tip = new V3(1.1 * Math.sin(-0.5), -1.1 * Math.cos(-0.5), 0);
    g.userData.animate = (t) => {
      const draw = t < 0.62 ? smooth(t / 0.62) : 1; // the stroke's head
      const erase = t < 0.72 ? 0 : smooth((t - 0.72) / 0.28); // the stroke's tail
      const a = Math.round(erase * segs), b = Math.round(draw * segs);
      stroke.setDrawRange(a * perSeg, Math.max(0, b - a) * perSeg);
      if (t < 0.66) {
        const head = curve.getPoint(draw);
        nib.position.copy(head).sub(tip).add(new V3(0, 0, 0.1));
      } else {
        // lift and glide back to the start of the curve, landing as the loop begins again
        const k = smooth((t - 0.66) / 0.34);
        const from = curve.getPoint(1).sub(tip), to = curve.getPoint(0).sub(tip);
        nib.position.lerpVectors(from, to, k).add(new V3(0, 0.35 * Math.sin(Math.PI * k), 0.1));
      }
      void nibHome;
    };
    g.userData.poster = 0.62;
    const anchor = (p) => g.add(mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), mat.violetMetal(), [p.x, p.y, p.z], [0.4, 0.5, 0]));
    const handle = (a, b) => {
      g.add(mesh(tube([a, b], 0.012), mat.glow(VIOLET, 1.6)));
      g.add(mesh(new THREE.SphereGeometry(0.06, 20, 14), mat.glow(VIOLET, 2), [b.x, b.y, b.z]));
    };
    anchor(curve.v0); anchor(curve.v3);
    handle(curve.v0, curve.v0.clone().lerp(curve.v1, 0.55));
    handle(curve.v3, curve.v3.clone().lerp(curve.v2, 0.5));
    sparks(g, [[-1.05, 0.95, 0.2, 0.06], [1.2, 0.9, -0.2, 0.05, VIOLET]]);
    g.rotation.set(0.05, -0.3, 0);
    return g;
  },

  // The Seer: a crystal ball on a dark stand, a rising chart glowing inside it.
  performance() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(0.96, 64, 48), new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.14, side: THREE.BackSide, depthWrite: false }), [0, 0.28, 0]));
    const heights = [0.32, 0.55, 0.82];
    const bars = heights.map((h, i) => {
      const x = (i - 1) * 0.3;
      const geo = new THREE.BoxGeometry(0.17, h, 0.17);
      geo.translate(0, h / 2, 0); // grow from the floor
      const m = mesh(geo, mat.glow(i === 2 ? LIME : 0xb7c44a, 1.2 + i * 0.5), [x, -0.3, 0]);
      g.add(m);
      return m;
    });
    const line = [new V3(-0.55, -0.1, 0.18), new V3(-0.25, 0.12, 0.2), new V3(0.05, 0.08, 0.2), new V3(0.45, 0.62, 0.2)];
    const lineGeo = tube(line, 0.022);
    g.add(mesh(lineGeo, mat.glow(0xf4ffb0, 2.6)));
    const head = mesh(new THREE.ConeGeometry(0.07, 0.16, 16), mat.glow(0xf4ffb0, 2.6), [0.5, 0.7, 0.2], [0, 0, -0.75]);
    g.add(head);
    const dust = new THREE.Group();
    dust.position.y = 0.28;
    for (let i = 0; i < 14; i++) {
      const p = new V3().randomDirection().multiplyScalar(0.3 + Math.random() * 0.5);
      dust.add(mesh(new THREE.SphereGeometry(0.012 + Math.random() * 0.012, 8, 6), mat.glow(i % 2 ? VIOLET : LIME, 2.5), [p.x, p.y, p.z]));
    }
    g.add(dust);
    const lineSegs = 96 * 12 * 6; // tube(): 96 tubular × 12 radial segments
    g.userData.animate = (t) => {
      const fall = t > 0.86 ? smooth((t - 0.86) / 0.14) : 0; // everything settles back at the end
      bars.forEach((b, i) => (b.scale.y = Math.max(0.12, smooth((t - i * 0.12) / 0.28) * (1 - fall))));
      const draw = smooth((t - 0.42) / 0.3) * (1 - fall);
      lineGeo.setDrawRange(0, Math.round(draw * lineSegs / 6) * 6);
      head.scale.setScalar(draw > 0.97 ? 1 : 0.001);
      dust.rotation.y = TAU * t;
    };
    g.userData.poster = 0.8;
    g.add(mesh(new THREE.SphereGeometry(1, 64, 48), mat.glass(0xcfc6ff, 0.22), [0, 0.28, 0]));
    const stand = new THREE.LatheGeometry(
      [new V2(0, -1.45), new V2(0.8, -1.45), new V2(0.82, -1.36), new V2(0.55, -1.25), new V2(0.3, -1.05), new V2(0.36, -0.86), new V2(0.62, -0.7), new V2(0.64, -0.6), new V2(0, -0.6)],
      64,
    );
    g.add(mesh(stand, mat.darkMetal()));
    g.add(mesh(new THREE.TorusGeometry(0.63, 0.035, 14, 72), mat.violetMetal(), [0, -0.62, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.TorusGeometry(0.81, 0.016, 10, 96), mat.glow(), [0, -1.4, 0], [Math.PI / 2, 0, 0]));
    g.position.y = 0.1;
    g.rotation.set(0.14, 0.2, 0);
    return g;
  },

  // The Herald: speech bubbles orbiting a burning orb.
  social() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(0.4, 48, 32), mat.glow(PURPLE, 1.6)));
    g.add(mesh(new THREE.SphereGeometry(0.16, 32, 24), mat.glow(LIME, 1.6), [0, 0, 0.3]));
    g.add(mesh(new THREE.SphereGeometry(0.5, 48, 32), mat.glass(0xd6ceff, 0.2)));
    g.add(mesh(new THREE.TorusGeometry(1.25, 0.016, 12, 180), mat.glow(LIME, 2), [0, 0, 0], [1.2, 0.2, 0]));
    const bubble = (w, h, flip) => {
      const s = roundedRect(w, h, h * 0.32);
      const tail = new THREE.Shape();
      const k = flip ? -1 : 1;
      tail.moveTo(-0.12 * k * w, -h / 2 + 0.02);
      tail.lineTo(-0.34 * k * w, -h / 2 - 0.22);
      tail.lineTo(0.06 * k * w, -h / 2 + 0.02);
      return [s, tail];
    };
    const bubbles = [], typing = [];
    const addBubble = (w, h, pos, rot, flip, material) => {
      const b = new THREE.Group();
      bubbles.push({ b, y: pos[1] });
      bubble(w, h, flip).forEach((sh) => b.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 5, curveSegments: 24 }), material)));
      [-1, 0, 1].forEach((i) => b.add(mesh(new THREE.SphereGeometry(h * 0.09, 16, 12), mat.glow(LIME, 2.4), [i * w * 0.22, 0, 0.2])));
      b.position.set(...pos);
      b.rotation.set(...rot);
      g.add(b);
    };
    addBubble(0.95, 0.6, [-0.78, 0.62, 0.35], [0.1, 0.35, 0.08], false, mat.violetMetal());
    addBubble(0.8, 0.5, [0.85, -0.18, 0.5], [-0.05, -0.4, -0.08], true, mat.darkMetal());
    addBubble(0.6, 0.38, [0.3, 0.98, -0.45], [0.2, -0.2, 0.1], true, mat.violetMetal());
    sparks(g, [[-1.1, -0.7, 0.3, 0.06], [1.15, 0.8, 0.1, 0.045, VIOLET], [-0.3, -1.05, 0.2, 0.05]]);
    g.rotation.set(0.05, 0.1, 0);
    bubbles.forEach(({ b }) => b.children.slice(-3).forEach((d) => typing.push(d)));
    const swirl = new THREE.Group();
    bubbles.forEach(({ b }) => swirl.add(b));
    g.add(swirl);
    g.userData.animate = (t) => {
      swirl.rotation.y = 0.32 * Math.sin(TAU * t);
      bubbles.forEach(({ b, y }, i) => (b.position.y = y + 0.06 * Math.sin(TAU * (t + i / 3))));
      typing.forEach((d, j) => d.scale.setScalar(1 + 0.7 * Math.max(0, Math.sin(TAU * (t * 2 - (j % 3) * 0.18)))));
    };
    return g;
  },

  // The Scribe: an open book, lines of light written on it, and a quill.
  content() {
    const g = new THREE.Group();
    const book = new THREE.Group();
    const cover = mat.violetMetal();
    const writing = [];
    const page = (side, lift, material) => {
      const geo = new THREE.PlaneGeometry(0.95, 1.3, 32, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + 0.475; // 0 at the spine
        pos.setZ(i, 0.22 * Math.sin((Math.PI * x) / 0.95) * (1 - x / 1.9) + lift);
        pos.setX(i, x * side);
      }
      geo.computeVertexNormals();
      const m = mesh(geo, material);
      m.material.side = THREE.DoubleSide;
      return m;
    };
    for (const side of [-1, 1]) {
      const c = mesh(new THREE.BoxGeometry(1.05, 1.42, 0.05), cover, [side * 0.52, 0, -0.03]);
      c.rotation.y = side * -0.08;
      book.add(c);
      for (let k = 0; k < 4; k++) book.add(page(side, 0.012 * k, mat.paper()));
      // glowing lines of writing (the right page's are written during the loop)
      for (let l = 0; l < 6; l++) {
        const len = 0.5 - ((l * 37) % 5) * 0.05;
        const x = side * (0.15 + len / 2);
        const zx = Math.abs(x) + 0.0;
        const z = 0.22 * Math.sin((Math.PI * zx) / 0.95) * (1 - zx / 1.9) + 0.05;
        const geo = new THREE.BoxGeometry(len, 0.022, 0.01);
        if (side > 0) geo.translate(len / 2, 0, 0); // grows from the spine side, as it's written
        const m = mesh(geo, mat.glow(LIME, side > 0 ? 1.9 : 1.1), [side > 0 ? 0.15 : x, 0.42 - l * 0.16, z]);
        book.add(m);
        if (side > 0) writing.push({ m, len, y: 0.42 - l * 0.16, z });
      }
    }
    book.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.42, 16), mat.darkMetal(), [0, 0, -0.03]));
    book.rotation.set(-1.0, 0, 0);
    book.position.set(0, -0.55, 0);
    g.add(book);
    // quill
    const quill = new THREE.Group();
    const vane = new THREE.Shape();
    vane.moveTo(0, -0.2);
    vane.bezierCurveTo(0.34, 0.2, 0.3, 1.0, 0.02, 1.55);
    vane.bezierCurveTo(-0.16, 1.0, -0.2, 0.3, 0, -0.2);
    const feather = new THREE.MeshPhysicalMaterial({ color: 0xf1eeff, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(VIOLET), side: THREE.DoubleSide });
    quill.add(mesh(new THREE.ExtrudeGeometry(vane, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 40 }), feather));
    quill.add(mesh(tube([new V3(0, -0.65, 0.02), new V3(0.01, 0.4, 0.03), new V3(0.03, 1.5, 0.02)], 0.018), mat.limeMetal()));
    quill.add(mesh(new THREE.ConeGeometry(0.03, 0.2, 12), mat.glow(0xf4ffb0, 3), [0, -0.72, 0.02], [Math.PI, 0, 0]));
    quill.rotation.set(0.2, -0.3, -0.55);
    quill.position.set(0.25, 0.15, 0.35);
    g.add(quill);
    const quillHome = quill.position.clone();
    g.userData.animate = (t) => {
      const lines = writing.length;
      const clear = t > 0.88 ? smooth((t - 0.88) / 0.12) : 0;
      writing.forEach(({ m }, l) => (m.scale.x = Math.max(0.001, smooth((t * 1.05 - l * 0.13) / 0.13) * (1 - clear))));
      // the quill follows the line being written: across the page, and down a line at a time
      const f = Math.min(lines - 0.001, (t * 1.05) / 0.13);
      const l = Math.floor(f), along = f - l;
      quill.position.set(quillHome.x - 0.15 + along * 0.45, quillHome.y - l * 0.06, quillHome.z);
      quill.rotation.z = -0.55 + 0.07 * Math.sin(TAU * 8 * t);
    };
    g.userData.poster = 0.8;
    sparks(g, [[0.02, -0.52, 0.55, 0.045], [-0.9, 0.8, 0, 0.06, VIOLET], [0.95, 0.9, -0.1, 0.05], [-0.6, 0.35, 0.3, 0.04]]);
    g.rotation.set(0.1, -0.12, 0);
    return g;
  },
};

// ---- render ---------------------------------------------------------------------------------
function buildScene(id) {
  const scene = new THREE.Scene();
  scene.environment = envMap;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xc3b6ff, 2.6);
  key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight(LIME, 3.4);
  rim.position.set(4, 1.5, -4);
  const back = new THREE.DirectionalLight(0x7a6cff, 2.4);
  back.position.set(-4, 1, -3);
  const under = new THREE.PointLight(VIOLET, 6, 8);
  under.position.set(0, -2.2, 1.5);
  scene.add(key, rim, back, under, new THREE.HemisphereLight(0x6a5acd, 0x0e0e14, 0.5));
  const model = MODELS[id]();
  scene.add(model);
  return { scene, model };
}

function fitCamera(model, margin = 1.02) {
  const box = new THREE.Box3().setFromObject(model);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const dist = sphere.radius / Math.sin(THREE.MathUtils.degToRad(14)) * margin;
  const lift = model.userData.front ? 0 : dist * 0.12; // icons are seen from a little above
  camera.position.set(sphere.center.x, sphere.center.y + lift, sphere.center.z + dist);
  camera.lookAt(sphere.center);
  return camera;
}

const grab = () => {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  c.getContext("2d").drawImage(renderer.domElement, 0, 0);
  return c;
};

// One finished frame: the beauty pass over a bloom made from the glowing parts only.
function composite(scene, model, camera) {
  renderer.render(scene, camera);
  const beauty = grab();

  // Glow pass: only the glowing parts, in flat colour; everything else still hides what's behind
  // it (depth only) but leaves the canvas transparent.
  const saved = new Map();
  const hider = new THREE.MeshBasicMaterial({ colorWrite: false });
  model.traverse((o) => {
    if (!o.isMesh) return;
    saved.set(o, o.material);
    const glow = o.material.userData?.glow;
    o.material = glow !== undefined ? new THREE.MeshBasicMaterial({ color: glow }) : o.material.transparent ? new THREE.MeshBasicMaterial({ visible: false }) : hider;
  });
  const tm = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.render(scene, camera);
  renderer.toneMapping = tm;
  const glow = grab();
  saved.forEach((m, o) => (o.material = m));

  const out = document.createElement("canvas");
  out.width = out.height = SIZE;
  const ctx = out.getContext("2d");
  ctx.globalCompositeOperation = "lighter";
  for (const [blur, alpha] of model.userData.glow ?? [[60, 0.9], [22, 0.8], [7, 0.6]]) {
    ctx.filter = `blur(${blur}px)`;
    ctx.globalAlpha = alpha;
    ctx.drawImage(glow, 0, 0);
  }
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(beauty, 0, 0);
  return out;
}

// Returns a webp data URL, cropped to the object (+ its glow) with a little air.
window.renderIcon = async (id) => {
  const { scene, model } = buildScene(id);
  const camera = fitCamera(model);
  model.userData.animate?.(model.userData.poster ?? 0);
  model.updateMatrixWorld(true);
  const out = composite(scene, model, camera);
  const ctx = out.getContext("2d");

  // crop to what's visible
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0;
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++)
      if (data[(y * SIZE + x) * 4 + 3] > 6) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const pad = 12;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(SIZE, x1 + pad); y1 = Math.min(SIZE, y1 + pad);
  const w = x1 - x0, h = y1 - y0;
  const scale = Math.min(1, (model.userData.maxSize ?? 720) / Math.max(w, h));
  const crop = document.createElement("canvas");
  crop.width = Math.round(w * scale);
  crop.height = Math.round(h * scale);
  crop.getContext("2d").drawImage(out, x0, y0, w, h, 0, 0, crop.width, crop.height);
  // Named points (e.g. the wand's tip) projected into the cropped image's pixels.
  const points = {};
  for (const key of ["tip", "grip"]) {
    const v = model.userData[key];
    if (!v) continue;
    const s = v.clone().applyMatrix4(model.matrixWorld).project(camera);
    points[key] = [Math.round(((s.x + 1) / 2 * SIZE - x0) * scale), Math.round(((1 - s.y) / 2 * SIZE - y0) * scale)];
  }
  scene.traverse((o) => o.geometry?.dispose());
  return { url: crop.toDataURL("image/webp", 0.9), w: crop.width, h: crop.height, points };
};
// Renders one loop of the model's animation: `frames` frames, from its poster moment, cropped to one
// shared box (the union of every frame, so nothing moves out of it) and packed side by side into a
// strip `height` px tall. Also the poster frame alone at up to 720px: the still icon, which lines up
// with the strip exactly.
window.renderAnim = async (id, frames = 28, height = 400) => {
  const { scene, model } = buildScene(id);
  const animate = model.userData.animate;
  const poster = model.userData.poster ?? 0;
  const camera = fitCamera(model, 1.12);
  const full = [];
  for (let i = 0; i < frames; i++) {
    animate?.((poster + i / frames) % 1);
    model.updateMatrixWorld(true);
    full.push(composite(scene, model, camera));
  }
  let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0;
  for (const c of full) {
    const { data } = c.getContext("2d").getImageData(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 2)
      for (let x = 0; x < SIZE; x += 2)
        if (data[(y * SIZE + x) * 4 + 3] > 6) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
  }
  const pad = 14;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(SIZE, x1 + pad); y1 = Math.min(SIZE, y1 + pad);
  const w = x1 - x0, h = y1 - y0;
  const fh = height, fw = Math.round((w / h) * fh);
  const strip = document.createElement("canvas");
  strip.width = fw * frames;
  strip.height = fh;
  const sg = strip.getContext("2d");
  sg.imageSmoothingQuality = "high";
  full.forEach((c, i) => sg.drawImage(c, x0, y0, w, h, i * fw, 0, fw, fh));
  const ps = Math.min(1, 720 / Math.max(w, h));
  const still = document.createElement("canvas");
  still.width = Math.round(w * ps);
  still.height = Math.round(h * ps);
  still.getContext("2d").drawImage(full[0], x0, y0, w, h, 0, 0, still.width, still.height);
  scene.traverse((o) => o.geometry?.dispose());
  return { strip: strip.toDataURL("image/webp", 0.8), still: still.toDataURL("image/webp", 0.9), w: still.width, h: still.height, frames, fw, fh };
};
window.ready = true;
