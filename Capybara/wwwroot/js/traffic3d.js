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
    }

    function build(data) {
        clearNetwork();
        const roads = (data?.roads ?? []).filter(r => r.line && r.line.length >= 2);
        if (!roads.length) return;
        const p = project(roads);
        if (!p) return;

        for (const r of roads) {
            const pts = r.line.map(([lon, lat]) => {
                const [x, z] = p.toXY([lon, lat]);
                return new THREE.Vector3(x, 0.06, z);
            });
            if (pts.length < 2) continue;
            const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
            const level = Math.min(4, Math.max(0, r.level | 0));
            const radius = 0.085 + level * 0.055;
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
        dispose,
    };
    instances.set(containerId, api);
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
