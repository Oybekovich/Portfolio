// Hero vizuallari: About bo'limining o'ng tomoni uchun 6 ta variant va tanlagich.
// Vaqtinchalik: egasi bittasini tanlagach, qolganlari va tanlagich olib tashlanadi.
//
// Har variant: { start(still), stop(), theme() }.
//  - Faqat tanlangan variant ishlaydi; ekrandan chiqsa yoki tab yashirilsa to'xtaydi.
//  - "Harakatni kamaytirish" (prefers-reduced-motion) yoqilgan bo'lsa bitta tinch kadr chiziladi.
(() => {
    'use strict';

    const root = document.getElementById('hero-visual');
    if (!root) return;

    const VARIANTS = ['code', 'sphere', 'ascii', 'particles', 'liquid', 'bento', 'classic'];
    const STORE_KEY = 'heroVisual';
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isDark = () => document.body.classList.contains('dark');

    // ---------------------------------------------------------------- yordamchilar

    // requestAnimationFrame sikli, kadr tezligi cheklovi bilan (120 Hz ekranda ham 60/30)
    function makeLoop(frame, fps = 60) {
        let id = 0;
        let last = 0;
        const minDt = 1000 / fps;
        function tick(t) {
            id = requestAnimationFrame(tick);
            if (last && t - last < minDt - 2) return;
            const dt = last ? Math.min(t - last, 64) : minDt;
            last = t;
            frame(t, dt);
        }
        return {
            get running() { return id !== 0; },
            start() { if (!id) { last = 0; id = requestAnimationFrame(tick); } },
            stop() { if (id) cancelAnimationFrame(id); id = 0; },
        };
    }

    // Canvas ichki o'lchamini CSS o'lchamiga moslaydi. clientWidth — ochilish
    // animatsiyasidagi scale'ni hisobga olmaydi (getBoundingClientRect esa oladi).
    function fitCanvas(canvas, maxDpr = 2, scale = 1) {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * scale;
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width === w && canvas.height === h) return false;
        canvas.width = w;
        canvas.height = h;
        return true;
    }

    // Kursor (yoki barmoq) holati — element ichidagi CSS piksellarda
    function trackPointer(el) {
        const p = { x: 0, y: 0, active: false };
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            const k = r.width ? el.clientWidth / r.width : 1;
            p.x = (e.clientX - r.left) * k;
            p.y = (e.clientY - r.top) * k;
            p.active = true;
        });
        el.addEventListener('pointerleave', () => { p.active = false; });
        el.addEventListener('pointercancel', () => { p.active = false; });
        return p;
    }

    function hexToRgb(hex) {
        const n = parseInt(hex.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    const lerp = (a, b, t) => a + (b - a) * t;

    // ---------------------------------------------------------------- 1. Kod muharriri

    function codeVisual(stage) {
        const body = stage.querySelector('.hv-code-body');
        const cmdEl = stage.querySelector('.hv-code-cmd');
        const outEl = stage.querySelector('.hv-code-out');

        // [klass, matn] — klass CSS'da rang beradi (hv-k, hv-s, ...)
        const LINES = [
            [['com', '// hello, world 👋']],
            [['k', 'const'], ['p', ' '], ['v', 'developer'], ['p', ' = {']],
            [['p', '  '], ['prop', 'name'], ['p', ': '], ['s', '"A\'lobek Oybekovich"'], ['p', ',']],
            [['p', '  '], ['prop', 'role'], ['p', ': '], ['s', '"Frontend Developer"'], ['p', ',']],
            [['p', '  '], ['prop', 'based'], ['p', ': '], ['s', '"Uzbekistan"'], ['p', ',']],
            [['p', '  '], ['prop', 'stack'], ['p', ': ['], ['s', '"HTML"'], ['p', ', '], ['s', '"CSS"'], ['p', ', '], ['s', '"JS"'], ['p', ', '], ['s', '"Tailwind"'], ['p', '],']],
            [['p', '  '], ['prop', 'shipped'], ['p', ': ['], ['s', '"Zone Manager"'], ['p', ', '], ['s', '"Game Club"'], ['p', '],']],
            [['p', '  '], ['prop', 'learning'], ['p', ': '], ['s', '"Generative AI"'], ['p', ',']],
            [['p', '  '], ['prop', 'coffee'], ['p', ': '], ['n', 'Infinity'], ['p', ',']],
            [['p', '};']],
            [],
            [['v', 'developer'], ['p', '.'], ['fn', 'build'], ['p', '('], ['s', '"your next idea"'], ['p', ');']],
        ].map((line) => line.map(([cls, text]) => [cls, Array.from(text)])); // emoji butun qoladi

        const COMMAND = 'node developer.js';
        const OUTPUT = '✓ Ready to build something great';

        const caret = document.createElement('span');
        caret.className = 'hv-caret';

        let timer = 0;
        let running = false;
        let li = 0, ti = 0, ci = 0, lineEl = null, spanEl = null;

        const wait = (ms) => new Promise((res) => { timer = setTimeout(res, ms); });

        function reset() {
            body.textContent = '';
            cmdEl.textContent = '';
            outEl.textContent = '';
            li = ti = ci = 0;
            lineEl = spanEl = null;
        }

        // Bitta belgini yozadi; qator tugasa '\n', hammasi tugasa false qaytaradi
        function step() {
            if (li >= LINES.length) return false;
            if (!lineEl) {
                lineEl = document.createElement('span');
                lineEl.className = 'hv-ln';
                lineEl.appendChild(caret);
                body.appendChild(lineEl);
            }
            const line = LINES[li];
            if (ti >= line.length) {
                li++; ti = 0; ci = 0; lineEl = null; spanEl = null;
                return '\n';
            }
            const [cls, chars] = line[ti];
            if (!spanEl) {
                spanEl = document.createElement('span');
                spanEl.className = 'hv-' + cls;
                lineEl.insertBefore(spanEl, caret);
            }
            const ch = chars[ci++];
            spanEl.textContent += ch;
            if (ci >= chars.length) { ti++; ci = 0; spanEl = null; }
            return ch;
        }

        function delayFor(ch) {
            if (ch === '\n') return 140;
            if (ch === ',' || ch === '{' || ch === '(') return 70;
            if (ch === ' ') return 18;
            return 18 + Math.random() * 30;
        }

        async function play() {
            reset();
            await wait(350);
            for (let ch = step(); ch !== false; ch = step()) await wait(delayFor(ch));
            cmdEl.after(caret);
            await wait(600);
            for (const ch of COMMAND) {
                cmdEl.textContent += ch;
                await wait(45 + Math.random() * 45);
            }
            await wait(400);
            caret.remove();
            outEl.textContent = OUTPUT;
            await wait(6500);
            stage.classList.add('is-clearing');
            await wait(450);
            stage.classList.remove('is-clearing');
            play();
        }

        function renderAll() {
            reset();
            while (step() !== false) { /* hammasini darhol yozish */ }
            caret.remove();
            cmdEl.textContent = COMMAND;
            outEl.textContent = OUTPUT;
        }

        return {
            start(still) {
                if (running) return;
                running = true;
                if (still) renderAll(); else play();
            },
            stop() {
                running = false;
                clearTimeout(timer); // kutayotgan play() abadiy to'xtaydi
                stage.classList.remove('is-clearing');
            },
            theme() {},
        };
    }

    // ---------------------------------------------------------------- 2. Ko'nikmalar sferasi

    function sphereVisual(stage) {
        const list = stage.querySelector('.hv-sphere-tags');
        // [nom, brend rangi, asosiy ko'nikmami]
        const TAGS = [
            ['HTML5', '#E34F26', 1], ['CSS3', '#2965F1', 1], ['JavaScript', '#F7DF1E', 1],
            ['Tailwind CSS', '#06B6D4', 1], ['SCSS', '#CC6699', 1], ['Git', '#F05032', 1],
            ['GitHub', '', 0], ['Supabase', '#3FCF8E', 0], ['PostgreSQL', '#4169E1', 0],
            ['PWA', '#5A0FC8', 0], ['C#', '#512BD4', 0], ['.NET', '#512BD4', 0],
            ['ASP.NET Core', '#512BD4', 0], ['SignalR', '#0078D4', 0], ['WPF', '#0078D4', 0],
            ['Vercel', '', 0], ['Bash', '#4EAA25', 0], ['VS Code', '#007ACC', 0],
            ['Android Studio', '#3DDC84', 0], ['Cloudflare', '#F38020', 0],
            ['OpenAI API', '#10A37F', 0], ['Generative AI', '#8E75B2', 0],
        ];

        const n = TAGS.length;
        const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
        const els = TAGS.map(([name, color, core], i) => {
            // Fibonachchi sferasi — nuqtalar teng taqsimlanadi
            const y = 1 - ((i + 0.5) / n) * 2;
            const r = Math.sqrt(1 - y * y);
            const a = i * Math.PI * (3 - Math.sqrt(5));
            px[i] = Math.cos(a) * r; py[i] = y; pz[i] = Math.sin(a) * r;
            const li = document.createElement('li');
            li.className = 'hv-tag' + (core ? ' is-core' : '');
            if (color) li.style.setProperty('--c', color);
            li.textContent = name;
            list.appendChild(li);
            return li;
        });

        const BASE_X = 0.0016, BASE_Y = 0.0045;
        let vx = BASE_X, vy = BASE_Y;
        let dragging = false, lastX = 0, lastY = 0;
        const ptr = trackPointer(stage);

        stage.addEventListener('pointerdown', (e) => {
            dragging = true;
            lastX = e.clientX; lastY = e.clientY;
            stage.classList.add('is-dragging');
            stage.setPointerCapture?.(e.pointerId);
        });
        stage.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            vy = (e.clientX - lastX) * 0.006;
            vx = (e.clientY - lastY) * 0.006;
            lastX = e.clientX; lastY = e.clientY;
            if (!loop.running) { rotate(vx, vy); render(); }
        });
        const endDrag = () => { dragging = false; stage.classList.remove('is-dragging'); };
        stage.addEventListener('pointerup', endDrag);
        stage.addEventListener('pointercancel', endDrag);

        function rotate(ax, ay) {
            const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
            for (let i = 0; i < n; i++) {
                // Y o'qi atrofida, keyin X o'qi atrofida
                const x = px[i] * cy + pz[i] * sy;
                let z = -px[i] * sy + pz[i] * cy;
                const y = py[i] * cx - z * sx;
                z = py[i] * sx + z * cx;
                px[i] = x; py[i] = y; pz[i] = z;
            }
        }

        function render() {
            const R = Math.min(list.clientWidth, list.clientHeight) * 0.37;
            for (let i = 0; i < n; i++) {
                const depth = (pz[i] + 1) / 2; // 0 — orqada, 1 — oldida
                const s = 0.6 + 0.62 * depth;
                const el = els[i];
                el.style.transform = `translate(-50%, -50%) translate3d(${(px[i] * R).toFixed(1)}px, ${(-py[i] * R).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
                el.style.opacity = (0.14 + 0.86 * depth * depth).toFixed(3);
                el.style.zIndex = String(Math.round(depth * 100));
            }
        }

        const loop = makeLoop((t, dt) => {
            const f = dt / 16.67;
            if (dragging) {
                vx *= 0.8; vy *= 0.8; // barmoq to'xtasa sfera ham to'xtaydi
            } else {
                // Kursor markazdan qancha uzoq bo'lsa, shuncha tez aylanadi
                let tx = BASE_X, ty = BASE_Y;
                if (ptr.active) {
                    const R = Math.min(stage.clientWidth, stage.clientHeight) * 0.5;
                    tx = ((ptr.y - stage.clientHeight / 2) / R) * 0.025;
                    ty = ((ptr.x - stage.clientWidth / 2) / R) * 0.025;
                }
                vx += (tx - vx) * 0.04 * f;
                vy += (ty - vy) * 0.04 * f;
            }
            rotate(vx * f, vy * f);
            render();
        }, 60);

        return {
            start(still) {
                if (still) { render(); return; }
                loop.start();
            },
            stop() { loop.stop(); },
            theme() {},
        };
    }

    // ---------------------------------------------------------------- 3. ASCII donut

    function asciiVisual(stage) {
        const canvas = stage.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        const COLS = 54, ROWS = 32;
        const CHARS = '.,-~:;=!*#$@'; // yorug'lik oshgani sari "og'irroq" belgi
        const size = COLS * ROWS;
        const zbuf = new Float32Array(size);
        const lum = new Int8Array(size);
        const ptr = trackPointer(stage);

        let A = 1.1, B = 0.35, spin = 0, tiltX = 0, tiltY = 0;
        let cw = 0, ch = 0, palette = [];

        stage.addEventListener('pointerdown', () => { spin = 0.22; });

        function makePalette() {
            // 12 daraja: xira → to'q sariq → yorqin
            const stops = isDark()
                ? [[249, 115, 22, 0.22], [249, 115, 22, 1], [255, 237, 213, 1]]
                : [[234, 88, 12, 0.3], [234, 88, 12, 1], [124, 45, 18, 1]];
            const out = [];
            for (let i = 0; i < CHARS.length; i++) {
                const t = i / (CHARS.length - 1);
                const [a, b, k] = t < 0.6 ? [stops[0], stops[1], t / 0.6] : [stops[1], stops[2], (t - 0.6) / 0.4];
                const c = a.map((v, j) => lerp(v, b[j], k));
                out.push(`rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3].toFixed(2)})`);
            }
            return out;
        }

        function setup() {
            cw = canvas.width / COLS;
            ch = canvas.height / ROWS;
            palette = makePalette();
        }

        // Torus nuqtalari aylantiriladi, proyeksiya qilinadi, z-bufer bilan eng yaqini qoladi.
        // Formula: Andy Sloane, "Donut math: how donut.c works" (a1k0n.net, 2011).
        function draw(a, b) {
            zbuf.fill(0);
            lum.fill(-1);
            const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b);
            const K2 = 5;
            const K1y = (ROWS * K2 * 3) / (8 * 3) * 0.92;
            const K1x = K1y * (ch / cw); // katak to'rtburchak emas — donut dumaloq ko'rinsin
            for (let th = 0; th < 6.283; th += 0.08) {
                const ct = Math.cos(th), st = Math.sin(th);
                const ox = 2 + ct, oy = st; // R2 = 2, R1 = 1
                for (let ph = 0; ph < 6.283; ph += 0.025) {
                    const cp = Math.cos(ph), sp = Math.sin(ph);
                    const x = ox * (cB * cp + sA * sB * sp) - oy * cA * sB;
                    const y = ox * (sB * cp - sA * cB * sp) + oy * cA * cB;
                    const ooz = 1 / (K2 + cA * ox * sp + oy * sA);
                    const xp = (COLS / 2 + K1x * ooz * x) | 0;
                    const yp = (ROWS / 2 - K1y * ooz * y) | 0;
                    if (xp < 0 || xp >= COLS || yp < 0 || yp >= ROWS) continue;
                    const idx = xp + yp * COLS;
                    if (ooz <= zbuf[idx]) continue;
                    zbuf[idx] = ooz;
                    const L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
                    lum[idx] = L > 0 ? Math.min(CHARS.length - 1, (L * 8) | 0) : 0;
                }
            }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.font = `700 ${(ch * 0.95).toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let lev = 0; lev < CHARS.length; lev++) {
                ctx.fillStyle = palette[lev];
                const c = CHARS[lev];
                for (let i = 0; i < size; i++) {
                    if (lum[i] !== lev) continue;
                    ctx.fillText(c, ((i % COLS) + 0.5) * cw, (((i / COLS) | 0) + 0.5) * ch);
                }
            }
        }

        const loop = makeLoop((t, dt) => {
            const f = dt / 33.3;
            // Kursor tomonga og'adi; bosilsa tez aylanib, sekin to'xtaydi
            const tx = ptr.active ? (ptr.y / stage.clientHeight - 0.5) * 1.4 : 0;
            const ty = ptr.active ? (ptr.x / stage.clientWidth - 0.5) * 1.4 : 0;
            tiltX += (tx - tiltX) * 0.08 * f;
            tiltY += (ty - tiltY) * 0.08 * f;
            A += (0.04 + spin) * f;
            B += (0.02 + spin * 0.5) * f;
            spin *= Math.pow(0.94, f);
            draw(A + tiltX, B + tiltY);
        }, 30);

        new ResizeObserver(() => {
            if (!stage.clientWidth || !fitCanvas(canvas)) return;
            setup();
            if (!loop.running) draw(A, B);
        }).observe(stage);
        fitCanvas(canvas);
        setup();

        return {
            start(still) {
                if (still) { draw(A, B); return; }
                loop.start();
            },
            stop() { loop.stop(); },
            theme() { palette = makePalette(); if (!loop.running) draw(A, B); },
        };
    }

    // ---------------------------------------------------------------- 4. Zarrachalar

    function particlesVisual(stage) {
        const canvas = stage.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        const SHAPES = ['</>', '{ }', 'JS', 'UI'];
        const ptr = trackPointer(stage);

        let W = 0, H = 0, dpr = 1, N = 0;
        let x, y, vx, vy, tx, ty, kind;
        let shape = 0, shapeAt = 0, colors = { a: '', b: '' };

        // Matnni ko'rinmas canvas'ga chizib, harflar ichidan teng oraliqdagi nuqtalarni oladi
        function sample(text, count) {
            if (W < 2 || H < 2) return [];
            const off = document.createElement('canvas');
            off.width = W; off.height = H;
            const o = off.getContext('2d', { willReadFrequently: true });
            let fs = H * 0.52;
            const font = (s) => `800 ${s}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
            o.font = font(fs);
            const mw = o.measureText(text).width;
            if (mw > W * 0.8) { fs *= (W * 0.8) / mw; o.font = font(fs); }
            o.textAlign = 'center';
            o.textBaseline = 'middle';
            o.fillText(text, W / 2, H * 0.47);
            const data = o.getImageData(0, 0, W, H).data;
            const filled = (px, py) => data[((py | 0) * W + (px | 0)) * 4 + 3] > 128;

            let area = 0;
            for (let py = 0; py < H; py += 2) for (let px = 0; px < W; px += 2) if (filled(px, py)) area += 4;
            const step = Math.max(2.5, Math.sqrt(area / count));
            const pts = [];
            for (let py = step / 2; py < H; py += step) {
                for (let px = step / 2; px < W; px += step) if (filled(px, py)) pts.push([px, py]);
            }
            for (let i = pts.length - 1; i > 0; i--) { // aralashtirish
                const j = (Math.random() * (i + 1)) | 0;
                [pts[i], pts[j]] = [pts[j], pts[i]];
            }
            return pts;
        }

        function setTargets() {
            const pts = sample(SHAPES[shape], N);
            if (!pts.length) return;
            for (let i = 0; i < N; i++) {
                const p = pts[i % pts.length];
                tx[i] = p[0]; ty[i] = p[1];
            }
        }

        function setup() {
            W = canvas.clientWidth; H = canvas.clientHeight;
            dpr = canvas.width / Math.max(1, W);
            const nextN = Math.max(650, Math.min(1400, Math.round((W * H) / 190)));
            if (nextN !== N) {
                N = nextN;
                x = new Float32Array(N); y = new Float32Array(N);
                vx = new Float32Array(N); vy = new Float32Array(N);
                tx = new Float32Array(N); ty = new Float32Array(N);
                kind = new Uint8Array(N);
                for (let i = 0; i < N; i++) {
                    x[i] = Math.random() * W; y[i] = Math.random() * H;
                    kind[i] = Math.random() < 0.18 ? 1 : 0;
                }
            }
            setTargets();
            readColors();
        }

        function readColors() {
            const cs = getComputedStyle(document.body);
            colors = { a: cs.getPropertyValue('--accent').trim() || '#f97316', b: isDark() ? '#ffffff' : '#111827' };
        }

        function burst(cx, cy) {
            for (let i = 0; i < N; i++) {
                const dx = x[i] - cx, dy = y[i] - cy;
                const d = Math.sqrt(dx * dx + dy * dy) || 1;
                const f = 14 * Math.max(0.15, 1 - d / (W * 0.7));
                vx[i] += (dx / d) * f * (0.6 + Math.random() * 0.8);
                vy[i] += (dy / d) * f * (0.6 + Math.random() * 0.8);
            }
        }

        stage.addEventListener('pointerdown', (e) => {
            const r = stage.getBoundingClientRect();
            const k = r.width ? stage.clientWidth / r.width : 1;
            burst((e.clientX - r.left) * k, (e.clientY - r.top) * k);
        });

        function paint() {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            const s = W > 400 ? 2.2 : 2;
            for (let k = 0; k < 2; k++) {
                ctx.fillStyle = k ? colors.b : colors.a;
                for (let i = 0; i < N; i++) if (kind[i] === k) ctx.fillRect(x[i] - s / 2, y[i] - s / 2, s, s);
            }
        }

        const loop = makeLoop((t) => {
            if (!shapeAt) shapeAt = t;
            if (t - shapeAt > 4800) { // har ~5 soniyada boshqa belgi
                shapeAt = t;
                shape = (shape + 1) % SHAPES.length;
                setTargets();
                for (let i = 0; i < N; i++) { vx[i] += (Math.random() - 0.5) * 6; vy[i] += (Math.random() - 0.5) * 6; }
            }
            const R = Math.min(W, H) * 0.17, R2 = R * R;
            for (let i = 0; i < N; i++) {
                const wob = Math.sin(t * 0.002 + i) * 0.6;
                let ax = (tx[i] + wob - x[i]) * 0.012;
                let ay = (ty[i] - wob - y[i]) * 0.012;
                if (ptr.active) {
                    const dx = x[i] - ptr.x, dy = y[i] - ptr.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < R2) {
                        const d = Math.sqrt(d2) || 1;
                        const f = (1 - d / R) * 2.4;
                        ax += (dx / d) * f; ay += (dy / d) * f;
                    }
                }
                vx[i] = (vx[i] + ax) * 0.88;
                vy[i] = (vy[i] + ay) * 0.88;
                x[i] += vx[i]; y[i] += vy[i];
            }
            paint();
        }, 60);

        let still = false;
        new ResizeObserver(() => {
            if (!stage.clientWidth || !fitCanvas(canvas)) return;
            setup();
            if (still) { x.set(tx); y.set(ty); paint(); }
        }).observe(stage);
        fitCanvas(canvas);
        setup();

        return {
            start(isStill) {
                still = isStill;
                if (still) { x.set(tx); y.set(ty); paint(); return; }
                shapeAt = 0;
                loop.start();
            },
            stop() { loop.stop(); },
            theme() { readColors(); if (!loop.running) paint(); },
        };
    }

    // ---------------------------------------------------------------- 5. Suyuq gradient (WebGL)

    function liquidVisual(stage) {
        const canvas = stage.querySelector('canvas');
        const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
        const noop = { start() {}, stop() {}, theme() {} };
        if (!gl) { stage.classList.add('no-webgl'); return noop; }

        const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
        // Silliq oqim: koordinatalar bir necha marta sinus bilan buriladi (sine domain warping) —
        // natija ipakdek oqadigan suyuqlik. Kursor yaqinidagi oqimni o'ziga tortadi.
        const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_hover;
uniform vec3 u_c0, u_c1, u_c2, u_c3;

void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = (uv - 0.5) * 3.6;
    vec2 m = (u_mouse - 0.5) * 3.6;
    vec2 d = p - m;
    p -= d * u_hover * 0.45 * exp(-dot(d, d) * 1.2);

    float t = u_time * 0.22;
    for (int i = 1; i < 7; i++) {
        float fi = float(i);
        p.x += 0.8 / fi * sin(fi * p.y * 1.1 + t + 0.5 * fi);
        p.y += 0.8 / fi * cos(fi * p.x * 0.9 - t * 0.8 + 0.8 * fi);
    }
    float v = 0.5 + 0.5 * sin(p.x * 1.3 + p.y * 0.9);
    float w = 0.5 + 0.5 * cos(p.y * 1.3 - p.x * 0.45 + t);

    vec3 col = mix(u_c0, u_c1, smoothstep(0.0, 0.5, v));
    col = mix(col, u_c2, smoothstep(0.4, 0.85, v));
    col = mix(col, u_c3, smoothstep(0.55, 1.0, w) * smoothstep(0.55, 1.0, v) * 0.9);
    col += pow(smoothstep(0.82, 1.0, v), 5.0) * 0.3;
    float vig = smoothstep(1.6, 0.4, length(uv - 0.5) * 2.0);
    gl_FragColor = vec4(col * mix(0.8, 1.0, vig), 1.0);
}`;

        function compile(type, src) {
            const sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
            return sh;
        }

        let prog;
        try {
            prog = gl.createProgram();
            gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
            gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
            gl.linkProgram(prog);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
        } catch (err) {
            console.error(err);
            stage.classList.add('no-webgl');
            return noop;
        }
        gl.useProgram(prog);

        // Butun ekranni qoplaydigan bitta uchburchak
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const U = {};
        ['u_res', 'u_time', 'u_mouse', 'u_hover', 'u_c0', 'u_c1', 'u_c2', 'u_c3']
            .forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

        function setColors() {
            const set = isDark()
                ? ['#0d0603', '#7c2d12', '#f97316', '#fcd34d']
                : ['#fff4e8', '#fdba74', '#f97316', '#e11d48'];
            set.forEach((hex, i) => {
                const [r, g, b] = hexToRgb(hex);
                gl.uniform3f(U['u_c' + i], r / 255, g / 255, b / 255);
            });
        }
        setColors();

        const ptr = trackPointer(stage);
        let mx = 0.5, my = 0.5, hover = 0, time = 7;

        function draw() {
            // Gradient silliq — ichki o'lcham kichik (tezroq), CSS uni kattalashtiradi
            if (fitCanvas(canvas, 1, 0.6)) gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(U.u_res, canvas.width, canvas.height);
            gl.uniform1f(U.u_time, time);
            gl.uniform2f(U.u_mouse, mx, my);
            gl.uniform1f(U.u_hover, hover);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        const loop = makeLoop((t, dt) => {
            const f = dt / 16.67;
            time += dt / 1000;
            const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
            if (ptr.active) {
                mx += (ptr.x / w - mx) * 0.08 * f;
                my += (1 - ptr.y / h - my) * 0.08 * f;
            }
            hover += ((ptr.active ? 1 : 0) - hover) * 0.04 * f;
            draw();
        }, 60);

        return {
            start(still) {
                if (still) { draw(); return; }
                loop.start();
            },
            stop() { loop.stop(); },
            theme() { setColors(); if (!loop.running) draw(); },
        };
    }

    // ---------------------------------------------------------------- 6. Bento

    function bentoVisual(stage) {
        const hm = stage.querySelector('.hv-clock-hm');
        const sec = stage.querySelector('.hv-clock-s');
        const icon = stage.querySelector('.hv-clock-icon');
        const tiles = stage.querySelectorAll('.hv-tile');
        const counters = stage.querySelectorAll('[data-count]');
        let clockTimer = 0, raf = 0, running = false;

        // O'zbekiston: UTC+5, yozgi vaqt yo'q
        function tick() {
            const d = new Date(Date.now() + 5 * 3600 * 1000);
            const pad = (v) => String(v).padStart(2, '0');
            const h = d.getUTCHours();
            hm.textContent = `${pad(h)}:${pad(d.getUTCMinutes())}`;
            sec.textContent = `:${pad(d.getUTCSeconds())}`;
            icon.classList.toggle('is-night', h < 6 || h >= 19);
        }

        function countUp() {
            const t0 = performance.now();
            const step = (t) => {
                const k = Math.min(1, (t - t0) / 1300);
                const e = 1 - Math.pow(1 - k, 3);
                counters.forEach((el) => { el.textContent = String(Math.round(Number(el.dataset.count) * e)); });
                if (k < 1) raf = requestAnimationFrame(step);
            };
            raf = requestAnimationFrame(step);
        }

        function showFinal() {
            counters.forEach((el) => { el.textContent = el.dataset.count; });
        }

        // Kursor ostidagi yorug' dog' (spotlight)
        stage.addEventListener('pointermove', (e) => {
            tiles.forEach((tile) => {
                const r = tile.getBoundingClientRect();
                tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
                tile.style.setProperty('--my', `${e.clientY - r.top}px`);
            });
        });

        return {
            start(still) {
                if (running) return;
                running = true;
                tick();
                clockTimer = setInterval(tick, 1000);
                if (still) showFinal(); else countUp();
            },
            stop() {
                running = false;
                clearInterval(clockTimer);
                cancelAnimationFrame(raf);
                showFinal();
            },
            theme() {},
        };
    }

    // ---------------------------------------------------------------- boshqaruv

    const factories = {
        code: codeVisual,
        sphere: sphereVisual,
        ascii: asciiVisual,
        particles: particlesVisual,
        liquid: liquidVisual,
        bento: bentoVisual,
    };
    const instances = {};
    const buttons = root.querySelectorAll('.hv-pick');
    let current = null;
    let inView = true;

    function run() {
        const inst = instances[current];
        if (!inst) return;
        if (inView && !document.hidden) inst.start(reduceMq.matches);
        else inst.stop();
    }

    function select(name) {
        if (!VARIANTS.includes(name)) name = VARIANTS[0];
        if (name === current) return;
        if (current && instances[current]) instances[current].stop();
        current = name;
        root.dataset.variant = name;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === name)));
        try { localStorage.setItem(STORE_KEY, name); } catch { /* maxfiy rejim */ }

        const stage = root.querySelector(`.hv-stage[data-hero="${name}"]`);
        if (stage && factories[name] && !instances[name]) {
            try {
                instances[name] = factories[name](stage);
            } catch (err) {
                console.error('Hero visual:', name, err);
            }
        }
        // Element ko'rinib, o'lchami aniq bo'lgach boshlanadi
        requestAnimationFrame(run);
    }

    buttons.forEach((b) => b.addEventListener('click', () => {
        select(b.dataset.pick);
        // Manzil ?hero=N bo'ladi: yangilansa ham shu variant ochiladi, havolani yuborish mumkin
        const i = VARIANTS.indexOf(current);
        const url = new URL(location.href);
        url.searchParams.set('hero', current === 'classic' ? '0' : String(i + 1));
        history.replaceState(history.state, '', url);
    }));

    // ?hero=3 yoki ?hero=ascii — havola orqali ham ochiladi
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
    reduceMq.addEventListener?.('change', () => {
        if (instances[current]) instances[current].stop();
        run();
    });

    // Tungi/kunduzgi rejim almashsa canvas ranglari yangilanadi
    new MutationObserver(() => {
        Object.values(instances).forEach((inst) => inst.theme());
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
