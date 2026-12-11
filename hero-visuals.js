// Hero vizuali: ASCII zarracha dvigateli (About bo'limining o'ng tomoni).
//
// Minglab nuqta 3D shakl (tor, globus, logotip, matn...) bo'yicha joylashadi va harflar to'riga
// chiziladi: har katakka eng oldidagi nuqta tushadi, uning yorug'ligi belgini tanlaydi
// (" .:-=+*#%@"). Sahnalar uch usulda almashadi:
//   flow   — nuqtalar chapdan o'ngga to'lqin bo'lib yangi shaklga oqib o'tadi;
//   decode — to'r shifr kabi ochiladi: kataklar tasodifiy belgilardan yangi shaklga o'tadi;
//   rain   — eski shakl pastga to'kiladi, yangisi yuqoridan "0/1" yomg'iri bo'lib pastdan yig'iladi.
// 6 ta variant sahnalar ro'yxati va almashish usuli bilan farq qiladi.
// Vaqtinchalik tanlagich: egasi bittasini tanlagach qolganlari olib tashlanadi.
//
// Manbalar: torus formulasi — Andy Sloane, "Donut math" (a1k0n.net); yer xaritasi — Natural Earth
// (public domain); texnologiya logotiplari — Simple Icons (CC0).
(() => {
    'use strict';

    const root = document.getElementById('hero-visual');
    const stage = root && root.querySelector('.hv-morph');
    if (!stage) return;

    const VARIANTS = ['geometry', 'story', 'hello', 'globe', 'stack', 'showreel', 'classic'];
    const STORE_KEY = 'heroMorph';
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isDark = () => document.body.classList.contains('dark');
    const TAU = Math.PI * 2;

    // ---------------------------------------------------------------- yordamchilar

    // requestAnimationFrame sikli, kadr tezligi cheklovi bilan
    function makeLoop(frame, fps) {
        let id = 0;
        let last = 0;
        const minDt = 1000 / fps;
        function tick(t) {
            id = requestAnimationFrame(tick);
            if (last && t - last < minDt - 2) return;
            const dt = last ? Math.min(t - last, 70) : minDt;
            last = t;
            frame(dt / 1000);
        }
        return {
            get running() { return id !== 0; },
            start() { if (!id) { last = 0; id = requestAnimationFrame(tick); } },
            stop() { if (id) cancelAnimationFrame(id); id = 0; },
        };
    }

    // Canvas ichki o'lchamini CSS o'lchamiga moslaydi (clientWidth — animatsiya scale'isiz)
    function fitCanvas(canvas, maxDpr = 2) {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width === w && canvas.height === h) return false;
        canvas.width = w;
        canvas.height = h;
        return true;
    }

    const lerp = (a, b, t) => a + (b - a) * t;
    function wrap(a) {
        a = (a + Math.PI) % TAU;
        return (a < 0 ? a + TAU : a) - Math.PI;
    }
    function hexToRgb(hex) {
        const n = parseInt(hex.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
    const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    function norm3(a) {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
    }

    // Sahifa tili (script.js setLanguage() <html lang> ni o'zgartiradi)
    const pageLang = () => {
        const l = document.documentElement.lang;
        return l === 'uz' || l === 'ru' ? l : 'en';
    };
    const say = (v) => (v == null ? '' : typeof v === 'string' ? v : v[pageLang()] || v.en);

    // ---------------------------------------------------------------- 3D shakllar
    // Har shakl tekis massiv qaytaradi: har nuqtaga 8 son —
    // [x, y, z, nx, ny, nz, w, hl]: joy, normal (yorug'lik uchun), yorqinlik (0..1), ajratilgan (1/0).
    // Koordinatalar taxminan [-1, 1] oralig'ida; y yuqoriga, z tomoshabin tomonga.

    function sphere(n, r = 0.8) {
        const P = [];
        const ga = Math.PI * (3 - Math.sqrt(5)); // "oltin burchak" — nuqtalar teng taqsimlanadi
        for (let i = 0; i < n; i++) {
            const y = 1 - (2 * (i + 0.5)) / n;
            const rad = Math.sqrt(1 - y * y);
            const x = Math.cos(ga * i) * rad;
            const z = Math.sin(ga * i) * rad;
            P.push(x * r, y * r, z * r, x, y, z, 1, 0);
        }
        return P;
    }

    // Kenglik/uzunlik chiziqlari ajratilgan shar — aylanishi ko'rinadi
    function sphereGrid(n) {
        const P = sphere(n, 0.8);
        const stepA = Math.PI / 8;
        for (let i = 0; i < P.length; i += 8) {
            const lat = Math.asin(P[i + 4]);
            const lon = Math.atan2(P[i + 3], P[i + 5]);
            const dLat = Math.abs(lat / stepA - Math.round(lat / stepA)) * stepA;
            const dLon = Math.abs(lon / stepA - Math.round(lon / stepA)) * stepA * Math.cos(lat);
            if (dLat < 0.05 || dLon < 0.05) P[i + 7] = 1;
            else P[i + 6] = 0.35;
        }
        return P;
    }

    function torus(n) {
        const P = [];
        const R = 0.56, r = 0.27;
        const nu = Math.round(Math.sqrt((n * r) / R));
        const base = n / nu;
        for (let i = 0; i < nu; i++) {
            const th = (TAU * i) / nu;
            const ct = Math.cos(th), st = Math.sin(th);
            const k = Math.max(3, Math.round((base * (R + r * ct)) / R)); // tashqi qismi kattaroq
            for (let j = 0; j < k; j++) {
                const ph = (TAU * (j + (i & 1) * 0.5)) / k;
                const cp = Math.cos(ph), sp = Math.sin(ph);
                const rr = R + r * ct;
                P.push(rr * cp, rr * sp, r * st, ct * cp, ct * sp, st, 1, 0);
            }
        }
        return P;
    }

    function cube(n) {
        const P = [];
        const a = 0.5;
        const m = Math.max(4, Math.round(Math.sqrt(n / 6)));
        const faces = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        for (const [fx, fy, fz] of faces) {
            for (let i = 0; i < m; i++) {
                for (let j = 0; j < m; j++) {
                    const u = (((i + 0.5) / m) * 2 - 1) * a;
                    const v = (((j + 0.5) / m) * 2 - 1) * a;
                    const edge = Math.max(Math.abs(u), Math.abs(v)) > a * 0.84 ? 1 : 0;
                    let x, y, z;
                    if (fx) { x = fx * a; y = u; z = v; } else if (fy) { y = fy * a; x = u; z = v; } else { z = fz * a; x = u; y = v; }
                    P.push(x, y, z, fx, fy, fz, 1, edge);
                }
            }
        }
        return P;
    }

    // Egri chiziq atrofidagi naycha. at(u) → [markaz, N, B] (u: 0..1)
    function tube(P, seg, ring, r, at, hl = 0) {
        for (let i = 0; i < seg; i++) {
            const [c, N, B] = at(i / seg);
            for (let j = 0; j < ring; j++) {
                const a = (TAU * (j + (i & 1) * 0.5)) / ring;
                const ca = Math.cos(a), sa = Math.sin(a);
                const nx = ca * N[0] + sa * B[0], ny = ca * N[1] + sa * B[1], nz = ca * N[2] + sa * B[2];
                P.push(c[0] + r * nx, c[1] + r * ny, c[2] + r * nz, nx, ny, nz, 1, hl);
            }
        }
    }

    // (2, 3) tor tuguni — "trefoil"
    function knot(n) {
        const P = [];
        const s = 0.27, ring = 26;
        const c = (t) => {
            const r = Math.cos(3 * t) + 2;
            return [r * Math.cos(2 * t) * s, r * Math.sin(2 * t) * s, -Math.sin(3 * t) * s];
        };
        tube(P, Math.round(n / ring), ring, 0.12, (u) => {
            const t = u * TAU;
            const p = c(t);
            const T = norm3(sub3(c(t + 1e-3), p));
            const B = norm3(cross3(T, p));
            return [p, cross3(B, T), B];
        });
        return P;
    }

    // DNK kabi qo'sh spiral: ikki ip va ularni bog'lovchi zinapoyalar (ajratilgan)
    function helix(n) {
        const P = [];
        const R = 0.34, H = 0.8, turns = 2, ring = 12;
        const strand = (phase) => (u) => {
            const a = u * turns * TAU + phase;
            const p = [R * Math.cos(a), (u * 2 - 1) * H, R * Math.sin(a)];
            const T = norm3([-R * Math.sin(a) * turns * TAU, 2 * H, R * Math.cos(a) * turns * TAU]);
            const N = [Math.cos(a), 0, Math.sin(a)];
            return [p, N, norm3(cross3(T, N))];
        };
        const seg = Math.round((n * 0.36) / ring);
        tube(P, seg, ring, 0.07, strand(0));
        tube(P, seg, ring, 0.07, strand(Math.PI));
        const rungs = 16;
        const per = Math.max(4, Math.round((n * 0.28) / rungs / 6));
        for (let k = 0; k < rungs; k++) {
            const u = (k + 0.5) / rungs;
            const a = u * turns * TAU;
            const y = (u * 2 - 1) * H;
            const A = [R * Math.cos(a), y, R * Math.sin(a)];
            const Dv = norm3([-A[0], 0, -A[2]]);
            const N = [0, 1, 0];
            const B = cross3(Dv, N);
            for (let i = 0; i < per; i++) {
                const s = 1 - (2 * i) / (per - 1);
                for (let j = 0; j < 6; j++) {
                    const b = (TAU * j) / 6;
                    const nx = Math.cos(b) * N[0] + Math.sin(b) * B[0];
                    const ny = Math.cos(b) * N[1] + Math.sin(b) * B[1];
                    const nz = Math.cos(b) * N[2] + Math.sin(b) * B[2];
                    P.push(A[0] * s + 0.035 * nx, y + 0.035 * ny, A[2] * s + 0.035 * nz, nx, ny, nz, 1, 1);
                }
            }
        }
        return P;
    }

    // ---------------------------------------------------------------- yer xaritasi
    // Natural Earth (public domain) dan bit niqoblar: quruqlik 180x90 (2°), O'zbekiston 72x36 (0.25°,
    // 55.5–73.5° E, 46–37° N). Qator yuqoridan (shimoldan) boshlanadi.
    const LAND_B64 = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABf+Af/gAAAAAAAAAAAAAAAAAAAAAAA///////AAAABgAADgAAAAAAAAAAACd//f///4AB/AAAAAB8AAAAAAAAAAB1D34////4AAYAAAEAAPwAAAAAAAAAAfi/wAf//wAAAAADgAf/4AHIAAAAAAH8338AP//wAAAAAMBD///+DAAAgDwADfy3/wP//gAAA4AMH///////gAAf////7934H/+AAAP/gA//////////8P//////h+H/gAAAf/7///////////s///////n8D8A+AA+/////////////Cf/////4w8D4AAAH5/////////////Af/////gHgB4AAAP5///////////P4AHoH///gH0AAAAAH4//////////2MAADAB///4H+AAAAGDx/////////8A8AAAAA////v/gAAAPDv/////////wB4AAAABf///v/wAAAbv///////////AwAAAAAP/////wAAAH////////////AAAAAAAH////+cAAAD///////////9AAAAAAAD////8MAAAB///////////9AAAAAAAD////+AAAAB//7fP//////5AAAAAAAD////gAAAAf5vwPP//////jgAAAAAAD////gAAAAfi///n/////+CAAAAAAAD///+AAAAAfCLf/n/////MCAAAAAAAB///8AAAAAOfRP/n/////mOAAAAAAAB///8AAAAAH/AC///////G8AAAAAAAAf//wAAAAAf/iB///////hgAAAAAAAAP//wAAAAAf//////////gAAAAAAAAAP/gwAAAAA/////f/////gAAAAAAAAAF/AQAAAAB///+/v/////AAAAAAAAAAC+AQAAAAD/////2/////gAAAAAAAAAAeAwAAAAD////f/D///8gAAAAAAAAAAfGGAAAAH////v/B/z/wAAAAAAAgAAAPsFwAAAD////v+A/h+gAAAAAAAAAAAD8AAAAAD////n8AeB/AgAAAAAAAAAAAfAAAAAH////3wAcAfggAAAAAAAAAAAHgAAAAH////+AAcAfgwAAAAAAAAAAABD6AAAD////9wAMATAYAAAAAAAAAAAA//AAAB/////gAOAQAYAAAAAAAAAAAAH/gAAA/////gACAIAYAAAAAAAAAAAAH/8AAAfP///AAAAsHAAAAAAAAAAAAAH/+AAAAB///AAAA8OAAAAAAAAAAAAAP/+AAAAD//8AAAAc+yAAAAAAAAAAAAf//gAAAD//4AAAAMfhgAAAAAAAAAAAP//8AAAB//wAAAAGdi+AAAAAAAAAAAf///AAAA//wAAAACAwPkAAAAAAAAAAP///gAAA//wAAAAB4AHwAAAAAAAAAAP///AAAA//wAAAAABoDYIAAAAAAAAAH///AAAAf/wAAAAAAAAAAAAAAAAAAAH//+AAAA//4gAAAAABxAAAAAAAAAAAD//+AAAA//xgAAAAAPxgAAAAAAAAAAA//+AAAA//zgAAAAAf/gABAAAAAAAAAf/8AAAA//DgAAAAA//wAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/4AAAAf/DAAAAAH//8AAAAAAAAAAAf/AAAAAf+DAAAAAH//8AAAAAAAAAAA//AAAAAf+AAAAAAH//+AAAAAAAAAAA//AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAH//+AAAAAAAAAAA/8AAAAAHwAAAAAAD4f8AAAAAAAAAAA/4AAAAAAAAAAAAADAP8AAAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB/AAAAAAAAAAAAAAAABAAGAAAAAAAAB+AAAAAAAAAAAAAAAAAwAMAAAAAAAAB8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAD4AAAAAAAAAAAAAAAAAAAgAAAAAAAAD4AAAAAAAAAACAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAA/AB/////gAAAAAAAAAAAsAAAAAAADv/+H//////gAAAAAAAAAB+AAAAP/////8////////gAAAAAAP+B/AAAD///////////////gAABf/////8AAAH//////////////+AAB///////gAAH///////////////8AAM//////8ABw////////////////+AAAf///////Hz////////////////4AAAf//////////////////////////A//////////////////////////////////////////////////////////////////////////////////////////';
    const UZ_B64 = 'AAAAAAAAAAAAAAAAAAAAAAAAAPwAAAAAAAAAH/8AAAAAAAAAP//AAAAAAAAAP//wAAAAAAAAP//8AAAAAAAAP//+AAAAAAAAP///AAAAAAAAP///x8wAAAAAP/////8AAAAAP/////+AAAAAP//////gAAAAP+f////AAAAAP9H////AAAAAP4A////AAA4APAA////wADgAPAA////wAOAAPAA////4A/iAAAAAf///x//gAAAAP///7+/8AAAAP////g/4AAAAH////g/gAAAAD////AAAAAAAD///+AIAAAAAA///8AAAAAAAAP//AAAAAAAAAH//gAAAAAAAAA//4AAAAAAAAAf/wAAAAAAAAAH/4AAAAAAAAAAf8AAAAAAAAAAP4AAAAAAAAAAPwAAAAAAAAAAPgAAAAAAAAAAAAAAA';

    function unpack(b64) {
        const s = atob(b64);
        const out = new Uint8Array(s.length * 8);
        for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i);
            for (let k = 0; k < 8; k++) out[i * 8 + k] = (c >> (7 - k)) & 1;
        }
        return out;
    }
    let landBits = null, uzBits = null;
    function isLand(lat, lon) {
        landBits = landBits || unpack(LAND_B64);
        const c = Math.min(179, Math.max(0, Math.floor((lon + 180) / 2)));
        const r = Math.min(89, Math.max(0, Math.floor((90 - lat) / 2)));
        return landBits[r * 180 + c] === 1;
    }
    function isUz(lat, lon) {
        if (lon < 55.5 || lon >= 73.5 || lat > 46 || lat <= 37) return false;
        uzBits = uzBits || unpack(UZ_B64);
        return uzBits[Math.floor((46 - lat) / 0.25) * 72 + Math.floor((lon - 55.5) / 0.25)] === 1;
    }

    const DEG = Math.PI / 180;
    const onSphere = (lat, lon) => [Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG)];

    // Globus: quruqlik yorqin, okean xira nuqtalar, O'zbekiston va uning atrofidagi halqa ajratilgan
    function earth(n) {
        const r = 0.8;
        const extra = [];
        for (let lat = 37.1; lat < 46; lat += 0.45) {
            for (let lon = 55.6; lon < 73.5; lon += 0.45 / Math.cos(lat * DEG)) {
                if (!isUz(lat, lon)) continue;
                const p = onSphere(lat, lon);
                extra.push(p[0] * r, p[1] * r, p[2] * r, p[0], p[1], p[2], 1, 1);
            }
        }
        // "Siz shu yerdasiz" halqasi
        const C = onSphere(41.4, 64.5);
        const E1 = norm3(cross3([0, 1, 0], C));
        const E2 = cross3(C, E1);
        const rr = r + 0.03;
        for (const deg of [15.5, 18]) {
            const dl = deg * DEG;
            for (let k = 0; k < 170; k++) {
                const a = (TAU * k) / 170;
                const p = [0, 1, 2].map((q) => Math.cos(dl) * C[q] + Math.sin(dl) * (Math.cos(a) * E1[q] + Math.sin(a) * E2[q]));
                extra.push(p[0] * rr, p[1] * rr, p[2] * rr, p[0], p[1], p[2], 1.15, 1);
            }
        }
        // Shu nuqtadan chiqib turgan "pin" (ignaga o'xshash belgi) — globus aylanganda ham ko'rinadi
        for (let k = 0; k < 60; k++) {
            const t = r + (k / 59) * 0.28;
            for (let q = 0; q < 3; q++) {
                const a = (TAU * q) / 3 + k;
                const off = [0, 1, 2].map((w) => 0.012 * (Math.cos(a) * E1[w] + Math.sin(a) * E2[w]));
                extra.push(C[0] * t + off[0], C[1] * t + off[1], C[2] * t + off[2], C[0], C[1], C[2], 1, 1);
            }
        }
        const head = sphere(70, 0.045);
        for (let k = 0; k < head.length; k += 8) {
            extra.push(C[0] * (r + 0.3) + head[k], C[1] * (r + 0.3) + head[k + 1], C[2] * (r + 0.3) + head[k + 2], head[k + 3], head[k + 4], head[k + 5], 1, 1);
        }
        const P = sphere(Math.max(100, n - extra.length / 8), r);
        for (let i = 0; i < P.length; i += 8) {
            const lat = Math.asin(P[i + 4]) / DEG;
            const lon = Math.atan2(P[i + 3], P[i + 5]) / DEG;
            if (isUz(lat, lon)) P[i + 7] = 1;
            else if (!isLand(lat, lon)) P[i + 6] = 0.22;
        }
        return P.concat(extra);
    }

    // ---------------------------------------------------------------- 2D shakllar (rastr → hajm)
    // Shakl kichik canvas'ga chiziladi: oq — oddiy, yashil (#0f0) — ajratilgan, ko'k (#00f) — xira,
    // destination-out — teshik. Keyin oldi yuzi va qirralari bo'yicha nuqtalar olinadi; qirra
    // yaqinidagi normal xiralashtirilgan niqob gradientidan — shakl bo'rtib (faska) ko'rinadi.
    const RW = 240;

    function raster(h, draw) {
        const c = document.createElement('canvas');
        c.width = RW;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.setTransform(RW / 2, 0, 0, RW / 2, RW / 2, h / 2); // birlik koordinatalar: x −1..1
        g.fillStyle = '#fff';
        g.strokeStyle = '#fff';
        g.lineJoin = 'round';
        g.lineCap = 'round';
        draw(g, h / RW);
        return g.getImageData(0, 0, RW, h);
    }

    function boxBlur(src, w, h, r) {
        const tmp = new Float32Array(w * h);
        const out = new Float32Array(w * h);
        const span = 2 * r + 1;
        for (let y = 0; y < h; y++) {
            let s = 0;
            for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
            for (let x = 0; x < w; x++) {
                tmp[y * w + x] = s / span;
                s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
            }
        }
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
            for (let y = 0; y < h; y++) {
                out[y * w + x] = s / span;
                s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
            }
        }
        return out;
    }

    function extrude(img, n, size = 1, depth = 0.1, { bev = 1.2, wall = 0.6 } = {}) {
        const { width: w, height: h, data } = img;
        const A = new Float32Array(w * h);
        const cls = new Uint8Array(w * h);
        let inside = 0;
        for (let i = 0; i < w * h; i++) {
            if (data[i * 4 + 3] < 128) continue;
            A[i] = 1;
            inside++;
            const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
            cls[i] = r > 127 ? 1 : g > 127 ? 2 : b > 127 ? 3 : 1;
        }
        if (!inside) return [];
        const B = boxBlur(boxBlur(A, w, h, 3), w, h, 3);
        const k = size / (w / 2);
        const grad = (x, y) => {
            const xl = Math.max(0, x - 1), xr = Math.min(w - 1, x + 1);
            const yu = Math.max(0, y - 1), yd = Math.min(h - 1, y + 1);
            return [B[y * w + xr] - B[y * w + xl], B[yd * w + x] - B[yu * w + x]];
        };
        const P = [];
        const step = Math.sqrt(inside / (n * 0.74));
        for (let y = step / 2; y < h; y += step) {
            for (let x = step / 2; x < w; x += step) {
                const xi = x | 0, yi = y | 0, i = yi * w + xi;
                if (!A[i]) continue;
                const [gx, gy] = grad(xi, yi);
                const nn = norm3([-gx * bev, gy * bev, 1]);
                const c = cls[i];
                P.push((xi - w / 2) * k, -(yi - h / 2) * k, depth, nn[0], nn[1], nn[2], c === 3 ? 0.3 : 1, c === 2 ? 1 : 0);
            }
        }
        // Qirralar (yon devor) — bir necha qatlam chuqurlikda
        const edge = [];
        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const i = y * w + x;
                if (A[i] && (!A[i - 1] || !A[i + 1] || !A[i - w] || !A[i + w])) edge.push(i);
            }
        }
        const layers = 3;
        const want = Math.max(0, n - P.length / 8);
        const stride = Math.max(1, Math.round((edge.length * layers) / Math.max(1, want)));
        for (let e = 0; e < edge.length; e += stride) {
            const i = edge[e], xi = i % w, yi = (i / w) | 0;
            const [gx, gy] = grad(xi, yi);
            const nn = norm3([-gx, gy, 0]);
            for (let L = 0; L < layers; L++) {
                const z = depth - ((L + 1) / layers) * depth * 2;
                P.push((xi - w / 2) * k, -(yi - h / 2) * k, z, nn[0], nn[1], nn[2], wall, cls[i] === 2 ? 1 : 0);
            }
        }
        return P;
    }

    const flat = (h, draw, size, depth, opt) => (n) => extrude(raster(h, draw), n, size, depth, opt);

    const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';

    // Matnni rastrga sig'diradi (kenglik va balandlik bo'yicha), markazga qo'yadi.
    // squeeze < 1 — harflar eniga siqiladi: ASCII to'rida balandroq va o'qilarli bo'ladi.
    function drawText(g, str, hh, family, squeeze = 1, fill = 0.94, track = 0) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        const H = hh * RW;
        const chars = [...str];
        // track — harflar orasidagi qo'shimcha masofa (em ulushida): harflar bir-biriga yopishmasin
        const measure = (px) => {
            g.font = `900 ${px.toFixed(1)}px ${family}`;
            const ws = chars.map((c) => g.measureText(c).width);
            const m = g.measureText(str);
            const total = ws.reduce((a, b) => a + b, 0) + track * px * (chars.length - 1);
            return { ws, total, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent };
        };
        let M = measure(100);
        const k = Math.min((RW * fill) / (M.total * squeeze), (H * 0.84) / (M.asc + M.desc));
        const px = 100 * k;
        M = measure(px);
        g.setTransform(squeeze, 0, 0, 1, 0, 0);
        let x = (RW - M.total * squeeze) / 2 / squeeze;
        const y = (H - (M.asc + M.desc)) / 2 + M.asc;
        chars.forEach((c, i) => {
            g.fillText(c, x, y);
            x += M.ws[i] + track * px;
        });
    }

    const text = (str, { mono = false, h = 130, size = 1.18, squeeze = mono ? 1 : 0.7, track = mono ? 0 : 0.12 } = {}) =>
        flat(h, (g, hh) => drawText(g, str, hh, mono ? MONO : SANS, squeeze, 0.94, track), size, 0.06, { bev: 0.45, wall: 0.28 });

    // Bilyard 8-shari: shar, oldida oq doira va undagi "8" raqami
    function eightBall(n) {
        const gc = document.createElement('canvas');
        gc.width = gc.height = 64;
        const g = gc.getContext('2d', { willReadFrequently: true });
        g.font = `700 44px ${SANS}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('8', 32, 34);
        const glyph = g.getImageData(0, 0, 64, 64).data;
        const cap = norm3([0, 0.1, 1]);
        const capR = 0.72;
        const e1 = norm3(cross3([0, 1, 0], cap));
        const e2 = cross3(cap, e1);
        const P = sphere(n, 0.78);
        for (let i = 0; i < P.length; i += 8) {
            const nv = [P[i + 3], P[i + 4], P[i + 5]];
            if (dot3(nv, cap) < Math.cos(capR)) continue;
            const u = dot3(nv, e1) / Math.sin(capR);
            const v = dot3(nv, e2) / Math.sin(capR);
            const gx = Math.min(63, Math.max(0, Math.round((u * 0.5 + 0.5) * 63)));
            const gy = Math.min(63, Math.max(0, Math.round((0.5 - v * 0.5) * 63)));
            if (glyph[(gy * 64 + gx) * 4 + 3] > 120) P[i + 6] = 0.04;
            else P[i + 7] = 1;
        }
        return P;
    }

    function roundRect(g, x, y, w, h, r) {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
    }
    const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
    const cut = (g, fn) => { g.globalCompositeOperation = 'destination-out'; fn(); g.globalCompositeOperation = 'source-over'; };

    function drawPad(g) {
        g.scale(0.92, 0.92);
        g.beginPath();
        g.moveTo(-0.5, -0.32);
        g.lineTo(0.5, -0.32);
        g.bezierCurveTo(0.8, -0.32, 0.9, -0.1, 0.96, 0.2);
        g.bezierCurveTo(1.02, 0.48, 0.92, 0.6, 0.76, 0.6);
        g.bezierCurveTo(0.6, 0.6, 0.5, 0.38, 0.36, 0.26);
        g.lineTo(-0.36, 0.26);
        g.bezierCurveTo(-0.5, 0.38, -0.6, 0.6, -0.76, 0.6);
        g.bezierCurveTo(-0.92, 0.6, -1.02, 0.48, -0.96, 0.2);
        g.bezierCurveTo(-0.9, -0.1, -0.8, -0.32, -0.5, -0.32);
        g.fill();
        cut(g, () => {
            g.fillRect(-0.68, -0.1, 0.3, 0.1);
            g.fillRect(-0.58, -0.2, 0.1, 0.3);
        });
        g.fillStyle = '#0f0';
        for (const [x, y] of [[0.53, -0.18], [0.53, 0.02], [0.42, -0.08], [0.64, -0.08]]) { circle(g, x, y, 0.055); g.fill(); }
        g.fillStyle = '#00f';
        for (const x of [-0.22, 0.22]) { circle(g, x, 0.12, 0.1); g.fill(); }
    }

    function drawMonitor(g) {
        roundRect(g, -0.86, -0.66, 1.72, 1.04, 0.07);
        g.fill();
        g.fillStyle = '#00f';
        g.fillRect(-0.78, -0.58, 1.56, 0.86);
        g.fillStyle = '#0f0';
        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 3; c++) {
                roundRect(g, -0.66 + c * 0.46, -0.46 + r * 0.4, 0.4, 0.3, 0.04);
                g.fill();
            }
        }
        g.fillStyle = '#fff';
        g.fillRect(-0.09, 0.38, 0.18, 0.18);
        roundRect(g, -0.38, 0.54, 0.76, 0.09, 0.04);
        g.fill();
    }

    function drawCap(g) {
        const board = () => {
            g.beginPath();
            g.moveTo(0, -0.58);
            g.lineTo(0.98, -0.2);
            g.lineTo(0, 0.18);
            g.lineTo(-0.98, -0.2);
            g.closePath();
        };
        g.beginPath();
        g.moveTo(-0.56, -0.06);
        g.lineTo(-0.56, 0.36);
        g.quadraticCurveTo(0, 0.62, 0.56, 0.36);
        g.lineTo(0.56, -0.06);
        g.closePath();
        g.fill();
        cut(g, () => { board(); g.lineWidth = 0.09; g.stroke(); });
        board();
        g.fill();
        g.strokeStyle = '#0f0';
        g.fillStyle = '#0f0';
        g.lineWidth = 0.045;
        g.beginPath();
        g.moveTo(0, -0.2);
        g.lineTo(0.78, -0.12);
        g.lineTo(0.78, 0.3);
        g.stroke();
        roundRect(g, 0.72, 0.28, 0.12, 0.2, 0.03);
        g.fill();
    }

    function drawRocket(g) {
        g.rotate(0.62);
        g.scale(0.95, 0.95);
        g.beginPath();
        g.moveTo(0, -0.9);
        g.bezierCurveTo(0.34, -0.62, 0.32, 0, 0.22, 0.34);
        g.lineTo(-0.22, 0.34);
        g.bezierCurveTo(-0.32, 0, -0.34, -0.62, 0, -0.9);
        g.fill();
        for (const s of [-1, 1]) {
            g.beginPath();
            g.moveTo(0.2 * s, -0.04);
            g.lineTo(0.48 * s, 0.32);
            g.lineTo(0.48 * s, 0.5);
            g.lineTo(0.2 * s, 0.34);
            g.closePath();
            g.fill();
        }
        cut(g, () => { circle(g, 0, -0.32, 0.12); g.fill(); });
        g.fillStyle = '#0f0';
        circle(g, 0, -0.32, 0.07);
        g.fill();
        g.beginPath();
        g.moveTo(-0.14, 0.42);
        g.quadraticCurveTo(0, 1.0, 0.14, 0.42);
        g.closePath();
        g.fill();
    }

    // O'zbekiston xaritasi (0.25° katakli niqobdan; 41° kenglikda gradus uzunligi qisqaroq)
    function drawUz(g, hh) {
        uzBits = uzBits || unpack(UZ_B64);
        g.setTransform(1, 0, 0, 1, 0, 0);
        const cw = (RW * 0.94) / 72;
        const ch = cw / Math.cos(41.5 * DEG);
        const x0 = (RW - cw * 72) / 2;
        const y0 = (hh * RW - ch * 36) / 2;
        for (let r = 0; r < 36; r++) {
            for (let c = 0; c < 72; c++) {
                if (uzBits[r * 72 + c]) g.fillRect(x0 + c * cw - 0.3, y0 + r * ch - 0.3, cw + 0.6, ch + 0.6);
            }
        }
    }

    // Toshkent vaqti (UTC+5) — daqiqa o'zgarsa sahna qayta quriladi
    function clockKey() {
        const d = new Date(Date.now() + 5 * 3600e3);
        return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
    }

    // Simple Icons (CC0) yo'llari, 24x24
    const ICON = {
        html5: 'M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z',
        css3: 'M1.5 0h21l-1.91 21.563L11.977 24l-8.565-2.438L1.5 0zm17.09 4.413L5.41 4.41l.213 2.622 10.125.002-.255 2.716h-6.64l.24 2.573h6.182l-.366 3.523-2.91.804-2.956-.81-.188-2.11h-2.61l.29 3.855L12 19.288l5.373-1.53L18.59 4.414z',
        js: 'M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z',
        tailwind: 'M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 C13.666,10.618,15.027,12,18.001,12c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 c1.177,1.194,2.538,2.576,5.512,2.576c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C10.337,13.382,8.976,12,6.001,12z',
        git: 'M23.546 10.93L13.067.452c-.604-.603-1.582-.603-2.188 0L8.708 2.627l2.76 2.76c.645-.215 1.379-.07 1.889.441.516.515.658 1.258.438 1.9l2.658 2.66c.645-.223 1.387-.078 1.9.435.721.72.721 1.884 0 2.604-.719.719-1.881.719-2.6 0-.539-.541-.674-1.337-.404-1.996L12.86 8.955v6.525c.176.086.342.203.488.348.713.721.713 1.883 0 2.6-.719.721-1.889.721-2.609 0-.719-.719-.719-1.879 0-2.598.182-.18.387-.316.605-.406V8.835c-.217-.091-.424-.222-.6-.401-.545-.545-.676-1.342-.396-2.009L7.636 3.7.45 10.881c-.6.605-.6 1.584 0 2.189l10.48 10.477c.604.604 1.582.604 2.186 0l10.43-10.43c.605-.603.605-1.582 0-2.187',
        supabase: 'M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z',
    };
    const icon = (d) =>
        flat(208, (g) => {
            g.translate(-0.8, -0.8);
            g.scale(1.6 / 24, 1.6 / 24);
            g.fill(new Path2D(d));
        }, 0.95, 0.07);

    // ---------------------------------------------------------------- sahnalar
    // motion: tumble — ikki o'q bo'yicha to'xtovsiz; spin — tik o'q atrofida;
    //         sway — chapga-o'ngga tebranadi (2D shakllarning orqasi ko'rinmasin).
    const SWAY = { type: 'sway', yc: 0, ya: 0.42, pc: 0.05, pa: 0.08 };
    // Matn uchun: kamroq buriladi va tekis yoritiladi — harflar shovqinsiz, o'qilarli
    const TSWAY = { type: 'sway', yc: 0, ya: 0.26, pc: 0.04, pa: 0.06 };
    const TXT = { flat: true, amb: 0.6, motion: TSWAY };
    const T3 = (en, uz, ru) => ({ en, uz, ru });

    const SC = {
        torus: { build: torus, motion: { type: 'tumble', ys: 0, ps: 1.0, rs: 0.5 }, cap: { t: T3('TORUS', 'TOR', 'ТОР'), s: '(R + r·cos θ)·cos φ' } },
        sphere: { build: sphereGrid, motion: { type: 'spin', ys: 0.5, pc: 0.38, pa: 0.12 }, cap: { t: T3('SPHERE', 'SFERA', 'СФЕРА'), s: 'x² + y² + z² = r²' } },
        cube: { build: cube, motion: { type: 'spin', ys: 0.6, pc: 0.56, pa: 0.12 }, cap: { t: T3('CUBE', 'KUB', 'КУБ'), s: 'max(|x|, |y|, |z|) = a' } },
        knot: { build: knot, motion: { type: 'spin', ys: 0.7, pc: 0.35, pa: 0.3 }, cap: { t: T3('TORUS KNOT', 'TOR TUGUNI', 'ТОРИЧЕСКИЙ УЗЕЛ'), s: '(p, q) = (2, 3)' } },
        helix: { build: helix, motion: { type: 'spin', ys: 0.85, pc: 0.2, pa: 0.08 }, cap: { t: T3('DOUBLE HELIX', "QO'SH SPIRAL", 'ДВОЙНАЯ СПИРАЛЬ'), s: 'x = r·cos t,  z = r·sin t' } },

        code: { ...TXT, build: text('</>', { mono: true, h: 130, size: 1.05 }), cap: { t: T3('FRONTEND DEVELOPER', 'FRONTEND DASTURCHI', 'FRONTEND-РАЗРАБОТЧИК'), s: 'HTML · CSS · JavaScript' } },
        ball: { build: eightBall, motion: { type: 'sway', yc: 0, ya: 0.3, pc: 0.06, pa: 0.06 }, cap: { t: 'ZONE MANAGER', s: T3('live SaaS for billiards venues', 'billiard zonalari uchun SaaS', 'SaaS для бильярдных клубов') } },
        pad: { flat: true, build: flat(200, drawPad, 0.95, 0.1), motion: SWAY, cap: { t: T3('PLAYSTATION ZONES', 'PLAYSTATION ZONALARI', 'ЗОНЫ PLAYSTATION'), s: T3('timers · billing · debt book', 'taymer · hisob · qarz daftar', 'таймеры · счёт · долги') } },
        monitor: { flat: true, build: flat(200, drawMonitor, 0.9, 0.08), motion: SWAY, cap: { t: 'GAME CLUB MANAGEMENT', s: T3('one admin PC runs the whole club', 'butun klub — bitta admin kompyuterdan', 'весь клуб — с одного ПК админа') } },
        grad: { flat: true, build: flat(200, drawCap, 0.92, 0.08), motion: SWAY, cap: { t: 'AL-XORAZMIY VORISLARI', s: T3('student since 2024', '2024-yildan talaba', 'студент с 2024 года') } },
        rocket: { flat: true, build: flat(220, drawRocket, 0.92, 0.1), motion: SWAY, cap: { t: T3('IDEA → LAUNCH', "G'OYA → ISHGA TUSHIRISH", 'ИДЕЯ → ЗАПУСК'), s: T3("let's build yours", 'keling, siznikini quramiz', 'давайте создадим ваш') } },

        salom: { ...TXT, build: text('SALOM'), cap: { t: T3('UZBEK', "O'ZBEKCHA", 'УЗБЕКСКИЙ'), s: 'salom, dunyo!' } },
        hello: { ...TXT, build: text('HELLO'), cap: { t: T3('ENGLISH', 'INGLIZCHA', 'АНГЛИЙСКИЙ'), s: 'hello, world!' } },
        privet: { ...TXT, build: text('ПРИВЕТ'), cap: { t: T3('RUSSIAN', 'RUSCHA', 'РУССКИЙ'), s: 'привет, мир!' } },
        name: { ...TXT, build: text("A'LOBEK"), cap: { t: "A'LOBEK OYBEKOVICH", s: T3('frontend developer', 'frontend dasturchi', 'frontend-разработчик') } },
        build: { ...TXT, build: text('</>', { mono: true, h: 130, size: 1.05 }), cap: { t: T3("LET'S BUILD", 'KELING, QURAMIZ', 'ДАВАЙТЕ СОЗДАДИМ'), s: 'oybekovic.uz' } },

        earth: { build: earth, tint: 'mono', dur: 7.5, motion: { type: 'spin', y0: -1.95, ys: 0.22, pc: 0.48, pa: 0.04 }, cap: { t: T3('BASED IN UZBEKISTAN', "O'ZBEKISTONDAN", 'ИЗ УЗБЕКИСТАНА'), s: '41° N · 64° E' } },
        uzmap: { flat: true, build: flat(170, drawUz, 1.0, 0.08), motion: { type: 'sway', yc: 0, ya: 0.32, pc: 0.08, pa: 0.06 }, cap: { t: T3('UZBEKISTAN', "O'ZBEKISTON", 'УЗБЕКИСТАН'), s: T3('Central Asia · UTC+5', 'Markaziy Osiyo · UTC+5', 'Центральная Азия · UTC+5') } },
        clock: { ...TXT, key: clockKey, build: (n) => text(clockKey(), { h: 124, squeeze: 0.78, track: 0.1 })(n), cap: { t: T3('LOCAL TIME', 'MAHALLIY VAQT', 'МЕСТНОЕ ВРЕМЯ'), s: T3('UTC+5 · Tashkent', 'UTC+5 · Toshkent', 'UTC+5 · Ташкент') } },

        html: { flat: true, build: icon(ICON.html5), tint: '#e34f26', motion: SWAY, cap: { t: 'HTML5', s: T3('semantic, accessible markup', 'semantik, qulay belgilash', 'семантичная, доступная разметка') } },
        css: { flat: true, build: icon(ICON.css3), tint: '#2f8fe0', motion: SWAY, cap: { t: 'CSS3', s: T3('layouts, motion, themes', 'maket, animatsiya, mavzular', 'вёрстка, анимации, темы') } },
        js: { flat: true, build: icon(ICON.js), tint: '#f7df1e', motion: SWAY, cap: { t: 'JAVASCRIPT', s: T3('vanilla first, no build step', "avval sof JS, build'siz", 'чистый JS, без сборки') } },
        tw: { flat: true, build: icon(ICON.tailwind), tint: '#38bdf8', motion: SWAY, cap: { t: 'TAILWIND CSS', s: T3('utility-first styling', 'utility-first uslub', 'utility-first стили') } },
        git: { flat: true, build: icon(ICON.git), tint: '#f05032', motion: SWAY, cap: { t: 'GIT', s: T3('small commits, clean history', 'kichik commitlar, toza tarix', 'маленькие коммиты, чистая история') } },
        supa: { flat: true, build: icon(ICON.supabase), tint: '#3ecf8e', motion: SWAY, cap: { t: 'SUPABASE', s: 'Postgres · RLS · Realtime' } },
    };
    Object.keys(SC).forEach((id) => { SC[id].id = id; });

    // Variantlar: sahnalar ro'yxati, almashish usuli, rang ohangi, sahna davomiyligi (s)
    const DEFS = {
        geometry: { tr: 'flow', tint: 'mono', dur: 5.6, scenes: ['torus', 'sphere', 'cube', 'knot', 'helix'] },
        story: { tr: 'flow', dur: 5.8, scenes: ['code', 'ball', 'pad', 'monitor', 'grad', 'rocket'] },
        hello: { tr: 'decode', dur: 4.6, scenes: ['salom', 'hello', 'privet', 'name', 'build'] },
        globe: { tr: 'flow', dur: 6.5, scenes: ['earth', 'uzmap', 'clock'] },
        stack: { tr: 'rain', dur: 5.8, scenes: ['html', 'css', 'js', 'tw', 'git', 'supa'] },
        showreel: { dur: 5.4, scenes: [['torus', 'flow'], ['code', 'flow'], ['earth', 'flow'], ['hello', 'decode'], ['knot', 'rain'], ['pad', 'flow'], ['js', 'rain'], ['rocket', 'decode']] },
    };

    // ---------------------------------------------------------------- dvigatel

    const RAMP = ' .:-=+*#%@';
    const GLITCH = '!<>-_\\/[]{}=+*^?#%&$01';
    const CAM = 4.5; // kamera masofasi (perspektiva)
    const LIGHT = norm3([-0.45, 0.6, 0.66]);
    const HALF = norm3([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

    function createEngine() {
        const canvas = stage.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        const elIdx = stage.querySelector('.hv-m-idx');
        const elTitle = stage.querySelector('.hv-m-title');
        const elSub = stage.querySelector('.hv-m-sub');
        const elBar = stage.querySelector('.hv-m-bar');
        const ptr = { x: 0, y: 0, active: false };

        // zarrachalar
        let N = 0;
        let px, py, pz, vx, vy, vz, ox, oy, rel, mode, wx, wy, wz, wv, glyph, d1, d2, sx, sy;
        let T = null, Tp = null; // joriy va oldingi nishonlar (N*8)
        const cache = new Map();
        // harflar to'ri
        let W = 0, H = 0, dpr = 1, cw = 0, chh = 0, COLS = 0, ROWS = 0, gx0 = 0, S = 1, cx = 0, cy = 0;
        let lev, kind, zb, gch, sLev, sKind, sCh, cellRand, cellX, cellY;
        // sahna holati
        let def = null, list = [], si = 0, tau = 0, clock = 0, decodeAt = -1, pending = false;
        let yaw = 0, pitch = 0, roll = 0, y0 = 0, p0 = 0, r0 = 0, tiltX = 0, tiltY = 0;
        let still = false;
        // ranglar
        let base = null, hl = null, baseGoal = null, hlGoal = null, palette = null, glitchColor = '';
        // sarlavha va jarayon chizig'i
        let title = '', scrAt = -1;
        let segs = [];

        const loop = makeLoop(frame, 30);

        function alloc(n) {
            N = n;
            const F = () => new Float32Array(n);
            px = F(); py = F(); pz = F(); vx = F(); vy = F(); vz = F(); ox = F(); oy = F();
            rel = F(); wx = F(); wy = F(); wz = F(); wv = F(); d1 = F(); d2 = F(); sx = F(); sy = F();
            mode = new Uint8Array(n);
            glyph = new Uint8Array(n);
            T = Tp = null;
            cache.clear();
        }

        function layout() {
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            if (!W || !H) return false;
            dpr = canvas.width / W;
            chh = W < 420 ? 9.5 : Math.min(12, Math.max(10, H / 44));
            cw = chh * 0.6;
            COLS = Math.floor(W / cw);
            ROWS = Math.floor(H / chh);
            gx0 = (W - COLS * cw) / 2;
            S = Math.min(W, H) * 0.36;
            cx = W / 2;
            cy = H * 0.45;
            const cells = COLS * ROWS;
            lev = new Uint8Array(cells); kind = new Uint8Array(cells); gch = new Uint8Array(cells);
            sLev = new Uint8Array(cells); sKind = new Uint8Array(cells); sCh = new Uint8Array(cells);
            zb = new Float32Array(cells); cellRand = new Float32Array(cells);
            cellX = new Float32Array(cells); cellY = new Float32Array(cells);
            for (let c = 0; c < cells; c++) {
                cellRand[c] = Math.random();
                cellX[c] = gx0 + ((c % COLS) + 0.5) * cw;
                cellY[c] = (((c / COLS) | 0) + 0.5) * chh;
            }
            decodeAt = -1;
            const n = W < 420 ? 4200 : 6400;
            if (n !== N) {
                alloc(n);
                if (list.length) pending = true;
            }
            if (pending && list.length) intro();
            return true;
        }

        // Sahna nishonlari N taga keltiriladi va x bo'yicha tartiblanadi — shunda oqim chapdan
        // o'ngga "to'lqin" bo'lib o'tadi va nuqtalar qisqa yo'l bilan yuradi
        function fitN(P) {
            const M = P.length / 8;
            if (!M) return cloud();
            const out = new Float32Array(N * 8);
            const order = new Uint32Array(M);
            for (let i = 0; i < M; i++) order[i] = i;
            order.sort((a, b) => P[a * 8] - P[b * 8] || P[b * 8 + 1] - P[a * 8 + 1]);
            for (let i = 0; i < N; i++) {
                const s = order[Math.min(M - 1, Math.floor(((i + 0.5) * M) / N))] * 8;
                for (let k = 0; k < 8; k++) out[i * 8 + k] = P[s + k];
            }
            return out;
        }

        // Boshlang'ich tartibsiz bulut (birinchi sahna shundan yig'iladi)
        function cloud() {
            const P = [];
            for (let i = 0; i < N; i++) {
                const v = norm3([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);
                const r = 0.6 + Math.random() * 1.1;
                P.push(v[0] * r * 1.3, v[1] * r, v[2] * r, v[0], v[1], v[2], 0.5, 0);
            }
            return fitN(P);
        }

        function targets(sc) {
            const key = `${sc.id}|${N}|${sc.key ? sc.key() : ''}`;
            let t = cache.get(key);
            if (!t) {
                try {
                    t = fitN(sc.build(N));
                } catch (err) {
                    console.error('Hero sahna:', sc.id, err);
                    t = cloud();
                }
                cache.set(key, t);
            }
            return t;
        }

        const scene = () => list[si].sc;
        const durOf = (k) => list[k].sc.dur || def.dur;

        // [yaw, pitch, roll]: tik o'q, gorizontal o'q va ko'rish o'qi atrofida burilish
        function motionAt(m, t) {
            if (m.type === 'tumble') return [y0 + m.ys * t, p0 + m.ps * t, r0 + (m.rs || 0) * t];
            if (m.type === 'spin') return [(m.y0 ?? y0) + m.ys * t, m.pc + m.pa * Math.sin(t * 0.7), 0];
            return [m.yc + m.ya * Math.sin(t * 0.55), m.pc + m.pa * Math.sin(t * 0.4 + 1), 0];
        }

        function rotState() {
            const a = yaw + tiltY, p = pitch + tiltX;
            return [Math.cos(a), Math.sin(a), Math.cos(p), Math.sin(p), Math.cos(roll), Math.sin(roll)];
        }

        function enter(i, how) {
            si = ((i % list.length) + list.length) % list.length;
            const sc = scene();
            tau = 0;
            y0 = yaw;
            p0 = pitch;
            r0 = roll;
            const next = targets(sc);
            // Yarim qolgan yomg'ir nuqtalari joyiga qo'yiladi
            for (let k = 0; k < N; k++) {
                if (mode[k] === 0) continue;
                mode[k] = 0;
                const j = k * 8;
                px[k] = T[j]; py[k] = T[j + 1]; pz[k] = T[j + 2];
                vx[k] = vy[k] = vz[k] = 0;
            }
            if (how === 'snap' || how === 'decode' || !T) {
                if (how === 'decode' && T) {
                    sLev.set(lev); sKind.set(kind); sCh.set(gch);
                    decodeAt = clock;
                }
                T = Tp = next;
                for (let k = 0; k < N; k++) {
                    const j = k * 8;
                    px[k] = T[j]; py[k] = T[j + 1]; pz[k] = T[j + 2];
                    vx[k] = vy[k] = vz[k] = 0;
                    rel[k] = -1;
                }
                const [ty, tp, tr] = motionAt(sc.motion, 0);
                yaw = wrap(ty);
                pitch = wrap(tp);
                roll = wrap(tr);
            } else if (how === 'flow') {
                Tp = T;
                T = next;
                for (let k = 0; k < N; k++) rel[k] = clock + (k / N) * 0.6 + Math.random() * 0.15;
            } else if (how === 'rain') {
                const [ca, sa, cp, sp, cr, sr] = rotState();
                const src = T;
                Tp = T;
                T = next;
                for (let k = 0; k < N; k++) {
                    const j = k * 8;
                    const x = px[k], y = py[k], z = pz[k];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    const y2 = y * cp - z1 * sp;
                    wx[k] = x1 * cr - y2 * sr + ox[k];
                    wy[k] = x1 * sr + y2 * cr + oy[k];
                    wz[k] = y * sp + z1 * cp;
                    wv[k] = 0;
                    // orqa tomondagi nuqtalar ko'rinmaydi — ular darhol kutishga o'tadi
                    const nx = src[j + 3], ny = src[j + 4], nz = src[j + 5];
                    const nz2 = ny * sp + (-nx * sa + nz * ca) * cp;
                    mode[k] = nz2 < -0.2 ? 3 : 1;
                    d1[k] = clock + Math.random() * 0.45;
                    d2[k] = clock + 0.95 + ((T[j + 1] + 1) / 2) * 0.9 + Math.random() * 0.3; // pastdan yuqoriga yig'iladi
                    glyph[k] = Math.random() < 0.5 ? 48 : 49;
                    rel[k] = -1;
                }
            }
            colorsFor(sc);
            setCaption();
            elIdx.textContent = `${String(si + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
        }

        function intro() {
            pending = false;
            if (still) {
                T = null;
                enter(0, 'snap');
                return;
            }
            T = Tp = cloud();
            for (let k = 0; k < N; k++) {
                const j = k * 8;
                px[k] = T[j] * 1.6; py[k] = T[j + 1] * 1.6; pz[k] = T[j + 2];
                vx[k] = vy[k] = vz[k] = 0;
            }
            enter(0, 'flow');
        }

        function setVariant(name) {
            def = DEFS[name];
            list = def.scenes.map((s) => (Array.isArray(s) ? { sc: SC[s[0]], tr: s[1] } : { sc: SC[s], tr: def.tr }));
            elBar.textContent = '';
            segs = list.map((item, k) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'hv-m-seg';
                b.setAttribute('aria-label', `${k + 1} / ${list.length}`);
                b.appendChild(document.createElement('i'));
                b.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!N) return;
                    if (still) { enter(k, 'snap'); render(); updateBar(); return; }
                    enter(k, list[k].tr);
                });
                b.addEventListener('pointerdown', (e) => e.stopPropagation());
                elBar.appendChild(b);
                return b.firstChild;
            });
            if (!N) { pending = true; return; }
            if (!T) { intro(); return; }
            enter(0, still ? 'snap' : list[0].tr);
            if (still) { render(); updateBar(); }
        }

        // ---------------------------------------------------------- ranglar
        // mono — kulrang shakl va to'q sariq ajratma; accent — to'q sariq shakl; '#hex' — brend rangi
        function colorsFor(sc) {
            const dark = isDark();
            const acc = hexToRgb(dark ? '#f97316' : '#ea580c');
            const tint = sc.tint || def.tint || 'accent';
            let b, h;
            if (tint === 'mono') {
                b = hexToRgb(dark ? '#d6d3d1' : '#57534e');
                h = acc;
            } else if (tint === 'accent') {
                b = acc;
                h = hexToRgb(dark ? '#fff1e0' : '#1c1917');
            } else {
                b = hexToRgb(tint);
                const lum = (0.2126 * b[0] + 0.7152 * b[1] + 0.0722 * b[2]) / 255;
                if (!dark && lum > 0.55) b = mix(b, [0, 0, 0], 0.32); // och sariq oq fonda ham ko'rinsin
                h = hexToRgb(dark ? '#ffffff' : '#1c1917');
            }
            baseGoal = b;
            hlGoal = h;
            const hue = tint === 'mono' ? acc : b;
            glitchColor = rgba(dark ? mix(hue, [255, 255, 255], 0.3) : mix(hue, [0, 0, 0], 0.15));
            if (!base || still) { base = b.slice(); hl = h.slice(); }
            palette = null;
        }

        // 9 daraja: xira → to'liq rang → yorqin (qorong'i mavzuda oqaradi, yorug'da to'qlashadi)
        function ramp(c) {
            const dark = isDark();
            const out = [''];
            for (let l = 1; l <= 9; l++) {
                const t = (l - 1) / 8;
                if (t < 0.55) out.push(rgba(c, lerp(dark ? 0.22 : 0.3, 1, t / 0.55)));
                else out.push(rgba(dark ? mix(c, [255, 255, 255], ((t - 0.55) / 0.45) * 0.7) : mix(c, [0, 0, 0], ((t - 0.55) / 0.45) * 0.55)));
            }
            return out;
        }

        function updatePalette(f) {
            let moved = false;
            if (!still && f > 0) {
                const k = 1 - Math.pow(0.86, f);
                for (const [cur, goal] of [[base, baseGoal], [hl, hlGoal]]) {
                    for (let q = 0; q < 3; q++) {
                        const d = goal[q] - cur[q];
                        if (Math.abs(d) > 0.5) { cur[q] += d * k; moved = true; } else cur[q] = goal[q];
                    }
                }
            }
            if (moved || !palette) palette = [ramp(base), ramp(hl)];
        }

        // ---------------------------------------------------------- sarlavha va jarayon chizig'i
        function setCaption() {
            const cap = scene().cap;
            title = say(cap.t);
            elSub.textContent = say(cap.s);
            elSub.classList.remove('is-in');
            if (still) {
                elTitle.textContent = title;
                scrAt = -1;
                return;
            }
            void elSub.offsetWidth; // animatsiyani qaytadan boshlash
            elSub.classList.add('is-in');
            scrAt = clock;
        }

        // Sarlavha harflari tasodifiy belgilardan birin-ketin "ochiladi"
        function scramble() {
            if (scrAt < 0) return;
            const e = clock - scrAt;
            let out = '';
            let done = true;
            for (let k = 0; k < title.length; k++) {
                const c = title[k];
                if (c === ' ' || e > 0.1 + k * 0.028) out += c;
                else { out += GLITCH[(Math.random() * GLITCH.length) | 0]; done = false; }
            }
            if (elTitle.textContent !== out) elTitle.textContent = out;
            if (done) scrAt = -1;
        }

        function updateBar() {
            const p = still ? 1 : Math.min(1, tau / durOf(si));
            segs.forEach((el, k) => {
                const v = k < si ? 1 : k === si ? p : 0;
                el.style.transform = `scaleX(${v.toFixed(3)})`;
            });
        }

        // ---------------------------------------------------------- fizika
        function step(dt) {
            const f = dt * 30; // 30 kadr/s ga nisbatan
            const fr = Math.pow(0.8, f), K = 0.075 * f, decay = Math.pow(0.86, f);
            const top = cy / S + 0.15, bottom = -(H - cy) / S - 0.15;

            // aylanish: sahna harakatiga silliq ergashadi, kursor tomonga biroz og'adi
            const [ty, tp, tr] = motionAt(scene().motion, tau);
            const kr = 1 - Math.pow(0.9, f);
            yaw = wrap(yaw + wrap(ty - yaw) * kr);
            pitch = wrap(pitch + wrap(tp - pitch) * kr);
            roll = wrap(roll + wrap(tr - roll) * kr);
            const tx = ptr.active ? (ptr.y / H - 0.5) * 0.7 : 0;
            const tyy = ptr.active ? (ptr.x / W - 0.5) * 0.9 : 0;
            tiltX += (tx - tiltX) * 0.08 * f;
            tiltY += (tyy - tiltY) * 0.08 * f;

            let ca = 0, sa = 0, cp = 0, sp = 0, cr = 1, sr = 0, rotReady = false;
            for (let i = 0; i < N; i++) {
                const m = mode[i];
                if (m === 0) {
                    const src = clock >= rel[i] ? T : Tp;
                    const j = i * 8;
                    const dx = src[j] - px[i], dy = src[j + 1] - py[i], dz = src[j + 2] - pz[i];
                    vx[i] = vx[i] * fr + dx * K;
                    vy[i] = vy[i] * fr + dy * K;
                    vz[i] = vz[i] * fr + dz * K;
                    const d = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
                    if (d > 0.04) {
                        // yo'lda: biroz oldinga chiqadi va aylanib uchadi — oqim tirik ko'rinadi
                        vz[i] += Math.min(d, 1) * 0.012 * f;
                        const s = (i & 1 ? 0.022 : -0.022) * f;
                        vx[i] += -dy * s;
                        vy[i] += dx * s;
                    }
                    px[i] += vx[i] * f;
                    py[i] += vy[i] * f;
                    pz[i] += vz[i] * f;
                    ox[i] *= decay;
                    oy[i] *= decay;
                    continue;
                }
                // yomg'ir: 1 — eski shakl to'kilmoqda, 3 — kutmoqda, 2 — yangi shaklga tushmoqda
                if (m === 1 && clock >= d1[i]) {
                    wv[i] -= 0.008 * f;
                    wy[i] += wv[i] * f;
                    if (wy[i] < bottom) mode[i] = 3;
                }
                if ((mode[i] === 1 || mode[i] === 3) && clock >= d2[i]) {
                    mode[i] = 2;
                    wy[i] = top + Math.random() * 0.5;
                    wv[i] = -(0.05 + Math.random() * 0.03);
                }
                if (mode[i] === 2) {
                    if (!rotReady) { [ca, sa, cp, sp, cr, sr] = rotState(); rotReady = true; }
                    const j = i * 8;
                    const x = T[j], y = T[j + 1], z = T[j + 2];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    const y2 = y * cp - z1 * sp;
                    wx[i] = x1 * cr - y2 * sr;
                    wz[i] = y * sp + z1 * cp;
                    wv[i] -= 0.009 * f;
                    wy[i] += wv[i] * f;
                    if (wy[i] <= x1 * sr + y2 * cr) {
                        // qo'ndi: shaklga yopishadi va ozgina sakraydi
                        mode[i] = 0;
                        px[i] = x; py[i] = y - 0.03; pz[i] = z;
                        vx[i] = vz[i] = 0;
                        vy[i] = 0.01;
                        ox[i] = oy[i] = 0;
                    }
                }
            }
        }

        // Bosilganda nuqtalar sochiladi
        function burst(bx, by) {
            const R = Math.min(W, H) * 0.42;
            for (let i = 0; i < N; i++) {
                if (mode[i] !== 0) continue;
                const dx = sx[i] - bx, dy = sy[i] - by;
                const d = Math.hypot(dx, dy) || 1;
                if (d > R) continue;
                const k = (1 - d / R) * 0.9 + Math.random() * 0.15;
                ox[i] += (dx / d) * k;
                oy[i] -= (dy / d) * k;
                vz[i] += (Math.random() - 0.5) * 0.15;
            }
        }

        // ---------------------------------------------------------- chizish
        function render(f = 1) {
            if (!palette) updatePalette(0);
            const sc = scene();
            const [ca, sa, cp, sp, cr, sr] = rotState();
            const amb = sc.amb ?? (sc.flat ? 0.36 : 0.14); // yassi shakllar tekisroq yoritiladi — o'qilishi oson
            zb.fill(-1e9);
            lev.fill(0);
            kind.fill(0);
            const cells = COLS * ROWS;
            const rep = ptr.active && !still;
            const R = Math.min(W, H) * 0.15;
            const R2 = R * R;
            // Yassi shakllar ustidan yaltiroq chiziq o'tib turadi
            let gpos = 99;
            if (sc.flat && !still && tau > 1.2) {
                const g = ((tau - 1.2) % 3.4) / 1.1;
                if (g < 1) gpos = -1.7 + g * 3.4;
            }

            for (let i = 0; i < N; i++) {
                const m = mode[i];
                let X, Y, Z, level, k;
                if (m === 0) {
                    const src = clock >= rel[i] ? T : Tp;
                    const j = i * 8;
                    const nx = src[j + 3], ny = src[j + 4], nz = src[j + 5];
                    const nx1 = nx * ca + nz * sa, nz1 = -nx * sa + nz * ca;
                    const ny1 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
                    if (nz2 < -0.2) { sx[i] = -1e4; continue; } // orqa tomon ko'rinmaydi
                    const nx2 = nx1 * cr - ny1 * sr, ny2 = nx1 * sr + ny1 * cr;
                    const x = px[i], y = py[i], z = pz[i];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    const y1 = y * cp - z1 * sp;
                    X = x1 * cr - y1 * sr + ox[i];
                    Y = x1 * sr + y1 * cr + oy[i];
                    Z = y * sp + z1 * cp;
                    const dif = Math.max(0, nx2 * LIGHT[0] + ny2 * LIGHT[1] + nz2 * LIGHT[2]);
                    let spec = Math.max(0, nx2 * HALF[0] + ny2 * HALF[1] + nz2 * HALF[2]);
                    spec *= spec; spec *= spec; spec *= spec; spec *= spec; // ^16
                    let L = (amb + 0.72 * dif + 0.45 * spec) * src[j + 6] * (0.82 + 0.18 * Z);
                    if (gpos < 99 && nz2 > 0.4) {
                        const q = X * 0.7 - Y * 0.7 - gpos;
                        L += 0.6 * Math.exp(-(q * q) / 0.03);
                    }
                    level = 1 + Math.min(8, Math.max(0, (L * 8.6) | 0));
                    k = src[j + 7] > 0.5 ? 1 : 0;
                } else if ((m === 1 && i % 3 === 0) || (m === 2 && i % 5 === 0)) {
                    // yomg'irning bir qismigina ko'rinadi — siyrak tomchi chiziqlari
                    X = wx[i]; Y = wy[i]; Z = wz[i];
                    level = 5;
                    k = 2;
                } else continue;

                const pf = CAM / (CAM - Z);
                const scx = cx + X * S * pf;
                const scy = cy - Y * S * pf;
                if (m === 0) {
                    sx[i] = scx;
                    sy[i] = scy;
                    if (rep) {
                        // kursor yaqinidagi nuqtalar chetga suriladi va keyin joyiga qaytadi
                        const dx = scx - ptr.x, dy = scy - ptr.y, dd = dx * dx + dy * dy;
                        if (dd < R2 && dd > 0.01) {
                            const d = Math.sqrt(dd), q = 1 - d / R, push = q * q * 0.05 * f;
                            ox[i] += (dx / d) * push;
                            oy[i] -= (dy / d) * push;
                        }
                    }
                }
                if (scx < gx0 || scy < 0) continue;
                const col = ((scx - gx0) / cw) | 0, row = (scy / chh) | 0;
                if (col >= COLS || row >= ROWS) continue;
                const c = col + row * COLS;
                if (Z <= zb[c]) continue; // shu katakda oldinroq nuqta bor
                zb[c] = Z;
                lev[c] = level;
                kind[c] = k;
                if (k === 2) gch[c] = glyph[i];
            }

            // Bitta katakli bo'shliqlarni qo'shnilar bilan to'ldirish (nuqtalar siyrak tushgan joylar)
            for (let r = 1; r < ROWS - 1; r++) {
                for (let c = 1; c < COLS - 1; c++) {
                    const i = r * COLS + c;
                    if (lev[i]) continue;
                    let a = -1, b = -1;
                    if (lev[i - 1] && lev[i + 1]) { a = i - 1; b = i + 1; } else if (lev[i - COLS] && lev[i + COLS]) { a = i - COLS; b = i + COLS; }
                    if (a < 0 || kind[a] === 2 || kind[b] === 2) continue;
                    lev[i] = (lev[a] + lev[b]) >> 1;
                    kind[i] = kind[a] & kind[b];
                }
            }

            // "Shifr" almashinuvi: kataklar chapdan o'ngga, tasodifiy kechikish bilan ochiladi
            if (decodeAt >= 0) {
                const e = clock - decodeAt;
                if (e > 1.05) decodeAt = -1;
                else {
                    for (let c = 0; c < cells; c++) {
                        const sw = ((c % COLS) / COLS) * 0.6 + cellRand[c] * 0.3;
                        if (e < sw - 0.1) {
                            lev[c] = sLev[c]; kind[c] = sKind[c]; gch[c] = sCh[c];
                        } else if (e < sw + 0.06 && (sLev[c] || lev[c])) {
                            lev[c] = 5; kind[c] = 2; gch[c] = GLITCH.charCodeAt((Math.random() * GLITCH.length) | 0);
                        }
                    }
                }
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            ctx.font = `700 ${chh.toFixed(1)}px ${MONO}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let kk = 0; kk < 2; kk++) {
                for (let l = 1; l <= 9; l++) {
                    ctx.fillStyle = palette[kk][l];
                    const chr = RAMP[l];
                    for (let c = 0; c < cells; c++) {
                        if (lev[c] === l && kind[c] === kk) ctx.fillText(chr, cellX[c], cellY[c]);
                    }
                }
            }
            ctx.fillStyle = glitchColor;
            for (let c = 0; c < cells; c++) {
                if (kind[c] === 2 && lev[c]) ctx.fillText(String.fromCharCode(gch[c]), cellX[c], cellY[c]);
            }
        }

        function frame(dt) {
            if (!N || !list.length) return;
            const f = dt * 30;
            clock += dt;
            tau += dt;
            const sc = scene();
            // Soat sahnasi: daqiqa o'zgarsa raqamlar yangi shaklga oqib o'tadi
            if (sc.key) {
                const next = targets(sc);
                if (next !== T && clock > rel[N - 1]) {
                    Tp = T;
                    T = next;
                    for (let k = 0; k < N; k++) rel[k] = clock + (k / N) * 0.3;
                }
            }
            if (tau >= durOf(si)) {
                const nx = (si + 1) % list.length;
                enter(nx, list[nx].tr);
            }
            step(dt);
            updatePalette(f);
            render(f);
            scramble();
            updateBar();
        }

        // ---------------------------------------------------------- tashqi boshqaruv
        function localPoint(e) {
            const r = canvas.getBoundingClientRect();
            const k = r.width ? W / r.width : 1;
            return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
        }
        stage.addEventListener('pointermove', (e) => {
            [ptr.x, ptr.y] = localPoint(e);
            ptr.active = true;
        });
        stage.addEventListener('pointerleave', () => { ptr.active = false; });
        stage.addEventListener('pointercancel', () => { ptr.active = false; });
        stage.addEventListener('pointerdown', (e) => {
            if (still || !N || !list.length) return;
            burst(...localPoint(e));
        });

        new ResizeObserver(() => {
            if (!stage.clientWidth) return;
            if (!fitCanvas(canvas) && N) return;
            if (!layout() || !list.length) return;
            if (!loop.running) { updatePalette(1); render(); updateBar(); }
        }).observe(stage);

        // Til almashsa sarlavha shu zahoti yangilanadi
        new MutationObserver(() => { if (list.length && N) setCaption(); })
            .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

        return {
            setVariant,
            start(s) {
                const wasStill = still;
                still = s;
                if (!N) { fitCanvas(canvas); layout(); }
                if (!N || !list.length) return;
                if (still) {
                    loop.stop();
                    if (!wasStill || decodeAt >= 0) enter(si, 'snap');
                    updatePalette(1);
                    render();
                    updateBar();
                    return;
                }
                if (wasStill) setCaption();
                loop.start();
            },
            stop() { loop.stop(); },
            theme() {
                if (!list.length) return;
                colorsFor(scene());
                base = baseGoal.slice();
                hl = hlGoal.slice();
                palette = null;
                if (!loop.running && N) { updatePalette(1); render(); }
            },
        };
    }

    // ---------------------------------------------------------------- boshqaruv

    const engine = createEngine();
    const buttons = root.querySelectorAll('.hv-pick');
    let current = null;
    let inView = true;

    function run() {
        if (current === 'classic' || !inView || document.hidden) engine.stop();
        else engine.start(reduceMq.matches);
    }

    function select(name) {
        if (!VARIANTS.includes(name)) name = VARIANTS[0];
        if (name === current) return;
        current = name;
        root.dataset.variant = name;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === name)));
        try { localStorage.setItem(STORE_KEY, name); } catch { /* maxfiy rejim */ }
        if (name !== 'classic') engine.setVariant(name);
        // Sahna ko'rinib, o'lchami aniq bo'lgach boshlanadi
        requestAnimationFrame(run);
    }

    buttons.forEach((b) => b.addEventListener('click', () => {
        select(b.dataset.pick);
        // Manzil ?hero=N bo'ladi: yangilansa ham shu variant ochiladi, havolani yuborish mumkin
        const url = new URL(location.href);
        url.searchParams.set('hero', current === 'classic' ? '0' : String(VARIANTS.indexOf(current) + 1));
        history.replaceState(history.state, '', url);
    }));

    // ?hero=3 yoki ?hero=hello — havola orqali ham ochiladi
    let wanted = new URLSearchParams(location.search).get('hero');
    if (wanted && /^\d$/.test(wanted)) wanted = wanted === '0' ? 'classic' : VARIANTS[Number(wanted) - 1];
    let saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch { /* maxfiy rejim */ }
    select(wanted || saved || VARIANTS[0]);

    new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        run();
    }).observe(root);

    document.addEventListener('visibilitychange', run);
    reduceMq.addEventListener?.('change', run);

    // Tungi/kunduzgi rejim almashsa ranglar yangilanadi
    new MutationObserver(() => engine.theme())
        .observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
