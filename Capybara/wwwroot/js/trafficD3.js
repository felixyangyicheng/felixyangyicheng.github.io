// Rennes Métropole live traffic network as a 2D animated map — d3.js,
// self-hosted vendor (UMD script injected once, then used as globalThis.d3).
//
// One SVG path per road, projected with d3.geoMercator().fitExtent():
// colour = congestion level, stroke = importance; glowing vehicle dots flow
// along the polylines at the road's real average speed (time-warped), so
// congested axes visibly crawl while fluid ones glide. d3.zoom drives pan +
// wheel zoom (double-click = recenter), hover shows the road tooltip.
//
// Same entry points as the old three.js module so the Blazor component is
// unchanged apart from the file name: initTraffic3d / refreshTraffic3d /
// disposeTraffic3d, plus the window.__trafficNetDebug acceptance probe.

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
        .attr('aria-label', 'R\u00e9seau routier de Rennes M\u00e9tropole en temps r\u00e9el, carte anim\u00e9e color\u00e9e selon la congestion');

    const zoomLayer = svg.append('g');
    const gGeo = zoomLayer.append('g');     // faint graticule (map texture)
    const gHalo = zoomLayer.append('g');    // road glow underlay
    const gRoad = zoomLayer.append('g');    // road cores
    const gDot = zoomLayer.append('g');     // flowing vehicles (one path per colour)
    const gHit = zoomLayer.append('g');     // invisible wide strokes for hover

    for (const g of [gHalo, gRoad, gGeo]) {
        g.attr('fill', 'none').attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    }
    gGeo.attr('stroke', 'rgba(140,170,210,.10)').attr('stroke-width', 1)
        .selectAll('path').attr('vector-effect', 'non-scaling-stroke');
    const dotHalo = [];
    const dotCore = [];
    for (let lv = 0; lv < 5; lv++) {
        dotHalo.push(gDot.append('path').attr('fill', DOT_COLORS[lv]).attr('fill-opacity', 0.16).attr('d', 'M0 0').node());
        dotCore.push(gDot.append('path').attr('fill', DOT_COLORS[lv]).attr('fill-opacity', 0.95).attr('d', 'M0 0').node());
    }
    gDot.attr('opacity', reducedMotion ? 1 : 0);

    const tip = document.getElementById(tipId || 'cdl-traffic-tip');

    // ---- scene state -------------------------------------------------------
    let roads = [];      // { feat, km, kmh, level, meta, pts, cum, lenPx, node }
    let cars = [];       // { ri, t, dir, si }
    let projection = d3.geoMercator();
    let geoPath = d3.geoPath(projection);
    let curK = 1;        // current zoom scale (dots keep screen size)
    let pxPerKm = 40;
    let size = [0, 0];
    let first = true;

    function ingest(raw) {
        const list = (raw?.roads ?? []).filter(r => r.line && r.line.length >= 2);
        roads = list.map(r => {
            // open data occasionally contains NaN coordinates: a single bad
            // point poisons d3.geoBounds -> fitExtent -> the WHOLE projection,
            // freezing the map (the old three.js code merely drew one broken
            // tube because its min/max comparisons skipped NaN silently)
            const valid = r.line.filter(c => c && isFinite(c[0]) && isFinite(c[1]));
            if (valid.length < 2) return null;
            const level = Math.min(4, Math.max(0, r.level | 0));
            return {
                meta: r,
                level,
                km: geoKm(valid),
                kmh: Math.min(130, Math.max(3, r.speed || 30)),
                // MUST be a Feature: a bare geometry inside a FeatureCollection
                // makes d3.geoBounds return null bounds, fitExtent then builds a
                // NaN projection and the whole map collapses (reproduced in node)
                feat: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: valid } },
                coords: valid,
                pts: [], cum: [], lenPx: 0, node: null,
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

    // ---- data joins --------------------------------------------------------
    function drawRoads() {
        const join = (g, wAttr, cls) => g.selectAll('path')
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

    // ---- projection / layout ----------------------------------------------
    function layout() {
        const w = container.clientWidth, h = container.clientHeight;
        if (!w || !h) return;
        size = [w, h];
        if (!roads.length) return;

        const fc = { type: 'FeatureCollection', features: roads.map(r => r.feat) };
        projection.fitExtent([[18, 18], [w - 18, h - 18]], fc);
        geoPath = d3.geoPath(projection);

        // recompute pixel polylines + arc-length tables
        let cx = 0, cy = 0, n = 0;
        for (const r of roads) {
            r.pts = r.coords.map(c => projection(c) || [0, 0]);
            r.cum = [0];
            for (let i = 1; i < r.pts.length; i++) {
                r.cum.push(r.cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
            }
            r.lenPx = r.cum[r.cum.length - 1];
            for (const [x, y] of r.coords) { cx += x; cy += y; n++; }
        }
        cx /= n; cy /= n;
        // pixels per km at the network centre (Mercator local scale)
        const d = 0.0002;
        const p1 = projection([cx, cy]), p2 = projection([cx + d, cy]);
        const km = 111.320 * Math.cos(cy * Math.PI / 180) * d;
        pxPerKm = Math.abs(p2[0] - p1[0]) / Math.max(km, 1e-9);

        // faint graticule over the fitted extent
        const [[x0, y0], [x1, y1]] = d3.geoBounds(fc);
        const grat = d3.geoGraticule().step([(x1 - x0) / 8, (y1 - y0) / 8])
            .extent([[x0, y0], [x1, y1]])();
        gGeo.selectAll('path').data([grat]).join('path')
            .attr('vector-effect', 'non-scaling-stroke')
            .attr('d', geoPath(grat));

        drawRoads();
        gRoad.selectAll('path').attr('d', d => geoPath(d.feat));
        gHalo.selectAll('path').attr('d', d => geoPath(d.feat));
        gHit.selectAll('path').attr('d', d => geoPath(d.feat));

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
    const zoom = d3.zoom().scaleExtent([0.6, 10])
        .on('zoom', (event) => {
            curK = event.transform.k;
            zoomLayer.attr('transform', event.transform);
            renderDots(); // dots keep their on-screen size
        });
    svg.call(zoom);
    svg.on('dblclick.zoom', () => {
        svg.transition().duration(650).ease(d3.easeCubicOut).call(zoom.transform, d3.zoomIdentity);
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
        first = false;
        ingest(newData);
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
        // tiny acceptance probe (console / CDP): are the vehicles flowing?
        debugSnapshot() {
            const q = cars[0];
            const r = q && roads[q.ri];
            const p = r ? pointAt(r, q.t) : [0, 0];
            const bad = cars.filter(c => !isFinite(c.t)).length;
            const badR = roads.filter(rd => !isFinite(rd.lenPx)).length;
            return { dots: cars.length, roads: roads.length, p0: [p[0], p[1], 0], t0: q ? +q.t.toFixed(4) : 0,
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
