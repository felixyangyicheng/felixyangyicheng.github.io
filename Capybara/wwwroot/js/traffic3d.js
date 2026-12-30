// Rennes real-time traffic network in 3D (three.js, self-hosted vendor).
// One glowing tube per road: colour = congestion level, thicker = worse.
// Drag to orbit, wheel to zoom, hover for a tooltip; refresh() swaps in a new
// snapshot (the Blazor page polls the open data every 5 minutes).

import * as THREE from './vendor/three.module.min.js';

const LEVEL_COLORS = {
    0: 0x5b6b85, // unknown
    1: 0x2a9d8f, // fluide
    2: 0xe9a23b, // charge
    3: 0xe63946, // congestionne
    4: 0x8e0e1c, // impossible
};

const LEVEL_NAMES = ['Inconnu', 'Fluide', 'Chargé', 'Congestionné', 'Circulation impossible'];

const instances = new Map();

// vehicle dots: colour follows the congestion level (fast = pale headlight
// white, heavy = amber, jammed = red) — the network view used to be bare
// glowing tubes with not a single vehicle (the "pas une voiture" report)
const DOT_COLORS = { 0: 0x9fb2cc, 1: 0xeaf4ff, 2: 0xffc94d, 3: 0xff5a4e, 4: 0xff2d20 };
const TIME_WARP = 10;   // accelerate: one hour of traffic per 6 min of watch

function project(roads) {
    // Centre the network on its own bounding box and normalise to ~±6 units.
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const r of roads) {
        if (!r.line) continue;
        for (const [lon, lat] of r.line) {
            if (lon < minX) minX = lon;
            if (lon > maxX) maxX = lon;
            if (lat < minY) minY = lat;
            if (lat > maxY) maxY = lat;
        }
    }
    if (!isFinite(minX)) return null;
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const midLatRad = (cy * Math.PI) / 180;
    const spanX = Math.max((maxX - minX) * Math.cos(midLatRad), 1e-6);
    const spanY = Math.max(maxY - minY, 1e-6);
    const scale = 15 / Math.max(spanX, spanY);
    const K = 111320 * scale;                    // metres per degree lon, scaled
    const toXY = ([lon, lat]) => [
        ((lon - cx) * Math.cos(midLatRad) * K) / 1000,
        -((lat - cy) * K) / 1000,
    ];
    return { toXY };
}

export function initTraffic3d(containerId, data, tipId) {
    if (instances.has(containerId)) {
        instances.get(containerId).refresh(data);
        return instances.get(containerId);
    }

    const container = document.getElementById(containerId);
    if (!container) return null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', 'R\u00e9seau routier de Rennes M\u00e9tropole en 3D, color\u00e9 selon la congestion');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1a2b);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xbfd7f0, 0x22314a, 1.3));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(6, 12, 8);
    scene.add(key);

    const ground = new THREE.Mesh(
        new THREE.CircleGeometry(11.5, 64),
        new THREE.MeshStandardMaterial({ color: 0x1b2942, roughness: 0.95, metalness: 0 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    scene.add(ground);

    const grid = new THREE.GridHelper(22, 22, 0x3b5478, 0x27395a);
    grid.position.y = 0;
    scene.add(grid);

    const network = new THREE.Group();
    scene.add(network);

    // ---- flowing vehicles (glowing dots running along the tubes) ----
    let flow = null;
    let dotTex = null;
    function getDotTex() {
        if (dotTex) return dotTex;
        const c = document.createElement('canvas');
        c.width = c.height = 32;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 32, 32);
        dotTex = new THREE.CanvasTexture(c);
        return dotTex;
    }

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-2, -2);
    let hoverables = [];

    function clearNetwork() {
        for (const child of network.children) {
            child.geometry?.dispose();
            child.material?.dispose();
        }
        network.clear();
        hoverables = [];
        flow = null;
    }

    function build(data) {
        clearNetwork();
        const roads = (data?.roads ?? []).filter(r => r.line && r.line.length >= 2);
        if (!roads.length) return;
        const p = project(roads);
        if (!p) return;

        const roadMeta = [];
        for (const r of roads) {
            const pts = r.line.map(([lon, lat]) => {
                const [x, z] = p.toXY([lon, lat]);
                return new THREE.Vector3(x, 0.06, z);
            });
            if (pts.length < 2) continue;
            const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
            const level = Math.min(4, Math.max(0, r.level | 0));
            const radius = 0.085 + level * 0.055;
            roadMeta.push({ curve, level, radius, speed: r.speed, len: curve.getLength() });
            const geo = new THREE.TubeGeometry(curve, Math.min(64, Math.max(12, pts.length * 8)), radius, 10, false);
            const emissive = level >= 3 ? 1.1 : level === 2 ? 0.55 : 0.3;
            const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
                color: LEVEL_COLORS[level],
                emissive: LEVEL_COLORS[level],
                emissiveIntensity: emissive,
                roughness: 0.35,
                metalness: 0.1,
            }));
            m.userData = r;
            network.add(m);
            hoverables.push(m);
        }

        // seed the traffic: jammed roads get more visible dots (queued cars),
        // two directions per road, total capped so the page stays light
        const seeds = [];
        for (let i = 0; i < roadMeta.length && seeds.length < 1400; i++) {
            const rd = roadMeta[i];
            if (rd.len <= 0.001) continue;
            const n = rd.level >= 3 ? 5 : rd.level === 2 ? 4 : 3;
            for (let k = 0; k < n; k++) {
                seeds.push({ ri: i, t: (k + Math.random()) / n, dir: k % 2 === 0 ? 1 : -1 });
            }
        }
        const pos = new Float32Array(seeds.length * 3);
        const col = new Float32Array(seeds.length * 3);
        const parts = seeds.map((s, j) => {
            const rd = roadMeta[s.ri];
            const c3 = new THREE.Color(DOT_COLORS[rd.level] ?? 0xdfe6ee);
            col[j * 3] = c3.r; col[j * 3 + 1] = c3.g; col[j * 3 + 2] = c3.b;
            const kmh = Math.min(130, Math.max(3, rd.speed || 30));
            // fraction of the road covered per second (len is in km units)
            return { ri: s.ri, t: s.t, dir: s.dir, y: 0.06 + rd.radius + 0.05,
                fps: (kmh / 3600) * TIME_WARP / rd.len };
        });
        function layout() {
            for (let j = 0; j < parts.length; j++) {
                const q = parts[j];
                const pt = roadMeta[q.ri].curve.getPoint(q.t);
                pos[j * 3] = pt.x; pos[j * 3 + 1] = q.y; pos[j * 3 + 2] = pt.z;
            }
        }
        layout();
        if (parts.length) {
            const fgeo = new THREE.BufferGeometry();
            fgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            fgeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
            const dots = new THREE.Points(fgeo, new THREE.PointsMaterial({
                size: 0.17, map: getDotTex(), vertexColors: true, transparent: true,
                depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending,
            }));
            dots.frustumCulled = false;
            network.add(dots);
            flow = { pts: dots, parts, roads: roadMeta, layout };
        }
    }

    // --- simple custom orbit: drag = rotate, wheel = zoom ---
    let azimuth = 0.6, elevation = 0.95, distance = 13.5;
    let dragging = false, lastX = 0, lastY = 0;
    let autoSpin = !reducedMotion;
    let spinIdleTimer = 0;

    function applyCamera() {
        const el = Math.min(1.45, Math.max(0.18, elevation));
        const d = Math.min(40, Math.max(6, distance));
        camera.position.set(
            d * Math.cos(el) * Math.sin(azimuth),
            d * Math.sin(el),
            d * Math.cos(el) * Math.cos(azimuth));
        camera.lookAt(0, 0.2, 0);
    }

    function onPointerDown(ev) { dragging = true; lastX = ev.clientX; lastY = ev.clientY; }
    function onPointerUp() { dragging = false; }
    function onPointerMove(ev) {
        const rect = container.getBoundingClientRect();
        pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        if (dragging) {
            azimuth -= (ev.clientX - lastX) * 0.006;
            elevation += (ev.clientY - lastY) * 0.004;
            lastX = ev.clientX; lastY = ev.clientY;
            autoSpin = false;
            spinIdleTimer = 6; // resume spin 6 s after the last interaction
        }
    }
    function onWheel(ev) {
        distance += Math.sign(ev.deltaY) * 1.2;
        applyCamera();
        ev.preventDefault();
    }
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('wheel', onWheel, { passive: false });

    const tip = document.getElementById(tipId || 'cdl-traffic-tip');

    function updateHover() {
        if (!tip) return;
        raycaster.setFromCamera(pointerNdc, camera);
        const hit = raycaster.intersectObjects(hoverables, false)[0];
        if (hit) {
            const r = hit.object.userData;
            const level = Math.min(4, Math.max(0, r.level | 0));
            tip.innerHTML =
                `<b>${escapeHtml(r.name)}</b><br>` +
                `<span style="color:${'#' + LEVEL_COLORS[level].toString(16).padStart(6, '0')}">${LEVEL_NAMES[level]}</span>` +
                ` · ${Math.round(r.speed)} km/h (max ${r.maxSpeed || '?'}) · ${r.count} tron\u00e7on(s)`;
            tip.style.opacity = '1';
            const rect = container.getBoundingClientRect();
            const x = ((pointerNdc.x + 1) / 2) * rect.width;
            const y = ((1 - pointerNdc.y) / 2) * rect.height;
            tip.style.left = Math.min(rect.width - 240, x + 14) + 'px';
            tip.style.top = Math.max(8, y - 10) + 'px';
        } else {
            tip.style.opacity = '0';
        }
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

    const clock = new THREE.Clock();
    let rafId = 0;

    function frame() {
        const dt = clock.getDelta();
        if (spinIdleTimer > 0) {
            spinIdleTimer -= dt;
            if (spinIdleTimer <= 0) autoSpin = !reducedMotion;
        }
        if (autoSpin) azimuth += dt * 0.08;
        if (flow && !reducedMotion) {
            for (const q of flow.parts) {
                q.t += q.fps * q.dir * dt;
                q.t -= Math.floor(q.t);
            }
            flow.layout();
            flow.pts.geometry.attributes.position.needsUpdate = true;
        }
        applyCamera();
        updateHover();
        renderer.render(scene, camera);
    }

    function loop() {
        if (!document.body.contains(container)) { dispose(); return; }
        if (!document.hidden) frame();
        rafId = requestAnimationFrame(loop);
    }

    function dispose() {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        container.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('wheel', onWheel);
        clearNetwork();
        dotTex?.dispose();
        dotTex = null;
        ground.geometry.dispose(); ground.material.dispose();
        grid.geometry.dispose();
        grid.material.dispose?.();
        renderer.dispose();
        instances.delete(containerId);
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    build(data);
    applyCamera();
    if (reducedMotion) { frame(); }
    else { rafId = requestAnimationFrame(loop); }

    const api = {
        refresh(newData) { build(newData); },
        // tiny acceptance probe (console / CDP): is the traffic flowing?
        debugSnapshot() {
            if (!flow) return { dots: 0 };
            const a = flow.pts.geometry.attributes.position.array;
            return { dots: flow.parts.length, p0: [a[0], a[1], a[2]], t0: +flow.parts[0].t.toFixed(4) };
        },
        dispose,
    };
    instances.set(containerId, api);
    if (typeof globalThis !== 'undefined') globalThis.__trafficNetDebug = () => api.debugSnapshot();
    return api;
}

export function disposeTraffic3d(containerId) {
    instances.get(containerId)?.dispose();
}

export function refreshTraffic3d(containerId, data, tipId) {
    const api = instances.get(containerId);
    if (api) api.refresh(data);
    else initTraffic3d(containerId, data, tipId);
}
