// Rennes "street sim" 3D scene for the home page — a typical boulevard of a
// live congested axis from the open data, with:
//  - a RADAR PEDAGOGIQUE (speed-feedback sign): amber LED digits + green
//    smiley under the limit / red frown over it. It displays the axis average
//    speed, and flashes the speed of each vehicle passing it (like the real
//    ones), before falling back to the average;
//  - traffic density driven by the data: more vehicles AND slower movement as
//    the congestion level rises (fluide = few fast cars, impossible = a jam);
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

const ROAD_HALF = 6.2;          // half-width of the main boulevard (carriageway)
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
    // head + tail lights (emissive at night, dull by day)
    const headMat = new THREE.MeshBasicMaterial({ color: night ? 0xfff2c0 : 0xd8dde6 });
    const tailMat = new THREE.MeshBasicMaterial({ color: night ? 0xff4136 : 0x7a2222 });
    for (const sz of [-1, 1]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), headMat);
        lamp.position.set(L * 0.5, H * 0.6 + 0.09, sz * W * 0.3);
        g.add(lamp);
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), tailMat);
        tail.position.set(-L * 0.5, H * 0.6 + 0.09, sz * W * 0.3);
        g.add(tail);
    }
    g.userData = { L, bus: isBus, headMat, tailMat };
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
    const skyNight = new THREE.Color(0x0b1220);
    const skyRain = new THREE.Color(0x8f9fb2);
    scene.background = skyDay.clone();

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);

    // --- day/night + weather state (defaults: night outside 07-19h local) ---
    const hour = new Date().getHours();
    const state = {
        night: (hour < 7 || hour >= 19),
        rain: false,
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
    crossRoad.rotation.y = Math.PI / 2;
    crossRoad.position.y = 0.004;
    scene.add(crossRoad);

    // median with shrubs
    const median = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN * 2, 0.12, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x9aa46a, roughness: 1 }));
    median.position.y = 0.06;
    scene.add(median);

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

    // sidewalks
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 1 });
    for (const side of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN * 2, 0.16, 3.2), walkMat);
        sw.position.set(0, 0.08, side * (ROAD_HALF + 1.6));
        scene.add(sw);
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
    for (const side of [-1, 1]) {
        for (let x = -24; x <= 24; x += 12) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.6, 8), lampPoleMat);
            pole.position.set(x, 2.8, side * (ROAD_HALF + 4.6));
            lampGroup.add(pole);
            const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.09), lampPoleMat);
            arm.position.set(x + (side > 0 ? -0.6 : 0.6), 5.5, side * (ROAD_HALF + 4.6));
            lampGroup.add(arm);
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.2), lampHeadMat);
            head.position.set(x + (side > 0 ? -1.2 : 1.2), 5.42, side * (ROAD_HALF + 4.6));
            lampGroup.add(head);

            const glow = new THREE.Sprite(new THREE.SpriteMaterial({
                color: 0xffe9b8, transparent: true, opacity: 0,
                blending: THREE.AdditiveBlending, depthWrite: false,
            }));
            glow.position.copy(head.position);
            glow.scale.set(2.6, 2.2, 1);
            lampGroup.add(glow);
            lampGlows.push(glow);

            // wet-ground light streak (visible only when raining)
            const refl = new THREE.Sprite(new THREE.SpriteMaterial({
                color: 0xffe3a8, transparent: true, opacity: 0,
                blending: THREE.AdditiveBlending, depthWrite: false,
            }));
            refl.position.set(head.position.x, 0.35, side > 0 ? ROAD_HALF - 2.5 : -(ROAD_HALF - 2.5));
            refl.scale.set(0.8, 4.6, 1);
            lampGroup.add(refl);
            lampRefls.push(refl);
        }
    }

    // ---- zebra crossings (pedestrians walk along the gaps) ----
    const zebraMat = new THREE.MeshBasicMaterial({ color: 0xdfe6ee });
    for (const zx of [-9.5, 9.5]) {
        for (let i = 0; i < 7; i++) {
            const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.55, ROAD_HALF * 2 - 0.4), zebraMat);
            bar.rotation.x = -Math.PI / 2;
            bar.position.set(zx + i * 0.95, 0.016, 0);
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
            g.position.set(-9.5 + (i % 2) * 19, 0, side * (ROAD_HALF + 2.4));
            peds.push({ mesh: g, mode: 'cross', x0: g.position.x, dir: side, t: Math.random() * 10, speed: 1.15 });
        } else {
            const z = side * (ROAD_HALF + 1.1 + (i % 2) * 1.2);
            g.position.set(-26 + i * 8, 0, z);
            peds.push({ mesh: g, mode: 'walk', dir: i % 3 === 0 ? -1 : 1, z, speed: 1.0 });
        }
        pedGroup.add(g);
    }

    // ---- tram line down the median (Rennes-style yellow tram) ----
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8a919c, metalness: 0.7, roughness: 0.35 });
    for (const rz of [-0.3, 0.3]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN * 2, 0.05, 0.1), railMat);
        rail.position.set(0, 0.15, rz);
        scene.add(rail);
    }
    const tram = new THREE.Group();
    const tramBodyMat = new THREE.MeshStandardMaterial({ color: 0xd7c654, roughness: 0.45, metalness: 0.25 });
    const tramGlassMat = new THREE.MeshStandardMaterial({ color: 0x22314a, roughness: 0.15, metalness: 0.4 });
    for (const cxOff of [-2.3, 1.9]) {
        const car = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.5, 0.95), tramBodyMat);
        car.position.set(cxOff, 0.95, 0);
        tram.add(car);
        const band = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.45, 0.97), tramGlassMat);
        band.position.set(cxOff, 1.25, 0);
        tram.add(band);
    }
    const pantograph = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.7), railMat);
    pantograph.position.set(-2.3, 1.9, 0);
    tram.add(pantograph);
    const tramLampMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
    const tramTailMat = new THREE.MeshBasicMaterial({ color: 0x992222 });
    for (const [mat, ox] of [[tramLampMat, 4.4], [tramTailMat, -4.5]]) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat);
        l.position.set(ox, 0.75, 0);
        tram.add(l);
    }
    tram.position.y = 0.05;
    tram.position.x = -20;
    scene.add(tram);
    let tramX = -20, tramDir = 1;

    // ---- rain particles ----
    const RAIN_N = 900;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(RAIN_N * 3);
    for (let i = 0; i < RAIN_N; i++) {
        rainPos[i * 3] = (Math.random() - 0.5) * 60;
        rainPos[i * 3 + 1] = Math.random() * 18;
        rainPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
        color: 0x9fb8d8, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    // ---- apply day/night + weather to every material in one place ----
    function applyTimeOfDay() {
        const n = state.night, r = state.rain;
        scene.background.copy(n ? skyNight : (r ? skyRain : skyDay));
        scene.fog.color.copy(scene.background);
        scene.fog.far = r ? 48 : 70;
        sun.intensity = n ? 0.30 : (r ? 1.2 : 2.4);
        sun.color.setHex(n ? 0x9db8d8 : 0xfff3dc);
        hemi.intensity = n ? 0.32 : (r ? 0.7 : 1.1);
        grass.material.color.setHex(n ? 0x35422e : 0x7c9455);
        asphaltMat.color.setHex(n ? 0x22252a : 0x3a3f46);
        asphaltMat.roughness = r ? 0.18 : 0.95;
        walkMat.color.setHex(n ? 0x5c574e : 0xb9b2a4);
        windowMat.emissiveIntensity = n ? 1.6 : 0.15;
        windowMat.emissive.setHex(n ? 0xffd98a : 0x1a2333);
        lampHeadMat.color.setHex(n ? 0xfff2c0 : 0x9aa0a8);
        for (const gl of lampGlows) gl.material.opacity = n ? 0.55 : 0;
        for (const rf of lampRefls) rf.material.opacity = r ? 0.30 : 0;
        tramLampMat.color.setHex(n ? 0xfff6cf : 0xd8dde6);
        rainPoints.visible = r;
    }
    applyTimeOfDay();

    // --- street sign with the LIVE axis name (searched/displayed per data) ---
    const signData = normalize(data);
    const namePlate = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9),
        new THREE.MeshBasicMaterial({ map: streetNameTexture(signData.axis), side: THREE.DoubleSide }));
    namePlate.position.set(-6.5, 2.6, -(ROAD_HALF + 2.2));
    namePlate.rotation.y = Math.PI * 0.12;
    scene.add(namePlate);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x8a919c }));
    signPole.position.set(-6.5, 1.1, -(ROAD_HALF + 2.2));
    scene.add(signPole);

    // --- radar pedagogique (speed feedback sign) on the +X approach ---
    const radarCanvas = document.createElement('canvas');
    radarCanvas.width = 256; radarCanvas.height = 192;
    const radarCtx = radarCanvas.getContext('2d');
    const radarTexture = new THREE.CanvasTexture(radarCanvas);
    radarTexture.colorSpace = THREE.SRGBColorSpace;
    let radarShownSpeed = signData.avgSpeed, radarHoldUntil = 0;
    function paintRadar(nowMs) {
        const shown = nowMs < radarHoldUntil ? radarShownSpeed : signData.avgSpeed;
        ledText(radarCtx, 256, 192, shown, signData.limit);
        radarTexture.needsUpdate = true;
    }
    const radarPanel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6 }));
    const radarScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 1.06),
        new THREE.MeshBasicMaterial({ map: radarTexture }));
    radarScreen.position.z = 0.075;
    radarPanel.add(radarScreen);
    radarPanel.position.set(RADAR_X + 0.4, 2.3, -1.6);
    radarPanel.rotation.y = -Math.PI / 2 - 0.35; // face oncoming +X traffic
    scene.add(radarPanel);
    const radarPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 10),
        new THREE.MeshStandardMaterial({ color: 0x8a919c }));
    radarPole.position.set(RADAR_X + 0.4, 0.85, -1.6);
    scene.add(radarPole);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x1c2b45, metalness: 0.6, roughness: 0.35 }));
    solar.position.set(RADAR_X + 0.4, 3.15, -1.6);
    solar.rotation.x = -0.5;
    scene.add(solar);
    paintRadar(0);

    // --- traffic lights at the crossing (main road green, cross red) ---
    const lightPoles = [];
    function makeSignal(z, facingMain) {
        const grp = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8),
            new THREE.MeshStandardMaterial({ color: 0x4c5563 }));
        pole.position.y = 1.3;
        grp.add(pole);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22),
            new THREE.MeshStandardMaterial({ color: 0x22262c }));
        box.position.y = 2.75;
        grp.add(box);
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x551111 }));
        r.position.set(0, 2.95, 0.12); grp.add(r);
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x554411 }));
        a.position.set(0, 2.75, 0.12); grp.add(a);
        const g = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x114411 }));
        g.position.set(0, 2.55, 0.12); grp.add(g);
        grp.position.set(z === -1 ? 5.5 : -5.5, 0, z * (ROAD_HALF + 0.8));
        if (!facingMain) grp.rotation.y = Math.PI / 2;
        scene.add(grp);
        lightPoles.push({ grp, red: r, amber: a, green: g, main: facingMain });
    }
    makeSignal(-1, true);
    makeSignal(1, true);

    // --- vehicles on the main boulevard ---
    const roadGroup = new THREE.Group();
    scene.add(roadGroup);
    const cars = [];   // {mesh, lane, dir, x, speedUnits, kmh, passed}

    function spawnCar(lane, forcedX) {
        const dir = lane < 0 ? 1 : -1; // left half of the median drives +X… (France: right side)
        // France drives on the RIGHT: lanes with z<0 go -X? Keep: z<0 => dir=+1 toward +X.
        const car = makeCar(state.night);
        const laneZ = LANE_OFFSETS[lane & 3];
        const d = laneZ < 0 ? 1 : -1;
        car.position.z = laneZ;
        car.rotation.y = d > 0 ? 0 : Math.PI;
        const x = forcedX !== undefined ? forcedX : -dir * (ROAD_LEN + Math.random() * 10);
        car.position.x = x;
        roadGroup.add(car);
        cars.push({ mesh: car, lane, dir: d, x, kmh: 0, passed: false });
        return cars[cars.length - 1];
    }

    function laneTarget() { return LEVELS[signData.level] ?? LEVELS[1]; }

    function retargetTraffic() {
        const target = laneTarget();
        // trim excess
        while (cars.length > target.cars + 6) {
            const c = cars.pop();
            roadGroup.remove(c.mesh);
        }
    }

    // cross-road vehicles (few, obey the signal)
    const crossCars = [];
    for (let i = 0; i < 3; i++) {
        const car = makeCar(state.night);
        const d = i % 2 === 0 ? 1 : -1;
        car.rotation.y = d > 0 ? -Math.PI / 2 : Math.PI / 2;
        car.position.set((i % 2 === 0 ? 1.85 : -1.85), 0, d * (10 + i * 7));
        roadGroup.add(car);
        crossCars.push({ mesh: car, dir: d, z: car.position.z });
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

    function frameStep(dt, nowMs) {
        const cfg = laneTarget();
        // maintain density around cfg.cars on the two same-direction halves
        const want = cfg.cars;
        if (cars.length < want && Math.random() < 0.6) {
            spawnCar((Math.random() * 4) | 0);
        }

        const jam = signData.level >= 2;
        for (const c of cars) {
            // speed from the level curve with per-car jitter + stop&go waves
            const wave = jam ? (0.55 + 0.45 * Math.sin((c.x - nowMs / 900) * 0.9)) : 1;
            const v = BASE_SPEED * cfg.speed * wave * (0.85 + 0.3 * (c.mesh.userData.bus ? 0.8 : 1)) * 0.95;
            c.x += c.dir * v * dt;
            c.mesh.position.x = c.x;
            c.kmh = Math.abs(v) / BASE_SPEED * 60;
            // keep spacing: don't overlap the car ahead on the same lane
            for (const o of cars) {
                if (o === c || o.lane !== c.lane || o.dir !== c.dir) continue;
                const gap = (o.x - c.x) * c.dir;
                if (gap > 0 && gap < 1.8 + (o.mesh.userData.bus ? 1.6 : 0.4)) {
                    c.x -= c.dir * (1.8 + (o.mesh.userData.bus ? 1.6 : 0.4) - gap);
                    c.mesh.position.x = c.x;
                    break;
                }
            }
            // radar flash as the car passes the sign (approach lanes only)
            if (c.dir > 0 && !c.passed && c.x > RADAR_X - 0.5) {
                c.passed = true;
                radarShownSpeed = c.kmh;
                radarHoldUntil = nowMs + 2500;
                paintRadar(nowMs);
            }
            // recycle
            if (c.x > ROAD_LEN + 6 || c.x < -(ROAD_LEN + 6)) {
                c.x = -c.dir * (ROAD_LEN + 4 + Math.random() * 8);
                c.mesh.position.x = c.x;
                c.passed = false;
            }
        }

        // signal cycle: 8s main green, 2s amber, 6s cross green
        const cyc = (nowMs / 1000) % 16;
        const mainGreen = cyc < 8, mainAmber = cyc >= 8 && cyc < 10;
        for (const L of lightPoles) {
            L.red.material.color.setHex(!mainGreen && !mainAmber ? 0xff3b30 : 0x551111);
            L.amber.material.color.setHex(mainAmber ? 0xffc94d : 0x554411);
            L.green.material.color.setHex(mainGreen ? 0x35d07f : 0x114411);
        }
        const crossGo = cyc >= 10;
        for (const cc of crossCars) {
            // dir +1 travels from +z toward -z; it must halt just before the box.
            const stopZ = cc.dir > 0 ? 5.4 : -5.4;
            const approaching = cc.dir > 0
                ? cc.z > stopZ && cc.z - stopZ < 2.2
                : cc.z < stopZ && stopZ - cc.z < 2.2;
            const v = (!crossGo && approaching) ? 0 : 3.0;
            cc.z += (cc.dir > 0 ? -v : v) * dt;
            if (cc.z < -(ROAD_LEN + 8)) cc.z = ROAD_LEN + 8;
            if (cc.z > ROAD_LEN + 8) cc.z = -(ROAD_LEN + 8);
            cc.mesh.position.z = cc.z;
        }

        // pedestrians: cross the boulevard on the zebra when cars are stopped,
        // stroll along the sidewalk otherwise
        const walkGreen = cyc >= 10;
        for (const p of peds) {
            const m = p.mesh;
            if (p.mode === 'walk') {
                m.position.x += p.dir * p.speed * dt * (state.rain ? 0.7 : 1);
                if (m.position.x > 28) p.dir = -1;
                if (m.position.x < -28) p.dir = 1;
                m.position.y = Math.abs(Math.sin(m.position.x * 2.2)) * 0.03;
                m.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            } else {
                const atCurb = p.dir > 0 ? m.position.z < -ROAD_HALF - 0.6 : m.position.z > ROAD_HALF + 0.6;
                if (walkGreen || !atCurb) {
                    m.position.z -= p.dir * p.speed * dt * (state.rain ? 0.8 : 1);
                    m.position.y = Math.abs(Math.sin((m.position.z + p.t) * 3.1)) * 0.03;
                } else {
                    m.position.y = 0; // waiting politely at the light
                }
                if (p.dir > 0 && m.position.z > ROAD_HALF + 2.4) { m.position.z = -(ROAD_HALF + 2.4); }
                if (p.dir < 0 && m.position.z < -(ROAD_HALF + 2.4)) { m.position.z = ROAD_HALF + 2.4; }
                m.rotation.y = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
            }
        }

        // tram glides steadily along the median rails
        tramX += tramDir * 5.2 * dt;
        if (tramX > ROAD_LEN - 2) { tramDir = -1; tram.rotation.y = Math.PI; }
        if (tramX < -(ROAD_LEN - 2)) { tramDir = 1; tram.rotation.y = 0; }
        tram.position.x = tramX;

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

    // seed initial traffic so the first frame is already alive
    {
        const cfg = laneTarget();
        for (let i = 0; i < Math.min(cfg.cars, 18); i++) {
            const c = spawnCar((Math.random() * 4) | 0, (Math.random() * 2 - 1) * ROAD_LEN);
            if (c.dir > 0 && c.x > RADAR_X) c.passed = true;
        }
    }
    retargetTraffic();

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
            if (key !== 'night' && key !== 'rain') return;
            state[key] = !!value;
            applyTimeOfDay();
            if (key === 'night') applyCarLights();
            if (reducedMotion) { frameStep(0.016, performance.now()); renderer.render(scene, camera); }
        },
        getState() { return { night: state.night, rain: state.rain }; },
        dispose,
    };
    instances.set(containerId, api);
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
