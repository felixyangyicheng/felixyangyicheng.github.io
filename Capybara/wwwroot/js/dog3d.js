// Home page low-poly dog that MORPHS through six real breeds on a loop.
// On every card flip the dog's proportions, ears, tail, coat colours AND the
// signboard's breed name all crossfade to the next breed — the 3D model
// itself becomes the breed printed on the card.
//
// The six breeds, their names and their real photos mirror races_chien.json,
// the exact dataset the /guessbreed quiz plays with.
//
// - three.js is self-hosted (js/vendor/three.module.min.js), loaded on demand.
// - Honours prefers-reduced-motion: single static frame of breed 1.
// - Self-cleans when Blazor removes the canvas (navigation).

import * as THREE from './vendor/three.module.min.js';

const instances = new Map();

const CARD_W = 256, CARD_H = 340;

// Breed = signboard name + real photo + full parametric description.
// len/hi/wid: body box; leg: leg length; head/snout: skull + muzzle;
// floppy 0..1: erect -> pendulous ears; tailUp: +raised / -drooping;
// saddle: dark blanket patch on the back; tuft: poodle pom-poms.
const PRESETS = [
    {
        name: 'Beagle',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0009_beagle_0.jpg?itok=A9ABvwqS',
        fur: 0xf2efe6, dark: 0x8a5a33, collar: 0xe63946,
        len: 1.02, hi: 0.60, wid: 0.50, leg: 0.46, legThk: 0.20,
        head: 0.52, snout: 0.34, snoutH: 0.18, neck: 0.05,
        floppy: 1, earLen: 0.44,
        tailLen: 0.40, tailThk: 0.11, tailUp: 1.0,
        saddle: 0.5, tuft: 0,
    },
    {
        name: 'Teckel à poil long',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0038_dachshund_long_standard.jpg?itok=D-Eiw12p',
        fur: 0xa85c28, dark: 0x7a3d16, collar: 0x2a9d8f,
        len: 1.72, hi: 0.48, wid: 0.42, leg: 0.26, legThk: 0.15,
        head: 0.42, snout: 0.30, snoutH: 0.15, neck: 0.05,
        floppy: 1, earLen: 0.42,
        tailLen: 0.52, tailThk: 0.10, tailUp: 0.15,
        saddle: 0, tuft: 0,
    },
    {
        name: 'Berger allemand',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0053_german_shepherd.jpg?itok=3Zyuyp5b',
        fur: 0xc89a5b, dark: 0x2b2b2b, collar: 0xe63946,
        len: 1.18, hi: 0.72, wid: 0.50, leg: 0.62, legThk: 0.19,
        head: 0.52, snout: 0.42, snoutH: 0.20, neck: 0.08,
        floppy: 0, earLen: 0.34,
        tailLen: 0.55, tailThk: 0.12, tailUp: -0.45,
        saddle: 1, tuft: 0,
    },
    {
        name: 'Bouledogue français',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0051_french_bulldog.jpg?itok=FC_LO6Tx',
        fur: 0xe8d7ba, dark: 0x2a2a2a, collar: 0x8e0e1c,
        len: 0.80, hi: 0.58, wid: 0.62, leg: 0.28, legThk: 0.24,
        head: 0.60, snout: 0.08, snoutH: 0.20, neck: 0.14,
        floppy: 0, earLen: 0.30,
        tailLen: 0.07, tailThk: 0.10, tailUp: 0.5,
        saddle: 0.3, tuft: 0,
    },
    {
        name: 'Caniche Standard',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0097_poodle_standard.jpg?itok=7Chknwde',
        fur: 0xdad6de, dark: 0xc4bccb, collar: 0x33a0c4,
        len: 0.92, hi: 0.62, wid: 0.42, leg: 0.70, legThk: 0.13,
        head: 0.44, snout: 0.34, snoutH: 0.12, neck: 0.16,
        floppy: 1, earLen: 0.50,
        tailLen: 0.22, tailThk: 0.08, tailUp: 1.2,
        saddle: 0, tuft: 1,
    },
    {
        name: 'Dobermann',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0046_doberman.jpg?itok=iJFRft5z',
        fur: 0x8a5a2b, dark: 0x1f1d1b, collar: 0xe63946,
        len: 1.10, hi: 0.70, wid: 0.44, leg: 0.66, legThk: 0.16,
        head: 0.48, snout: 0.32, snoutH: 0.16, neck: 0.10,
        floppy: 0.2, earLen: 0.34,
        tailLen: 0.10, tailThk: 0.09, tailUp: 1.0,
        saddle: 1, tuft: 0,
    },
];

const SPEC_KEYS = ['len', 'hi', 'wid', 'leg', 'legThk', 'head', 'snout', 'snoutH',
    'neck', 'floppy', 'earLen', 'tailLen', 'tailThk', 'tailUp', 'saddle', 'tuft'];

function specOf(p) {
    const s = {};
    for (const k of SPEC_KEYS) s[k] = p[k];
    return s;
}

// ---- card canvas painting (unchanged look) --------------------------------
function drawCard(ctx, name, index, total) {
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    ctx.fillStyle = '#f7fafd';
    roundRect(ctx, 8, 8, CARD_W - 16, CARD_H - 16, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,42,70,0.25)';
    ctx.lineWidth = 3;
    roundRect(ctx, 8, 8, CARD_W - 16, CARD_H - 16, 22);
    ctx.stroke();

    ctx.fillStyle = '#12467e';
    const px = CARD_W / 2, py = 86;
    ellipse(ctx, px, py + 26, 34, 28);
    ellipse(ctx, px - 34, py - 12, 12, 15);
    ellipse(ctx, px - 12, py - 24, 12, 15);
    ellipse(ctx, px + 12, py - 24, 12, 15);
    ellipse(ctx, px + 34, py - 12, 12, 15);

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

// ---------------------------------------------------------------------------
export function initDog3d(containerId, options) {
    if (instances.has(containerId)) return instances.get(containerId);
    void options; // presets are self-contained: name + photo + shape together

    const container = document.getElementById(containerId);
    if (!container) return null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label',
        'Chien 3D morphant en boucle \u00e0 travers six races de chiens pr\u00e9sent\u00e9es dans le quiz');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(4.6, 2.7, 5.7);
    camera.lookAt(0.6, 0.8, 0);

    scene.add(new THREE.HemisphereLight(0xbfd7f0, 0x8f7a5a, 1.1));
    const key = new THREE.DirectionalLight(0xfff2e0, 2.2);
    key.position.set(4, 6, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ec9ff, 1.2);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    // shared materials, recoloured by the live morph
    const std = (hex) => new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: 0.62, metalness: 0.05 });
    const furMat = std(PRESETS[0].fur);
    const darkMat = std(PRESETS[0].dark);
    const collarMat = std(PRESETS[0].collar);
    const noseMat = std(0x2a2a2a);

    const box = new THREE.BoxGeometry(1, 1, 1);
    const ball = new THREE.SphereGeometry(0.5, 12, 10);

    const dog = new THREE.Group();

    const body = new THREE.Mesh(box, furMat);
    dog.add(body);
    const chest = new THREE.Mesh(box, furMat);
    dog.add(chest);
    const saddle = new THREE.Mesh(box, darkMat);
    dog.add(saddle);

    const headG = new THREE.Group();
    const skull = new THREE.Mesh(box, furMat);
    headG.add(skull);
    const snout = new THREE.Mesh(box, furMat);
    headG.add(snout);
    const nose = new THREE.Mesh(ball, noseMat);
    headG.add(nose);
    const eyes = [];
    const ears = [];
    [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(ball, noseMat);
        eye.userData.side = side;
        eyes.push(eye);
        headG.add(eye);
        const ear = new THREE.Mesh(box, darkMat);
        ear.userData.side = side;
        ears.push(ear);
        headG.add(ear);
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 24), collarMat);
    collar.rotation.y = Math.PI / 2;
    headG.add(collar);
    const skullTuft = new THREE.Mesh(ball, furMat);
    headG.add(skullTuft);
    dog.add(headG);

    const legs = [];
    const legTufts = [];
    const LEG_SIGN = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; // [front?, side]
    for (const [fx, sz] of LEG_SIGN) {
        const leg = new THREE.Mesh(box, furMat);
        leg.userData.fx = fx; leg.userData.sz = sz;
        legs.push(leg);
        dog.add(leg);
        const tuft = new THREE.Mesh(ball, furMat);
        tuft.userData.fx = fx; tuft.userData.sz = sz;
        legTufts.push(tuft);
        dog.add(tuft);
    }

    const tailPivot = new THREE.Group();
    const tail = new THREE.Mesh(box, darkMat);
    tailPivot.add(tail);
    const tailTuft = new THREE.Mesh(ball, furMat);
    tailPivot.add(tailTuft);
    dog.add(tailPivot);

    scene.add(dog);

    const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1, 40),
        new THREE.MeshBasicMaterial({ color: 0x12243a, transparent: true, opacity: 0.16 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    scene.add(shadow);

    // ---- live morph state: current spec chases the current breed ----------
    const cur = specOf(PRESETS[0]);
    const curFur = new THREE.Color(PRESETS[0].fur);
    const curDark = new THREE.Color(PRESETS[0].dark);
    const curCollar = new THREE.Color(PRESETS[0].collar);
    let cardIndex = 0;

    function applySpec(s) {
        body.scale.set(s.len, s.hi, s.wid);
        body.position.set(0, s.leg + s.hi * 0.5, 0);
        chest.scale.set(s.hi * 0.5, s.hi * 0.82, s.wid * 0.9);
        chest.position.set(s.len * 0.44, s.leg + s.hi * 0.45, 0);

        saddle.scale.set(s.len * 0.62, Math.max(0.004, s.hi * 0.18 * s.saddle), s.wid * 1.05);
        saddle.position.set(-s.len * 0.06, s.leg + s.hi + s.hi * 0.09 * s.saddle - 0.006, 0);

        headG.position.set(s.len * 0.5 + s.head * 0.18, s.leg + s.hi + s.neck, 0);
        skull.scale.set(s.head, s.head * 0.92, s.head * 0.94);
        snout.scale.set(s.snout, s.snoutH, s.head * 0.56);
        snout.position.set(s.head * 0.5 + s.snout * 0.45, -s.head * 0.16, 0);
        nose.scale.setScalar(0.10 + s.head * 0.06);
        nose.position.set(s.head * 0.5 + s.snout * 0.95, -s.head * 0.10, 0);

        const es = s.head * 0.15;
        for (let i = 0; i < 2; i++) {
            const side = eyes[i].userData.side;
            eyes[i].scale.setScalar(es);
            eyes[i].position.set(s.head * 0.40, s.head * 0.10, s.head * 0.30 * side);
            const ear = ears[i];
            ear.scale.set(s.head * 0.30, s.earLen, s.head * 0.11);
            ear.position.set(-s.head * 0.02, s.head * 0.30, s.head * 0.40 * side);
            ear.rotation.x = side * (0.18 + s.floppy * 1.12);
            ear.rotation.z = -side * (0.12 + s.floppy * 0.22);
        }
        const cr = (s.head * 0.42 + s.neck * 0.2) / 0.27;
        collar.scale.setScalar(Math.max(0.05, cr));
        collar.position.set(s.head * 0.28, -s.head * 0.55 - s.neck * 0.5, 0);

        const ts = 0.001 + s.tuft * 0.44;
        skullTuft.scale.setScalar(ts);
        skullTuft.position.set(0, s.head * 0.55, 0);

        for (let i = 0; i < 4; i++) {
            const fx = legs[i].userData.fx, sz = legs[i].userData.sz;
            const ax = fx > 0 ? s.len * 0.36 : -s.len * 0.42;
            const az = sz * s.wid * 0.30;
            legs[i].scale.set(s.legThk, s.leg, s.legThk);
            legs[i].position.set(ax, s.leg * 0.5, az);
            legTufts[i].scale.setScalar(0.001 + s.tuft * 0.20);
            legTufts[i].position.set(ax, s.leg * 0.62, az);
        }

        tailPivot.position.set(-s.len * 0.5, s.leg + s.hi * 0.86, 0);
        tail.scale.set(s.tailLen, s.tailThk, s.tailThk);
        tail.position.set(-s.tailLen * 0.5, 0, 0);
        tail.rotation.z = -s.tailUp;
        tailTuft.scale.setScalar(0.001 + s.tuft * 0.16);
        tailTuft.position.set(-s.tailLen * 1.05, 0, 0);

        shadow.scale.set(s.len * 0.85 + 0.35, s.wid * 0.9 + 0.5, 1);

        furMat.color.copy(curFur);
        darkMat.color.copy(curDark);
        collarMat.color.copy(curCollar);
    }

    function chaseTarget(dt) {
        const p = PRESETS[cardIndex];
        const a = 1 - Math.exp(-6 * dt);   // smooth ~0.5 s settle
        for (const k of SPEC_KEYS) cur[k] += (p[k] - cur[k]) * a;
        curFur.lerp(_colFur(cardIndex), a);
        curDark.lerp(_colDark(cardIndex), a);
        curCollar.lerp(_colCollar(cardIndex), a);
    }

    // cached Color objects per preset
    const _fur = PRESETS.map(p => new THREE.Color(p.fur));
    const _drk = PRESETS.map(p => new THREE.Color(p.dark));
    const _cll = PRESETS.map(p => new THREE.Color(p.collar));
    function _colFur(i) { return _fur[i]; }
    function _colDark(i) { return _drk[i]; }
    function _colCollar(i) { return _cll[i]; }

    // ---- breed card on a stand, next to the dog ----------------------------
    let card = null, cardCtx = null, cardTexture = null;
    const cardGroup = new THREE.Group();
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
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x5b6b85, flatShading: true }));
    stand.position.set(0, 0.3, 0);
    cardGroup.add(stand);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x122a46, flatShading: true }));
    foot.position.set(0, 0.03, 0);
    cardGroup.add(foot);
    cardGroup.position.set(1.55, 0, -1.15);
    cardGroup.rotation.y = -0.55;
    scene.add(cardGroup);

    function paintCard(i) {
        drawCard(cardCtx, PRESETS[i].name, i, PRESETS.length);
        cardTexture.needsUpdate = true;
    }

    function updateCaption(i) {
        const cap = document.getElementById('cdl-dog-caption');
        if (cap) cap.textContent = PRESETS[i].name;
        const thumb = document.getElementById('cdl-dog-thumb');
        if (thumb && PRESETS[i].thumb) thumb.src = PRESETS[i].thumb;
    }

    paintCard(0);
    updateCaption(0);
    applySpec(cur);

    // ---- flip state machine -------------------------------------------------
    let flipPhase = 'idle', flipT = 0, pendingIndex = 0;
    let excitement = 0;

    function nextBreed() {
        if (PRESETS.length < 2 || flipPhase !== 'idle') return;
        pendingIndex = (cardIndex + 1) % PRESETS.length;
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

    function easeInOut(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

    function frame() {
        const dt = clock.getDelta();
        const t = clock.getElapsedTime();

        // Auto-flip every ~4 s; mid-flip the card swaps and the dog starts
        // morphing to the new breed (chaseTarget follows cardIndex).
        switchTimer += dt;
        if (switchTimer > 4 && flipPhase === 'idle') { switchTimer = 0; nextBreed(); }
        if (flipPhase === 'flip') {
            flipT += dt / 0.7;
            const p = Math.min(flipT, 1);
            // full 2PI turn per flip: the face shown at rest is ALWAYS the
            // printed one (the old half-turn left the mirrored back facing
            // the camera); the texture swaps mid-flip when edge-on
            cardGroup.rotation.y = -0.55 + 2 * Math.PI * easeInOut(p);
            if (p >= 0.5 && pendingIndex !== cardIndex) {
                cardIndex = pendingIndex;
                paintCard(cardIndex);
                updateCaption(cardIndex);
                excitement = 1;
            }
            if (p >= 1) flipPhase = 'idle';
        }

        chaseTarget(dt);
        applySpec(cur);

        excitement = Math.max(0, excitement - dt * 0.8);
        const wag = 9 + excitement * 9;
        tailPivot.rotation.y = Math.sin(t * wag) * (0.5 + excitement * 0.25);

        const breathe = Math.sin(t * 2.2) * 0.02;
        body.scale.y *= 1 + breathe;
        const hop = excitement > 0.05 ? Math.abs(Math.sin(t * 9)) * 0.09 * excitement : 0;
        dog.position.y = Math.sin(t * 2.2) * 0.015 + hop;
        dog.rotation.y = Math.sin(t * 0.9) * 0.06;

        if (flipPhase === 'flip' || excitement > 0.2) {
            target.x = 0.06; target.y = 0.62;
            lookTimer = 1.0;
        } else if (lookTimer > 0) {
            lookTimer -= dt;
        }
        current.x += (target.x - current.x) * 0.06;
        current.y += (target.y - current.y) * 0.06;
        headG.rotation.x = current.x;
        headG.rotation.y = current.y;

        legs.forEach((leg, i) => {
            const gait = excitement > 0.05 ? 0.14 : 0.04;
            leg.rotation.x = Math.sin(t * (excitement > 0.05 ? 9 : 2.2) + (i % 2) * Math.PI) * gait;
        });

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
        container.removeEventListener('pointermove', onPointer);
        container.removeEventListener('pointerleave', onLeave);
        renderer.dispose();
        instances.delete(containerId);
        if (!instances.size && globalThis.__dog3dDebug) delete globalThis.__dog3dDebug;
    }

    if (reducedMotion) {
        frame();
    } else {
        rafId = requestAnimationFrame(loop);
    }

    const api = {
        dispose,
        // acceptance probe (console / CDP): which breed is on screen right now?
        debugSnapshot() {
            return {
                idx: cardIndex,
                breed: PRESETS[cardIndex].name,
                phase: flipPhase,
                morphDist: +Math.abs(cur.leg - PRESETS[cardIndex].leg).toFixed(4),
                leg: +cur.leg.toFixed(3),
                len: +cur.len.toFixed(3),
                floppy: +cur.floppy.toFixed(2),
                tailUp: +cur.tailUp.toFixed(2),
            };
        },
    };
    instances.set(containerId, api);
    if (typeof globalThis !== 'undefined') globalThis.__dog3dDebug = () => api.debugSnapshot();
    return api;
}
