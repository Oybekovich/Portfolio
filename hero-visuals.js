// Hero vizuali: texnologiya logotiplari nuqtalardan (About bo'limining o'ng tomoni).
//
// Logotip kichik rastrga chiziladi va qirrasi biroz bo'rtgan 3D plastinka qilinadi; undan bir necha
// ming yumaloq nuqta olinadi. Logotip 3D model kabi burilib, yuqoriga-pastga suzib turadi, har nuqta
// esa o'z joyi atrofida sekin "nafas oladi". Logotiplar navbat bilan almashadi: eskisi sochilib
// ketadi, bo'laklar havoda sekinlashadi va keyingi logotipga yig'iladi.
//
// Qora tuynuk (kursor): yaqinidagi nuqtalar tezlik bilan chetga itariladi va prujinadek joyiga
// qaytadi — kursor atrofida bo'sh doira ochiladi, nuqtalar uni suyuqlikdek aylanib o'tadi.
// Tugma bosib turilsa nuqtalar kursorga tortiladi, qo'yib yuborilganda sochiladi.
//
// Logotiplar — Simple Icons (CC0).
(() => {
    'use strict';

    const root = document.getElementById('hero-visual');
    const canvas = root && root.querySelector('.hv-canvas');
    if (!canvas) return;
    const stage = canvas.parentElement;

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

    const CAM = 4.5; // kamera masofasi (perspektiva)
    const LIGHT = norm3([-0.45, 0.6, 0.66]);
    const AMB = 0.62;
    const LEVELS = 8;

    function createEngine() {
        const ctx = canvas.getContext('2d');
        const ptr = { x: -1e4, y: -1e4, active: false, down: false };
        let pop = null; // tugma qo'yib yuborilgan joy — shu yerdan nuqtalar sochiladi

        // mode: 0 — logotipda (p* — logotip ichidagi joyi);
        // 1 — sochilib uchmoqda, 2 — yangi logotipga qaytmoqda (w* — sahna fazosidagi joyi).
        // q* — ekrandagi siljish (piksel): qora tuynuk, nafas va bosish shu orqali
        let N = 0;
        let px, py, pz, wx, wy, wz, ux, uy, uz, vx, vy, vz, home, mode, qx, qy, qvx, qvy, rad, ph;
        let T = null;
        const cache = new Map();
        let W = 0, H = 0, dpr = 1, S = 1, cx = 0, cy = 0, R0 = 1;
        let si = 0, tau = 0, clock = 0, burstAt = 0;
        let yaw = 0, pitch = 0.08;
        let still = false;
        let palNew = null, palOld = null, prevTint = null;
        const paths = Array.from({ length: 2 * (LEVELS + 1) }, () => null);

        const loop = makeLoop(frame, 60);

        function alloc(n) {
            N = n;
            const F = () => new Float32Array(n);
            px = F(); py = F(); pz = F(); wx = F(); wy = F(); wz = F(); ux = F(); uy = F(); uz = F();
            vx = F(); vy = F(); vz = F(); home = F(); qx = F(); qy = F(); qvx = F(); qvy = F();
            rad = F(); ph = F();
            mode = new Uint8Array(n);
            for (let i = 0; i < n; i++) {
                rad[i] = 0.55 + Math.random() * 1.05;
                ph[i] = Math.random() * Math.PI * 2;
            }
            T = null;
            cache.clear();
        }

        function layout() {
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            if (!W || !H) return false;
            dpr = canvas.width / W;
            S = Math.min(W, H) * 0.4;
            cx = W / 2;
            cy = H / 2;
            R0 = Math.min(W, H) / 2;
            const n = W < 420 ? 1500 : 2600;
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
            return [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
        }

        // ---------------------------------------------------------- ranglar
        // Och sariq (JS) oq fonda ham ko'rinsin — yorug' mavzuda to'qroq
        function colorOf(tint) {
            const c = hexToRgb(tint);
            const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
            return !isDark() && lum > 0.55 ? mix(c, [0, 0, 0], 0.32) : c;
        }

        // Yorug'lik darajalari: xira → to'liq rang (qorong'i mavzuda biroz oqaradi). Juda yorqin emas.
        function ramp(c) {
            const dark = isDark();
            const out = [''];
            for (let l = 1; l <= LEVELS; l++) {
                const t = (l - 1) / (LEVELS - 1);
                const col = dark ? mix(c, [255, 255, 255], Math.max(0, t - 0.6) * 0.45) : mix(c, [0, 0, 0], Math.max(0, t - 0.6) * 0.5);
                out.push(rgba(col, lerp(dark ? 0.35 : 0.4, dark ? 0.85 : 0.9, t)));
            }
            return out;
        }

        function paint() {
            palNew = ramp(colorOf(SCENES[si].tint));
            palOld = prevTint ? ramp(colorOf(prevTint)) : palNew;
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
                vx[i] = vy[i] = vz[i] = qx[i] = qy[i] = qvx[i] = qvy[i] = 0;
                mode[i] = 0;
            }
            yaw = 0;
            pitch = 0.08;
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
                    wx[i] = x1;
                    wy[i] = y * cp - z1 * sp;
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
            }
            burstAt = clock;
            prevTint = SCENES[si].tint;
            si = (si + 1) % SCENES.length;
            tau = 0;
            T = targets(si);
            paint();
        }

        // ---------------------------------------------------------- fizika (sahna fazosi)
        function step(f) {
            // f — 30 kadr/s ga nisbatan qadam
            const fr = Math.pow(0.8, f), K = 0.075 * f;
            const drag = Math.pow(0.92, f), hfr = Math.pow(0.78, f), HK = 0.055 * f;

            // logotip 3D model kabi o'ng-chapga burilib turadi, biroz oldinga-orqaga egiladi
            const kr = 1 - Math.pow(0.9, f);
            yaw += (0.75 * Math.sin(clock * 0.42) - yaw) * kr;
            pitch += (0.08 + 0.14 * Math.sin(clock * 0.31 + 1) - pitch) * kr;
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
                    vx[i] = vy[i] = vz[i] = 0;
                }
            }
        }

        // ---------------------------------------------------------- chizish (+ qora tuynuk)
        function render(g) {
            // g — 60 kadr/s ga nisbatan qadam (0 — harakatsiz)
            if (!palNew) paint();
            const [ca, sa, cp, sp] = rot();
            const bob = still ? 0 : Math.sin(clock * 0.9) * S * 0.05; // butun shakl yuqoriga-pastga suzadi
            const m0 = Math.min(W, H);
            const RC = m0 * 0.22; // qora tuynuk ta'sir radiusi
            const PUSH = 9 * (m0 / 480), BURST = 22 * (m0 / 480), RB = m0 * 0.36;
            const WOB = 2.4 * (m0 / 480); // nuqtaning o'z joyi atrofida tebranishi
            const sgn = ptr.down ? -0.6 : 1; // bosib turilsa tortadi
            const hot = g > 0 && ptr.active;
            const spring = 0.058 * g, damp = Math.pow(0.86, g);
            const fadeOld = 1 - 0.5 * Math.min(1, (clock - burstAt) / 0.9);
            const sc = W < 420 ? 1.05 : 1.3;
            const pv = pop;
            pop = null;
            for (let k = 0; k < paths.length; k++) paths[k] = null;

            for (let i = 0; i < N; i++) {
                const m = mode[i];
                let X, Y, Z, level, kind = 0;
                if (m === 0) {
                    const j = i * STRIDE;
                    const nx = T[j + 3], ny = T[j + 4], nz = T[j + 5];
                    const nx1 = nx * ca + nz * sa, nz1 = -nx * sa + nz * ca;
                    const ny1 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
                    if (nz2 < -0.2) continue; // orqa tomon ko'rinmaydi
                    const x = px[i], y = py[i], z = pz[i];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    X = x1;
                    Y = y * cp - z1 * sp;
                    Z = y * sp + z1 * cp;
                    const dif = Math.max(0, nx1 * LIGHT[0] + ny1 * LIGHT[1] + nz2 * LIGHT[2]);
                    const L = (AMB + 0.6 * dif) * T[j + 6] * (0.85 + 0.15 * Z);
                    level = 1 + Math.min(LEVELS - 1, Math.max(0, (L * LEVELS) | 0));
                } else {
                    X = wx[i]; Y = wy[i]; Z = wz[i];
                    level = Math.max(2, Math.min(LEVELS - 1, Math.round(5 + Z * 3)));
                    if (m === 1) { level = Math.max(1, Math.round(level * fadeOld)); kind = 1; }
                }

                const pf = CAM / (CAM - Z);
                const bx = cx + X * S * pf;
                const by = cy - Y * S * pf + bob;

                if (g > 0) {
                    // ekrandagi siljish: nafas (o'z joyi atrofida), prujina, qora tuynuk, bosish
                    const tx = WOB * Math.sin(1.2 * clock + ph[i]);
                    const ty = WOB * 0.7 * Math.cos(0.9 * clock + ph[i] * 1.7);
                    let vxx = qvx[i] + (tx - qx[i]) * spring;
                    let vyy = qvy[i] + (ty - qy[i]) * spring;
                    if (hot) {
                        const dx = bx + qx[i] - ptr.x, dy = by + qy[i] - ptr.y;
                        const dd = dx * dx + dy * dy;
                        if (dd < RC * RC && dd > 0.25) {
                            const d = Math.sqrt(dd), e = Math.pow((RC - d) / RC, 1.6) * PUSH * sgn * g;
                            vxx += (dx / d) * e;
                            vyy += (dy / d) * e;
                        }
                    }
                    if (pv) {
                        const dx = bx + qx[i] - pv.x, dy = by + qy[i] - pv.y;
                        const dd = dx * dx + dy * dy;
                        if (dd < RB * RB && dd > 0.25) {
                            const d = Math.sqrt(dd), e = Math.pow((RB - d) / RB, 1.2) * BURST;
                            vxx += (dx / d) * e;
                            vyy += (dy / d) * e;
                        }
                    }
                    vxx *= damp;
                    vyy *= damp;
                    qvx[i] = vxx;
                    qvy[i] = vyy;
                    qx[i] += vxx * g;
                    qy[i] += vyy * g;
                    // tez harakatlanayotgan nuqta biroz yorqinroq
                    const spd = Math.abs(vxx) + Math.abs(vyy);
                    if (spd > 1.5) level = Math.min(LEVELS, level + (spd > 5 ? 2 : 1));
                }
                const X2 = bx + qx[i], Y2 = by + qy[i];

                if (m !== 0) {
                    // maydon chetiga yaqinlashgan bo'laklar so'nadi — chegara ko'rinmaydi
                    const fade = (R0 - Math.hypot(X2 - cx, Y2 - cy)) / (R0 * 0.35);
                    if (fade <= 0) continue;
                    if (fade < 1) level = Math.max(1, Math.round(level * fade));
                }
                const r = rad[i] * pf * sc;
                const k = kind * (LEVELS + 1) + level;
                let p = paths[k];
                if (!p) p = paths[k] = new Path2D();
                p.moveTo(X2 + r, Y2);
                p.arc(X2, Y2, r, 0, 6.2832);
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            for (let kind = 1; kind >= 0; kind--) {
                const pal = kind ? palOld : palNew;
                for (let l = 1; l <= LEVELS; l++) {
                    const p = paths[kind * (LEVELS + 1) + l];
                    if (!p) continue;
                    ctx.fillStyle = pal[l];
                    ctx.fill(p);
                }
            }
        }

        function frame(dt) {
            if (!N) return;
            clock += dt;
            tau += dt;
            if (tau >= DUR) next();
            step(dt * 30);
            render(dt * 60);
        }

        // ---------------------------------------------------------- tashqi boshqaruv
        function localPoint(e) {
            const r = canvas.getBoundingClientRect();
            const k = r.width ? W / r.width : 1;
            return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
        }
        function leave() {
            ptr.active = false;
            ptr.down = false;
        }
        stage.addEventListener('pointermove', (e) => {
            [ptr.x, ptr.y] = localPoint(e);
            ptr.active = true;
        });
        stage.addEventListener('pointerdown', (e) => {
            [ptr.x, ptr.y] = localPoint(e);
            ptr.active = true;
            ptr.down = true;
        });
        stage.addEventListener('pointerup', (e) => {
            if (!ptr.down) return;
            ptr.down = false;
            const [x, y] = localPoint(e);
            pop = { x, y };
            if (e.pointerType !== 'mouse') ptr.active = false; // barmoq ko'tarildi
        });
        stage.addEventListener('pointerleave', leave);
        stage.addEventListener('pointercancel', leave);

        new ResizeObserver(() => {
            if (!stage.clientWidth) return;
            if (!fitCanvas(canvas) && N) return;
            if (layout() && !loop.running) render(0);
        }).observe(stage);

        return {
            start(s) {
                const wasStill = still;
                still = s;
                if (!N) { fitCanvas(canvas); layout(); }
                if (!N) return;
                if (still) {
                    loop.stop();
                    if (!wasStill || mode.some((m) => m !== 0)) snap(si);
                    render(0);
                    return;
                }
                loop.start();
            },
            stop() { loop.stop(); },
            // Harakatsiz rejimda logotiplar animatsiyasiz almashadi
            advance() {
                if (!N || !still) return;
                snap((si + 1) % SCENES.length);
                render(0);
            },
            theme() {
                if (!N) return;
                paint();
                if (!loop.running) render(0);
            },
        };
    }

    // ---------------------------------------------------------------- boshqaruv

    const engine = createEngine();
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
