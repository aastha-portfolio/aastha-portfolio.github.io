// the memory box in the about section: every object is modelled here in code and lifts, opens and sounds when you pick it up
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const root = document.querySelector('[data-box]');
const cv = root && root.querySelector('canvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let R = null;
try { if (cv) R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { R = null; }

if (R) start();

async function start() {
  const about = root.closest('.about');
  about.classList.add('has-box');
  await new Promise(go => {
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '900px' });
    io.observe(root);
  });

  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .5;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.3);
  sun.position.set(-7, 15, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 34 });
  scene.add(sun);
  const world = new THREE.Group();
  scene.add(world);

  // ---------- pictures ----------
  const pic = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const names = ['paper/srcc-bw.webp', 'logos/srcc.png', 'logos/ca.png', 'logos/cfa.png', 'logos/lek.png', 'logos/ey.svg', 'logos/ycp.svg', 'logos/acclime.svg', 'book-cover.webp', 'box/wings.jpg', 'collage/t4.jpg', 'collage/t3.jpg', 'collage/t2.jpg', 'box/gingham.jpg'];
  const got = await Promise.all(names.map(n => pic('assets/' + n)));
  const P = Object.fromEntries(names.map((n, i) => [n.replace(/^.*\/|\.\w+$/g, ''), got[i]]));
  P.srccPhoto = got[0]; P.srcc = got[1];
  await Promise.all(['900 40px "Schibsted Grotesk"', '600 40px "Schibsted Grotesk"', 'italic 40px "Instrument Serif"', '500 40px "JetBrains Mono"', '700 40px Caveat'].map(f => document.fonts.load(f).catch(() => 0)));

  const maxA = R.capabilities.getMaxAnisotropy();
  const tex = (img, srgb = true, rx = 1, ry = 1) => {
    const t = new THREE.Texture(img); t.needsUpdate = !!img; t.anisotropy = maxA;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    return t;
  };
  const D = 190; // pixels per unit on every printed surface
  const print = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = Math.round(w * D); c.height = Math.round(h * D);
    const x = c.getContext('2d'); x.textBaseline = 'alphabetic';
    draw(x, c.width, c.height);
    const t = tex(c); t.userData = { x, w: c.width, h: c.height };
    return t;
  };
  const INK = '#0b0f26', BLUE = '#1f3bff';
  const SANS = '"Schibsted Grotesk",sans-serif', MONO = '"JetBrains Mono",monospace', SERIF = '"Instrument Serif",serif', HAND = 'Caveat,cursive';
  const txt = (x, s, px, py, font, fill = INK, align = 'left', ls = 0) => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.letterSpacing = ls + 'px'; x.fillText(s, px, py); x.letterSpacing = '0px'; };
  const paper = (x, w, h, col) => {
    x.fillStyle = col; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 260; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '90,70,40' : '255,255,255'},${Math.random() * .07})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
  };
  const fit = (x, img, bx, by, bw, bh) => { if (!img) return; const iw = img.naturalWidth || 400, ih = img.naturalHeight || 100, s = Math.min(bw / iw, bh / ih); x.drawImage(img, bx + (bw - iw * s) / 2, by + (bh - ih * s) / 2, iw * s, ih * s); };
  const cover = (x, img, bx, by, bw, bh, fy = .5, fx = .5) => { if (!img) return; const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(bw / iw, bh / ih), sw = bw / s, sh = bh / s; x.drawImage(img, (iw - sw) * fx, (ih - sh) * fy, sw, sh, bx, by, bw, bh); };
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

  // ---------- shapes ----------
  const std = o => new THREE.MeshStandardMaterial({ roughness: .8, ...o });
  // a flat thing lying face up: printed top, coloured edge
  const slab = (w, h, t, r, map, edge, o = {}) => {
    const s = new THREE.Shape(), a = w / 2, b = h / 2;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 });
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, [map && map.isMaterial ? map : std({ map, ...o }), std({ color: edge, ...o, map: null })]);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  // ---------- the box: a cardboard tray ----------
  const kraft = (w, h, col, shade) => print(w, h, (x, W, H) => {
    paper(x, W, H, col);
    for (let i = 0; i < W * H / 900; i++) { x.strokeStyle = `rgba(${Math.random() < .6 ? '70,35,12' : '255,214,170'},${Math.random() * .16})`; x.lineWidth = 1; x.beginPath(); const a = Math.random() * W, b = Math.random() * H; x.moveTo(a, b); x.lineTo(a + Math.random() * 16 - 8, b + Math.random() * 7 - 3); x.stroke(); }
    if (shade) { const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .62); g.addColorStop(0, 'rgba(255,190,130,.16)'); g.addColorStop(1, 'rgba(70,28,6,.42)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  });
  const kraftA = kraft(5, 2, '#b98256'), kraftIn = kraft(5, 2, '#a87449');
  let boxG = null;
  const makeBox = (W, H) => {
    if (boxG) { world.remove(boxG); boxG.traverse(o => o.geometry && o.geometry.dispose()); }
    boxG = new THREE.Group();
    const T = .13, HT = 1.6, add = (g, m, x, y, z) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; boxG.add(k); return k; };
    const out = std({ map: kraftA, roughness: .95 }), inn = std({ map: kraftIn, roughness: .95 }), rim = std({ color: 0xe0a877, roughness: 1 });
    // right, left, top, bottom, front, back
    add(new THREE.BoxGeometry(W + T * 2, HT, T), [out, out, rim, out, inn, out], 0, HT / 2 - .1, -H / 2 - T / 2);
    add(new THREE.BoxGeometry(W + T * 2, HT, T), [out, out, rim, out, out, inn], 0, HT / 2 - .1, H / 2 + T / 2);
    add(new THREE.BoxGeometry(T, HT, H), [inn, out, rim, out, out, out], -W / 2 - T / 2, HT / 2 - .1, 0);
    add(new THREE.BoxGeometry(T, HT, H), [out, inn, rim, out, out, out], W / 2 + T / 2, HT / 2 - .1, 0);
    add(new THREE.BoxGeometry(W + .1, .12, H + .1), std({ map: kraft(W / 2, H / 2, '#b8845a', true), roughness: .95 }), 0, -.06, 0);
    // papers and cloth tucked behind the tray
    const grid = print(3, 4, (x, w, h) => { paper(x, w, h, '#fbfbf8'); x.strokeStyle = '#b9c4e6'; x.lineWidth = 1.5; for (let i = 0; i < w; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i < h; i += 28) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
    const under = (w, h, map, edge, x, z, r, y = -.2) => { const k = slab(w, h, .02, .02, map, edge); k.position.set(x, y, z); k.rotation.y = r; boxG.add(k); return k; };
    under(3.4, 4.6, grid, '#fff', W / 2 - .9, -H / 2 + 1.7, -.07);
    under(2, 3, print(2, 3, (x, w, h) => { paper(x, w, h, '#ff7fb6'); x.fillStyle = '#8f1d56'; for (let i = 0; i < 16; i++) x.fillRect(22, 40 + i * 32, 60 + (i * 37 % 50), 4); }), '#ff7fb6', -W / 2 + .45, -H / 2 + 2.3, .06, -.18);
    under(1.6, 2.6, print(1.6, 2.6, (x, w, h) => paper(x, w, h, '#2f5bff')), '#2f5bff', -W / 2 + .3, H / 2 - 2.2, -.05, -.2);
    // a rumpled gingham cloth along the front
    const cl = new THREE.PlaneGeometry(W * .62, 1.5, 60, 14); cl.rotateX(-Math.PI / 2); const cp = cl.attributes.position;
    for (let i = 0; i < cp.count; i++) { const a = cp.getX(i), z = cp.getZ(i); cp.setY(i, .1 + .09 * Math.sin(a * 3.1 + z * 1.4) + .05 * Math.sin(a * 7 - z * 3)); cp.setZ(i, z + .13 * Math.sin(a * 2.3)); }
    cl.computeVertexNormals();
    const cloth = new THREE.Mesh(cl, std({ map: tex(P.gingham, true, 3, 1), side: THREE.DoubleSide })); cloth.position.set(-W * .17, -.28, H / 2 + .78); cloth.rotation.y = -.03; cloth.castShadow = cloth.receiveShadow = true; boxG.add(cloth);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .15, color: 0x0b1c5a }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -.3; sh.receiveShadow = true; boxG.add(sh);
    trinkets(W, H);
    world.add(boxG);
  };
  // buttons, beads, a safety pin and stickers, just for the mess of it
  const trinkets = (W, H) => {
    const put = (m, x, y, z, r = 0) => { m.position.set(x, y, z); m.rotation.y = r; m.traverse(k => { if (k.isMesh) k.castShadow = k.receiveShadow = true; }); boxG.add(m); return m; };
    const button = (rad, col, holes) => { const g = new THREE.Group(), mt = std({ color: col, roughness: .22 }), dk = std({ color: 0x20150f });
      const pts = [[0, 0], [rad * .96, 0], [rad, .05], [rad, .13], [rad * .93, .17], [rad * .8, .16], [rad * .7, .1], [0, .09]].map(p => new THREE.Vector2(...p)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mt));
      for (let i = 0; i < holes; i++) { const a = i / holes * Math.PI * 2 + .78, h = new THREE.Mesh(new THREE.CylinderGeometry(rad * .11, rad * .11, .012, 18), dk); h.position.set(Math.cos(a) * rad * .28, .097, Math.sin(a) * rad * .28); g.add(h); } return g; };
    const x0 = -W / 2, z0 = -H / 2;
    const spot = tall ? { b1: [x0 + .55, .6], b2: [-x0 - .55, -1.55], b3: [-3.3, 3.25], pin: [.1, -.35], beads: [2.05, 3.28], can: [3.2, 3.5] } : { b1: [x0 + .6, 3.05], b2: [.95, z0 + .5], b3: [-1.95, 3.2], pin: [4.5, -3.05], beads: [3.95, 1.33] };
    put(button(.5, 0xe5332a, 4), spot.b1[0], .02, spot.b1[1], .4); put(button(.42, 0x3fb8c9, 2), spot.b2[0], .02, spot.b2[1]); put(button(.27, 0xffc93a, 4), spot.b3[0], .02, spot.b3[1]);
    // letter beads
    const g = new THREE.Group(); [...'AASTHA'].forEach((c, i) => { const face = print(.4, .4, (x, w, h) => { x.fillStyle = '#fffdf7'; x.fillRect(0, 0, w, h); txt(x, c, w / 2, h * .78, `900 58px ${SANS}`, ['#e5332a', BLUE, '#ff5fa8', '#12a05c', '#ff8a1f', '#7b4dff'][i], 'center'); });
      const b = new THREE.Mesh(new RoundedBoxGeometry(.4, .4, .4, 4, .09), std({ color: 0xfffdf7, roughness: .3 })), top = slab(.3, .3, .004, .05, face, '#fffdf7'); top.position.y = .2; const o = new THREE.Group(); o.add(b, top); o.position.set((i - 2.5) * .43, .2, Math.sin(i * 1.9) * .07); o.rotation.y = Math.sin(i * 2.7) * .22; g.add(o); });
    put(g, spot.beads[0], .02, spot.beads[1], tall ? 0 : -.08);
    // safety pin
    const pin = new THREE.Group(), st = std({ color: 0xe3e8f2, metalness: 1, roughness: .18 });
    const wire = new THREE.CatmullRomCurve3([[.62, 0, -.09], [-.45, 0, -.12], [-.66, 0, -.05], [-.6, 0, .08], [-.5, 0, .02], [-.45, 0, .1], [.6, 0, .12]].map(p => new THREE.Vector3(...p)));
    pin.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 60, .024, 8), st)); const head = new THREE.Mesh(new RoundedBoxGeometry(.24, .08, .32, 3, .04), st); head.position.set(.66, 0, .01); pin.add(head);
    put(pin, spot.pin[0], .05, spot.pin[1], .5);
  };

  // ---------- the things inside ----------
  const items = [];
  const item = (id, w, h, build) => { const g = new THREE.Group(), o = { id, w, h, g, open: 0, tick() {}, sound: 'card' }; Object.assign(o, build(g, o) || {}); items.push(o); world.add(g); return o; };

  item('consulting', 3.6, 4.6, g => {
    const col = '#e3bf82', back = slab(3.6, 4.6, .03, .1, print(3.6, 4.6, (x, w, h) => paper(x, w, h, col)), '#c9a467');
    const tab = slab(1.3, .5, .03, .1, print(1.3, .5, (x, w, h) => paper(x, w, h, col)), '#c9a467'); tab.position.set(.95, 0, -2.42);
    g.add(back, tab);
    const page = (logo, role, when, tint, did = []) => slab(3.3, 4.2, .02, .04, print(3.3, 4.2, (x, w, h) => {
      paper(x, w, h, '#fdfcf8');
      x.fillStyle = tint; x.fillRect(0, 0, w, 12);
      if (typeof logo === 'string') { txt(x, logo, 40, 88, `900 50px ${SANS}`, INK, 'left', -2); } else fit(x, logo, 40, 32, 200, 78);
      txt(x, role, w - 36, 68, `600 29px ${SANS}`, INK, 'right');
      txt(x, when, w - 36, 108, `italic 38px ${SERIF}`, BLUE, 'right');
      did.forEach((d, n) => { x.fillStyle = BLUE; x.beginPath(); x.arc(52, 190 + n * 116, 9, 0, 7); x.fill(); d.forEach((l, m) => txt(x, l, 82, 201 + n * 116 + m * 42, `600 36px ${SANS}`, INK)); });
    }), '#e8e6df');
    const sheets = [
      page(P.lek, 'incoming', 'up next', '#00b15a'),
      page(P.ycp, 'front end strategy intern', 'aug to oct 2026', '#001c44'),
      page('180 degrees', 'junior consultant', 'sep 2025 to feb 2026', '#73b744'),
      page(P.acclime, 'strategy intern', 'may to jun 2026', '#0a2c4d', [['india x argentina: renewables,', 'batteries, critical minerals'], ['india entry strategy for an', 'international brand'], ['railways and gcc feasibility'], ['mapping private equity firms'], ['market entry research']]),
    ];
    sheets.forEach((s, i) => { s.position.y = .035 + i * .024; g.add(s); });
    const hinge = new THREE.Group(); hinge.position.set(-1.8, .145, 0);
    const front = slab(3.6, 4.5, .03, .1, print(3.6, 4.5, (x, w, h) => {
      paper(x, w, h, '#ecca90');
      x.strokeStyle = BLUE; x.lineWidth = 9; x.save(); x.translate(w / 2, h * .42); x.rotate(-.09);
      rr(x, -262, -92, 524, 168, 18); x.stroke();
      txt(x, 'CONSULTING', 0, 24, `900 78px ${SANS}`, BLUE, 'center', -3); x.restore();
      txt(x, 'file no. aastha', w / 2, h * .2, `700 62px ${HAND}`, INK, 'center');
    }), '#c9a467'); front.position.x = 1.8; hinge.add(front); const flap = slab(3.56, 4.46, .004, .1, print(3.56, 4.46, (x, w, h) => paper(x, w, h, '#e3bf82')), '#e3bf82'); flap.rotation.z = Math.PI; flap.position.set(1.8, -.002, 0); hinge.add(flap); g.add(hinge);
    return { sound: 'folder', shift: 2.1, down: 1.45, tick(k) {
      hinge.rotation.z = k * 2.75;
      sheets.forEach((s, i) => { s.position.z = -.06 - k * (3 - i) * .74; s.position.x = .1 + k * (i - 1.5) * .1; s.rotation.y = k * (1.5 - i) * .035; s.position.y = .035 + i * .024 + k * i * .08; });
    } };
  });

  item('srcc', 2.9, 3.9, g => {
    g.add(slab(2.9, 3.9, .05, .12, print(2.9, 3.9, (x, w, h) => {
      paper(x, w, h, '#fffdf6');
      cover(x, P.srccPhoto, 26, 26, w - 52, h * .47);
      x.fillStyle = INK; x.fillRect(26, h * .47 + 26, w - 52, 64);
      txt(x, 'ADMISSION CARD', w / 2, h * .47 + 72, `900 40px ${SANS}`, '#fff', 'center', 2);
      fit(x, P.srcc, 34, h * .66, 150, 150);
      txt(x, 'aastha', 206, h * .74, `italic 92px ${SERIF}`, BLUE);
      txt(x, 'shri ram college', 208, h * .74 + 46, `600 34px ${SANS}`);
      txt(x, 'of commerce', 208, h * .74 + 84, `600 34px ${SANS}`);
      for (let i = 0, a = 34; a < w - 40; i++) { const b = 2 + (i * 7 % 5) * 1.6; x.fillStyle = INK; x.fillRect(a, h - 78, b, 48); a += b + 3 + (i * 3 % 4); }
    }), '#e6e0cf'));
    const clip = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 8, 28), std({ color: 0xc9d2e6, metalness: 1, roughness: .25 }));
    clip.scale.set(.6, 1.5, 1); clip.rotation.x = -Math.PI / 2; clip.position.set(-1.05, .07, -1.9); clip.castShadow = true; g.add(clip);
  });

  item('book', 2.3, 3.6, g => {
    const W = 2.3, H = 3.6;
    g.add(slab(W, H, .06, .05, null, '#39427a', { color: '#39427a' }));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(W - .1, .4, H - .14), std({ color: 0xf5efdf })); pages.position.set(-.02, .26, 0); pages.castShadow = pages.receiveShadow = true; g.add(pages);
    const inside = slab(W - .1, H - .14, .01, .02, print(W - .1, H - .14, (x, w, h) => {
      paper(x, w, h, '#fbf6e8');
      txt(x, 'i wrote', w / 2, h * .24, `italic 92px ${SERIF}`, INK, 'center');
      txt(x, 'a book', w / 2, h * .37, `italic 92px ${SERIF}`, INK, 'center');
      txt(x, 'at 13', w / 2, h * .55, `900 128px ${SANS}`, BLUE, 'center', -7);
      txt(x, 'inside a paper doll', w / 2, h * .7, `700 54px ${HAND}`, INK, 'center');
      rr(x, w * .16, h * .79, w * .68, 72, 36); x.fillStyle = INK; x.fill();
      txt(x, 'click for amazon', w / 2, h * .79 + 47, `600 32px ${SANS}`, '#fff', 'center');
    }), '#efe6d0'); inside.position.set(-.02, .461, 0); g.add(inside);
    const spine = slab(.07, H, .52, .02, null, '#2f3868', { color: '#2f3868' }); spine.position.x = -W / 2; g.add(spine);
    const leaf = () => { const h = new THREE.Group(); h.position.set(-W / 2, .475, 0); const l = slab(W - .1, H - .16, .006, .02, print(1, 1.5, (x, w, h2) => { paper(x, w, h2, '#fbf6e8'); x.fillStyle = '#c9c3b2'; for (let i = 0; i < 15; i++) x.fillRect(22, 40 + i * 15, (w - 44) * (.75 + .25 * Math.sin(i * 3)), 3); }), '#efe6d0'); l.position.x = W / 2; h.add(l); g.add(h); return h; };
    const leaves = [leaf(), leaf(), leaf()];
    const hinge = new THREE.Group(); hinge.position.set(-W / 2, .5, 0);
    const front = slab(W, H, .06, .05, tex(P['book-cover']), '#39427a', { roughness: .45 }); front.position.x = W / 2; hinge.add(front);
    const lining = slab(W - .06, H - .06, .004, .04, null, '#f1ead8', { color: '#f1ead8' }); lining.position.set(W / 2, -.008, 0); hinge.add(lining); g.add(hinge);
    return { sound: 'book', shift: 1, href: 'https://www.amazon.in/dp/9388762134', tick(k) {
      hinge.rotation.z = k * 3.02;
      leaves.forEach((l, i) => { l.rotation.z = Math.max(0, Math.min(1, k * 1.5 - .16 * (i + 1))) * (2.98 - i * .05); });
    } };
  });

  const idCard = (id, logo, line, badge, tint, face, fy, fx) => item(id, 2.75, 1.75, g => {
    g.add(slab(2.75, 1.75, .06, .14, print(2.75, 1.75, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#fff'); gr.addColorStop(1, tint); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.save(); rr(x, 26, 26, 150, h - 52, 16); x.clip(); cover(x, face, 26, 26, 150, h - 52, fy, fx); x.restore();
      fit(x, logo, 200, 26, w - 226, 96);
      txt(x, 'aastha', 202, 196, `900 66px ${SANS}`, INK, 'left', -4);
      txt(x, line, 204, 236, `600 27px ${SANS}`, '#4a5170');
      x.fillStyle = BLUE; x.font = `600 27px ${SANS}`; const bw = x.measureText(badge).width + 40; rr(x, 202, 258, bw, 44, 22); x.fill(); txt(x, badge, 202 + bw / 2, 288, `600 27px ${SANS}`, '#fff', 'center');
    }), '#cfd8f5', { roughness: .22 }));
    const slot = slab(.5, .1, .066, .05, null, '#7d88ad', { color: '#26305c' }); slot.position.set(0, 0, -.79); g.add(slot);
    return { sound: 'card' };
  });
  idCard('ca', P.ca, 'ca intermediate', 'pursuing', '#cfe3ff', P.t4, .3);
  idCard('cfa', P.cfa, 'cfa level 1', 'scholar', '#dcd6ff', P.t3, .3, 0);

  item('writing', 3.5, 1.7, g => {
    const note = print(3.5, 1.7, () => {}), nx = note.userData;
    const line = k => {
      const { x, w, h } = nx; x.fillStyle = '#fffef9'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#c5d3ff'; for (let i = 1; i < 6; i++) x.fillRect(0, i * 56 + 8, w, 2);
      x.fillStyle = '#ff9db5'; x.fillRect(54, 0, 3, h);
      x.save(); x.beginPath(); x.rect(0, 0, 70 + (w - 100) * Math.min(1, k * 2), 172); x.clip(); txt(x, 'i also write.', 80, 150, `700 104px ${HAND}`, BLUE); x.restore();
      x.save(); x.beginPath(); x.rect(0, 160, 70 + (w - 100) * Math.max(0, k * 2 - 1), h); x.clip(); txt(x, 'i love writing.', 80, 264, `700 104px ${HAND}`, BLUE); x.restore();
      note.needsUpdate = true;
    };
    line(0);
    g.add(slab(3.5, 1.7, .02, .03, note, '#e9e6da'));
    const pen = new THREE.Group(), dark = std({ color: 0x101a55, roughness: .16, metalness: .25 }), gold = std({ color: 0xe0b050, metalness: 1, roughness: .2 });
    const cyl = (a, b, l, x, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, l, 28), m); c.rotation.z = Math.PI / 2; c.position.x = x; c.castShadow = true; pen.add(c); return c; };
    // the nib points to -x
    cyl(.13, .15, 1.7, 1.05, dark); cyl(.1, .13, .3, 2.03, dark); cyl(.152, .152, .06, .2, gold);
    cyl(.13, .1, .5, -.08, dark); const nib = cyl(.1, .008, .46, -.55, gold); nib.scale.z = .5;
    const cap = new THREE.Group(); const cc = new THREE.Mesh(new THREE.CylinderGeometry(.17, .15, 1.25, 28), dark); cc.rotation.z = Math.PI / 2; cc.castShadow = true;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.175, .175, .08, 28), gold); ring.rotation.z = Math.PI / 2; ring.position.x = .56;
    const clip = new THREE.Mesh(new RoundedBoxGeometry(.85, .04, .08, 2, .02), gold); clip.position.set(.02, .2, 0); cap.add(cc, ring, clip); pen.add(cap); g.add(pen);
    let last = -1;
    return { sound: 'pen', shift: -1.1, tick(k, t, on, dt, o) {
      o.ink = on ? Math.min(1, (o.ink || 0) + dt / 2.1) : Math.max(0, (o.ink || 0) - dt * 2);
      const q = o.ink; if (Math.abs(q - last) > .004 || (q !== last && (q === 0 || q === 1))) { line(q); last = q; }
      const row = q < .5 ? 0 : 1, f = row ? q * 2 - 1 : q * 2, busy = q > 0 && q < 1 && on;
      const lift = Math.min(1, k);
      pen.position.x = THREE.MathUtils.lerp(-.7, busy ? -1.3 + f * 2.5 + .55 : 1.1, lift);
      pen.position.z = THREE.MathUtils.lerp(.15, busy ? -.2 + row * .62 + Math.sin(t * 34) * .07 : .45, lift);
      pen.position.y = .19 + lift * (busy ? .34 : .5);
      pen.rotation.set(0, lift * .55 - .06, lift * .5);
      cap.position.x = -.36 - lift * 1.1; cap.visible = lift < .5; cap.scale.setScalar(Math.max(.01, 1 - lift * 1.6));
    } };
  });

  item('music', 1.7, 3.4, g => {
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.7, .2, 3.4, 5, .1), std({ color: 0x2b2f45, metalness: .9, roughness: .25 })); body.position.y = .1; body.castShadow = body.receiveShadow = true;
    const s = print(1.56, 3.24, () => {}), { x, w, h } = s.userData;
    const face = slab(1.56, 3.24, .012, .2, new THREE.MeshBasicMaterial({ map: s, toneMapped: false }), '#05060d'); face.position.y = .197; face.castShadow = false;
    g.add(body, face);
    let last = -1;
    const draw = (t, on) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, on ? '#5a6076' : '#2b2e3b'); gr.addColorStop(1, '#0c0d13'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#000'; rr(x, w / 2 - 42, 16, 84, 24, 12); x.fill();
      txt(x, 'now playing', w / 2, 80, `600 19px ${SANS}`, '#d8dbe8', 'center');
      x.globalAlpha = on ? 1 : .75; cover(x, P.wings, 28, 106, w - 56, w - 56); x.globalAlpha = 1;
      const y = 106 + w - 56;
      txt(x, 'Wings', 28, y + 56, `900 40px ${SANS}`, '#fff', 'left', -1); txt(x, 'BTS', 28, y + 86, `600 24px ${SANS}`, '#b9bed0');
      for (let i = 0; i < 5; i++) { const b = on ? 8 + 26 * Math.abs(Math.sin(t * (4 + i * 1.3) + i)) : 6; x.fillStyle = '#1ed760'; x.fillRect(w - 78 + i * 11, y + 60 - b, 7, b); }
      x.fillStyle = 'rgba(255,255,255,.25)'; rr(x, 28, y + 114, w - 56, 6, 3); x.fill();
      const p = (t * .02) % 1; x.fillStyle = '#fff'; rr(x, 28, y + 114, (w - 56) * p + 6, 6, 3); x.fill(); x.beginPath(); x.arc(30 + (w - 56) * p, y + 117, 8, 0, 7); x.fill();
      const cy = y + 178; x.beginPath(); x.arc(w / 2, cy, 36, 0, 7); x.fill();
      x.fillStyle = '#0c0d13'; if (on) { x.fillRect(w / 2 - 12, cy - 14, 8, 28); x.fillRect(w / 2 + 4, cy - 14, 8, 28); } else { x.beginPath(); x.moveTo(w / 2 - 9, cy - 15); x.lineTo(w / 2 + 16, cy); x.lineTo(w / 2 - 9, cy + 15); x.fill(); }
      x.fillStyle = '#fff'; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(w / 2 + d * 66, cy - 13); x.lineTo(w / 2 + d * 88, cy); x.lineTo(w / 2 + d * 66, cy + 13); x.fill(); x.fillRect(w / 2 + d * 90 - 2, cy - 13, 4, 26); }
      s.needsUpdate = true;
    };
    draw(0, false);
    // a few notes float off the phone while it plays
    const notes = ['♪', '♫', '♪'].map((c, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: print(.6, .6, (q, a, b) => { q.clearRect(0, 0, a, b); txt(q, c, a / 2, b * .78, `900 100px ${SANS}`, ['#fff', '#ffd23f', '#9db4ff'][i], 'center'); }), transparent: true, depthTest: false })); m.scale.setScalar(.6); m.raycast = () => {}; g.add(m); return m; });
    let clock = 9;
    return { sound: 'phone', tick(k, t, on, dt) {
      if (on) clock += dt;
      if (on ? t - last > .06 : last !== -2) { draw(clock, on); last = on ? t : -2; }
      notes.forEach((n, i) => { const q = (clock * .45 + i / 3) % 1; n.visible = k > .4; n.position.set((i % 2 ? 1 : -1) * (.95 + q * .4), .5 + q, -.4 - q * 1.7); n.material.opacity = Math.sin(q * Math.PI) * k; });
    } };
  });

  item('me', 1.8, 2.15, g => {
    g.add(slab(1.8, 2.15, .035, .03, print(1.8, 2.15, (x, w, h) => { paper(x, w, h, '#fdfdfb'); cover(x, P.t2, 20, 20, w - 40, w - 40, .3); txt(x, 'hii, me!', w / 2, h - 24, `700 50px ${HAND}`, INK, 'center'); }), '#e4e2da', { roughness: .4 }));
  });

  // a prize rosette for the case competitions
  item('cases', 3, 1.5, g => {
    g.add(slab(3, 1.5, .03, .06, print(3, 1.5, (x, w, h) => {
      paper(x, w, h, '#ffe600'); x.strokeStyle = '#2e2e38'; x.lineWidth = 4; x.strokeRect(14, 14, w - 28, h - 28);
      x.fillStyle = '#2e2e38'; x.fillRect(236, 36, 112, 112); fit(x, P.ey, 256, 52, 72, 76);
      txt(x, 'cafta', 366, 88, `900 62px ${SANS}`, '#2e2e38', 'left', -4);
      txt(x, '2026', 368, 144, `italic 62px ${SERIF}`, '#2e2e38');
      txt(x, '8th rank', 232, 236, `900 76px ${SANS}`, '#2e2e38', 'left', -5);
    }), '#d9c300'));
    const card = g; g = new THREE.Group(); g.position.set(-.98, .02, .06); g.scale.setScalar(.86); card.add(g);
    const silk = std({ color: BLUE, roughness: .45, side: THREE.DoubleSide });
    for (const d of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(-.2, 0); t.lineTo(.2, 0); t.lineTo(.2, -1.15); t.lineTo(0, -.95); t.lineTo(-.2, -1.15); const q = new THREE.ExtrudeGeometry(t, { depth: .02, bevelEnabled: false }); q.rotateX(-Math.PI / 2); const k = new THREE.Mesh(q, silk); k.position.set(d * .17, .02 + (d > 0 ? .02 : 0), -.1); k.rotation.y = d * .22; k.castShadow = k.receiveShadow = true; g.add(k); }
    const pg = new THREE.RingGeometry(.4, .66, 96, 3); pg.rotateX(-Math.PI / 2); const p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, Math.sin(a * 24) * .045); } pg.computeVertexNormals();
    const pleat = new THREE.Mesh(pg, silk); pleat.position.set(0, .12, -.3); pleat.castShadow = pleat.receiveShadow = true; g.add(pleat);
    const gold = std({ color: 0xe9b949, metalness: 1, roughness: .28 }), coin = new THREE.Mesh(new THREE.CylinderGeometry(.47, .47, .1, 56), gold); coin.position.set(0, .15, -.3); coin.castShadow = true; g.add(coin);
    const top = slab(.84, .84, .004, .42, print(.84, .84, (x, w, h) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, w, h); txt(x, '8th', w / 2, h * .64, `900 74px ${SANS}`, BLUE, 'center', -4); }), '#e9b949'); top.position.set(0, .2, -.3); g.add(top);
  });

  // paper stars scattered through the box
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .17 : .38; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }); sg.rotateX(-Math.PI / 2);
  const stars = [0, 1, 2, 3, 4, 5].map(i => { const m = new THREE.Mesh(sg, std({ color: 0xffe27a, emissive: 0xffc93a, emissiveIntensity: .28, roughness: .5 })); m.castShadow = true; m.rotation.y = i * 1.3; world.add(m); return m; });

  // ---------- where everything sits: [x, z, height in the pile, turn] ----------
  const WIDE = { box: [11.4, 7.3], put: { consulting: [-3.6, -.8, .02, .09], srcc: [-.35, -1.35, .3, -.07], book: [2.35, -1.45, .02, -.12], music: [4.5, -.75, .03, .1], cases: [-3.75, .72, .17, .08], ca: [-3.5, 2.45, .42, -.1], cfa: [-.85, 2.35, .5, .1], me: [1.38, 2.0, .3, -.14], writing: [3.75, 2.6, .1, .05] }, stars: [[-1.75, -3.2, .1], [1.1, .55, .6], [5.1, 1.4, .3], [-1.75, 1.1, .5], [3.4, .75, .1], [-5.25, -2.9, .1]] };
  const TALL = { box: [7.6, 11.4], put: { consulting: [-1.75, -3.1, .02, .07], srcc: [2, -3.3, .2, -.08], book: [-2.35, 1.35, .02, .08], music: [.15, 1.55, .1, -.08], cases: [-1.95, -1.5, .17, .07], ca: [2.2, -.45, .45, .1], me: [2.45, 1.7, .3, .1], cfa: [-2.1, 4.3, .5, -.08], writing: [1.8, 4.6, .1, .05] }, stars: [[-.1, -4.9, .1], [1.05, -5.2, .1], [-3.35, 5.1, .1], [-.3, -.55, .4], [3.4, -5.2, .1], [-.15, 4.75, .1]] };
  let L = WIDE, tall = null;
  const TILT = .53;

  const layout = () => {
    const w = cv.clientWidth, h = cv.clientHeight, sw = root.clientWidth, sh = root.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false);
    const t = sw / sh < 1;
    if (t !== tall) {
      tall = t; L = t ? TALL : WIDE; makeBox(...L.box);
      for (const o of items) { const [x, z, y, r] = L.put[o.id]; o.base = { x, y, z, r }; if (!o.hit) { o.hit = new THREE.Mesh(new THREE.BoxGeometry(o.w, .1, o.h), new THREE.MeshBasicMaterial()); o.hit.visible = false; o.hit.userData.o = o; world.add(o.hit); } o.hit.position.set(x, y + .06, z); o.hit.rotation.y = r; }
      stars.forEach((s, i) => { const [x, z, y] = L.stars[i]; s.position.set(x, y + .03, z); });
    }
    cam.aspect = w / h;
    // back off until the whole box fits
    const f = Math.tan(cam.fov * Math.PI / 360), need = Math.max((L.box[0] + 1.9) / (2 * f * cam.aspect) * w / sw, (L.box[1] * .92 + 2.2) / (2 * f) * h / sh) + 1.2;
    cam.position.set(0, Math.cos(TILT) * need, Math.sin(TILT) * need); cam.lookAt(0, .4, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  layout();
  new ResizeObserver(layout).observe(root);

  // ---------- sounds, made on the spot ----------
  let ac = null, sfx = localStorage.sfx !== 'off', noise = null;
  const btn = about.querySelector('[data-sfx]');
  const label = () => { btn.textContent = sfx ? 'sounds on' : 'sounds off'; btn.setAttribute('aria-pressed', sfx); };
  const wake = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); };
  addEventListener('pointerdown', wake, { passive: true }); addEventListener('keydown', wake);
  const air = (f0, f1, dur, vol, at = 0, q = 1.1) => { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .35); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * .4); s.stop(t + dur + .02); };
  const tone = (f0, f1, dur, vol, at = 0, type = 'sine') => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02); };
  const play = kind => {
    if (!sfx || !ac || ac.state !== 'running') return;
    if (kind === 'down') { tone(150, 62, .13, .22); air(700, 240, .1, .1); return; }
    air(380, 2300, .3, .34);
    if (kind === 'book') [.16, .27, .36, .46].forEach((a, i) => air(2600 + i * 500, 1200, .1, .22, a, .7));
    if (kind === 'folder') { air(1500, 3400, .24, .2, .16, .6); air(2600, 1100, .16, .16, .36, .6); }
    if (kind === 'card') tone(1900, 1300, .045, .08, .12, 'triangle');
    if (kind === 'phone') { tone(660, 660, .16, .1, .14); tone(990, 990, .24, .1, .25); }
    if (kind === 'pen') { tone(2600, 1800, .03, .12, .1, 'square'); for (let i = 0; i < 9; i++) air(3600 + (i % 3) * 700, 2600, .12, .05, .4 + i * .19, 2.4); }
  };
  label();
  btn.addEventListener('click', () => { sfx = !sfx; localStorage.sfx = sfx ? 'on' : 'off'; label(); wake(); if (sfx) setTimeout(() => play('card'), 60); });

  // ---------- picking things up ----------
  const say = about.querySelector('[data-say]'), chips = [...about.querySelectorAll('[data-pick]')];
  const talk = Object.fromEntries([...about.querySelectorAll('template[data-about]')].map(t => [t.dataset.about, t.innerHTML]));
  let act = null, pinned = false;
  const pick = (o, pin = false) => {
    if (o === act) { if (pin) pinned = true; return; }
    if (act && !o) play('down');
    act = o; pinned = !!o && pin;
    if (o) { play(o.sound); o.since = 0; }
    say.innerHTML = talk[o ? o.id : 'idle']; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
    chips.forEach(c => c.setAttribute('aria-pressed', !!o && c.dataset.pick === o.id));
    cv.classList.toggle('grab', !!o);
  };
  const ray = new THREE.Raycaster(), m = new THREE.Vector2(), ptr = { x: 0, y: 0 };
  const under = e => {
    const r = cv.getBoundingClientRect(); m.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ptr.x = m.x; ptr.y = m.y;
    ray.setFromCamera(m, cam);
    // an open book keeps the pointer so it can be clicked; anything else gives way to what is underneath
    const own = act && ray.intersectObject(act.g, true).length > 0;
    if (own && act.href) return act;
    const hits = ray.intersectObjects(items.map(i => i.hit)).map(h => h.object.userData.o);
    return hits[0] || (own ? act : null);
  };
  let bye = 0, drag = null, how = 'mouse';
  cv.addEventListener('pointerdown', e => { how = e.pointerType; });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const o = under(e);
    if (drag) { drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY); act && (act.spin += e.movementX * .012, act.tip = THREE.MathUtils.clamp(act.tip + e.movementY * .01, -.9, .9)); return; }
    if (pinned) return;
    clearTimeout(bye);
    if (o) pick(o); else if (act) bye = setTimeout(() => pick(null), 160);
  });
  cv.addEventListener('pointerleave', () => { ptr.x = ptr.y = 0; if (!pinned) { clearTimeout(bye); bye = setTimeout(() => pick(null), 250); } });
  cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && under(e) === act && act) { drag = { moved: 0 }; cv.setPointerCapture(e.pointerId); } });
  addEventListener('pointerup', () => { setTimeout(() => { drag = null; }); });
  cv.addEventListener('click', e => {
    if (drag && drag.moved > 8) return;
    const o = under(e), was = act;
    if (!o) { pick(null); return; }
    const touch = how === 'touch';
    if (o.href && (!touch || was === o)) { window.open(o.href, '_blank', 'noopener'); return; }
    if (o === was && pinned) { pinned = false; if (touch) pick(null); return; }
    pick(o, true);
  });
  chips.forEach(c => c.addEventListener('click', () => { const o = items.find(i => i.id === c.dataset.pick); act === o ? pick(null) : pick(o, true); }));
  addEventListener('keydown', e => { if (e.key === 'Escape' && act) pick(null); });

  // ---------- run ----------
  items.forEach((o, i) => { o.k = 0; o.spin = 0; o.tip = 0; o.v = 0; o.fall = reduce ? 0 : 1; o.wait = .15 + i * .1; o.hop = 0; });
  let seen = false, last = 0, hopAt = 5;
  const camDir = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT));
  const frame = now => {
    if (!seen) return;
    requestAnimationFrame(frame);
    const t = now / 1000, dt = Math.min(.04, t - last || .016); last = t;
    const e = n => reduce ? 1 : 1 - Math.exp(-dt * n);
    world.rotation.y += ((tall ? 0 : -.045) + ptr.x * .06 - world.rotation.y) * e(4); world.rotation.x += (-ptr.y * .035 - world.rotation.x) * e(4);
    if (!act && !reduce && t > hopAt) { hopAt = t + 2.6; items[Math.floor(Math.random() * items.length)].hop = 1; }
    for (const o of items) {
      const on = o === act, b = o.base;
      // a springy lift
      if (reduce) o.k = on ? 1 : 0; else { o.v += ((on ? 1 : 0) - o.k) * 130 * dt; o.v *= Math.exp(-dt * (on ? 13 : 17)); o.k += o.v * dt; if (!on && o.k < 0) { o.k = 0; o.v = 0; } }
      if (on) o.since += dt; else { o.spin += -o.spin * e(9); o.tip += -o.tip * e(9); }
      o.open += ((on && o.since > .14 ? 1 : 0) - o.open) * e(on ? 6 : 11);
      if (o.wait > 0) o.wait -= dt; else if (o.fall > 0) { o.vy = (o.vy || 0) + dt * 5.5; o.fall -= o.vy * dt; if (o.fall <= 0) { o.fall = 0; play('down'); } }
      o.hop = Math.max(0, o.hop - dt * 1.7);
      const k = o.k, up = (tall ? 3.4 : 4) * k, pull = tall ? .62 : .4;
      const wob = on && !reduce ? Math.sin(t * 1.7) * .035 : 0;
      o.g.position.set(THREE.MathUtils.lerp(b.x, b.x * (1 - pull), k) + (o.shift || 0) * o.open * (tall ? .8 : 1), b.y + up * camDir.y + o.fall * 11 + Math.sin(o.hop * Math.PI) * .45, THREE.MathUtils.lerp(b.z, b.z * (1 - pull), k) + up * camDir.z * .5 + (o.down || 0) * o.open);
      o.g.rotation.set(k * (TILT + o.tip) + Math.sin(o.hop * Math.PI) * .12, b.r * (1 - k), -k * o.spin + k * wob + o.fall * .5);
      o.g.visible = o.wait <= 0;
      o.tick(o.open, t, on, dt, o);
    }
    stars.forEach((s, i) => { s.rotation.y += dt * .12 * (i % 2 ? 1 : -1); s.material.emissiveIntensity = .3 + .2 * Math.sin(t * 1.6 + i * 2); });
    R.render(scene, cam);
  };
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !seen) { seen = true; last = performance.now() / 1000; hopAt = last + 4; requestAnimationFrame(frame); } seen = v; }, { threshold: .12 }).observe(root);
  root.memoryBox = { items, pick: id => pick(items.find(i => i.id === id) || null, true), get active() { return act && act.id; }, at(id) { const o = items.find(i => i.id === id), v = o.hit.getWorldPosition(new THREE.Vector3()).project(cam), r = cv.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };
  root.classList.add('ready');
}
