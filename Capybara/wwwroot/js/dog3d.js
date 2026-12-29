// Low-poly dog + rotating breed-card showcase for the home page.
// Ties into the dog-breed quiz (/guessbreed): the cards cycle through REAL
// breeds taken from races_chien.json (the same data file the game uses), and
// the dog gets excited on every card flip (faster tail wag + small hop). The
// caption + thumbnail under the stage stay in sync.
//
// - three.js is self-hosted (js/vendor/three.module.min.js), loaded on demand.
// - Honours prefers-reduced-motion: single static card, no motion.
// - Self-cleans when Blazor removes the canvas (navigation).

import * as THREE from './vendor/three.module.min.js';

const instances = new Map();

const CARD_W = 256, CARD_H = 340;

function drawCard(ctx, name, index, total) {
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    // Card background: soft paper with rounded corners.
    ctx.fillStyle = '#f7fafd';
    roundRect(ctx, 8, 8, CARD_W - 16, CARD_H - 16, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,42,70,0.25)';
    ctx.lineWidth = 3;
    roundRect(ctx, 8, 8, CARD_W - 16, CARD_H - 16, 22);
    ctx.stroke();

    // Paw glyph.
    ctx.fillStyle = '#12467e';
    const px = CARD_W / 2, py = 86;
    ellipse(ctx, px, py + 26, 34, 28);
    ellipse(ctx, px - 34, py - 12, 12, 15);
    ellipse(ctx, px - 12, py - 24, 12, 15);
    ellipse(ctx, px + 12, py - 24, 12, 15);
    ellipse(ctx, px + 34, py - 12, 12, 15);

    // Breed name, wrapped.
    ctx.fillStyle = '#22314a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let size = 34;
    let lines;
    do {
        ctx.font = `700 ${size}px Roboto, 'Segoe UI', sans-serif`;
        lines = wrap(ctx, name, CARD_W - 48);
        size -= 2;
    } while ((lines.length > 3 || totalWidth(lines, ctx) > CARD_W - 40) && size > 18);
    let y = 158;
    for (const l of lines) { ctx.fillText(l, CARD_W / 2, y); y += size + 8; }

    // Counter chip.
    ctx.fillStyle = '#e63946';
    roundRect(ctx, CARD_W / 2 - 44, CARD_H - 66, 88, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = "600 17px Roboto, sans-serif";
    ctx.textBaseline = 'middle';
    ctx.fillText(`${index + 1} / ${total}`, CARD_W / 2, CARD_H - 49);
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
}

function totalWidth(lines, ctx) {
    return lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
}

function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
        const t = cur ? cur + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
        else { cur = t; }
    }
    if (cur) lines.push(cur);
    return lines;
}

export function initDog3d(containerId, options) {
    if (instances.has(containerId)) return instances.get(containerId);
    const opts = Object.assign({ breeds: [], thumbs: [] }, options || {});

    const container = document.getElementById(containerId);
    if (!container) return null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', 'Chien 3D pr\u00e9sentant les races du quiz');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(4.4, 2.7, 5.6);
    camera.lookAt(0.6, 0.8, 0);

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
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), mat(FUR));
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

    const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 40),
        new THREE.MeshBasicMaterial({ color: 0x12243a, transparent: true, opacity: 0.16 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    scene.add(shadow);

    // ---- breed card on a stand, next to the dog's nose ----
    const breeds = opts.breeds.length ? opts.breeds : [];
    let card = null, cardCtx = null, cardTexture = null;
    let cardIndex = 0;
    const cardGroup = new THREE.Group();
    if (breeds.length) {
        const canvas = document.createElement('canvas');
        canvas.width = CARD_W; canvas.height = CARD_H;
        cardCtx = canvas.getContext('2d');
        cardTexture = new THREE.CanvasTexture(canvas);
        cardTexture.colorSpace = THREE.SRGBColorSpace;
        card = new THREE.Mesh(
            new THREE.PlaneGeometry(0.9, 1.2),
            new THREE.MeshStandardMaterial({ map: cardTexture, side: THREE.DoubleSide, roughness: 0.5 }));
        card.position.set(0, 0.6, 0);
        cardGroup.add(card);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), mat(0x5b6b85));
        stand.position.set(0, 0.3, 0);
        cardGroup.add(stand);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 20), mat(0x122a46));
        foot.position.set(0, 0.03, 0);
        cardGroup.add(foot);
        cardGroup.position.set(1.55, 0, -1.15);
        cardGroup.rotation.y = -0.55;
        scene.add(cardGroup);

        drawCard(cardCtx, breeds[0], 0, breeds.length);
        cardTexture.needsUpdate = true;
    }

    function paintCard(i) {
        if (!cardCtx) return;
        drawCard(cardCtx, breeds[i], i, breeds.length);
        cardTexture.needsUpdate = true;
    }

    function updateCaption(i) {
        const cap = document.getElementById('cdl-dog-caption');
        if (cap && breeds[i]) cap.textContent = breeds[i];
        const thumb = document.getElementById('cdl-dog-thumb');
        if (thumb && opts.thumbs[i]) thumb.src = opts.thumbs[i];
    }
    updateCaption(0);

    // Flip state machine: phase 'idle' | 'flip' (progress 0..1).
    let flipPhase = 'idle', flipT = 0, pendingIndex = 0;
    let excitement = 0;   // 0..1, decays; boosts tail speed and hop

    function nextBreed() {
        if (!card || breeds.length < 2 || flipPhase !== 'idle') return;
        pendingIndex = (cardIndex + 1) % breeds.length;
        flipPhase = 'flip';
        flipT = 0;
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

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let lookTimer = 0;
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
    let switchTimer = 0;

    function frame() {
        const dt = clock.getDelta();
        const t = clock.getElapsedTime();

        // Card auto-flip every ~4 s + flip animation (mid-flip texture swap).
        if (card) {
            switchTimer += dt;
            if (switchTimer > 4 && flipPhase === 'idle') { switchTimer = 0; nextBreed(); }
            if (flipPhase === 'flip') {
                flipT += dt / 0.7;
                const p = Math.min(flipT, 1);
                cardGroup.rotation.y = -0.55 + Math.PI * easeInOut(p);
                if (p >= 0.5 && pendingIndex !== cardIndex) {
                    cardIndex = pendingIndex;
                    paintCard(cardIndex);
                    updateCaption(cardIndex);
                    excitement = 1;
                    // Snap back to the same facing modulo 2PI to keep looping clean.
                }
                if (p >= 1) { flipPhase = 'idle'; cardGroup.rotation.y = -0.55 + Math.PI; }
            } else {
                cardGroup.rotation.y = -0.55 + Math.PI;
            }
        }

        excitement = Math.max(0, excitement - dt * 0.8);
        const wag = 9 + excitement * 9;
        tailPivot.rotation.y = Math.sin(t * wag) * (0.5 + excitement * 0.25);

        const breathe = Math.sin(t * 2.2) * 0.02;
        body.scale.set(1, 1 + breathe, 1);
        const hop = excitement > 0.05 ? Math.abs(Math.sin(t * 9)) * 0.09 * excitement : 0;
        dog.position.y = Math.sin(t * 2.2) * 0.015 + hop;
        dog.rotation.y = Math.sin(t * 0.9) * 0.06;

        // Head: follow the pointer, but snap to the card while flipping.
        if (flipPhase === 'flip' || excitement > 0.2) {
            target.x = 0.06; target.y = 0.62;
            lookTimer = 1.0;
        } else if (lookTimer > 0) {
            lookTimer -= dt;
        }
        current.x += (target.x - current.x) * 0.06;
        current.y += (target.y - current.y) * 0.06;
        head.rotation.x = current.x;
        head.rotation.y = current.y;

        legs.forEach((leg, i) => {
            const gait = excitement > 0.05 ? 0.14 : 0.04;
            leg.rotation.x = Math.sin(t * (excitement > 0.05 ? 9 : 2.2) + (i % 2) * Math.PI) * gait;
        });

        renderer.render(scene, camera);
    }

    function easeInOut(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

    function loop() {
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
        if (card) cardGroup.rotation.y = -0.55 + Math.PI;
        frame();
    } else {
        rafId = requestAnimationFrame(loop);
    }

    const api = {
        dispose,
        // Exposed so Blazor can reshuffle without rebuilding the scene.
        setBreeds(list) {
            if (!Array.isArray(list) || !card) return;
            breeds.length = 0;
            Array.prototype.push.apply(breeds, list);
            opts.thumbs = opts.thumbs || [];
            cardIndex = 0;
            paintCard(0);
            updateCaption(0);
        },
    };
    instances.set(containerId, api);
    return api;
}
