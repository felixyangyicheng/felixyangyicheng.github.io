// Rennes "street sim" 3D scene for the home page — a typical boulevard of a
// live congested axis from the open data, with:
//  - a RADAR PEDAGOGIQUE (speed-feedback sign): amber LED digits + green
//    smiley under the limit / red frown over it. It displays the axis average
//    speed, and flashes the speed of each vehicle passing it (like the real
//    ones), before falling back to the average;
//  - traffic density driven by the data: more vehicles AND slower movement as
//    the congestion level rises (fluide = few fast cars, impossible = a jam).
//    The vehicle count is a CONTINUOUS map of level + speed-vs-limit, not a
//    step table, so small data changes visibly add/remove traffic;
//  - motorcycles mixed into the main-avenue traffic (slightly faster, tiny
//    silhouettes, day/night lamps like cars);
//  - green-painted bike lanes along both curbs with their own cyclists
//    (city scene only; the 90 dual carriageway has none);
//  - the live axis name printed on a street sign, so the scene matches the
//    dataset (real roads of Rennes Métropole).
// three.js is the same self-hosted module as the dog scene.

import * as THREE from './vendor/three.module.min.js';

const instances = new Map();

const LEVELS = {
    0: { cars: 6, speed: 0.75, color: 0x5b6b85 },
    1: { cars: 7, speed: 0.95, color: 0x2a9d8f },
    2: { cars: 14, speed: 0.6, color: 0xe9a23b },
    3: { cars: 22, speed: 0.32, color: 0xe63946 },
    4: { cars: 30, speed: 0.12, color: 0x8e0e1c },
};

const CAR_COLORS = [0xd8dde6, 0x2f4858, 0xc0392b, 0xe6b800, 0x34699e, 0x7a8a99, 0xffffff, 0x2a9d8f];

// radial glow texture — shared by night light halos, ground pools and vehicle
// lamp glows (bare SpriteMaterials without a map were nearly invisible, which
// is why night mode looked like "no street lights at all")
let _glowTex = null;
function glowTexture() {
    if (_glowTex) return _glowTex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    _glowTex = new THREE.CanvasTexture(c);
    return _glowTex;
}
function glowMaterial(color) {
    return new THREE.SpriteMaterial({
        map: glowTexture(), color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
    });
}
// one shared pair so every car's glow toggles in a single step
const headGlowMat = glowMaterial(0xfff2c0);
const tailGlowMat = glowMaterial(0xff5148);

const ROAD_HALF = 6.2;          // half-width of the main boulevard (carriageway)
const MEDIAN_GAP = 7;           // half-length of the open junction box
const LANE_OFFSETS = [-4.35, -2.15, 2.15, 4.35]; // two lanes per direction
const BASE_SPEED = 8.5;         // scene units/s at 60 km/h
const RADAR_X = 9.5;            // x of the radar along the approach lane
const ROAD_LEN = 34;

function ledText(ctx, w, h, speed, limit) {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, w, h);

    // amber LED digits
    ctx.fillStyle = '#ffb300';
    ctx.font = `900 ${Math.round(h * 0.56)}px 'Courier New', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, Math.round(speed))), w * 0.42, h * 0.44);

    ctx.font = `700 ${Math.round(h * 0.14)}px sans-serif`;
    ctx.fillText('km/h', w * 0.42, h * 0.78);

    // limit circle + smiley/frown, like real pedagogic radars
    const cx = w * 0.84, cy = h * 0.5, r = h * 0.17;
    ctx.lineWidth = Math.max(2, r * 0.16);
    const over = speed > limit;
    ctx.strokeStyle = over ? '#e02020' : '#d8dde6';
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#111';
    ctx.font = `700 ${Math.round(r * 0.9)}px sans-serif`;
    ctx.fillText(String(Math.round(limit)), cx, cy + r * 0.03);

    // mouth under the circle
    ctx.strokeStyle = over ? '#e02020' : '#2a9d8f';
    ctx.lineWidth = Math.max(2, h * 0.02);
    ctx.beginPath();
    if (over) ctx.arc(cx, h * 0.86, r * 0.55, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(cx, h * 0.99, r * 0.55, Math.PI * 1.15, Math.PI * 1.85, true);
    ctx.stroke();
    // eyes
    ctx.fillStyle = over ? '#e02020' : '#2a9d8f';
    ctx.beginPath(); ctx.arc(cx - r * 0.22, h * (over ? 0.95 : 0.9), r * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.22, h * (over ? 0.95 : 0.9), r * 0.09, 0, Math.PI * 2); ctx.fill();
}

function makeCar(night) {
    const g = new THREE.Group();
    const color = CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0];
    const isBus = Math.random() < 0.12;
    const L = isBus ? 2.6 : 1.35, W = isBus ? 0.62 : 0.56, H = isBus ? 0.5 : 0.32;
    const body = new THREE.Mesh(new THREE.BoxGeometry(L, H, W),
        new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.35 }));
    body.position.y = H / 2 + 0.09;
    g.add(body);
    if (!isBus) {
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(L * 0.55, H * 0.8, W * 0.86),
            new THREE.MeshStandardMaterial({ color: 0x22314a, roughness: 0.2, metalness: 0.1 }));
        cabin.position.set(-L * 0.08, H + 0.09 + H * 0.28, 0);
        g.add(cabin);
    }
    const wheelGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.9 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(sx * L * 0.32, 0.09, sz * W * 0.5);
        g.add(w);
    }
    // head + tail lights (emissive at night, dull by day) with shared glows
    const headMat = new THREE.MeshBasicMaterial({ color: night ? 0xfff2c0 : 0xd8dde6 });
    const tailMat = new THREE.MeshBasicMaterial({ color: night ? 0xff4136 : 0x7a2222 });
    for (const sz of [-1, 1]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), headMat);
        lamp.position.set(L * 0.5, H * 0.6 + 0.09, sz * W * 0.3);
        g.add(lamp);
        const hg = new THREE.Sprite(headGlowMat);
        hg.position.set(L * 0.62, H * 0.6 + 0.09, sz * W * 0.3);
        hg.scale.set(0.7, 0.5, 1);
        g.add(hg);
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), tailMat);
        tail.position.set(-L * 0.5, H * 0.6 + 0.09, sz * W * 0.3);
        g.add(tail);
        const tg = new THREE.Sprite(tailGlowMat);
        tg.position.set(-L * 0.6, H * 0.6 + 0.09, sz * W * 0.3);
        tg.scale.set(0.45, 0.35, 1);
        g.add(tg);
    }
    g.userData = { L, bus: isBus, headMat, tailMat };
    return g;
}

// two-wheeler for the main avenue: slim silhouette, rider + helmet, the same
// night lamp dots and shared glow sprites as cars (kept in traffic logic)
function makeMotorcycle(night) {
    const g = new THREE.Group();
    const color = CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0];
    const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.07, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.85 });
    for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(sx * 0.34, 0.16, 0);
        g.add(w);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.16),
        new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 }));
    body.position.y = 0.31;
    g.add(body);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.5, metalness: 0.5 }));
    bar.position.set(0.3, 0.44, 0);
    g.add(bar);
    const rider = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.8 }));
    rider.position.set(-0.06, 0.62, 0);
    rider.rotation.z = -0.14;
    g.add(rider);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.25, metalness: 0.2 }));
    helmet.position.set(0.02, 0.97, 0);
    g.add(helmet);
    const headMat = new THREE.MeshBasicMaterial({ color: night ? 0xfff2c0 : 0xd8dde6 });
    const tailMat = new THREE.MeshBasicMaterial({ color: night ? 0xff4136 : 0x7a2222 });
    const lampH = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), headMat);
    lampH.position.set(0.42, 0.36, 0);
    g.add(lampH);
    const hg = new THREE.Sprite(headGlowMat);
    hg.position.set(0.5, 0.36, 0);
    hg.scale.set(0.5, 0.4, 1);
    g.add(hg);
    const lampT = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), tailMat);
    lampT.position.set(-0.44, 0.38, 0);
    g.add(lampT);
    const tg = new THREE.Sprite(tailGlowMat);
    tg.position.set(-0.52, 0.38, 0);
    tg.scale.set(0.38, 0.3, 1);
    g.add(tg);
    g.userData = { L: 0.95, bus: false, moto: true, headMat, tailMat };
    return g;
}

// cyclist for the green bike lanes: thin wheels, coloured frame, leaning rider
function makeBicycle(night) {
    const g = new THREE.Group();
    const frameColor = [0xc0392b, 0x2a9d8f, 0x34699e, 0xe6b800, 0x2f4858][(Math.random() * 5) | 0];
    const wheelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.035, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.8 });
    for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(sx * 0.3, 0.14, 0);
        g.add(w);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.05),
        new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.4, metalness: 0.35 }));
    frame.position.y = 0.3;
    g.add(frame);
    const rider = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x50586a, roughness: 0.9 }));
    rider.position.set(-0.05, 0.55, 0);
    rider.rotation.z = -0.4;
    g.add(rider);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.35 }));
    helmet.position.set(0.08, 0.84, 0);
    g.add(helmet);
    const headMat = new THREE.MeshBasicMaterial({ color: night ? 0xfff2c0 : 0xd8dde6 });
    const tailMat = new THREE.MeshBasicMaterial({ color: night ? 0xff4136 : 0x7a2222 });
    const lampH = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), headMat);
    lampH.position.set(0.38, 0.34, 0);
    g.add(lampH);
    const hg = new THREE.Sprite(headGlowMat);
    hg.position.set(0.44, 0.34, 0);
    hg.scale.set(0.3, 0.24, 1);
    g.add(hg);
    const lampT = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), tailMat);
    lampT.position.set(-0.36, 0.34, 0);
    g.add(lampT);
    g.userData = { L: 0.8, bus: false, bike: true, headMat, tailMat };
    return g;
}

function streetNameTexture(name) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 46;
    let text = name;
    do {
        ctx.font = `600 ${size}px Roboto, sans-serif`;
        if (ctx.measureText(text).width <= 470) break;
        size -= 4;
        if (size < 18) { text = name.slice(0, 26) + '…'; size = 18; break; }
    } while (true);
    ctx.fillText(text, 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

export function initTrafficSim(containerId, data) {
    if (instances.has(containerId)) { instances.get(containerId).update(data); return instances.get(containerId); }
    const container = document.getElementById(containerId);
    if (!container) return null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', 'Simulation 3D du trafic d\u2019un axe de Rennes M\u00e9tropole avec radar p\u00e9dagogique');

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xbfd4e8, 26, 70);
    const skyDay = new THREE.Color(0xbfd4e8);
    const skyNight = new THREE.Color(0x28406b);
    const skyRain = new THREE.Color(0x8f9fb2);
    scene.background = skyDay.clone();

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);

    // --- day/night + weather state (defaults: night outside 07-19h local) ---
    const hour = new Date().getHours();
    const state = {
        night: (hour < 7 || hour >= 19),
        rain: false,
        mode: 'ville',        // 'ville' = 50 city crossroads | 'rapide' = 90 dual carriageway
    };

    // Orbit rig (shared with the network view's interaction model):
    // drag = rotate around the target, wheel = zoom, buttons = preset views.
    const VIEWS = [
        // name, azimuth, elevation(rad), distance, target
        { label: 'Carrefour', az: 0.90, el: 0.85, dist: 19, tx: 2.0, ty: 0.5, tz: 0.0 },
        { label: 'Radar',     az: 2.30, el: 0.22, dist: 7.5, tx: 9.9, ty: 2.0, tz: -1.6 },
        { label: 'Axe',       az: 0.25, el: 0.16, dist: 24, tx: 0.0, ty: 1.2, tz: 0.0 },
        { label: 'Aérien',    az: 0.60, el: 1.25, dist: 27, tx: 0.0, ty: 0.4, tz: 0.0 },
    ];
    let orbit = { az: VIEWS[0].az, el: VIEWS[0].el, dist: VIEWS[0].dist, tx: VIEWS[0].tx, ty: VIEWS[0].ty, tz: VIEWS[0].tz };
    let goal = Object.assign({}, orbit);
    let autoOrbit = !reducedMotion;   // slow idle turntable until the user grabs the scene

    function applyCamera() {
        const el = Math.min(1.45, Math.max(0.08, orbit.el));
        const d = Math.min(45, Math.max(4, orbit.dist));
        camera.position.set(
            orbit.tx + d * Math.cos(el) * Math.sin(orbit.az),
            orbit.ty + d * Math.sin(el),
            orbit.tz + d * Math.cos(el) * Math.cos(orbit.az));
        camera.lookAt(orbit.tx, orbit.ty, orbit.tz);
    }
    applyCamera();

    const sun = new THREE.DirectionalLight(0xfff3dc, 2.4);
    sun.position.set(10, 16, 6);
    scene.add(sun);
    const hemi = new THREE.HemisphereLight(0xcfe4f7, 0x51603f, 1.1);
    scene.add(hemi);

    // --- ground, roads, sidewalks ---
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(120, 120),
        new THREE.MeshStandardMaterial({ color: 0x7c9455, roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.05;
    scene.add(grass);

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.95 });
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN * 2, ROAD_HALF * 2), asphaltMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.y = 0.005;
    scene.add(mainRoad);

    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(7.4, ROAD_LEN * 2), asphaltMat);
    // NB: a PlaneGeometry stands VERTICAL by default; rotation.x lays it flat.
    // Rotating only around Y (the previous bug) left it as a 68 m tall asphalt
    // WALL across the scene — the "black curtain cutting the road" report.
    // y is ABOVE the main road (was below, hidden under it — which is why the
    // crossroads "never appeared"): the side road now visibly crosses over.
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.y = 0.009;
    scene.add(crossRoad);

    // junction pad: one darker square unifying the box so the crossing reads
    // as an intersection rather than two strips of different height
    const junction = new THREE.Mesh(new THREE.PlaneGeometry(2 * MEDIAN_GAP + 2.6, (ROAD_HALF + 1.4) * 2),
        new THREE.MeshStandardMaterial({ color: 0x33383f, roughness: 0.9 }));
    junction.rotation.x = -Math.PI / 2;
    junction.position.y = 0.012;
    scene.add(junction);

    // median with shrubs — OPEN at the intersection (real crossroads have no
    // median through the box; earlier versions let cross traffic plough through
    // it, which read as cars crossing the boulevard out of nowhere)
    for (const [a, b] of [[-ROAD_LEN, -MEDIAN_GAP], [MEDIAN_GAP, ROAD_LEN]]) {
        const median = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.12, 0.9),
            new THREE.MeshStandardMaterial({ color: 0x9aa46a, roughness: 1 }));
        median.position.set((a + b) / 2, 0.06, 0);
        scene.add(median);
    }

    // lane dashes
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe8ecf2 });
    const dashGeo = new THREE.PlaneGeometry(0.9, 0.09);
    for (const off of [-3.25, 3.25]) {
        for (let x = -ROAD_LEN; x < ROAD_LEN; x += 2.4) {
            if (Math.abs(x) < 4.5) continue; // intersection gap
            const d = new THREE.Mesh(dashGeo, dashMat);
            d.rotation.x = -Math.PI / 2;
            d.position.set(x, 0.012, off);
            scene.add(d);
        }
    }

    // sidewalks (also interrupted by the intersection) + stop lines
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 1 });
    for (const side of [-1, 1]) {
        for (const [a, b] of [[-ROAD_LEN, -MEDIAN_GAP - 3.7], [MEDIAN_GAP + 3.7, ROAD_LEN]]) {
            if (b - a < 1) continue;
            const sw = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.16, 3.2), walkMat);
            sw.position.set((a + b) / 2, 0.08, side * (ROAD_HALF + 1.6));
            scene.add(sw);
        }
    }
    // stop lines sit BEFORE the zebra crossings (cars halt in front of
    // pedestrians, not at the junction mouth as before)
    const stopMat = new THREE.MeshBasicMaterial({ color: 0xe8ecf2 });
    for (const [x, z0, z1] of [[-(MEDIAN_GAP + 5.5), -ROAD_HALF + 0.2, -0.5], [MEDIAN_GAP + 5.5, 0.5, ROAD_HALF - 0.2]]) {
        const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.35, z1 - z0), stopMat);
        sl.rotation.x = -Math.PI / 2;
        sl.position.set(x, 0.015, (z0 + z1) / 2);
        scene.add(sl);
    }
    for (const z of [-(MEDIAN_GAP + 5.5), MEDIAN_GAP + 5.5]) {
        const sl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.35), stopMat);
        sl.rotation.x = -Math.PI / 2;
        sl.position.set(0, 0.015, z);
        scene.add(sl);
    }

    // --- bike lanes: green painted strips hugging both curbs, interrupted at
    // the junction like the sidewalks. Built before the cityGroup capture loop
    // below, so they vanish together with the city scene in 'rapide' mode.
    const bikeBandMat = new THREE.MeshStandardMaterial({ color: 0x2e7d4f, roughness: 0.92 });
    const bikeEdgeMat = new THREE.MeshBasicMaterial({ color: 0xe8ecf2 });
    for (const side of [-1, 1]) {
        for (const [a, b] of [[-ROAD_LEN, -MEDIAN_GAP - 1.2], [MEDIAN_GAP + 1.2, ROAD_LEN]]) {
            const band = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.92), bikeBandMat);
            band.rotation.x = -Math.PI / 2;
            band.position.set((a + b) / 2, 0.013, side * 5.72);
            scene.add(band);
            const edge = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.06), bikeEdgeMat);
            edge.rotation.x = -Math.PI / 2;
            edge.position.set((a + b) / 2, 0.016, side * 5.24);
            scene.add(edge);
        }
    }

    // --- buildings (Rennes: grey stone + red brick + timber accents) ---
    const buildingMats = [0xa89f91, 0x9a4a3d, 0xbfae94, 0x6f7b8c, 0x8c5a4a].map(c =>
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    const rng = mulberry(20261229);
    const windowMat = new THREE.MeshStandardMaterial({ color: 0x22314a, roughness: 0.3, emissive: 0x1a2333, emissiveIntensity: 0.25 });
    for (const side of [-1, 1]) {
        let x = -ROAD_LEN + 2;
        while (x < ROAD_LEN - 2) {
            if (Math.abs(x) < 7) { x += 8; continue; } // keep the crossing airy
            const w = 3 + rng() * 3.5, h = 4.5 + rng() * 5, d = 3 + rng() * 2;
            const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMats[(rng() * buildingMats.length) | 0]);
            b.position.set(x + w / 2, h / 2, side * (ROAD_HALF + 3.2 + 1.6 + d / 2));
            scene.add(b);
            // roof
            const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 1.2, 4),
                new THREE.MeshStandardMaterial({ color: 0x4c5563, roughness: 0.9 }));
            roof.position.set(b.position.x, h + 0.6, b.position.z);
            roof.rotation.y = Math.PI / 4;
            scene.add(roof);
            // a few windows
            for (let wy = 1.4; wy < h - 0.8; wy += 1.5) {
                for (let wx = -w / 2 + 0.7; wx < w / 2 - 0.5; wx += 1.1) {
                    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), windowMat);
                    win.position.set(b.position.x + wx, wy, b.position.z - side * (d / 2 + 0.01));
                    if (side > 0) win.rotation.y = Math.PI;
                    scene.add(win);
                }
            }
            x += w + 0.6 + rng() * 1.5;
        }
    }

    // trees on both sidewalks
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3e7d3a, roughness: 1 });
    for (const side of [-1, 1]) {
        for (let x = -26; x <= 26; x += 7) {
            if (Math.abs(x) < 5) continue;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.1, 8), trunkMat);
            trunk.position.set(x, 0.7, side * (ROAD_HALF + 2.6));
            scene.add(trunk);
            const crown = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), leafMat);
            crown.position.set(x, 2.1, side * (ROAD_HALF + 2.6));
            scene.add(crown);
        }
    }

    // ---- street lamps (glow sprites at night, no extra real lights) ----
    const lampGroup = new THREE.Group();
    scene.add(lampGroup);
    const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0x9aa0a8 });
    const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x4c5563, roughness: 0.7, metalness: 0.3 });
    const lampGlows = [];
    const lampRefls = [];
    const lampPools = [];
    const poolMat = new THREE.MeshBasicMaterial({
        map: glowTexture(), color: 0xffe3a8, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
    });
    for (const side of [-1, 1]) {
        // avoid x=0 and |x|<6: a lamp there would stand in the middle of the
        // crossing road (the corner pole the user spotted)
        for (const x of [-30, -18, -7.5, 7.5, 18, 30]) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.6, 8), lampPoleMat);
            pole.position.set(x, 2.8, side * (ROAD_HALF + 4.6));
            lampGroup.add(pole);
            const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.09), lampPoleMat);
            arm.position.set(x + (side > 0 ? -0.6 : 0.6), 5.5, side * (ROAD_HALF + 4.6));
            lampGroup.add(arm);
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.2), lampHeadMat);
            head.position.set(x + (side > 0 ? -1.2 : 1.2), 5.42, side * (ROAD_HALF + 4.6));
            lampGroup.add(head);

            const glow = new THREE.Sprite(glowMaterial(0xffe9b8));
            glow.position.copy(head.position);
            glow.scale.set(3.6, 3.2, 1);
            lampGroup.add(glow);
            lampGlows.push(glow);

            // warm pool of light on the roadway under the lamp
            const pool = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), poolMat);
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(head.position.x, 0.022, side * (ROAD_HALF - 0.6));
            lampGroup.add(pool);
            lampPools.push(pool);

            // wet-ground light streak (visible only when raining)
            const refl = new THREE.Sprite(glowMaterial(0xffe3a8));
            refl.position.set(head.position.x, 0.35, side > 0 ? ROAD_HALF - 2.5 : -(ROAD_HALF - 2.5));
            refl.scale.set(0.8, 4.6, 1);
            lampGroup.add(refl);
            lampRefls.push(refl);
        }
    }

    // ---- zebra crossings ------------------------------------------------------
    // Per user: bars run along the direction of traffic and are repeated
    // ACROSS the pedestrian path (rotate-90 of the previous layout). Bars sit
    // between the junction and the stop line so cars halt in front of them.
    // Boulevard (traffic along x): bars long in x, stacked along z.
    // Side road (traffic along z): bars long in z, stacked along x.
    const zebraMat = new THREE.MeshBasicMaterial({ color: 0xdfe6ee });
    for (const s of [-1, 1]) {
        for (let i = 0; i < 12; i++) {
            const bar = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.5), zebraMat);
            bar.rotation.x = -Math.PI / 2;
            bar.position.set(s * (MEDIAN_GAP + 2.6), 0.014, -ROAD_HALF + 0.6 + i * ((ROAD_HALF * 2 - 1.2) / 11));
            scene.add(bar);
        }
        for (let i = 0; i < 6; i++) {
            const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.4), zebraMat);
            bar.rotation.x = -Math.PI / 2;
            bar.position.set(-3.3 + i * 1.32, 0.014, s * (MEDIAN_GAP + 2.6));
            scene.add(bar);
        }
    }

    // ---- pedestrians: sidewalk strollers + zebra crossers ----
    const pedGroup = new THREE.Group();
    scene.add(pedGroup);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b48f, roughness: 0.8 });
    const pedColors = [0xc0392b, 0x34699e, 0x2a9d8f, 0xe9a23b, 0x5b6b85, 0x8e44ad];
    const peds = [];
    for (let i = 0; i < 7; i++) {
        const g = new THREE.Group();
        const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.52, 8),
            new THREE.MeshStandardMaterial({ color: pedColors[i % pedColors.length], roughness: 0.8 }));
        cloth.position.y = 0.42;
        g.add(cloth);
        const headM = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), skinMat);
        headM.position.y = 0.82;
        g.add(headM);
        const crossing = i < 3;
        const side = i % 2 === 0 ? 1 : -1;
        if (crossing) {
            // walking across the boulevard on the zebra at x ≈ ±9.6. The third
            // crosser is offset 1 unit along x: two crossers used to spawn at
            // identical positions and move in lockstep, so their red and green
            // bodies z-fought and looked like flashing colour changes.
            const px = i === 2 ? -(MEDIAN_GAP + 1.7) : (i % 2 === 0 ? -1 : 1) * (MEDIAN_GAP + 2.6);
            g.position.set(px, 0, side * (ROAD_HALF + 2.4));
            // 2.3 u/s matches the scene's own ~10x time compression (cars run
            // a compressed 50 km/h); at the old 1.15 crossers were still
            // standing on the far zebra well into the next vehicle green
            peds.push({ mesh: g, mode: 'cross', dir: side, phase: 'wait', t: Math.random() * 10, speed: 2.3 });
        } else {
            const z = side * (ROAD_HALF + 1.1 + (i % 2) * 1.2);
            g.position.set(-26 + i * 8, 0, z);
            peds.push({ mesh: g, mode: 'walk', dir: i % 3 === 0 ? -1 : 1, z, speed: 1.0 });
        }
        pedGroup.add(g);
    }

    // ---- (tram removed per user request — the boulevard keeps two roads only) ----

    // ---- rain particles (soft ROUND streaks — square point sprites read as
    // white blotches against bright buildings/sky, which the user reported) ----
    const RAIN_N = 700;
    const rainCanvas = document.createElement('canvas');
    rainCanvas.width = rainCanvas.height = 32;
    {
        const rctx = rainCanvas.getContext('2d');
        const grad = rctx.createRadialGradient(16, 16, 1, 16, 16, 15);
        grad.addColorStop(0, 'rgba(210,225,240,0.9)');
        grad.addColorStop(0.55, 'rgba(180,200,225,0.45)');
        grad.addColorStop(1, 'rgba(180,200,225,0)');
        rctx.fillStyle = grad;
        rctx.fillRect(0, 0, 32, 32);
    }
    const rainTex = new THREE.CanvasTexture(rainCanvas);
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(RAIN_N * 3);
    for (let i = 0; i < RAIN_N; i++) {
        rainPos[i * 3] = (Math.random() - 0.5) * 60;
        rainPos[i * 3 + 1] = Math.random() * 18;
        rainPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
        map: rainTex, color: 0x8296ad, size: 0.14, transparent: true,
        opacity: 0.38, depthWrite: false, sizeAttenuation: true,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    // ---- alternative scene: 90 km/h dual carriageway, both directions
    // physically separated by a continuous concrete median barrier (the
    // "deux chaussées fermées" layout matching the 77-90 km/h average speeds
    // the featured axes actually report) ----
    const hwGroup = new THREE.Group();
    {
        const hwAsphalt = new THREE.MeshStandardMaterial({ color: 0x33383f, roughness: 0.95 });
        for (const z of [-2.2, 2.2]) {
            const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.8, ROAD_LEN * 2), hwAsphalt);
            strip.rotation.x = -Math.PI / 2;
            strip.position.set(0, 0.006, z);
            hwGroup.add(strip);
            // road markings (Code de la route / signalisation routière): a
            // 12 m wide carriageway with NO markings read as a parking lot.
            // Each side gets continuous edge lines (inner + outer), a
            // continuous BAU line delimiting the 2.7 m emergency shoulder,
            // and a dashed divider for the two running lanes (2×2 voie
            // express, which is what the 77-90 km/h axes really are).
            const hwLine = new THREE.MeshBasicMaterial({ color: 0xe8ecf2 });
            const sgn = z < 0 ? -1 : 1;
            for (const zc of [0.38, 3.16, 4.02]) {   // continuous: median edge, BAU, outer edge
                const ln = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN * 2, 0.1), hwLine);
                ln.rotation.x = -Math.PI / 2;
                ln.position.set(0, 0.008, sgn * zc);
                hwGroup.add(ln);
            }
            for (let x = -33; x < 33; x += 6.6) {    // dashes: 3 m mark + ~3 m gap (scaled)
                const d = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.1), hwLine);
                d.rotation.x = -Math.PI / 2;
                d.position.set(x + 1.5, 0.008, sgn * 1.77);
                hwGroup.add(d);
            }
            // outer guardrail
            const rail = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN * 2, 0.34, 0.1), lampPoleMat);
            rail.position.set(0, 0.45, z + (z < 0 ? -2.1 : 2.1));
            hwGroup.add(rail);
            for (let x = -33; x <= 33; x += 3) {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), lampPoleMat);
                post.position.set(x, 0.25, z + (z < 0 ? -2.1 : 2.1));
                hwGroup.add(post);
            }
        }
        // continuous concrete median — the "closure" between the two carriageways
        const jersey = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN * 2, 0.8, 0.45),
            new THREE.MeshStandardMaterial({ color: 0xb6bac0, roughness: 0.9 }));
        jersey.position.set(0, 0.4, 0);
        hwGroup.add(jersey);
        // 90 km/h round signs facing each carriageway
        const c90 = document.createElement('canvas');
        c90.width = c90.height = 128;
        {
            const x2 = c90.getContext('2d');
            x2.fillStyle = '#fff'; x2.fillRect(0, 0, 128, 128);
            x2.strokeStyle = '#d62828'; x2.lineWidth = 16;
            x2.beginPath(); x2.arc(64, 64, 52, 0, Math.PI * 2); x2.stroke();
            x2.fillStyle = '#16233a'; x2.textAlign = 'center'; x2.textBaseline = 'middle';
            x2.font = '900 56px Arial'; x2.fillText('90', 64, 68);
        }
        const t90 = new THREE.CanvasTexture(c90);
        t90.colorSpace = THREE.SRGBColorSpace;
        // B13 "90" signs MUST face the oncoming flow on its right shoulder
        // (eastbound z>0 runs +X: sign upstream at x<0 facing -X; westbound
        // mirrored). The previous placement faced along ±Z — drivers saw the
        // blank edge of the sign as they passed it.
        for (const [x, z, yaw] of [[-20, 4.9, -Math.PI / 2], [20, -4.9, Math.PI / 2]]) {
            const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1),
                new THREE.MeshBasicMaterial({ map: t90, side: THREE.DoubleSide }));
            face.position.set(x, 1.9, z); face.rotation.y = yaw;
            hwGroup.add(face);
            const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), lampPoleMat);
            hp.position.set(x, 0.7, z); hwGroup.add(hp);
        }
        // roadside tree line, kept farther out than in the city
        for (const z of [-9, 9]) {
            for (let x = -32; x <= 32; x += 8) {
                const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.3, 8), trunkMat);
                tr.position.set(x + (z % 16), 0.65, z); hwGroup.add(tr);
                const cr = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), leafMat);
                cr.position.set(x + (z % 16), 2.3, z); hwGroup.add(cr);
            }
        }
        // rural street lamps every 15 m — the dual carriageway is lit at night too
        for (const z of [-5.6, 5.6]) {
            for (let x = -30; x <= 30; x += 15) {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.8, 8), lampPoleMat);
                pole.position.set(x, 2.4, z);
                hwGroup.add(pole);
                const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.1), lampPoleMat);
                arm.position.set(x, 4.7, z + (z < 0 ? 0.5 : -0.5));
                hwGroup.add(arm);
                const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.11, 0.18), lampHeadMat);
                head.position.set(x, 4.62, z + (z < 0 ? 0.95 : -0.95));
                hwGroup.add(head);
                const glow = new THREE.Sprite(glowMaterial(0xffe9b8));
                glow.position.copy(head.position);
                glow.scale.set(3.8, 3.4, 1);
                hwGroup.add(glow);
                lampGlows.push(glow);
                const pool = new THREE.Mesh(new THREE.CircleGeometry(3.0, 24), poolMat);
                pool.rotation.x = -Math.PI / 2;
                pool.position.set(x, 0.02, z + (z < 0 ? 1.6 : -1.6));
                hwGroup.add(pool);
                lampPools.push(pool);
            }
        }
    }
    hwGroup.visible = false;
    scene.add(hwGroup);

    // ---- apply day/night + weather to every material in one place ----
    function applyTimeOfDay() {
        const n = state.night, r = state.rain;
        scene.background.copy(n ? skyNight : (r ? skyRain : skyDay));
        scene.fog.color.copy(scene.background);
        scene.fog.near = r ? 18 : 40;
        scene.fog.far = r ? 90 : 150;
        sun.color.setHex(n ? 0xb6cdea : 0xfff3dc);
        sun.intensity = n ? 0.85 : (r ? 1.2 : 2.4);
        hemi.intensity = n ? 0.85 : (r ? 0.7 : 1.1);
        grass.material.color.setHex(n ? 0x55663f : 0x7c9455);
        asphaltMat.color.setHex(n ? 0x3a3f47 : 0x3a3f46);
        asphaltMat.roughness = r ? 0.18 : 0.95;
        walkMat.color.setHex(n ? 0x837d70 : 0xb9b2a4);
        windowMat.emissiveIntensity = n ? 2.6 : 0.15;
        windowMat.emissive.setHex(n ? 0xffd98a : 0x1a2333);
        lampHeadMat.color.setHex(n ? 0xfff2c0 : 0x9aa0a8);
        for (const gl of lampGlows) gl.material.opacity = n ? 1 : 0;
        for (const pl of lampPools) pl.visible = n;
        poolMat.opacity = n ? 0.8 : 0;
        headGlowMat.opacity = n ? 0.85 : 0;
        tailGlowMat.opacity = n ? 0.75 : 0;
        for (const rf of lampRefls) rf.material.opacity = r ? 0.30 : 0;
        rainPoints.visible = r;
    }
    applyTimeOfDay();

    // ---- group every city/intersection element so the whole streetscape can
    // be swapped for the 90 km/h dual-carriageway scene on demand ----
    const cityGroup = new THREE.Group();
    const keepShared = new Set([sun, hemi, grass]);
    for (const obj of [...scene.children]) {
        if (!keepShared.has(obj) && obj !== hwGroup) { scene.remove(obj); cityGroup.add(obj); }
    }
    scene.add(cityGroup);

    // ---- street sign with the LIVE axis name (searched/displayed per data) ---
    const signData = normalize(data);
    const namePlate = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9),
        new THREE.MeshBasicMaterial({ map: streetNameTexture(signData.axis), side: THREE.DoubleSide }));
    namePlate.position.set(-6.5, 2.6, -(ROAD_HALF + 2.2));
    namePlate.rotation.y = Math.PI * 0.12;
    cityGroup.add(namePlate);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x8a919c }));
    signPole.position.set(-6.5, 1.1, -(ROAD_HALF + 2.2));
    cityGroup.add(signPole);

    // --- radar pedagogique (speed feedback sign) on the +X approach ---
    const radarCanvas = document.createElement('canvas');
    radarCanvas.width = 256; radarCanvas.height = 192;
    const radarCtx = radarCanvas.getContext('2d');
    const radarTexture = new THREE.CanvasTexture(radarCanvas);
    radarTexture.colorSpace = THREE.SRGBColorSpace;
    let radarShownSpeed = signData.avgSpeed, radarHoldUntil = 0;
    function paintRadar(nowMs) {
        const shown = nowMs < radarHoldUntil ? radarShownSpeed : signData.avgSpeed;
        ledText(radarCtx, 256, 192, shown, effLimit());
        radarTexture.needsUpdate = true;
    }
    const radarPanel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6 }));
    const radarScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 1.06),
        new THREE.MeshBasicMaterial({ map: radarTexture }));
    radarScreen.position.z = 0.075;
    radarPanel.add(radarScreen);
    // NB the zebra on the east side spans x 7.9..11.3 across the carriageway:
    // the sign used to stand at z=-1.6 (middle of the pedestrian path). It
    // now sits on the sidewalk beside the eastbound (z>0) lanes it regulates
    // (right-hand traffic), facing the oncoming +X flow.
    radarPanel.position.set(RADAR_X + 0.4, 2.3, 8.7);
    radarPanel.rotation.y = -Math.PI / 2 - 0.35; // faces the +X traffic it regulates
    scene.add(radarPanel);
    const radarPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 10),
        new THREE.MeshStandardMaterial({ color: 0x8a919c }));
    radarPole.position.set(RADAR_X + 0.4, 0.85, 8.7);
    scene.add(radarPole);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x1c2b45, metalness: 0.6, roughness: 0.35 }));
    solar.position.set(RADAR_X + 0.4, 3.15, 8.7);
    solar.rotation.x = -0.5;
    scene.add(solar);
    paintRadar(0);

    // --- proper 4-approach signalised crossroads -------------------------
    // two-phase plan: main green 0-8s, main amber 8-10s, cross green 10-16s.
    const signals = [];
    const signalBoxMat = new THREE.MeshStandardMaterial({ color: 0x22262c });
    const poleDarkMat = new THREE.MeshStandardMaterial({ color: 0x4c5563 });
    function makeSignal(x, z, faceYaw, main) {
        const grp = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), poleDarkMat);
        pole.position.y = 1.3;
        grp.add(pole);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.24), signalBoxMat);
        box.position.y = 2.8;
        grp.add(box);
        const lampZ = 0.14;
        const red = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0x551111 }));
        red.position.set(0, 3.0, lampZ); grp.add(red);
        const amber = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0x554411 }));
        amber.position.set(0, 2.8, lampZ); grp.add(amber);
        const green = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0x114411 }));
        green.position.set(0, 2.6, lampZ); grp.add(green);
        grp.position.set(x, 0, z);
        grp.rotation.y = faceYaw; // lamps look back at the approaching traffic
        cityGroup.add(grp);
        signals.push({ red, amber, green, main });
    }
    const HALF = Math.PI / 2;
    makeSignal(-(MEDIAN_GAP + 1.1), ROAD_HALF + 1.0, -HALF, true);  // eastbound approach (z>0 lanes, sign on the driver's right)
    makeSignal(MEDIAN_GAP + 1.1, -(ROAD_HALF + 1.0), HALF, true);   // westbound approach (z<0 lanes)
    makeSignal(3.4, MEDIAN_GAP + 1.4, 0, false);                      // southbound cross approach
    makeSignal(-3.4, -(MEDIAN_GAP + 1.4), Math.PI, false);             // northbound cross approach

    // --- vehicles on the main boulevard ---
    const roadGroup = new THREE.Group();
    scene.add(roadGroup);
    const cars = [];   // {mesh, lane, dir, x, speedUnits, kmh, passed}

    // lane tables per mode: city = 4 lanes around the median; rapide = 2×2
    // voie express (matching the real 77-90 km/h axes), 2 lanes per direction
    // with a BAU shoulder outside the |z|=3.16 continuous line
    function modeLanes() { return state.mode === 'rapide' ? [-2.5, -1.1, 1.1, 2.5] : LANE_OFFSETS; }
    function laneSpeedScale() { return state.mode === 'rapide' ? 1.55 : 1; }
    function effLimit() { return state.mode === 'rapide' ? 90 : signData.limit; }

    // voie express lane choice: the RIGHT lanes are the normal ones (R412-6
    // keep-right; the inner lane is for overtaking only), so spawns favour
    // the outer lane. The city crossroads keeps its uniform random choice.
    function pickLaneIdx() {
        const lanes = modeLanes();
        if (state.mode !== 'rapide') return (Math.random() * lanes.length) | 0;
        const inner = [], outer = [];
        lanes.forEach((z, i) => (Math.abs(z) < 1.7 ? inner : outer).push(i));
        const pool = Math.random() < 0.72 ? outer : inner;
        return pool[(Math.random() * pool.length) | 0];
    }

    function spawnCar(lane, forcedX) {
        const lanes = modeLanes();
        const laneZ = lanes[lane % lanes.length];
        const d = laneZ < 0 ? -1 : 1;   // mainland-Europe right-hand traffic: a
    // driver heading +X keeps to the z>0 half of the boulevard (their right
    // side — right = forward × up = +z), heading -X keeps to z<0.
        // one rider in five uses the main avenue on two wheels
        const car = (Math.random() < (state.mode === 'rapide' ? 0.18 : 0.22))
            ? makeMotorcycle(state.night) : makeCar(state.night);
        // speed diversity on the expressway: a share of right-lane drivers
        // cruise under the limit while the overtaking lane runs fast — with
        // one uniform speed nobody ever overtakes and the scene looked frozen
        const kf = (state.mode === 'rapide' && Math.abs(laneZ) >= 1.7 && Math.random() < 0.25) ? 0.78 : 1;
        car.position.z = laneZ;
        car.rotation.y = d > 0 ? 0 : Math.PI;
        const x = forcedX !== undefined ? forcedX : -d * (ROAD_LEN + Math.random() * 10);
        car.position.x = x;
        roadGroup.add(car);
        cars.push({ mesh: car, lane, dir: d, x, kmh: 0, passed: false, kf });
        return cars[cars.length - 1];
    }

    // Continuous density: blend the congestion level (0..4) with how far the
    // live average speed sits below the limit. Every nudge in the data shows
    // up as visibly more/fewer vehicles AND a matching crawl/cruise pace.
    function laneTarget() {
        const d = signData;
        const cLevel = Math.min(1, Math.max(0, d.level / 4));
        const cSpeed = Math.min(1, Math.max(0, 1 - d.avgSpeed / Math.max(20, d.limit)));
        const c = 0.55 * cLevel + 0.45 * cSpeed;
        return {
            cars: Math.round(6 + 26 * c),
            speed: Math.max(0.1, 0.95 - 0.82 * Math.pow(c, 1.4)),
            color: (LEVELS[d.level] ?? LEVELS[1]).color,
        };
    }

    function retargetTraffic() {
        const target = laneTarget();
        // trim excess
        while (cars.length > target.cars + 6) {
            const c = cars.pop();
            roadGroup.remove(c.mesh);
        }
    }

    // ---- scene mode: city crossroads (50) ⇔ 90 dual carriageway -----------
    function applyMode() {
        const rapide = state.mode === 'rapide';
        cityGroup.visible = !rapide;
        hwGroup.visible = rapide;
        for (const cc of crossCars) cc.mesh.visible = !rapide;
        for (const b of bikes) b.mesh.visible = !rapide;
        // rebuild the main traffic on the new lane layout
        for (const c of cars) roadGroup.remove(c.mesh);
        cars.length = 0;
        const lanes = modeLanes();
        const n = Math.round(laneTarget().cars * (rapide ? 0.9 : 1));
        for (let i = 0; i < n; i++) {
            const c = spawnCar(rapide ? pickLaneIdx() : i % lanes.length, (Math.random() * 2 - 1) * ROAD_LEN);
            if (c.dir > 0 && c.x > RADAR_X) c.passed = true;
        }
        // hide the junction gate markings implicitly via cityGroup; radar stays
        paintRadar(performance.now());
        if (reducedMotion) { frameStep(0.016, performance.now()); renderer.render(scene, camera); }
    }

    // cross-road vehicles (few, obey the signal)
    const crossCars = [];
    for (let i = 0; i < 3; i++) {
        const car = makeCar(state.night);
        const d = i % 2 === 0 ? 1 : -1;
        car.rotation.y = d > 0 ? -Math.PI / 2 : Math.PI / 2;
        car.position.set((i % 2 === 0 ? 1.85 : -1.85), 0, d * (15.5 + i * 7));
        roadGroup.add(car);
        crossCars.push({ mesh: car, dir: d, z: car.position.z });
    }

    // --- cyclists riding the green bands (city scene only; applyMode hides
    // them on the dual carriageway). They halt at a bike box just ahead of
    // the car stop line, then cross with the main green.
    const bikes = [];
    {
        const rngB = mulberry(7721);
        for (let i = 0; i < 6; i++) {
            const bike = makeBicycle(state.night);
            const side = i % 2 === 0 ? -1 : 1;      // one band per direction
            const dir = side < 0 ? -1 : 1;          // right-hand traffic (see spawnCar)
            bike.position.z = side * 5.72;
            bike.rotation.y = dir > 0 ? 0 : Math.PI;
            const x = (rngB() * 2 - 1) * (ROAD_LEN - 2);
            bike.position.x = x;
            roadGroup.add(bike);
            bikes.push({ mesh: bike, dir, x, side });
        }
    }

    function normalize(d) {
        const src = d || {};
        const level = Math.min(4, Math.max(0, src.level | 0));
        return {
            axis: src.axis || 'Axe de Rennes Métropole',
            level,
            avgSpeed: Math.max(2, src.avgSpeed | 0),
            limit: src.maxSpeed && src.maxSpeed >= 20 && src.maxSpeed <= 130 ? src.maxSpeed : 50,
        };
    }

    let rafId = 0;
    const clock = new THREE.Clock();

    // a lane is "free" for placement when no same-lane same-direction vehicle
    // is anywhere near x (prevents spawn/recycle popping cars into a queue)
    function laneFree(lane, x, dir) {
        for (const o of cars) {
            if (o.lane !== lane || o.dir !== dir) continue;
            if (Math.abs(o.x - x) < 3.6) return false;
        }
        return true;
    }

    function frameStep(dt, nowMs) {
        // two-phase intersection: main green 0-8s, amber 8-10s, cross+pedestrians 10-16s
        const cyc = (nowMs / 1000) % 16;
        const mainGreen = cyc < 8;
        const mainAmber = cyc >= 8 && cyc < 10;
        // R412-2: amber means STOP unless a vehicle can no longer halt safely.
        // Approaching traffic is held at the line from the very first amber
        // frame; only vehicles that already entered the junction keep their
        // right of way and clear the box (mainRun below is just the lamp
        // display state — no red while amber runs).
        const mainRun = mainGreen || mainAmber;
        // NEVER admit cross traffic while the junction box is not cleared:
        // at heavy congestion main cars still crawl through it after the
        // switch, and side-road cars used to plough into them mid-box
        // (the reported centre-of-intersection collisions/clipping).
        const boxClear = !cars.some(c => Math.abs(c.x) < MEDIAN_GAP + 1.6)
            // committed cyclists still finishing their crossing must also be
            // out of the box before the side road gets green
            && !(state.mode === 'ville' && bikes.some(b => Math.abs(b.x) < MEDIAN_GAP + 1.6));
        // hard cap (never green-blocked forever) but kept TIGHT: a cross car
        // needs ~6 s to clear the boulevard at its crossing speed, so nobody
        // may be admitted after the middle of the phase — late admissions are
        // exactly what used to sit on the carriageway when main green returned
        // and got ploughed into (the reported cross-road clipping).
        // proper green -> amber -> red sequence on the side road too: the
        // cross phase shows amber 14-16 and approaching cars must stop on it
        const crossGreen = cyc >= 10 && cyc < 14 && (boxClear || cyc < 11.5);
        const crossGo = cyc >= 10 && (boxClear || cyc < 11.5);
        const crossAmber = crossGo && cyc >= 14;
        // JAMIN (piéton décalé): the walk green starts 1.5 s AFTER the vehicle
        // red, so the last cars released on green/amber have fully crossed the
        // zebras before pedestrians set foot on them. The reported "cars
        // crossing the zebra although it is red" were exactly those clearance
        // runs colliding in time with pedestrians stepping off the curb.
        const walkGreen = crossGo && cyc >= 11.5;
        // yield guard: when main green returns, cars still queued at the line
        // wait one extra beat if a late cross car is still on the carriageway
        const crossOnBlvd = crossCars.some(cc => Math.abs(cc.z) < ROAD_HALF + 1.2);
        const mainHalt = !mainGreen || crossOnBlvd;
        // R412-6: a crosswalk must be yielded to until its last walker leaves.
        // Each stop line holds independently while ITS OWN zebra is occupied,
        // and committed cars leaving the junction halt just before the far
        // zebra rather than cutting across pedestrians who still have the walk.
        const pedOnW = peds.some(p => p.mode === 'cross' && p.phase === 'cross' && p.mesh.position.x < 0
            && Math.abs(p.mesh.position.z) < ROAD_HALF + 0.8);
        const pedOnE = peds.some(p => p.mode === 'cross' && p.phase === 'cross' && p.mesh.position.x > 0
            && Math.abs(p.mesh.position.z) < ROAD_HALF + 0.8);
        const haltW = mainHalt || pedOnW;   // west line regulates the eastbound queue
        const haltE = mainHalt || pedOnE;   // east line regulates the westbound queue

        for (const S of signals) {
            if (S.main) {
                S.green.material.color.setHex(mainGreen ? 0x35d07f : 0x114411);
                S.amber.material.color.setHex(mainAmber ? 0xffc94d : 0x554411);
                S.red.material.color.setHex(!mainRun ? 0xff3b30 : 0x551111);
            } else {
                S.green.material.color.setHex(crossGreen ? 0x35d07f : 0x114411);
                S.amber.material.color.setHex(crossAmber ? 0xffc94d : 0x554411);
                S.red.material.color.setHex(!(crossGreen || crossAmber) ? 0xff3b30 : 0x551111);
            }
        }

        const cfg = laneTarget();
        // maintain density: spawn at the far end only into a free slot
        const laneCount = modeLanes().length;
        const want = Math.round(cfg.cars * (state.mode === 'rapide' ? 0.9 : 1));
        if (cars.length < want && Math.random() < 0.7) {
            const lane = pickLaneIdx();
            const z = modeLanes()[lane];
            const dir = z < 0 ? -1 : 1;             // right-hand traffic (see spawnCar)
            const entry = -dir * (ROAD_LEN + 3);
            if (laneFree(lane, entry, dir)) spawnCar(lane, entry);
        }

        const jam = signData.level >= 2 && state.mode === 'ville';
        // stopping gate = in front of the zebra + its stop line; the 90 dual
        // carriageway has no junction, hence no gate
        const GATE = state.mode === 'rapide' ? 1e9 : MEDIAN_GAP + 6.3;
        for (const c of cars) {
            const wave = jam ? (0.55 + 0.45 * Math.sin((c.x - nowMs / 900) * 0.9)) : 1;
            // a committed car NEVER crawls through the junction: it clears the
            // box at normal speed. The jam-wave crawl inside the intersection
            // is what left cars lingering into the cross/pedestrian phase
            // (the 2 OVERLAP frames the live v18 CDP probe caught).
            const wEff = state.mode === 'ville' && c.committed ? 1 : wave;
            const kind = c.mesh.userData;
            // Code de la route cap: every driver — motorcycles included (same
            // limits as cars) — stays at or under the limit in force on the
            // axis (vitesse_maxi from live data, 50 in the city / 90 on the
            // dual carriageway). The unclamped flow used to run 62-68 km/h in
            // a 50 zone; the pedagogy radar now almost always shows the green
            // smiley, which is the point of the whole exercise.
            const kmh = Math.min(60 * cfg.speed * laneSpeedScale() * wEff
                * (kind.moto ? 1.25 : (0.85 + 0.3 * (kind.bus ? 0.8 : 1))) * 0.95 * (c.kf ?? 1),
                effLimit());
            const v = kmh * BASE_SPEED / 60;
            const prevX = c.x;
            c.x += c.dir * v * dt;
            c.kmh = kmh;

            // Stop line: crossing it while the light still allows movement
            // COMMITS the car — it then clears the junction even if red turns
            // on behind it (no rubber-banding; drivers must not brake abruptly
            // mid-approach). Cars still behind the line are held CONTINUOUSLY
            // from the first amber/red frame — the old one-shot clamp caught
            // only the crossing frame, so queues crept through the red.
            const haltSide = c.dir > 0 ? haltW : haltE;
            // « ne pas s'immobiliser dans l'encadrement »: a car may cross the
            // stop line only if, at its CURRENT speed, it can fully clear the
            // junction (far zebra included) before the walk green opens at
            // 11.5. The reported "cars stopped beyond the zebra at red" were
            // jam-wave crawlers that committed at the line, then ran out of
            // time and sat between the two zebras waiting for the walkers.
            const WALK_AT = 11.5, ZEBRA_OUT = 11.3, CLEAR_MARGIN = 0.45;
            const distOut = c.dir > 0 ? (ZEBRA_OUT - c.x) : (ZEBRA_OUT + c.x);
            const canClear = distOut <= 0
                || distOut <= Math.max(v, 0.05) * Math.max(0, WALK_AT - cyc - CLEAR_MARGIN);
            // committed but already doomed AND the nose has not reached the
            // near zebra yet: un-commit, sit back down behind the stripes
            const noseIn = c.dir > 0 ? c.x > -(ZEBRA_OUT - 0.35) : c.x < ZEBRA_OUT - 0.35;
            if (!haltSide && canClear && state.mode === 'ville') {
                if (c.dir > 0 && prevX <= -GATE && c.x > -GATE) c.committed = true;
                else if (c.dir < 0 && prevX >= GATE && c.x < GATE) c.committed = true;
            }
            if (Math.abs(c.x) <= MEDIAN_GAP) c.committed = true;
            if (c.dir > 0 ? c.x > GATE : c.x < -GATE) c.committed = false; // junction cleared
            if (state.mode === 'ville' && (haltSide || !canClear) && (!c.committed || !noseIn)) {
                if (c.dir > 0 && c.x > -GATE && c.x < 0) { c.x = -GATE; c.committed = false; }
                else if (c.dir < 0 && c.x < GATE && c.x > 0) { c.x = GATE; c.committed = false; }
            }
            // committed cars reaching the FAR zebra while pedestrians still
            // hold it stop nose-before-the-stripes instead of driving through
            if (state.mode === 'ville' && c.committed) {
                if (c.dir > 0 && pedOnE && c.x > MEDIAN_GAP && c.x < 7.7) { c.x = 7.55; }
                else if (c.dir < 0 && pedOnW && c.x < -MEDIAN_GAP && c.x > -7.7) { c.x = -7.55; }
            }
            c.mesh.position.x = c.x;

            // radar flash as the car passes the sign (approach lanes only)
            if (c.dir > 0 && !c.passed && c.x > RADAR_X - 0.5) {
                c.passed = true;
                radarShownSpeed = c.kmh;
                radarHoldUntil = nowMs + 2500;
                paintRadar(nowMs);
            }

            // recycle: only reappear on the entry side when that slot is free
            if (c.x > ROAD_LEN + 6 || c.x < -(ROAD_LEN + 6)) {
                const nx = -c.dir * (ROAD_LEN + 4 + Math.random() * 8);
                if (laneFree(c.lane, nx, c.dir)) {
                    c.x = nx;
                    c.mesh.position.x = c.x;
                    c.passed = c.dir > 0 && nx > RADAR_X;
                }
            }
        }

        // platoon chain per lane (fixes order once, no oscillation, no
        // overlaps, bus lengths respected) — this is what replaces the old
        // pairwise nudge that let buses rear-end cars
        for (let lane = 0; lane < laneCount; lane++) {
            const list = cars.filter(c => c.lane === lane);
            if (list.length < 2) continue;
            const dir = list[0].dir;
            list.sort((a, b) => (b.x - a.x) * dir); // leader (ahead in travel direction) first
            for (let i = 1; i < list.length; i++) {
                const leader = list[i - 1];
                const follower = list[i];
                // R412-1: safety distance grows with speed (the 2-second rule
                // compressed to scene scale: ~2.6 u extra at 90 km/h, ~1.4 at
                // 50) — a constant gap let cars tailgate at highway speed
                const minGap = 1.15 + (leader.mesh.userData.L + follower.mesh.userData.L) / 2
                    + (Math.max(0, leader.kmh || 0) / 90) * 2.6;
                if ((leader.x - follower.x) * dir < minGap) {
                    follower.x = leader.x - dir * minGap;
                    follower.mesh.position.x = follower.x;
                }
            }
        }

        for (const cc of crossCars) {
            // dir +1 travels from +z toward -z; halt at its stop line (before
            // the zebra) on red — but only OUTSIDE the carriageway: once on
            // the boulevard the car is committed and keeps crossing (faster
            // than before, so the crossing fits inside the green window
            // instead of lingering into the main phase). While red, cars
            // still queue up the side road behind the line / the car ahead.
            const stopZ = cc.dir > 0 ? GATE + 0.3 : -(GATE + 0.3);
            const onBlvd = Math.abs(cc.z) < ROAD_HALF;
            let target = null;
            // stop on red AND on amber (green -> amber -> red sequence)
            if ((!crossGo || crossAmber) && !onBlvd) {
                target = stopZ;
                for (const o of crossCars) {
                    if (o === cc || o.dir !== cc.dir) continue;
                    const inFront = cc.dir > 0 ? o.z < cc.z : o.z > cc.z;
                    if (!inFront) continue;
                    const minZ = cc.dir > 0 ? o.z + 2.4 : o.z - 2.4;
                    target = cc.dir > 0 ? Math.max(target, minZ) : Math.min(target, minZ);
                }
            }
            const v = 4.6 * (state.rain ? 0.85 : 1);
            const nz = cc.z + (cc.dir > 0 ? -v : v) * dt;
            if (target === null || (cc.dir > 0 ? nz >= target : nz <= target)) cc.z = nz;
            if (cc.z < -(ROAD_LEN + 8)) cc.z = ROAD_LEN + 8;
            if (cc.z > ROAD_LEN + 8) cc.z = -(ROAD_LEN + 8);
            cc.mesh.position.z = cc.z;
        }
        // keep queued cross cars spaced (no rear-end interpenetration)
        for (const a of crossCars) {
            for (const b of crossCars) {
                if (a === b || a.dir !== b.dir) continue;
                const gap = (a.z - b.z) * a.dir; // >0 when b is ahead of a
                if (gap > 0 && gap < 2.4) {
                    a.z = b.z + a.dir * 2.4;
                    a.mesh.position.z = a.z;
                }
            }
        }

        // cyclists: even pace, own bike box a little ahead of the car stop
        // line, wrap at the scene edges; skipped entirely on the highway
        if (state.mode === 'ville') {
            const bikeGate = GATE - 1.4;
            for (const b of bikes) {
                const gateX = b.dir > 0 ? -bikeGate : bikeGate;
                const waiting = (b.dir > 0 ? haltW : haltE) && (b.dir > 0 ? b.x < gateX : b.x > gateX);
                const v = waiting ? 0 : 3.1 * (state.rain ? 0.8 : 1);
                b.x += b.dir * v * dt;
                b.mesh.position.x = b.x;
                if (b.x > ROAD_LEN + 2) b.x = -(ROAD_LEN + 2);
                if (b.x < -(ROAD_LEN + 2)) b.x = ROAD_LEN + 2;
            }
            // keep riders spaced on the same band (no tandem interpenetration)
            for (const a of bikes) {
                for (const o of bikes) {
                    if (o === a || o.side !== a.side) continue;
                    const gap = (a.x - o.x) * a.dir; // >0 when o is ahead of a
                    if (gap > 0 && gap < 2.1) {
                        a.x = o.x + a.dir * 2.1;
                        a.mesh.position.x = a.x;
                    }
                }
            }
        }

        // pedestrians: cross the boulevard on the zebra when cars are stopped,
        // stroll along the sidewalk otherwise
        for (const p of peds) {
            const m = p.mesh;
            if (p.mode === 'walk') {
                m.position.x += p.dir * p.speed * dt * (state.rain ? 0.7 : 1);
                if (m.position.x > 28) p.dir = -1;
                if (m.position.x < -28) p.dir = 1;
                m.position.y = Math.abs(Math.sin(m.position.x * 2.2)) * 0.03;
                m.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            } else {
                // shuttle crossing: wait at the curb for the walk green, cross
                // the boulevard, then turn around at the far curb and wait for
                // the next green again. (The old wrap condition could never
                // fire for one direction and teleported crossers mid-junction.)
                const EDGE = ROAD_HALF + 2.4;
                if (p.phase === 'cross') {
                    m.position.z -= p.dir * p.speed * dt * (state.rain ? 0.8 : 1);
                    m.position.y = Math.abs(Math.sin((m.position.z + p.t) * 3.1)) * 0.03;
                    if (p.dir > 0 && m.position.z <= -EDGE) { p.dir = -1; p.phase = 'wait'; }
                    else if (p.dir < 0 && m.position.z >= EDGE) { p.dir = 1; p.phase = 'wait'; }
                } else if (walkGreen) {
                    p.phase = 'cross';
                } else {
                    m.position.y = 0; // waiting politely at the light
                }
                m.rotation.y = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
            }
        }

        // tram removed from the median per user request

        // rain streaks fall (only pay for it when visible)
        if (state.rain) {
            const pos = rainGeo.attributes.position.array;
            for (let i = 0; i < RAIN_N; i++) {
                pos[i * 3 + 1] -= 24 * dt;
                pos[i * 3] += 2.2 * dt; // wind slant
                if (pos[i * 3 + 1] < 0) {
                    pos[i * 3 + 1] = 18;
                    pos[i * 3] = (Math.random() - 0.5) * 60;
                    pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
                }
            }
            rainGeo.attributes.position.needsUpdate = true;
        }

        if (nowMs >= radarHoldUntil) paintRadar(nowMs);
    }

    // --- interaction: drag to orbit, wheel to zoom ---
    let dragging = false, lastX = 0, lastY = 0;
    function onPointerDown(ev) { dragging = true; autoOrbit = false; lastX = ev.clientX; lastY = ev.clientY; }
    function onPointerUp() { dragging = false; }
    function onPointerMove(ev) {
        if (!dragging) return;
        goal.az -= (ev.clientX - lastX) * 0.006;
        goal.el += (ev.clientY - lastY) * 0.004;
        lastX = ev.clientX; lastY = ev.clientY;
    }
    function onWheel(ev) {
        goal.dist += Math.sign(ev.deltaY) * 1.6;
        ev.preventDefault();
    }
    container.style.touchAction = 'none';
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    container.addEventListener('wheel', onWheel, { passive: false });

    function setView(i) {
        const v = VIEWS[Math.max(0, Math.min(VIEWS.length - 1, i | 0))];
        goal = { az: v.az, el: v.el, dist: v.dist, tx: v.tx, ty: v.ty, tz: v.tz };
        // the default "Carrefour" shot doubles as the idle turntable
        autoOrbit = (i | 0) === 0 && !reducedMotion;
    }

    function loop() {
        if (!document.body.contains(container)) { dispose(); return; }
        const dt = Math.min(clock.getDelta(), 0.05);
        const nowMs = performance.now();
        if (autoOrbit) goal.az += dt * 0.05;
        // ease the live orbit state toward the goal for buttery moves
        const k = Math.min(1, dt * 6);
        orbit.az += (goal.az - orbit.az) * k;
        orbit.el += (goal.el - orbit.el) * k;
        orbit.dist += (goal.dist - orbit.dist) * k;
        orbit.tx += (goal.tx - orbit.tx) * k;
        orbit.ty += (goal.ty - orbit.ty) * k;
        orbit.tz += (goal.tz - orbit.tz) * k;
        orbit.el = Math.min(1.45, Math.max(0.08, orbit.el));
        orbit.dist = Math.min(45, Math.max(4, orbit.dist));
        applyCamera();
        if (!document.hidden) {
            frameStep(dt, nowMs);
            renderer.render(scene, camera);
        }
        rafId = requestAnimationFrame(loop);
    }

    function resize() {
        const w = container.clientWidth, h = container.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    function dispose() {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        container.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('wheel', onWheel);
        scene.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
        radarTexture.dispose();
        renderer.dispose();
        instances.delete(containerId);
    }

    // seed initial traffic so the first frame is already alive (applyMode
    // also (re)builds the fleet for the current scene mode)
    applyMode();

    if (reducedMotion) { frameStep(0.016, performance.now()); applyCamera(); renderer.render(scene, camera); }
    else rafId = requestAnimationFrame(loop);

    function applyCarLights() {
        for (const c of cars) {
            c.mesh.userData.headMat.color.setHex(state.night ? 0xfff2c0 : 0xd8dde6);
            c.mesh.userData.tailMat.color.setHex(state.night ? 0xff4136 : 0x7a2222);
        }
        for (const cc of crossCars) {
            cc.mesh.userData.headMat.color.setHex(state.night ? 0xfff2c0 : 0xd8dde6);
            cc.mesh.userData.tailMat.color.setHex(state.night ? 0xff4136 : 0x7a2222);
        }
        for (const b of bikes) {
            b.mesh.userData.headMat.color.setHex(state.night ? 0xfff2c0 : 0xd8dde6);
            b.mesh.userData.tailMat.color.setHex(state.night ? 0xff4136 : 0x7a2222);
        }
    }

    const api = {
        update(newData) {
            Object.assign(signData, normalize(newData));
            // refresh the street nameplate
            const t = streetNameTexture(signData.axis);
            namePlate.material.map?.dispose();
            namePlate.material.map = t;
            namePlate.material.needsUpdate = true;
            retargetTraffic();
            paintRadar(performance.now());
            if (reducedMotion) renderer.render(scene, camera);
        },
        setView(i) {
            setView(i);
            if (reducedMotion) {
                Object.assign(orbit, goal);
                applyCamera();
                renderer.render(scene, camera);
            }
        },
        setOption(key, value) {
            if (key === 'mode') {
                state.mode = value === 'rapide' ? 'rapide' : 'ville';
                applyMode();
                return;
            }
            if (key !== 'night' && key !== 'rain') return;
            state[key] = !!value;
            applyTimeOfDay();
            if (key === 'night') applyCarLights();
            if (reducedMotion) { frameStep(0.016, performance.now()); renderer.render(scene, camera); }
        },
        getState() { return { night: state.night, rain: state.rain, mode: state.mode }; },
        // tiny acceptance probe (console / CDP): full traffic state snapshot
        debugSnapshot() {
            return {
                cyc: +((performance.now() / 1000) % 16).toFixed(2),
                lim: effLimit(),
                cars: cars.map(c => ({ x: +c.x.toFixed(1), d: c.dir, l: c.lane, cm: !!c.committed, k: Math.round(c.kmh) })),
                cross: crossCars.map(cc => ({ z: +cc.z.toFixed(1), d: cc.dir })),
                bikes: bikes.map(b => ({ x: +b.x.toFixed(1), d: b.dir })),
                peds: peds.map(p => ({ x: +p.mesh.position.x.toFixed(1), z: +p.mesh.position.z.toFixed(1), m: p.mode, ph: p.phase || '', d: p.dir })),
            };
        },
        dispose,
    };
    instances.set(containerId, api);
    if (typeof globalThis !== 'undefined') globalThis.__trafficSimDebug = () => api.debugSnapshot();
    return api;
}

export function updateTrafficSim(containerId, data) {
    const a = instances.get(containerId);
    if (a) a.update(data); else initTrafficSim(containerId, data);
}

export function setTrafficSimView(containerId, index) {
    instances.get(containerId)?.setView(index);
}

export function setTrafficSimOption(containerId, key, value) {
    instances.get(containerId)?.setOption(key, value);
}

export function getTrafficSimState(containerId) {
    const a = instances.get(containerId);
    return a ? a.getState() : null;
}

export function disposeTrafficSim(containerId) {
    instances.get(containerId)?.dispose();
}

function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0; a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
