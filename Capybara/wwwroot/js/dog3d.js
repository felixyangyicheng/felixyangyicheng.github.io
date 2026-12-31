// Home page low-poly dog that MORPHS through six real breeds on a loop.
// On every card flip the dog's proportions, ears, tail, coat colours AND the
// signboard's breed name all crossfade to the next breed — the 3D model
// itself becomes the breed printed on the card.
//
// v22: organic ellipsoid/cone build instead of plain boxes — rounded torso,
// two-part legs with paws, sloped backs (shepherd), tucked loins (dobermann),
// cone erect ears vs flat droppers, muzzle masks, screw/curl tails, jowl
// wrinkles (bulldog), poodle pom-poms. v22 adds breed-specific facial
// markings, a mouth and inner ears.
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
// len/hi/wid: torso; leg: leg length; head/snout: skull + muzzle;
// floppy 0..1: erect -> pendulous ears; earPoint: cone sharpness of erect ears;
// tailUp: +raised / -drooping; tailCurl: bend of the second tail segment;
// back: + sloping croup (shepherd) / - high rump; tuck: greyhound-style loin;
// muzzleDark: dark mask over the snout; tailTip: white flag-tail tip;
// saddle: dark blanket patch on the back; tuft: poodle pom-poms; jowl: wrinkle brows.
// blaze: white facial stripe; points: tan cheeks/muzzle; earInner: pink inner ear;
// chest: pale chest patch; brow: expressive brow ridge.
const PRESETS = [
    {
        name: 'Beagle',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0009_beagle_0.jpg?itok=A9ABvwqS',
        fur: 0xf2efe6, dark: 0x7a5233, collar: 0xe63946,
        len: 1.02, hi: 0.60, wid: 0.50, leg: 0.46, legThk: 0.19,
        head: 0.52, snout: 0.36, snoutH: 0.18, neck: 0.06,
        floppy: 1, earLen: 0.46, earPoint: 0.15,
        tailLen: 0.42, tailThk: 0.10, tailUp: 1.0, tailCurl: 0.1, tailTip: 1,
        saddle: 0.45, tuft: 0, back: 0, tuck: 0, muzzleDark: 0.3, jowl: 0,
        blaze: 1, points: 0, earInner: 0.35, chest: 0.8, brow: 0.25,
    },
    {
        name: 'Teckel à poil long',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0038_dachshund_long_standard.jpg?itok=D-Eiw12p',
        fur: 0xa85c28, dark: 0x6e3a15, collar: 0x2a9d8f,
        len: 1.72, hi: 0.48, wid: 0.42, leg: 0.27, legThk: 0.14,
        head: 0.42, snout: 0.36, snoutH: 0.15, neck: 0.05,
        floppy: 1, earLen: 0.52, earPoint: 0.2,
        tailLen: 0.60, tailThk: 0.10, tailUp: 0.1, tailCurl: 0, tailTip: 0,
        saddle: 0, tuft: 0, back: 0.1, tuck: 0, muzzleDark: 0.15, jowl: 0,
        blaze: 0.35, points: 0.2, earInner: 0.45, chest: 0.25, brow: 0.2,
    },
    {
        name: 'Berger allemand',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0053_german_shepherd.jpg?itok=3Zyuyp5b',
        fur: 0xc89a5b, dark: 0x2b2b2b, collar: 0xe63946,
        len: 1.18, hi: 0.72, wid: 0.50, leg: 0.62, legThk: 0.18,
        head: 0.52, snout: 0.42, snoutH: 0.19, neck: 0.08,
        floppy: 0, earLen: 0.36, earPoint: 0.95,
        tailLen: 0.58, tailThk: 0.12, tailUp: -0.5, tailCurl: 0.35, tailTip: 0,
        saddle: 1, tuft: 0, back: 1, tuck: 0.2, muzzleDark: 1, jowl: 0,
        blaze: 0, points: 0.85, earInner: 0.15, chest: 0.15, brow: 0.65,
    },
    {
        name: 'Bouledogue français',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0051_french_bulldog.jpg?itok=FC_LO6Tx',
        fur: 0xe8d7ba, dark: 0x2a2a2a, collar: 0x8e0e1c,
        len: 0.82, hi: 0.58, wid: 0.62, leg: 0.30, legThk: 0.24,
        head: 0.62, snout: 0.10, snoutH: 0.20, neck: 0.14,
        floppy: 0, earLen: 0.36, earPoint: 0.6,
        tailLen: 0.08, tailThk: 0.10, tailUp: 0.6, tailCurl: 0.9, tailTip: 0,
        saddle: 0.3, tuft: 0, back: -0.2, tuck: 0, muzzleDark: 1, jowl: 1,
        blaze: 0, points: 0, earInner: 0.55, chest: 0.35, brow: 0.8,
    },
    {
        name: 'Caniche Standard',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0097_poodle_standard.jpg?itok=7Chknwde',
        fur: 0xdad6de, dark: 0xc4bccb, collar: 0x33a0c4,
        len: 0.92, hi: 0.62, wid: 0.42, leg: 0.70, legThk: 0.12,
        head: 0.44, snout: 0.36, snoutH: 0.13, neck: 0.18,
        floppy: 1, earLen: 0.52, earPoint: 0.15,
        tailLen: 0.26, tailThk: 0.08, tailUp: 1.15, tailCurl: 1, tailTip: 0,
        saddle: 0, tuft: 1, back: 0, tuck: 0.3, muzzleDark: 0.2, jowl: 0,
        blaze: 0, points: 0, earInner: 0.7, chest: 0.15, brow: 0.15,
    },
    {
        name: 'Dobermann',
        thumb: 'https://www.purina.fr/sites/default/files/styles/nppe_breed_selector_500/public/2021-02/BREED%20Hero_0046_doberman.jpg?itok=iJFRft5z',
        fur: 0x8a5a2b, dark: 0x211e1c, collar: 0xe63946,
        len: 1.10, hi: 0.70, wid: 0.44, leg: 0.66, legThk: 0.15,
        head: 0.48, snout: 0.34, snoutH: 0.15, neck: 0.12,
        floppy: 0.15, earLen: 0.32, earPoint: 1,
        tailLen: 0.12, tailThk: 0.08, tailUp: 1.05, tailCurl: 0.2, tailTip: 0,
        saddle: 1, tuft: 0, back: 0, tuck: 1, muzzleDark: 0.15, jowl: 0,
        blaze: 0, points: 1, earInner: 0.1, chest: 0.45, brow: 0.55,
    },
];

const SPEC_KEYS = ['len', 'hi', 'wid', 'leg', 'legThk', 'head', 'snout', 'snoutH',
    'neck', 'floppy', 'earLen', 'earPoint', 'tailLen', 'tailThk', 'tailUp', 'tailCurl',
    'tailTip', 'saddle', 'tuft', 'back', 'tuck', 'muzzleDark', 'jowl',
    'blaze', 'points', 'earInner', 'chest', 'brow'];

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

    scene.add(new THREE.HemisphereLight(0xbfd7f0, 0x8f7a5a, 1.15));
    const key = new THREE.DirectionalLight(0xfff2e0, 2.1);
    key.position.set(4, 6, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ec9ff, 1.25);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    // shared materials, recoloured by the live morph (smooth = organic look)
    const std = (hex, rough = 0.68) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.02 });
    const furMat = std(PRESETS[0].fur);
    const darkMat = std(PRESETS[0].dark);
    const muzzleMat = std(PRESETS[0].fur);
    const tipMat = std(PRESETS[0].fur);
    const markingMat = std(0xf4f2ee);
    const pointMat = std(0x8a5a2b);
    const innerEarMat = std(0xc98282, 0.82);
    const collarMat = std(PRESETS[0].collar);
    const noseMat = std(0x1a1a1a, 0.4);
    const eyeMat = std(0x14100e, 0.35);
    const glossMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const ball = new THREE.SphereGeometry(0.5, 22, 16);
    const cone = new THREE.ConeGeometry(0.5, 1, 10);
    const box = new THREE.BoxGeometry(1, 1, 1);

    const dog = new THREE.Group();

    // torso: rump + barrel + chest ellipsoids (spine slope via `back`)
    const rump = new THREE.Mesh(ball, furMat);
    const body = new THREE.Mesh(ball, furMat);
    const chestBall = new THREE.Mesh(ball, furMat);
    const belly = new THREE.Mesh(ball, furMat);
    const withers = new THREE.Mesh(ball, furMat);
    dog.add(rump, body, chestBall, belly, withers);

    // dark saddle blanket following the topline
    const saddle = new THREE.Mesh(ball, darkMat);
    dog.add(saddle);

    // head assembly
    const headG = new THREE.Group();
    const skull = new THREE.Mesh(ball, furMat);
    const brow = new THREE.Mesh(ball, darkMat);       // bulldog wrinkle band
    const stopNub = new THREE.Mesh(ball, furMat);     // brow stop (bulldog overhang)
    const snoutM = new THREE.Mesh(ball, muzzleMat);
    const jaw = new THREE.Mesh(ball, muzzleMat);
    const nose = new THREE.Mesh(ball, noseMat);
    const skullTuft = new THREE.Mesh(ball, furMat);   // poodle top-knot
    const blaze = new THREE.Mesh(ball, markingMat);   // beagle/white facial stripe
    const chestPatch = new THREE.Mesh(ball, markingMat);
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 6, 20, Math.PI), noseMat);
    headG.add(skull, brow, stopNub, snoutM, jaw, nose, skullTuft, blaze, mouth);
    dog.add(chestPatch);

    const eyes = [], glints = [], ears = [], pointMeshes = [], browRidges = [];
    [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(ball, eyeMat);
        eye.userData.side = side;
        eyes.push(eye);
        headG.add(eye);
        const gl = new THREE.Mesh(ball, glossMat);
        gl.userData.side = side;
        glints.push(gl);
        headG.add(gl);
        const point = new THREE.Mesh(ball, pointMat);
        point.userData.side = side;
        pointMeshes.push(point);
        headG.add(point);
        const browRidge = new THREE.Mesh(ball, darkMat);
        browRidge.userData.side = side;
        browRidges.push(browRidge);
        headG.add(browRidge);
        const ear = new THREE.Mesh(cone, darkMat);
        ear.userData.side = side;
        ears.push(ear);
        headG.add(ear);
        const innerEar = new THREE.Mesh(ball, innerEarMat);
        innerEar.userData.side = side;
        innerEar.scale.setScalar(0.001);
        headG.add(innerEar);
        ear.userData.inner = innerEar;
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 24), collarMat);
    collar.rotation.y = Math.PI / 2;
    headG.add(collar);
    const neckBall = new THREE.Mesh(ball, furMat);
    dog.add(neckBall, headG);

    // legs: thigh + shin + paw per leg (12 soft parts)
    const legParts = [];
    const LEG_SIGN = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [fx, sz] of LEG_SIGN) {
        const thigh = new THREE.Mesh(ball, furMat);
        const shin = new THREE.Mesh(ball, furMat);
        const paw = new THREE.Mesh(ball, furMat);
        const tuft = new THREE.Mesh(ball, furMat);    // poodle ankle pompom
        thigh.userData.fx = fx; thigh.userData.sz = sz;
        shin.userData.fx = fx; shin.userData.sz = sz;
        paw.userData.fx = fx; paw.userData.sz = sz;
        tuft.userData.fx = fx; tuft.userData.sz = sz;
        legParts.push({ thigh, shin, paw, tuft });
        dog.add(thigh, shin, paw, tuft);
    }

    // tail: base segment + curl segment + tip (flag or pom)
    const tailPivot = new THREE.Group();
    const tail1 = new THREE.Mesh(cone, darkMat);
    const tail2 = new THREE.Mesh(cone, darkMat);
    const tailTipBall = new THREE.Mesh(ball, tipMat);
    const tailTuft = new THREE.Mesh(ball, furMat);
    tailPivot.add(tail1, tail2, tailTipBall, tailTuft);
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
    const WHITE = new THREE.Color(0xf4f2ee);
    let cardIndex = 0;

    const _fur = PRESETS.map(p => new THREE.Color(p.fur));
    const _drk = PRESETS.map(p => new THREE.Color(p.dark));
    const _cll = PRESETS.map(p => new THREE.Color(p.collar));
    const POINTS = PRESETS.map(p => new THREE.Color(p.points > 0.5 ? 0xb87835 : p.fur));
    let curPoints = new THREE.Color(POINTS[0]);

    function applySpec(s) {
        // topline heights: `back` slopes the spine (shepherd croup down)
        const hipY = s.leg + s.hi * (0.52 - 0.11 * s.back);
        const chestY = s.leg + s.hi * (0.60 + 0.05 * s.back);
        const midY = (hipY + chestY) / 2;
        const spineTilt = Math.atan2(chestY - hipY, s.len * 0.85);

        rump.scale.set(s.hi * 0.46, s.hi * 0.50, s.wid * 0.48);
        rump.position.set(-s.len * 0.40, hipY + s.hi * 0.02, 0);
        body.scale.set(s.len * 0.80, s.hi * 0.80, s.wid * 0.74);
        body.position.set(-s.len * 0.02, midY, 0);
        body.rotation.z = spineTilt;
        chestBall.scale.set(s.hi * 0.46, s.hi * 0.52, s.wid * 0.5);
        chestBall.position.set(s.len * 0.38, chestY - s.hi * 0.02, 0);
        belly.scale.set(s.len * 0.62, s.hi * 0.34 * (1 - s.tuck * 0.35), s.wid * 0.6);
        belly.position.set(-s.len * 0.04, midY - s.hi * (0.36 - s.tuck * 0.12), 0);
        withers.scale.set(s.hi * 0.30, s.hi * 0.26, s.wid * 0.42);
        withers.position.set(s.len * 0.30, chestY + s.hi * 0.30, 0);

        saddle.scale.set(s.len * 0.55, s.hi * 0.16 * Math.max(s.saddle, 0.004), s.wid * 0.78);
        saddle.position.set(-s.len * 0.10, midY + s.hi * 0.62, 0);
        saddle.rotation.z = spineTilt;

        neckBall.scale.set(s.hi * 0.26, s.hi * 0.42, s.wid * 0.34);
        neckBall.position.set(s.len * 0.44, chestY + s.hi * 0.42, 0);
        neckBall.rotation.z = -0.5 - 0.25 * s.neck;

        headG.position.set(s.len * 0.52 + s.head * 0.16, chestY + s.hi * 0.55 + s.neck * 1.6, 0);
        skull.scale.set(s.head * 0.98, s.head * 0.9, s.head * 0.92);
        skull.position.set(0, s.head * 0.1, 0);

        // muzzle: tapered ellipsoid + under-jaw; colour morphs to the mask
        snoutM.scale.set(s.snout * 0.95, s.snoutH, s.head * 0.44);
        snoutM.position.set(s.head * 0.44 + s.snout * 0.42, -s.head * 0.06, 0);
        jaw.scale.set(s.snout * 0.7, s.snoutH * 0.5, s.head * 0.34);
        jaw.position.set(s.head * 0.42 + s.snout * 0.3, -s.head * 0.06 - s.snoutH * 0.6, 0);
        nose.scale.setScalar(s.head * 0.11 + s.snoutH * 0.1);
        nose.position.set(s.head * 0.44 + s.snout * 0.9, -s.head * 0.02, 0);

        // brow wrinkle band + stop (bulldog), invisible for the rest
        brow.scale.set(s.head * 0.95, s.jowl * s.head * 0.2 + 0.001, s.head * 0.98);
        brow.position.set(s.head * 0.12, s.head * 0.32, 0);
        stopNub.scale.set(s.jowl * s.head * 0.4 + 0.001, s.jowl * s.head * 0.28 + 0.001, s.head * 0.6);
        stopNub.position.set(s.head * 0.42, s.head * 0.18, 0);

        // facial markings are separate shallow ellipsoids, not a texture:
        // they morph with the breed and stay visible from the camera side.
        blaze.scale.set(s.head * 0.16 * Math.max(s.blaze, 0.001), s.head * 0.62 * Math.max(s.blaze, 0.001), s.head * 0.10);
        blaze.position.set(s.head * 0.43, s.head * 0.18, 0);
        const mouthScale = Math.max(0.001, s.snout * 0.52);
        mouth.scale.set(mouthScale, mouthScale * 0.52, mouthScale);
        mouth.position.set(s.head * 0.44 + s.snout * 0.72, -s.head * 0.10 - s.snoutH * 0.42, 0);
        mouth.rotation.set(0, Math.PI / 2, Math.PI);
        chestPatch.scale.set(s.hi * 0.22 * Math.max(s.chest, 0.001), s.hi * 0.42 * Math.max(s.chest, 0.001), s.wid * 0.30);
        chestPatch.position.set(s.len * 0.50, chestY - s.hi * 0.16, 0);

        for (let i = 0; i < 2; i++) {
            const side = eyes[i].userData.side;
            eyes[i].scale.setScalar(s.head * 0.16);
            eyes[i].position.set(s.head * 0.34, s.head * 0.16, s.head * 0.30 * side);
            glints[i].scale.setScalar(s.head * 0.05);
            glints[i].position.set(s.head * 0.40, s.head * 0.21, s.head * 0.33 * side);

            // cheek/tan points on the muzzle and above the eyes
            // (small ellipsoids keep the morph inexpensive and smooth).
            const point = pointMeshes[i];
            point.scale.set(s.head * 0.20 * Math.max(s.points, 0.001), s.head * 0.17 * Math.max(s.points, 0.001), s.head * 0.12);
            point.position.set(s.head * 0.40, -s.head * 0.02, s.head * 0.23 * side);
            const browRidge = browRidges[i];
            browRidge.scale.set(s.head * 0.22, s.head * 0.07 * Math.max(s.brow, 0.001), s.head * 0.12);
            browRidge.position.set(s.head * 0.30, s.head * 0.31, s.head * 0.22 * side);

            // cone ear: erect sharp (earPoint) vs flat pendulous (floppy)
            const ear = ears[i];
            const flat = 0.14 + (1 - s.floppy) * 0.1 + s.earPoint * 0.1;
            ear.scale.set(s.head * (0.20 + 0.22 * s.earPoint + 0.1 * s.floppy), s.earLen,
                s.head * flat + (s.floppy > 0.5 ? 0.02 : 0));
            ear.position.set(-s.head * 0.06, s.head * (0.42 - 0.30 * s.floppy), s.head * (0.30 + 0.16 * s.floppy) * side);
            // quadratic droop curve: erect cones stay up, floppy ones point
            // nearly straight down along the cheeks (hound/poodle look)
            ear.rotation.x = side * (0.18 + s.floppy * s.floppy * 3.0);
            ear.rotation.z = -side * (0.12 + (1 - s.floppy) * (0.15 + 0.25 * s.earPoint));
            const innerEar = ear.userData.inner;
            innerEar.scale.set(s.head * 0.10 * Math.max(s.earInner, 0.001), s.earLen * 0.48, s.head * 0.035);
            innerEar.position.copy(ear.position);
            innerEar.position.y -= s.earLen * 0.12;
            innerEar.position.z += side * s.head * 0.045;
            innerEar.rotation.copy(ear.rotation);
        }
        const cr = (s.head * 0.42 + s.neck * 0.15) / 0.27;
        collar.scale.setScalar(Math.max(0.05, cr));
        collar.position.set(-s.head * 0.18, -s.head * 0.52 - s.neck * 0.6, 0);

        const ts = 0.001 + s.tuft * 0.40;
        skullTuft.scale.setScalar(ts);
        skullTuft.position.set(-s.head * 0.1, s.head * 0.72, 0);

        // legs: two soft segments + paw, angled forward/back per pair
        for (let i = 0; i < 4; i++) {
            const { thigh, shin, paw, tuft } = legParts[i];
            const fx = thigh.userData.fx, sz = thigh.userData.sz;
            const ax = fx > 0 ? s.len * 0.36 : -s.len * 0.42;
            const az = sz * s.wid * 0.3;
            const thk = s.legThk;
            const top = fx > 0 ? chestY - s.hi * 0.12 : hipY + s.hi * 0.06;
            thigh.scale.set(thk, s.leg * 0.55, thk);
            thigh.position.set(ax, top - s.leg * 0.26, az);
            shin.scale.set(thk * 0.82, s.leg * 0.5, thk * 0.82);
            shin.position.set(ax + (fx > 0 ? 0.02 : -0.02), top - s.leg * 0.76, az);
            paw.scale.set(thk * 1.15, thk * 0.6, thk * 1.25);
            paw.position.set(ax + (fx > 0 ? 0.06 : -0.02), thk * 0.34, az);
            tuft.scale.setScalar(0.001 + s.tuft * 0.17);
            tuft.position.set(ax, top - s.leg * 0.62, az);
            thigh.userData.baseY = top - s.leg * 0.26;
            thigh.userData.ax = ax; thigh.userData.az = az;
        }

        // tail: two cone segments laid out flat under the pivot (flat, not
        // nested — nested cones would inherit each other's non-uniform scale)
        tailPivot.position.set(-s.len * 0.52, hipY + s.hi * 0.34, 0);
        const L1 = s.tailLen * 0.62, L2 = s.tailLen * 0.5;
        const up = s.tailUp;
        const d1x = -Math.cos(up), d1y = Math.sin(up);
        const a2 = Math.PI / 2 - up + s.tailCurl * 1.6;
        const d2x = -Math.sin(a2), d2y = Math.cos(a2);
        tail1.scale.set(s.tailThk, L1, s.tailThk);
        tail1.rotation.z = Math.PI / 2 - up;
        tail1.position.set(d1x * L1 * 0.5, d1y * L1 * 0.5, 0);
        const e1x = d1x * L1, e1y = d1y * L1;
        tail2.scale.set(s.tailThk * 0.8, L2, s.tailThk * 0.8);
        tail2.rotation.z = a2;
        tail2.position.set(e1x + d2x * L2 * 0.5, e1y + d2y * L2 * 0.5, 0);
        const e2x = e1x + d2x * L2, e2y = e1y + d2y * L2;
        tailTipBall.scale.setScalar(0.001 + s.tailTip * 0.14 + s.tuft * 0.16);
        tailTipBall.position.set(e2x, e2y, 0);
        tailTuft.scale.setScalar(0.001 + s.tuft * 0.13);
        tailTuft.position.set(e1x * 0.8, e1y * 0.8, 0);

        shadow.scale.set(s.len * 0.9 + 0.4, s.wid * 1.0 + 0.5, 1);

        furMat.color.copy(curFur);
        darkMat.color.copy(curDark);
        collarMat.color.copy(curCollar);
        muzzleMat.color.copy(curFur).lerp(curDark, s.muzzleDark);
        tipMat.color.copy(curFur).lerp(WHITE, s.tailTip);
        markingMat.color.copy(curFur).lerp(WHITE, 0.82);
        pointMat.color.copy(curPoints);
    }

    function chaseTarget(dt) {
        const p = PRESETS[cardIndex];
        const a = 1 - Math.exp(-6 * dt);   // smooth ~0.5 s settle
        for (const k of SPEC_KEYS) cur[k] += (p[k] - cur[k]) * a;
        curFur.lerp(_fur[cardIndex], a);
        curDark.lerp(_drk[cardIndex], a);
        curCollar.lerp(_cll[cardIndex], a);
        curPoints.lerp(POINTS[cardIndex], a);
    }

    // ---- breed card on a stand, next to the dog ----------------------------
    let cardCtx = null, cardTexture = null;
    const cardGroup = new THREE.Group();
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W; canvas.height = CARD_H;
    cardCtx = canvas.getContext('2d');
    cardTexture = new THREE.CanvasTexture(canvas);
    cardTexture.colorSpace = THREE.SRGBColorSpace;
    const card = new THREE.Mesh(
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

        switchTimer += dt;
        if (switchTimer > 4 && flipPhase === 'idle') { switchTimer = 0; nextBreed(); }
        if (flipPhase === 'flip') {
            flipT += dt / 0.7;
            const p = Math.min(flipT, 1);
            // full 2PI turn per flip: the face shown at rest is ALWAYS the
            // printed one; the texture swaps mid-flip when edge-on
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
        tailPivot.rotation.x = Math.sin(t * (wag * 0.5)) * 0.12;

        const breathe = Math.sin(t * 2.2) * 0.02;
        body.scale.y *= 1 + breathe;
        belly.scale.y *= 1 + breathe;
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

        for (let i = 0; i < 4; i++) {
            const { thigh, shin, paw } = legParts[i];
            const gait = excitement > 0.05 ? 9 : 2.2;
            const amp = excitement > 0.05 ? 0.12 : 0.03;
            const sw = Math.sin(t * gait + (i % 2) * Math.PI) * amp;
            thigh.rotation.x = sw;
            shin.rotation.x = sw * 0.6;
            // paws stay on the ground: nudge with the swing
            paw.position.x = (thigh.userData.ax || 0) + (thigh.userData.fx > 0 ? 0.06 : -0.02) + sw * 0.1;
        }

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
                earPoint: +cur.earPoint.toFixed(2),
                tailUp: +cur.tailUp.toFixed(2),
                back: +cur.back.toFixed(2),
                tuck: +cur.tuck.toFixed(2),
            };
        },
    };
    instances.set(containerId, api);
    if (typeof globalThis !== 'undefined') globalThis.__dog3dDebug = () => api.debugSnapshot();
    return api;
}
