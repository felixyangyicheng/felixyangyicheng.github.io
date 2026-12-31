// Rennes Métropole live traffic network — d3.js 2D map over REAL OpenStreetMap
// raster tiles (self-hosted vendor d3 UMD injected once, then globalThis.d3).
//
// v23: the floating polyline look is gone. A Web Mercator tile layer
// (tile.openstreetmap.org, same grid as d3.geoMercator) renders the actual
// street map of Rennes; one coloured SVG path per ODS road plus glowing
// vehicle dots are overlaid on the exact same projection, so the traffic
// data sits on real streets. The projection is FIXED to the tile-zoom-13
// world-pixel grid (≈ 1 px = 13 m at Rennes), which also means refreshing
// live data no longer rescales/jitters the whole map. The initial view is
// fitted to the road network so the whole Métropole is visible; subsequent
// refreshes preserve the user's pan and zoom.
//
// d3.zoom drives pan + wheel zoom: during the gesture the tile group is only
// transformed (slightly soft), on zoomend the tiles are rebuilt at the
// nearest integer zoom so they are crisp again. Double-click recenters on
// Rennes. Hover still shows the road tooltip; legend + © OSM attribution
// live in the Blazor component.
//
// Same entry points as before for the Blazor component: initTraffic3d /
// refreshTraffic3d / disposeTraffic3d + the window.__trafficNetDebug probe.

async function ensureD3() {
    if (globalThis.d3) return globalThis.d3;
    await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = new URL('./vendor/d3.v7.min.js', import.meta.url).href;
        s.onload = resolve;
        s.onerror = () => reject(new Error('d3 vendor failed to load'));
        document.head.appendChild(s);
    });
    return globalThis.d3;
}

const d3 = await ensureD3();

const LEVEL_COLORS = ['#5b6b85', '#2a9d8f', '#e9a23b', '#e63946', '#8e0e1c'];
const LEVEL_NAMES = ['Inconnu', 'Fluide', 'Chargé', 'Congestionné', 'Circulation impossible'];
// vehicle dots: fast = pale headlight white, heavy = amber, jammed = red
const DOT_COLORS = ['#9fb2cc', '#eaf4ff', '#ffc94d', '#ff5a4e', '#ff2d20'];
const TIME_WARP = 10;   // accelerate: one hour of traffic per 6 min of watch
const MAX_CARS = 1400;

// ---- tile basemap constants ----------------------------------------------
const TILE_URL = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const Z0 = 13;                                  // base world-pixel zoom of the projection
const WORLD0 = 256 * Math.pow(2, Z0);           // world size in projection px at Z0
const CENTER = [-1.6733, 48.1094];              // Rennes centre (place des Lices / Champs Libres)
const Z_MIN = 9, Z_MAX = 18;                    // clamped tile zoom range
const TILE_CAP = 200;                           // hard cap on <image> elements per rebuild
const FIT_PADDING = 28;                         // px around the fitted network

const instances = new Map();

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// equirectangular segment length in km — good enough at city scale
function geoKm(coords) {
    let km = 0;
    for (let i = 1; i < coords.length; i++) {
        const [x0, y0] = coords[i - 1], [x1, y1] = coords[i];
        const dx = (x1 - x0) * 111.320 * Math.cos(((y0 + y1) / 2) * Math.PI / 180);
        const dy = (y1 - y0) * 110.574;
        km += Math.hypot(dx, dy);
    }
    return km;
}

export function initTraffic3d(containerId, data, tipId) {
    if (instances.has(containerId)) {
        instances.get(containerId).refresh(data);
        return instances.get(containerId);
    }

    const container = document.getElementById(containerId);
    if (!container) return null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const svg = d3.select(container).append('svg')
        .attr('role', 'img')
        .attr('aria-label', 'Carte OpenStreetMap de Rennes avec le trafic routier en temps r\u00e9el, color\u00e9e selon la congestion');

    const zoomLayer = svg.append('g');
    const gTiles = zoomLayer.append('g');     // OSM raster street map (bottom)
    const gVeil = zoomLayer.append('g');     // dark veil so the neon roads stay readable
    const gHalo = zoomLayer.append('g');    // road glow underlay
    const gRoad = zoomLayer.append('g');    // road cores
    const gDot = zoomLayer.append('g');     // flowing vehicles (one path per colour)
    const gHit = zoomLayer.append('g');     // invisible wide strokes for hover

    for (const g of [gHalo, gRoad, gVeil]) {
        g.attr('fill', 'none').attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    }
    const veil = gVeil.append('rect').attr('fill', 'rgba(7,12,22,.34)').attr('pointer-events', 'none');
    const dotHalo = [];
    const dotCore = [];
    for (let lv = 0; lv < 5; lv++) {
        dotHalo.push(gDot.append('path').attr('fill', DOT_COLORS[lv]).attr('fill-opacity', 0.16).attr('d', 'M0 0').node());
        dotCore.push(gDot.append('path').attr('fill', DOT_COLORS[lv]).attr('fill-opacity', 0.95).attr('d', 'M0 0').node());
    }
    gDot.attr('opacity', reducedMotion ? 1 : 0);

    const tip = document.getElementById(tipId || 'cdl-traffic-tip');

    // ---- scene state -------------------------------------------------------
    let roads = [];      // { feat, km, kmh, level, meta, pts, cum, lenPx, node, dStr }
    let cars = [];       // { ri, t, dir, si }
    // FIXED projection: output px == Web Mercator world px at zoom Z0, so a
    // tile at zoom z covers exactly 256 * 2^(Z0-z) px and everything shares
    // one grid (d3.geoMercator raw is ln(tan(pi/4+phi/2)), same as slippy map)
    const projection = d3.geoMercator()
        .scale(WORLD0 / (2 * Math.PI))
        .translate([WORLD0 / 2, WORLD0 / 2]);
    const geoPath = d3.geoPath(projection);
    let curK = 1;        // current zoom scale (dots + strokes keep screen size)
    let pxPerKm = 40;
    let size = [0, 0];
    let first = true;
    let curZ = Z0;       // integer zoom the tile layer is currently built for
    let tilesLoaded = 0, tilesTotal = 0;

    // projection px of the map centre at Z0: the initial view translates so
    // CENTER lands in the middle of the stage at k = 1
    const cLon = CENTER[0], cLat = CENTER[1];
    const cx0 = (cLon + 180) / 360 * WORLD0;
    const cy0 = (1 - Math.log(Math.tan(Math.PI / 4 + cLat * Math.PI / 360)) / Math.PI) / 2 * WORLD0;

    function ingest(raw) {
        const list = (raw?.roads ?? []).filter(r => r.line && r.line.length >= 2);
        roads = list.map(r => {
            // open data occasionally contains NaN coordinates: a single bad
            // point poisons the pixel table (the old three.js code merely drew
            // one broken tube because its min/max comparisons skipped NaN)
            const valid = r.line.filter(c => c && isFinite(c[0]) && isFinite(c[1]));
            if (valid.length < 2) return null;
            const level = Math.min(4, Math.max(0, r.level | 0));
            return {
                meta: r,
                level,
                km: geoKm(valid),
                kmh: Math.min(130, Math.max(3, r.speed || 30)),
                // MUST be a Feature: a bare geometry makes d3's path/bounds
                // helpers return null and the road silently disappears
                feat: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: valid } },
                coords: valid,
                pts: [], cum: [], lenPx: 0, node: null, dStr: '',
            };
        }).filter(Boolean);
        // seed the traffic: jammed roads get more queued-looking dots, two
        // directions each, total capped so the page stays light
        cars = [];
        const seeds = [];
        for (let i = 0; i < roads.length; i++) {
            if (roads[i].km < 0.15) continue;
            const n = roads[i].level >= 3 ? 5 : roads[i].level === 2 ? 4 : 3;
            for (let k = 0; k < n; k++) seeds.push(i);
        }
        for (const ri of seeds) {
            if (cars.length >= MAX_CARS) break;
            cars.push({ ri, t: Math.random(), dir: cars.length % 2 === 0 ? 1 : -1, si: 0 });
        }
    }

    // ---- OSM tile layer ------------------------------------------------------
    // tiles are placed in Z0 world-px; the live d3.zoom transform on top of
    // zoomLayer does the panning/scaling, so this only reruns on zoomend
    function buildTiles(transform) {
        const z = Math.max(Z_MIN, Math.min(Z_MAX, Math.round(Z0 + Math.log2(transform.k))));
        curZ = z;
        const unit = 256 * Math.pow(2, Z0 - z);   // one tile edge in world-px
        const x0 = (0 - transform.x) / transform.k, x1 = (size[0] - transform.x) / transform.k;
        const y0 = (0 - transform.y) / transform.k, y1 = (size[1] - transform.y) / transform.k;
        let ix0 = Math.floor(x0 / unit), ix1 = Math.floor(x1 / unit);
        let iy0 = Math.floor(y0 / unit), iy1 = Math.floor(y1 / unit);
        // never build more than TILE_CAP tiles (huge zoom-outs, odd sizes)
        while ((ix1 - ix0 + 1) * (iy1 - iy0 + 1) > TILE_CAP) {
            if (ix1 - ix0 > iy1 - iy0) ix1--; else iy1--;
        }
        const n = Math.pow(2, z);
        const tiles = [];
        for (let iy = iy0; iy <= iy1; iy++) {
            if (iy < 0 || iy >= n) continue;      // polar clamping: no vertical wrap
            for (let ix = ix0; ix <= ix1; ix++) {
                const ixw = ((ix % n) + n) % n;   // horizontal wrap for endless panning
                tiles.push({ key: `${z}/${ix}/${iy}`, url: TILE_URL(z, ixw, iy), x: ix * unit, y: iy * unit, u: unit });
            }
        }
        tilesTotal = tiles.length;
        tilesLoaded = 0;
        gTiles.selectAll('image')
            .data(tiles, d => d.key)
            .join(
                enter => enter.append('image')
                    .attr('preserveAspectRatio', 'none')
                    .on('load', () => { tilesLoaded++; }),
                update => update,
                exit => exit.remove(),
            )
            .attr('x', d => d.x).attr('y', d => d.y)
            .attr('width', d => d.u).attr('height', d => d.u)
            .attr('href', d => d.url);
        veil.attr('x', 0).attr('y', 0).attr('width', WORLD0).attr('height', WORLD0);
    }

    // ---- data joins --------------------------------------------------------
    function drawRoads() {
        const join = (g) => g.selectAll('path')
            .data(roads, (_, i) => i)
            .join(
                enter => enter.append('path').attr('vector-effect', 'non-scaling-stroke'),
                update => update,
                exit => exit.remove(),
            );
        const paths = join(gRoad);
        paths.attr('stroke', d => LEVEL_COLORS[d.level])
            .attr('stroke-opacity', 0.95)
            .attr('stroke-width', d => 1.4 + d.level * 1.0)
            .each(function (d) { d.node = this; });
        join(gHalo)
            .attr('stroke', d => LEVEL_COLORS[d.level])
            .attr('stroke-opacity', d => d.level >= 3 ? 0.22 : 0.12)
            .attr('stroke-width', d => 7 + d.level * 3);
        const hit = join(gHit);
        hit.attr('stroke', 'transparent')
            .attr('stroke-width', 14)
            .attr('vector-effect', 'non-scaling-stroke')
            .style('cursor', 'pointer');
        hit.on('mouseover', (event, d) => {
                d.node.setAttribute('stroke-width', String(3.4 + d.level * 1.0));
                const c = LEVEL_COLORS[d.level];
                tip.innerHTML =
                    `<b>${escapeHtml(d.meta.name)}</b><br>` +
                    `<span style="color:${c}">${LEVEL_NAMES[d.level]}</span>` +
                    ` \u00b7 ${Math.round(d.meta.speed)} km/h (max ${d.meta.maxSpeed || '?'}) \u00b7 ${d.meta.count} tron\u00e7on(s)`;
                tip.style.opacity = '1';
                moveTip(event);
            })
            .on('mousemove', moveTip)
            .on('mouseout', (event, d) => {
                d.node.setAttribute('stroke-width', String(1.4 + d.level * 1.0));
                tip.style.opacity = '0';
            });
    }

    function moveTip(event) {
        const rect = container.getBoundingClientRect();
        const x = event.clientX - rect.left, y = event.clientY - rect.top;
        tip.style.left = Math.max(4, Math.min(rect.width - 250, x + 14)) + 'px';
        tip.style.top = Math.max(4, Math.min(rect.height - 70, y - 10)) + 'px';
    }

    // ---- layout / geometry --------------------------------------------------
    function fittedTransform() {
        const [w, h] = size;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const r of roads) {
            for (const [x, y] of r.pts) {
                if (!isFinite(x) || !isFinite(y)) continue;
                x0 = Math.min(x0, x); x1 = Math.max(x1, x);
                y0 = Math.min(y0, y); y1 = Math.max(y1, y);
            }
        }
        if (!isFinite(x0) || !(x1 > x0) || !(y1 > y0)) {
            return d3.zoomIdentity.translate(w / 2 - cx0, h / 2 - cy0);
        }
        const k = Math.max(0.08, Math.min(1.5,
            (w - FIT_PADDING * 2) / (x1 - x0),
            (h - FIT_PADDING * 2) / (y1 - y0)));
        return d3.zoomIdentity
            .translate(w / 2 - k * (x0 + x1) / 2, h / 2 - k * (y0 + y1) / 2)
            .scale(k);
    }

    function layout() {
        const w = container.clientWidth, h = container.clientHeight;
        if (!w || !h) return;
        size = [w, h];
        // An SVG without width/height attributes keeps its intrinsic 300x150
        // viewport even when CSS says 100%. Set the drawing buffer explicitly;
        // otherwise the map is cropped to that small default rectangle.
        svg.attr('width', w).attr('height', h);

        // pixel polylines + arc-length tables (projection is fixed, so live
        // data refreshes never move the basemap or rescale the scene)
        if (roads.length) {
            for (const r of roads) {
                r.pts = r.coords.map(c => projection(c) || [0, 0]);
                r.cum = [0];
                for (let i = 1; i < r.pts.length; i++) {
                    r.cum.push(r.cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
                }
                r.lenPx = r.cum[r.cum.length - 1];
                r.dStr = geoPath(r.feat);
            }
            // pixels per km at the map centre (Mercator local scale)
            const d = 0.0002;
            const p1 = projection(CENTER), p2 = projection([CENTER[0] + d, CENTER[1]]);
            const km = 111.320 * Math.cos(cLat * Math.PI / 180) * d;
            pxPerKm = Math.abs(p2[0] - p1[0]) / Math.max(km, 1e-9);
        }

        drawRoads();
        gRoad.selectAll('path').attr('d', d => d.dStr);
        gHalo.selectAll('path').attr('d', d => d.dStr);
        gHit.selectAll('path').attr('d', d => d.dStr);

        if (first) {
            // Fit all road geometry once. A fixed z13 view only shows the
            // centre of the Métropole on a normal laptop-sized stage.
            svg.call(zoom.transform, fittedTransform());
        }
        buildTiles(d3.zoomTransform(svg.node()));

        if (first && !reducedMotion) introDraw();
        first = false;
        renderDots();
    }

    // signature d3 entrance: roads draw themselves in, then vehicles appear
    function introDraw() {
        gRoad.selectAll('path').each(function (_, d) {
            const L = this.getTotalLength() || 1;
            d3.select(this)
                .attr('stroke-dasharray', `${L} ${L + 2}`)
                .attr('stroke-dashoffset', L)
                .transition().delay(d => (d.pts[0]?.[1] ?? 0) / (size[1] || 1) * 500).duration(750)
                .attr('stroke-dashoffset', 0);
        });
        gRoad.selectAll('path')
            .transition().delay(1400).duration(1).attr('stroke-dasharray', null);
        gDot.transition().delay(650).duration(600).attr('opacity', 1);
    }

    // point at fraction t along road r, using its arc-length table
    function pointAt(r, t) {
        const target = Math.max(0, Math.min(1, t)) * r.lenPx;
        let i = 1;
        const c = r.cum;
        // start near the previous segment index when moving forward
        for (; i < c.length - 1 && c[i] < target; i++);
        const s0 = c[i - 1], s1 = c[i];
        const f = s1 > s0 ? (target - s0) / (s1 - s0) : 0;
        const p0 = r.pts[i - 1], p1 = r.pts[i];
        return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f];
    }

    function renderDots() {
        if (!cars.length) return;
        const rCore = 2.3 / curK, rHalo = 6 / curK;
        const acc = [[], [], [], [], []];
        for (const q of cars) {
            const r = roads[q.ri];
            if (!r || r.lenPx < 2) continue;
            acc[r.level].push(pointAt(r, q.t));
        }
        for (let lv = 0; lv < 5; lv++) {
            const a = acc[lv];
            if (!a.length) { dotCore[lv].setAttribute('d', 'M0 0'); dotHalo[lv].setAttribute('d', 'M0 0'); continue; }
            let dC = '', dH = '';
            for (const [x, y] of a) {
                dC += `M${(x - rCore).toFixed(1)} ${y.toFixed(1)}a${rCore.toFixed(1)} ${rCore.toFixed(1)} 0 1 0 ${(2 * rCore).toFixed(1)} 0a${rCore.toFixed(1)} ${rCore.toFixed(1)} 0 1 0 ${(-2 * rCore).toFixed(1)} 0`;
                dH += `M${(x - rHalo).toFixed(1)} ${y.toFixed(1)}a${rHalo.toFixed(1)} ${rHalo.toFixed(1)} 0 1 0 ${(2 * rHalo).toFixed(1)} 0a${rHalo.toFixed(1)} ${rHalo.toFixed(1)} 0 1 0 ${(-2 * rHalo).toFixed(1)} 0`;
            }
            dotCore[lv].setAttribute('d', dC);
            dotHalo[lv].setAttribute('d', dH);
        }
    }

    // ---- interaction: d3.zoom ----------------------------------------------
    const zoom = d3.zoom().scaleExtent([0.05, 32])
        .on('zoom', (event) => {
            curK = event.transform.k;
            zoomLayer.attr('transform', event.transform);
            renderDots(); // dots keep their on-screen size
        })
        .on('end', (event) => {
            // gesture finished: rebuild tiles at the nearest crisp zoom
            buildTiles(event.transform);
        });
    svg.call(zoom);
    svg.on('dblclick.zoom', () => {
        // Double-click resets to the complete network, not a cropped z13 view.
        const t0 = fittedTransform();
        svg.transition().duration(650).ease(d3.easeCubicOut).call(zoom.transform, t0);
    });

    // ---- animation loop -----------------------------------------------------
    let timer = null;
    let lastElapsed = 0;
    function startTimer() {
        if (reducedMotion || timer) return;
        timer = d3.timer((elapsed) => {
            if (!document.body.contains(container)) { dispose(); return; }
            const dt = Math.min(0.1, (elapsed - lastElapsed) / 1000);
            lastElapsed = elapsed;
            if (document.hidden || !cars.length) return;
            for (const q of cars) {
                const r = roads[q.ri];
                if (!r || r.lenPx < 2) continue;
                const vpx = (r.kmh / 3600) * TIME_WARP * pxPerKm;
                q.t += (vpx * dt * q.dir) / r.lenPx;
                q.t -= Math.floor(q.t);
            }
            renderDots();
        });
    }

    // ---- resize --------------------------------------------------------------
    const ro = new ResizeObserver(() => layout());
    ro.observe(container);

    function dispose() {
        timer?.stop();
        ro.disconnect();
        svg.on('.zoom', null);
        gHit.selectAll('path').on('mouseover', null).on('mousemove', null).on('mouseout', null);
        svg.remove();
        instances.delete(containerId);
        if (!instances.size && globalThis.__trafficNetDebug) delete globalThis.__trafficNetDebug;
    }

    function refresh(newData) {
        const wasFirst = first;
        first = false;
        ingest(newData);
        first = wasFirst;   // intro animation stays owned by the very first paint
        layout();
    }

    ingest(data);
    layout();
    if (reducedMotion) {
        gDot.attr('opacity', 1);
        renderDots();
    } else {
        startTimer();
    }

    const api = {
        refresh,
        // tiny acceptance probe (console / CDP): are the vehicles flowing AND
        // is the real basemap on screen?
        debugSnapshot() {
            const q = cars[0];
            const r = q && roads[q.ri];
            const p = r ? pointAt(r, q.t) : [0, 0];
            const bad = cars.filter(c => !isFinite(c.t)).length;
            const badR = roads.filter(rd => !isFinite(rd.lenPx)).length;
            return { dots: cars.length, roads: roads.length, p0: [p[0], p[1], 0], t0: q ? +q.t.toFixed(4) : 0,
                tileZ: curZ, tiles: tilesTotal, tilesLoaded, k: +curK.toFixed(3),
                diag: { bad, badR, pxPerKm: +pxPerKm.toFixed(2), r0len: r ? +r.lenPx.toFixed(2) : null,
                    r0kmh: r ? r.kmh : null, size } };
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
