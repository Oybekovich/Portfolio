// Hero vizuali: texnologiya logotiplari zarrachalardan (About bo'limining o'ng tomoni).
//
// Minglab nuqta logotip shaklida joylashadi: logotip kichik rastrga chiziladi va qirrasi biroz
// bo'rtgan 3D plastinka qilinadi. Logotip 3D model kabi burilib, yuqoriga-pastga suzib turadi. Ikki uslub:
//   ascii — to'r: har katakka eng oldidagi nuqta tushadi va harf bo'ladi (" .:-=+*#%@");
//   pixel — siyrak yumaloq nuruvchi nuqtalar (yorug'lik nuqtaning rangini belgilaydi).
// Logotiplar navbat bilan almashadi: eski logotip sochilib ketadi, bo'laklar havoda sekinlashadi
// va keyingi logotipga yig'iladi. Kursor "qora tuynuk": atrofidagi nuqtalar halqaga siqiladi;
// bosilsa nuqtalar sochiladi.
//
// Logotiplar — Simple Icons (CC0).
(() => {
    'use strict';

    const root = document.getElementById('hero-visual');
    const canvas = root && root.querySelector('.hv-canvas');
    if (!canvas) return;
    const stage = canvas.parentElement;

    const STYLES = ['ascii', 'pixel'];
    const STORE_KEY = 'heroStyle';
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isDark = () => document.body.classList.contains('dark');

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

    // Canvas ichki o'lchamini CSS o'lchamiga moslaydi
    function fitCanvas(c, maxDpr = 2) {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const w = Math.max(1, Math.round(c.clientWidth * dpr));
        const h = Math.max(1, Math.round(c.clientHeight * dpr));
        if (c.width === w && c.height === h) return false;
        c.width = w;
        c.height = h;
        return true;
    }

    const lerp = (a, b, t) => a + (b - a) * t;
    function hexToRgb(hex) {
        const n = parseInt(hex.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
    function norm3(a) {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
    }

    // ---------------------------------------------------------------- logotiplar (rastr → hajm)
    // Logotip kichik canvas'ga oq rangda chiziladi. Oldi yuzidan va qirralaridan nuqtalar olinadi;
    // qirra yaqinidagi normal xiralashtirilgan niqob gradientidan — logotip bo'rtib (faska) ko'rinadi.
    // Har nuqta: x, y, z, nx, ny, nz, w (w — yorug'lik kuchi: yon devor xiraroq).
    const RW = 240;
    const STRIDE = 7;

    function raster(h, draw) {
        const c = document.createElement('canvas');
        c.width = RW;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.setTransform(RW / 2, 0, 0, RW / 2, RW / 2, h / 2); // birlik koordinatalar: x −1..1
        g.fillStyle = '#fff';
        draw(g);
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

    function extrude(img, n, size, depth) {
        const { width: w, height: h, data } = img;
        const A = new Float32Array(w * h);
        let inside = 0;
        for (let i = 0; i < w * h; i++) {
            if (data[i * 4 + 3] < 128) continue;
            A[i] = 1;
            inside++;
        }
        if (!inside) return [];
        const B = boxBlur(boxBlur(A, w, h, 3), w, h, 3);
        const k = size / (w / 2);
        const BEV = 1.2;
        const grad = (x, y) => {
            const xl = Math.max(0, x - 1), xr = Math.min(w - 1, x + 1);
            const yu = Math.max(0, y - 1), yd = Math.min(h - 1, y + 1);
            return [B[y * w + xr] - B[y * w + xl], B[yd * w + x] - B[yu * w + x]];
        };
        const P = [];
        const step = Math.sqrt(inside / (n * 0.74));
        for (let y = step / 2; y < h; y += step) {
            for (let x = step / 2; x < w; x += step) {
                // biroz tasodifiy siljitiladi — nuqtalar qator-qator bo'lib qolmasin
                const fx = Math.min(w - 1, Math.max(0, x + (Math.random() - 0.5) * step));
                const fy = Math.min(h - 1, Math.max(0, y + (Math.random() - 0.5) * step));
                const xi = fx | 0, yi = fy | 0;
                if (!A[yi * w + xi]) continue;
                const [gx, gy] = grad(xi, yi);
                const nn = norm3([-gx * BEV, gy * BEV, 1]);
                P.push((fx - w / 2) * k, -(fy - h / 2) * k, depth, nn[0], nn[1], nn[2], 1);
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
        const want = Math.max(0, n - P.length / STRIDE);
        const stride = Math.max(1, Math.round((edge.length * layers) / Math.max(1, want)));
        for (let e = 0; e < edge.length; e += stride) {
            const i = edge[e], xi = i % w, yi = (i / w) | 0;
            const [gx, gy] = grad(xi, yi);
            const nn = norm3([-gx, gy, 0]);
            for (let L = 0; L < layers; L++) {
                const z = depth - ((L + 1) / layers) * depth * 2;
                P.push((xi - w / 2) * k, -(yi - h / 2) * k, z, nn[0], nn[1], nn[2], 0.22); // xira: harf teshiklari ochiq qoladi
            }
        }
        return P;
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
    const logo = (d) => (n) =>
        extrude(
            raster(208, (g) => {
                g.translate(-0.8, -0.8);
                g.scale(1.6 / 24, 1.6 / 24);
                g.fill(new Path2D(d));
            }),
            n,
            0.95,
            0.06,
        );

    // Navbatdagi logotiplar va ularning brend ranglari
    const SCENES = [
        { id: 'html', build: logo(ICON.html5), tint: '#e34f26' },
        { id: 'css', build: logo(ICON.css3), tint: '#2f8fe0' },
        { id: 'js', build: logo(ICON.js), tint: '#f7df1e' },
        { id: 'tw', build: logo(ICON.tailwind), tint: '#38bdf8' },
        { id: 'git', build: logo(ICON.git), tint: '#f05032' },
        { id: 'supa', build: logo(ICON.supabase), tint: '#3ecf8e' },
    ];
    const DUR = 5.4; // bitta logotip necha soniya turadi (yig'ilish vaqti bilan birga)

    // ---------------------------------------------------------------- dvigatel

    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
    const RAMP = ' .:-=+*#%@';
    const DEBRIS = '.:-=+*#%'; // sochilgan bo'laklar shu belgilardan
    const CHARS = Array.from({ length: 128 }, (_, k) => String.fromCharCode(k));
    const CAM = 4.5; // kamera masofasi (perspektiva)
    const LIGHT = norm3([-0.45, 0.6, 0.66]);
    const HALF = norm3([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
    const AMB = 0.5;

    function createEngine() {
        const ctx = canvas.getContext('2d');
        const ptr = { x: 0, y: 0, active: false };
        let style = 'ascii';

        // Zarrachalar. mode: 0 — logotipda (p* — logotip ichidagi joyi);
        // 1 — sochilib uchmoqda, 2 — yangi logotipga qaytmoqda (w* — sahna fazosidagi joyi)
        let N = 0;
        let px, py, pz, vx, vy, vz, ox, oy, wx, wy, wz, ux, uy, uz, home, sx, sy, mode, glyph;
        let T = null;
        const cache = new Map();
        // to'r
        let W = 0, H = 0, dpr = 1, cw = 0, ch = 0, COLS = 0, ROWS = 0, gx0 = 0, gy0 = 0;
        let S = 1, cx = 0, cy = 0, R0 = 1;
        let lev, kind, zb, gch, cellX, cellY;
        // holat
        let si = 0, tau = 0, clock = 0, burstAt = 0;
        let yaw = 0, pitch = 0.05, tiltX = 0, tiltY = 0;
        let still = false;
        let prevTint = null, palNew = null, palOld = null, sprNew = null, sprOld = null;
        let hole = 0, hx = 0, hy = 0, tintNew = [255, 255, 255]; // qora tuynuk kuchi va joyi

        const loop = makeLoop(frame, 30);

        function alloc(n) {
            N = n;
            const F = () => new Float32Array(n);
            px = F(); py = F(); pz = F(); vx = F(); vy = F(); vz = F(); ox = F(); oy = F();
            wx = F(); wy = F(); wz = F(); ux = F(); uy = F(); uz = F(); home = F(); sx = F(); sy = F();
            mode = new Uint8Array(n);
            glyph = new Uint8Array(n);
            T = null;
            cache.clear();
        }

        function layout() {
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            if (!W || !H) return false;
            dpr = canvas.width / W;
            ch = W < 420 ? 9.5 : Math.min(12, Math.max(10, H / 44));
            cw = ch * 0.6;
            COLS = Math.floor(W / cw);
            ROWS = Math.floor(H / ch);
            gx0 = Math.floor((W - COLS * cw) / 2);
            gy0 = Math.floor((H - ROWS * ch) / 2);
            S = Math.min(W, H) * 0.4;
            cx = W / 2;
            cy = H / 2;
            R0 = Math.min(W, H) / 2;
            const cells = COLS * ROWS;
            lev = new Uint8Array(cells); kind = new Uint8Array(cells); gch = new Uint8Array(cells);
            zb = new Float32Array(cells);
            cellX = new Float32Array(cells); cellY = new Float32Array(cells);
            for (let c = 0; c < cells; c++) {
                cellX[c] = gx0 + ((c % COLS) + 0.5) * cw;
                cellY[c] = gy0 + (((c / COLS) | 0) + 0.5) * ch;
            }
            const n = W < 420 ? 4200 : 6400;
            if (n !== N) {
                alloc(n);
                intro();
            }
            return true;
        }

        // Logotip nuqtalari N taga keltiriladi va x bo'yicha tartiblanadi — chapdagi nuqta
        // keyingi logotipda ham chap tomonga boradi, yo'llar qisqa bo'ladi
        function fitN(P) {
            const M = P.length / STRIDE;
            const out = new Float32Array(N * STRIDE);
            if (!M) return out;
            const order = new Uint32Array(M);
            for (let i = 0; i < M; i++) order[i] = i;
            order.sort((a, b) => P[a * STRIDE] - P[b * STRIDE] || P[b * STRIDE + 1] - P[a * STRIDE + 1]);
            for (let i = 0; i < N; i++) {
                const s = order[Math.min(M - 1, Math.floor(((i + 0.5) * M) / N))] * STRIDE;
                for (let k = 0; k < STRIDE; k++) out[i * STRIDE + k] = P[s + k];
            }
            return out;
        }

        function targets(k) {
            const sc = SCENES[k];
            let t = cache.get(sc.id);
            if (!t) {
                try {
                    t = fitN(sc.build(N));
                } catch (err) {
                    console.error('Hero logotip:', sc.id, err);
                    t = new Float32Array(N * STRIDE);
                }
                cache.set(sc.id, t);
            }
            return t;
        }

        function rot() {
            const a = yaw + tiltY, p = pitch + tiltX;
            return [Math.cos(a), Math.sin(a), Math.cos(p), Math.sin(p)];
        }

        // ---------------------------------------------------------- ranglar
        // Och sariq (JS) oq fonda ham ko'rinsin — yorug' mavzuda to'qroq
        function colorOf(tint) {
            const c = hexToRgb(tint);
            const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
            return !isDark() && lum > 0.55 ? mix(c, [0, 0, 0], 0.32) : c;
        }

        // 9 daraja: xira → to'liq rang → yorqin (qorong'i mavzuda oqaradi, yorug'da to'qlashadi;
        // piksellar katta yuza — ular yorug' mavzuda kamroq to'qlashadi)
        function ramp(c) {
            const dark = isDark();
            const dots = style === 'pixel';
            const deep = dots ? 0.3 : 0.55;
            // nuqtalar xiraroq: eng yorug'i ham to'liq oqarmaydi
            const top = dots ? (dark ? 0.72 : 0.8) : 1, white = dots ? 0.18 : 0.7;
            const out = [''];
            for (let l = 1; l <= 9; l++) {
                const t = (l - 1) / 8;
                if (t < 0.55) out.push(rgba(c, lerp(dark ? 0.16 : 0.25, top, t / 0.55)));
                else out.push(rgba(dark ? mix(c, [255, 255, 255], ((t - 0.55) / 0.45) * white) : mix(c, [0, 0, 0], ((t - 0.55) / 0.45) * deep), top));
            }
            return out;
        }

        function paint() {
            tintNew = colorOf(SCENES[si].tint);
            palNew = ramp(tintNew);
            palOld = prevTint ? ramp(colorOf(prevTint)) : palNew;
            sprNew = sprites(palNew);
            sprOld = palOld === palNew ? sprNew : sprites(palOld);
        }

        // ---------------------------------------------------------- almashish
        // Hamma nuqta darhol logotipdagi joyida (harakatsiz rejim)
        function snap(k) {
            si = k;
            tau = 0;
            T = targets(si);
            for (let i = 0; i < N; i++) {
                const j = i * STRIDE;
                px[i] = T[j]; py[i] = T[j + 1]; pz[i] = T[j + 2];
                vx[i] = vy[i] = vz[i] = ox[i] = oy[i] = 0;
                mode[i] = 0;
            }
            yaw = 0;
            pitch = 0.05;
            prevTint = null;
            paint();
        }

        // Boshida nuqtalar tarqoq bulut bo'lib turadi va birinchi logotipga yig'iladi
        function intro() {
            if (still) { snap(si); return; }
            tau = 0;
            T = targets(si);
            for (let i = 0; i < N; i++) {
                const a = Math.random() * Math.PI * 2;
                const r = 0.25 + Math.pow(Math.random(), 0.7) * 1.2;
                wx[i] = Math.cos(a) * r;
                wy[i] = Math.sin(a) * r;
                wz[i] = (Math.random() - 0.5) * 0.6;
                ux[i] = uy[i] = uz[i] = 0;
                mode[i] = 1;
                home[i] = clock + Math.random() * 0.7;
                glyph[i] = DEBRIS.charCodeAt((Math.random() * DEBRIS.length) | 0);
            }
            prevTint = null;
            paint();
        }

        // Logotip sochiladi: har bo'lak markazdan tashqariga uchadi, havoda sekinlashadi,
        // keyin yangi logotipdagi joyiga qaytadi
        function next() {
            const [ca, sa, cp, sp] = rot();
            for (let i = 0; i < N; i++) {
                if (mode[i] === 0) {
                    const x = px[i], y = py[i], z = pz[i];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    wx[i] = x1 + ox[i];
                    wy[i] = y * cp - z1 * sp + oy[i];
                    wz[i] = y * sp + z1 * cp;
                }
                const d = Math.min(1, Math.hypot(wx[i], wy[i]));
                const a = Math.atan2(wy[i], wx[i]) + (Math.random() - 0.5) * 0.9;
                const q = Math.random();
                const v = (0.006 + q * q * 0.055) * (0.5 + 0.7 * d); // ko'pi sekin, ozi uzoqqa uchadi
                ux[i] = Math.cos(a) * v;
                uy[i] = Math.sin(a) * v;
                uz[i] = (Math.random() - 0.35) * 0.05;
                mode[i] = 1;
                home[i] = clock + 0.45 + Math.random() * 0.5;
                glyph[i] = DEBRIS.charCodeAt((Math.random() * DEBRIS.length) | 0);
            }
            burstAt = clock;
            prevTint = SCENES[si].tint;
            si = (si + 1) % SCENES.length;
            tau = 0;
            T = targets(si);
            paint();
        }

        // ---------------------------------------------------------- fizika
        function step(dt) {
            const f = dt * 30; // 30 kadr/s ga nisbatan
            const fr = Math.pow(0.8, f), K = 0.075 * f, decay = Math.pow(0.86, f);
            const drag = Math.pow(0.92, f), hfr = Math.pow(0.78, f), HK = 0.055 * f;

            // logotip 3D model kabi o'ng-chapga burilib turadi, biroz oldinga-orqaga egiladi
            const kr = 1 - Math.pow(0.9, f);
            yaw += (0.75 * Math.sin(clock * 0.42) - yaw) * kr;
            pitch += (0.08 + 0.14 * Math.sin(clock * 0.31 + 1) - pitch) * kr;
            const tx = ptr.active ? (ptr.y / H - 0.5) * 0.2 : 0;
            const tyy = ptr.active ? (ptr.x / W - 0.5) * 0.25 : 0;
            // qora tuynuk kursorga ergashadi, kursor kelganda paydo bo'lib, ketganda yopiladi
            if (hole < 0.02) { hx = ptr.x; hy = ptr.y; }
            hole += ((ptr.active ? 1 : 0) - hole) * (1 - Math.pow(0.86, f));
            const kh = 1 - Math.pow(0.55, f);
            hx += (ptr.x - hx) * kh;
            hy += (ptr.y - hy) * kh;
            tiltX += (tx - tiltX) * 0.08 * f;
            tiltY += (tyy - tiltY) * 0.08 * f;
            const [ca, sa, cp, sp] = rot();

            for (let i = 0; i < N; i++) {
                const m = mode[i];
                if (m === 0) {
                    const j = i * STRIDE;
                    vx[i] = vx[i] * fr + (T[j] - px[i]) * K;
                    vy[i] = vy[i] * fr + (T[j + 1] - py[i]) * K;
                    vz[i] = vz[i] * fr + (T[j + 2] - pz[i]) * K;
                    px[i] += vx[i] * f;
                    py[i] += vy[i] * f;
                    pz[i] += vz[i] * f;
                    ox[i] *= decay;
                    oy[i] *= decay;
                    continue;
                }
                if (m === 1) {
                    wx[i] += ux[i] * f;
                    wy[i] += uy[i] * f;
                    wz[i] += uz[i] * f;
                    ux[i] *= drag;
                    uy[i] *= drag;
                    uz[i] *= drag;
                    if (clock >= home[i]) mode[i] = 2;
                    continue;
                }
                // 2 — yangi logotipdagi joyiga prujina bilan tortiladi
                const j = i * STRIDE;
                const x = T[j], y = T[j + 1], z = T[j + 2];
                const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                const dx = x1 - wx[i], dy = y * cp - z1 * sp - wy[i], dz = y * sp + z1 * cp - wz[i];
                ux[i] = ux[i] * hfr + dx * HK;
                uy[i] = uy[i] * hfr + dy * HK;
                uz[i] = uz[i] * hfr + dz * HK;
                wx[i] += ux[i] * f;
                wy[i] += uy[i] * f;
                wz[i] += uz[i] * f;
                const near = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 0.012 && Math.abs(ux[i]) + Math.abs(uy[i]) < 0.006;
                if (near || clock > home[i] + 2.2) {
                    mode[i] = 0;
                    px[i] = x; py[i] = y; pz[i] = z;
                    vx[i] = vy[i] = vz[i] = ox[i] = oy[i] = 0;
                }
            }
        }

        // Bosilganda logotip nuqtalari sochiladi va yana joyiga qaytadi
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
        // Nuqta uchun tayyor rasm: yumaloq o'zak va atrofida xira nur
        const SPR = 32, CORE = 5;
        function sprites(pal) {
            const dark = isDark();
            return pal.map((col, l) => {
                if (!l) return null;
                const c = document.createElement('canvas');
                c.width = c.height = SPR;
                const g = c.getContext('2d');
                g.fillStyle = col;
                for (let r = SPR / 2; r > CORE; r -= 1.5) {
                    g.globalAlpha = dark ? 0.022 : 0.012;
                    g.beginPath();
                    g.arc(SPR / 2, SPR / 2, r, 0, 7);
                    g.fill();
                }
                g.globalAlpha = 1;
                g.beginPath();
                g.arc(SPR / 2, SPR / 2, CORE, 0, 7);
                g.fill();
                return c;
            });
        }

        // Tuynuk atrofida brend rangidagi xira nur halqasi, ichi qorong'i
        function drawHoleGlow(rin, h) {
            const dark = isDark();
            const g = ctx.createRadialGradient(hx, hy, rin * 0.55, hx, hy, rin * 2.2);
            const c = tintNew;
            g.addColorStop(0, rgba(c, 0));
            g.addColorStop(0.27, rgba(c, (dark ? 0.2 : 0.14) * h));
            g.addColorStop(0.42, rgba(c, (dark ? 0.08 : 0.06) * h));
            g.addColorStop(1, rgba(c, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(hx, hy, rin * 2.2, 0, 7);
            ctx.fill();
            ctx.strokeStyle = rgba(c, (dark ? 0.35 : 0.3) * h);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(hx, hy, rin * 0.92, 0, 7);
            ctx.stroke();
        }

        function render() {
            if (!palNew) paint();
            const [ca, sa, cp, sp] = rot();
            const dots = style === 'pixel';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            if (!dots) {
                zb.fill(-1e9);
                lev.fill(0);
                kind.fill(0);
                gch.fill(0);
            }
            const cells = COLS * ROWS;
            // Butun shakl yuqoriga-pastga mayin suzadi
            const bob = still ? 0 : Math.sin(clock * 0.9) * S * 0.05;
            // Qora tuynuk: kursor atrofidagi nuqtalar bo'shliq chetidagi yupqa halqaga siqiladi
            // (yorug'lik egilgandek) va halqa atrofida aylanib turadi — ichkariga yaqin tezroq
            const h = still ? 0 : hole;
            const m0 = Math.min(W, H);
            const RIN = m0 * 0.12 * h, ROUT = m0 * 0.34, RO2 = ROUT * ROUT;
            const SPIN = clock * 1.6;
            if (h > 0.01) drawHoleGlow(RIN, h);
            const rb = W < 420 ? 1.5 : 1.9;
            const sprN = sprNew, sprO = sprOld;
            // Logotip ustidan yaltiroq chiziq o'tib turadi
            let gpos = 99;
            if (!still && !dots && tau > 1.6) {
                const g = ((tau - 1.6) % 3.4) / 1.1;
                if (g < 1) gpos = -1.7 + g * 3.4;
            }

            for (let i = 0; i < N; i++) {
                const m = mode[i];
                let X, Y, Z, level, k = 0, gc = 0;
                if (m === 0) {
                    const j = i * STRIDE;
                    const nx = T[j + 3], ny = T[j + 4], nz = T[j + 5];
                    const nx1 = nx * ca + nz * sa, nz1 = -nx * sa + nz * ca;
                    const ny1 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
                    if (nz2 < -0.2) { sx[i] = -1e4; continue; } // orqa tomon ko'rinmaydi
                    const x = px[i], y = py[i], z = pz[i];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    X = x1 + ox[i];
                    Y = y * cp - z1 * sp + oy[i];
                    Z = y * sp + z1 * cp;
                    const dif = Math.max(0, nx1 * LIGHT[0] + ny1 * LIGHT[1] + nz2 * LIGHT[2]);
                    let spec = Math.max(0, nx1 * HALF[0] + ny1 * HALF[1] + nz2 * HALF[2]);
                    spec *= spec; spec *= spec; spec *= spec; spec *= spec; // ^16
                    let L = (AMB + 0.72 * dif + 0.45 * spec) * T[j + 6] * (0.82 + 0.18 * Z);
                    if (gpos < 99 && nz2 > 0.4) {
                        const q = X * 0.7 - Y * 0.7 - gpos;
                        L += 0.6 * Math.exp(-(q * q) / 0.03);
                    }
                    level = 1 + Math.min(8, Math.max(0, (L * 8.6) | 0));
                } else {
                    if (i % (dots ? 5 : 3)) continue; // havodagi bo'laklarning bir qismi chiziladi — bulut yengil
                    X = wx[i]; Y = wy[i]; Z = wz[i];
                    level = Math.max(3, Math.min(8, Math.round(6 + Z * 3)));
                    // eski logotip bo'laklari uchib borgani sari xiralashadi
                    if (m === 1) level = Math.max(2, Math.round(level * (1 - 0.5 * Math.min(1, (clock - burstAt) / 0.9))));
                    k = m === 1 ? 1 : 0;
                    gc = glyph[i];
                }

                const pf = CAM / (CAM - Z);
                let scx = cx + X * S * pf;
                let scy = cy - Y * S * pf + bob;
                if (m === 0) {
                    sx[i] = scx;
                    sy[i] = scy;
                    if (dots && i % 5) continue; // nuqtalar siyrak bo'lsin
                } else {
                    // maydon chetiga yaqinlashgan bo'laklar so'nadi — chegara ko'rinmaydi
                    const fade = (R0 - Math.hypot(scx - cx, scy - cy)) / (R0 * 0.35);
                    if (fade <= 0) continue;
                    if (fade < 1) level = Math.max(1, Math.round(level * fade));
                }
                if (h > 0.01) {
                    const dx = scx - hx, dy = scy - hy, dd = dx * dx + dy * dy;
                    if (dd < RO2) {
                        const d = Math.sqrt(dd) || 0.01, q = 1 - d / ROUT, q2 = q * q, q4 = q2 * q2;
                        const sc = (d + RIN * q2) / d, a = h * (0.6 * q2 + SPIN * q4 * 0.35);
                        const c = Math.cos(a), s = Math.sin(a);
                        scx = hx + (dx * c - dy * s) * sc;
                        scy = hy + (dx * s + dy * c) * sc;
                        level = Math.min(9, level + ((q4 * 4 * h) | 0)); // halqaga yaqin nuqtalar yorqinroq
                    }
                }

                if (dots) {
                    const sz = rb * (0.7 + 0.07 * level) * pf * (SPR / CORE);
                    ctx.drawImage((k ? sprO : sprN)[level], scx - sz / 2, scy - sz / 2, sz, sz);
                    continue;
                }
                if (scx < gx0 || scy < gy0) continue;
                const col = ((scx - gx0) / cw) | 0, row = ((scy - gy0) / ch) | 0;
                if (col >= COLS || row >= ROWS) continue;
                const c = col + row * COLS;
                if (Z <= zb[c]) continue; // shu katakda oldinroq nuqta bor
                zb[c] = Z;
                lev[c] = level;
                kind[c] = k;
                gch[c] = gc;
            }
            if (dots) return;

            // Nuqta tushmay qolgan yakka katakni to'ldirish: faqat to'rt tomoni ham band bo'lsa —
            // logotipdagi ingichka teshiklar (masalan JS harflari) ochiq qoladi
            for (let r = 1; r < ROWS - 1; r++) {
                for (let c = 1; c < COLS - 1; c++) {
                    const i = r * COLS + c;
                    if (lev[i] || !lev[i - 1] || !lev[i + 1] || !lev[i - COLS] || !lev[i + COLS]) continue;
                    if (gch[i - 1] || gch[i + 1] || gch[i - COLS] || gch[i + COLS]) continue;
                    lev[i] = (lev[i - 1] + lev[i + 1] + lev[i - COLS] + lev[i + COLS]) >> 2;
                }
            }

            const pals = [palNew, palOld];
            ctx.font = `700 ${ch.toFixed(1)}px ${MONO}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let kk = 0; kk < 2; kk++) {
                for (let l = 1; l <= 9; l++) {
                    ctx.fillStyle = pals[kk][l];
                    const chr = RAMP[l];
                    for (let c = 0; c < cells; c++) {
                        if (lev[c] === l && kind[c] === kk) ctx.fillText(gch[c] ? CHARS[gch[c]] : chr, cellX[c], cellY[c]);
                    }
                }
            }
        }

        function frame(dt) {
            if (!N) return;
            clock += dt;
            tau += dt;
            if (tau >= DUR) next();
            step(dt);
            render();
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
            if (!still && N) burst(...localPoint(e));
        });

        new ResizeObserver(() => {
            if (!stage.clientWidth) return;
            if (!fitCanvas(canvas) && N) return;
            if (layout() && !loop.running) render();
        }).observe(stage);

        return {
            setStyle(s) {
                style = s;
                if (!N) return;
                paint();
                if (layout() && !loop.running) render();
            },
            start(s) {
                const wasStill = still;
                still = s;
                if (!N) { fitCanvas(canvas); layout(); }
                if (!N) return;
                if (still) {
                    loop.stop();
                    if (!wasStill || mode.some((m) => m !== 0)) snap(si);
                    render();
                    return;
                }
                loop.start();
            },
            stop() { loop.stop(); },
            // Harakatsiz rejimda logotiplar animatsiyasiz almashadi
            advance() {
                if (!N || !still) return;
                snap((si + 1) % SCENES.length);
                render();
            },
            theme() {
                if (!N) return;
                paint();
                if (!loop.running) render();
            },
        };
    }

    // ---------------------------------------------------------------- boshqaruv

    const engine = createEngine();
    const buttons = root.querySelectorAll('.hv-pick');
    let inView = true;
    let stillTimer = 0;

    function run() {
        clearInterval(stillTimer);
        stillTimer = 0;
        if (!inView || document.hidden) {
            engine.stop();
            return;
        }
        engine.start(reduceMq.matches);
        if (reduceMq.matches) stillTimer = setInterval(() => engine.advance(), DUR * 1000);
    }

    function select(name, remember) {
        if (!STYLES.includes(name)) name = STYLES[0];
        root.dataset.style = name;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === name)));
        if (remember) {
            try { localStorage.setItem(STORE_KEY, name); } catch { /* maxfiy rejim */ }
        }
        engine.setStyle(name);
    }

    buttons.forEach((b) => b.addEventListener('click', () => {
        select(b.dataset.pick, true);
        // Manzil ?hero=ascii yoki ?hero=pixel bo'ladi: havolani yuborish mumkin
        const url = new URL(location.href);
        url.searchParams.set('hero', root.dataset.style);
        history.replaceState(history.state, '', url);
    }));

    // ?hero=pixel (yoki ?hero=2) — havola orqali ham ochiladi
    let wanted = new URLSearchParams(location.search).get('hero');
    if (wanted === '1' || wanted === '2') wanted = STYLES[Number(wanted) - 1];
    let saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch { /* maxfiy rejim */ }
    select(STYLES.includes(wanted) ? wanted : saved, false);
    requestAnimationFrame(run);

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
