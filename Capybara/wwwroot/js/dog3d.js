// Low-poly dog showcase for the home page (Apple-style hero section).
// - three.js is self-hosted (js/vendor/three.module.min.js), loaded on demand.
// - The dog is procedural (boxes/spheres, flat shading): wagging tail, bobbing
//   breathing, and a head that follows the pointer. No external model files.
// - Honours prefers-reduced-motion (renders a single static frame) and stops
//   its loop when Blazor removes the canvas from the DOM (navigation).

import * as THREE from './vendor/three.module.min.js';

const instances = new Map();

export function initDog3d(containerId) {
    if (instances.has(containerId)) return instances.get(containerId);

    const container = document.getElementById(containerId);
    if (!container) return null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', 'Illustration 3D d\u2019un petit chien anim\u00e9');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(4.2, 2.6, 5.4);
    camera.lookAt(0, 0.7, 0);

    // Lighting: soft studio (hemisphere sky/ground + warm key + cool rim).
    scene.add(new THREE.HemisphereLight(0xbfd7f0, 0x8f7a5a, 1.1));
    const key = new THREE.DirectionalLight(0xfff2e0, 2.2);
    key.position.set(4, 6, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ec9ff, 1.2);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    const mat = (hex) => new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: 0.62, metalness: 0.05 });
    const FUR = 0xd9b38c, FUR_DARK = 0x8c5a3c, BLACK = 0x2a2a2a, CORAL = 0xe63946;

    const dog = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.72), mat(FUR));
    body.position.set(-0.15, 0.78, 0);
    dog.add(body);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.66), mat(FUR));
    chest.position.set(0.45, 0.86, 0);
    dog.add(chest);

    const head = new THREE.Group();
    head.position.set(0.72, 1.36, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.52), mat(FUR));
    head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.3), mat(FUR));
    snout.position.set(0.34, -0.08, 0);
    head.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mat(BLACK));
    nose.position.set(0.5, -0.02, 0);
    head.add(nose);
    [-1, 1].forEach(side => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mat(BLACK));
        eye.position.set(0.26, 0.1, 0.17 * side);
        head.add(eye);
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.08), mat(FUR_DARK));
        ear.position.set(-0.08, 0.36, 0.2 * side);
        ear.rotation.x = 0.34 * side;
        head.add(ear);
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 24), mat(CORAL));
    collar.rotation.y = Math.PI / 2;
    collar.position.set(0.18, -0.34, 0);
    head.add(collar);
    dog.add(head);

    const legs = [];
    [[-0.6, 0.24], [-0.6, -0.24], [0.42, 0.24], [0.42, -0.24]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), mat(x > 0 ? FUR : FUR));
        leg.position.set(x, 0.32, z);
        legs.push(leg);
        dog.add(leg);
    });

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.76, 1.06, 0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.13, 0.13), mat(FUR_DARK));
    tail.position.set(-0.22, 0.06, 0);
    tail.rotation.z = 0.55;
    tailPivot.add(tail);
    dog.add(tailPivot);

    scene.add(dog);

    // Blob shadow (cheap and crisp on both light and dark surfaces).
    const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 40),
        new THREE.MeshBasicMaterial({ color: 0x12243a, transparent: true, opacity: 0.16 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    scene.add(shadow);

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

    // Head follows the pointer over the canvas (damped).
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    function onPointer(ev) {
        const r = container.getBoundingClientRect();
        target.y = ((ev.clientX - r.left) / r.width - 0.5) * 1.2;
        target.x = (0.5 - (ev.clientY - r.top) / r.height) * 0.5;
    }
    function onLeave() { target.x = 0; target.y = 0; }
    container.addEventListener('pointermove', onPointer);
    container.addEventListener('pointerleave', onLeave);

    const clock = new THREE.Clock();
    let rafId = 0;

    function frame() {
        const t = clock.getElapsedTime();
        // Idle life: wag, breathe, gentle sway.
        tailPivot.rotation.y = Math.sin(t * 9) * 0.5;
        const breathe = Math.sin(t * 2.2) * 0.02;
        body.scale.set(1, 1 + breathe, 1);
        dog.position.y = Math.sin(t * 2.2) * 0.015;
        dog.rotation.y = Math.sin(t * 0.9) * 0.06;
        // Damped head look-at.
        current.x += (target.x - current.x) * 0.06;
        current.y += (target.y - current.y) * 0.06;
        head.rotation.x = current.x;
        head.rotation.y = current.y;
        legs.forEach((leg, i) => {
            leg.rotation.x = Math.sin(t * 2.2 + (i % 2) * Math.PI) * 0.04;
        });
        renderer.render(scene, camera);
    }

    function loop() {
        // Self-cleanup when Blazor navigates away (canvas detached).
        if (!document.body.contains(container)) { dispose(); return; }
        if (!document.hidden) frame();
        rafId = requestAnimationFrame(loop);
    }

    function dispose() {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        container.removeEventListener('pointermove', onPointer);
        container.removeEventListener('pointerleave', onLeave);
        renderer.dispose();
        instances.delete(containerId);
    }

    if (reducedMotion) {
        frame();               // one static pose, no motion
    } else {
        rafId = requestAnimationFrame(loop);
    }

    const api = { dispose };
    instances.set(containerId, api);
    return api;
}
