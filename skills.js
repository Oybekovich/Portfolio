// "Skills" bo'limi: 6 ta ko'rinish va tanlagich (egasi bittasini tanlagach qolganlari olib tashlanadi).
//
//   ★ Tavsiya   — jonli bento + har kartada "qaysi loyihada" + kursor yorug'ligi
//   1 Isbot     — ko'nikma tanlanadi, o'ng tomonda u ishlatilgan loyihalar (muqova bilan)
//   2 Bento     — har kartada texnologiyaning kichik jonli namunasi
//   3 Terminal  — buyruqlar bilan (skills, where js, projects, open …)
//   4 Fizika    — logotiplar tushadi, sudrab otish mumkin
//   5 Xarita    — ko'nikmalar chiziqlar bilan loyihalarga ulangan
//   6 Spotlight — kursor ortidan yorug'lik, logotiplar o'z rangiga kiradi
//   0 Hozirgi   — eski progress-bar kartalar (index.html dagi #sk-classic)
//
// Ma'lumot bitta joyda (SKILLS, PROJECTS); ko'nikma → loyiha bog'lanishi loyiha kartalaridagi teglardan.
// Tanlov localStorage va ?skills=<nom> manzilida saqlanadi. Faqat tanlangan variant ishlaydi; bo'lim
// ekrandan chiqsa yoki tab yashirilsa to'xtaydi; reduced-motion'da harakat yo'q. Tashqi kutubxona yo'q.
(() => {
    'use strict';

    const stage = document.getElementById('sk-stage');
    const classic = document.getElementById('sk-classic');
    const switcher = document.getElementById('sk-switcher');
    if (!stage || !classic || !switcher) return;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = () => reduceMq.matches;
    const lang = () => {
        const l = document.documentElement.lang;
        return l === 'uz' || l === 'ru' ? l : 'en';
    };
    const T = (o) => (typeof o === 'string' ? o : o[lang()] || o.en);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // ---------------------------------------------------------------- ma'lumot

    const PROJECTS = {
        zm: { name: 'Zone Manager', cover: 'zone-manager', idx: 0,
            kind: { en: 'Live SaaS for game clubs', uz: "O'yin klublari uchun SaaS", ru: 'SaaS для игровых клубов' } },
        gc: { name: 'Game Club Management', short: 'Game Club', cover: 'game-club', idx: 1,
            kind: { en: 'Windows system for a PC club', uz: 'Kompyuter klubi uchun Windows tizimi', ru: 'Windows-система для компьютерного клуба' } },
        dq: { name: 'DAK Quiz', cover: 'dak-quiz', idx: 2,
            kind: { en: 'Exam practice web app', uz: 'Imtihonga tayyorlov sayti', ru: 'Сайт подготовки к экзамену' } },
        hb: { name: 'Hisobim', cover: 'hisobim', idx: 3,
            kind: { en: 'Android debt-book app', uz: 'Android qarz daftari', ru: 'Android-приложение для долгов' } },
    };
    const PKEYS = Object.keys(PROJECTS);
    const pname = (k) => PROJECTS[k].short || PROJECTS[k].name;

    const GROUPS = {
        core: { en: 'Core', uz: 'Asosiy', ru: 'Основное' },
        shipped: { en: 'In shipped projects', uz: 'Loyihalarimda', ru: 'В моих проектах' },
        tools: { en: 'Tools & platforms', uz: 'Vositalar', ru: 'Инструменты' },
        learning: { en: 'Exploring now', uz: "Hozir o'rganyapman", ru: 'Сейчас изучаю' },
    };
    const GKEYS = Object.keys(GROUPS);

    // id, nom, sprayt belgisi (icons/stack.svg), brend rangi, guruh, loyihalar, qidiruv uchun boshqa nomlar
    const SKILLS = [
        { id: 'html', name: 'HTML5', icon: 'html5', color: '#E34F26', group: 'core', projects: ['zm', 'gc', 'dq'], alias: ['html'] },
        { id: 'css', name: 'CSS3', icon: 'css3', color: '#2F8FE0', group: 'core', projects: ['zm', 'gc', 'dq'], alias: ['css'] },
        { id: 'js', name: 'JavaScript', icon: 'javascript', color: '#F7DF1E', group: 'core', projects: ['zm', 'gc', 'dq'], alias: ['js', 'es6'] },
        { id: 'tailwind', name: 'Tailwind CSS', short: 'Tailwind', icon: 'tailwind', color: '#38BDF8', group: 'core', projects: [], alias: ['tw', 'tailwindcss'] },
        { id: 'sass', name: 'SCSS / SASS', short: 'Sass', icon: 'sass', color: '#CC6699', group: 'core', projects: [], alias: ['scss'] },
        { id: 'git', name: 'Git / GitHub', short: 'Git', icon: 'git', color: '#F05032', group: 'core', projects: ['zm', 'gc', 'dq', 'hb'], alias: ['github'] },
        { id: 'supabase', name: 'Supabase', icon: 'supabase', color: '#3FCF8E', group: 'shipped', projects: ['zm', 'hb'] },
        { id: 'postgres', name: 'PostgreSQL', short: 'Postgres', icon: 'postgresql', color: '#4169E1', group: 'shipped', projects: ['zm'], alias: ['postgresql', 'sql'] },
        { id: 'pwa', name: 'PWA', icon: 'pwa', color: '#5A0FC8', group: 'shipped', projects: ['zm'] },
        { id: 'dotnet', name: 'C# · .NET', short: 'C# .NET', icon: 'dotnet', color: '#512BD4', group: 'shipped', projects: ['gc'], alias: ['c#', 'csharp', '.net', 'net'] },
        { id: 'aspnet', name: 'ASP.NET Core', short: 'ASP.NET', icon: 'server', color: '#512BD4', group: 'shipped', projects: ['gc'], alias: ['asp.net'] },
        { id: 'signalr', name: 'SignalR', icon: 'radio', color: '#0078D4', group: 'shipped', projects: ['gc'] },
        { id: 'wpf', name: 'WPF', icon: 'window', color: '#0078D4', group: 'shipped', projects: ['gc'] },
        { id: 'vercel', name: 'Vercel', icon: 'vercel', color: '', group: 'shipped', projects: ['zm', 'gc', 'dq', 'hb'] },
        { id: 'bash', name: 'Bash', icon: 'bash', color: '#4EAA25', group: 'tools', projects: [], alias: ['shell'] },
        { id: 'vscode', name: 'VS Code', icon: 'vscode', color: '#007ACC', group: 'tools', projects: [], alias: ['code'] },
        { id: 'astudio', name: 'Android Studio', short: 'Android St.', icon: 'androidstudio', color: '#3DDC84', group: 'tools', projects: ['hb'], alias: ['android'] },
        { id: 'cloudflare', name: 'Cloudflare', icon: 'cloudflare', color: '#F38020', group: 'tools', projects: [] },
        { id: 'openai', name: 'OpenAI API', short: 'OpenAI', icon: 'openai', color: '#10A37F', group: 'learning', projects: [], alias: ['ai', 'gpt'] },
        { id: 'genai', name: 'Generative AI', short: 'Gen AI', icon: 'sparkles', color: '#8E75B2', group: 'learning', projects: [], alias: ['genai'] },
    ];
    const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
    const inGroup = (g) => SKILLS.filter((s) => s.group === g);
    const sname = (s) => s.short || s.name;
    const projectStack = (k) => SKILLS.filter((s) => s.projects.includes(k));

    const STATUS = {
        core: { en: 'Courses & practice', uz: 'Kurs va mashqlarda', ru: 'Курсы и практика' },
        tools: { en: 'Every day', uz: 'Har kuni', ru: 'Каждый день' },
        learning: { en: 'Learning now', uz: "O'rganyapman", ru: 'Изучаю' },
    };
    const STATUS_LONG = {
        core: { en: 'Practised in courses and exercises — not in a shipped project yet.', uz: "Kurslar va mashqlarda ishlatganman — ishga tushgan loyihada hali yo'q.", ru: 'Использовал на курсах и в упражнениях — в запущенных проектах пока нет.' },
        tools: { en: 'Part of my everyday workflow.', uz: 'Har kungi ish jarayonimning bir qismi.', ru: 'Часть моей ежедневной работы.' },
        learning: { en: 'Learning it now to bring AI into real products.', uz: "Haqiqiy mahsulotlarga sun'iy intellekt qo'shish uchun hozir o'rganyapman.", ru: 'Изучаю сейчас, чтобы добавлять ИИ в реальные продукты.' },
    };

    // "3 ta loyihada" / "In 3 projects" / "В 3 проектах"; loyihasiz bo'lsa holat
    function usage(s) {
        const n = s.projects.length;
        if (!n) return T(STATUS[s.group] || STATUS.core);
        return T({
            en: `In ${n} project${n > 1 ? 's' : ''}`,
            uz: `${n} ta loyihada`,
            ru: `В ${n} проект${n > 1 ? 'ах' : 'е'}`,
        });
    }

    const UI = {
        usedIn: { en: 'Used in', uz: 'Qayerda', ru: 'Где' },
        view: { en: 'View', uz: "Ko'rish", ru: 'Смотреть' },
        go: { en: 'Go to project', uz: "Loyihaga o'tish", ru: 'К проекту' },
        replay: { en: 'Drop again', uz: 'Qayta tashlash', ru: 'Бросить снова' },
        dragHint: { en: 'Drag & throw · tap for details', uz: 'Sudrang va otib yuboring · bossangiz tafsilot', ru: 'Тяните и бросайте · нажмите для деталей' },
        alsoShipped: { en: 'Also shipped with', uz: 'Loyihalarda yana', ru: 'Ещё в проектах' },
        mapHint: { en: 'Hover or tap a skill to see where it is used', uz: "Ko'nikma ustiga boring yoki bosing — qayerda ishlatilgani yonadi", ru: 'Наведите или нажмите на навык — подсветятся проекты' },
        proofHint: { en: 'Pick a skill — see the real projects behind it', uz: "Ko'nikmani tanlang — orqasidagi haqiqiy loyihalarni ko'ring", ru: 'Выберите навык — увидите реальные проекты' },
        projectsTitle: { en: 'Projects', uz: 'Loyihalar', ru: 'Проекты' },
        stackIn: { en: 'Built here with', uz: 'Bu yerda ishlatilgan', ru: 'Использовано здесь' },
    };

    // ---------------------------------------------------------------- yordamchilar

    const icon = (s, cls = 'sk-ico') =>
        `<svg class="${cls}" aria-hidden="true"><use href="icons/stack.svg#${s.icon}"></use></svg>`;
    const brand = (s) => `--brand:${s.color || 'var(--text-color)'}`;

    // requestAnimationFrame sikli, kadr tezligi cheklovi bilan (hero-visuals.js dagidek)
    function makeLoop(frame, fps = 60) {
        let id = 0;
        let last = 0;
        const minDt = 1000 / fps;
        function tick(t) {
            id = requestAnimationFrame(tick);
            if (last && t - last < minDt - 2) return;
            const dt = last ? Math.min(t - last, 70) : minDt;
            last = t;
            frame(dt / 1000, t);
        }
        return {
            get running() { return id !== 0; },
            start() { if (!id) { last = 0; id = requestAnimationFrame(tick); } },
            stop() { cancelAnimationFrame(id); id = 0; },
        };
    }

    // Loyiha kartasiga surish va bir zum yoritish
    function goToProject(key) {
        const card = document.querySelectorAll('#projects .project-card')[PROJECTS[key].idx];
        if (!card) return;
        card.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
        card.classList.remove('sk-flash');
        void card.offsetWidth;
        card.classList.add('sk-flash');
        setTimeout(() => card.classList.remove('sk-flash'), 2400);
    }

    const projectButtons = (keys) =>
        keys.map((k) => `<button type="button" class="sk-plink" data-go="${k}">${pname(k)}</button>`).join('');

    // Ichidagi [data-go] tugmalari loyihaga olib boradi
    function wireGo(root) {
        root.addEventListener('click', (e) => {
            const b = e.target.closest('[data-go]');
            if (b && root.contains(b)) goToProject(b.dataset.go);
        });
    }

    // Kursor yorug'ligi: har kartaga --mx/--my (karta ichidagi px) va --lit (0..1, yaqinlik) yoziladi.
    // Sensorli ekranda yorug'lik o'zi sekin aylanib yuradi.
    function attachSpot(root, selector, radius = 340) {
        let tiles = [];
        let rects = [];
        let rr = null;
        let dirty = true;
        let pointerIn = false;
        let active = false;
        const idle = () => active && !pointerIn && !reduced();
        const measure = () => {
            tiles = [...root.querySelectorAll(selector)];
            rr = root.getBoundingClientRect();
            rects = tiles.map((t) => {
                const r = t.getBoundingClientRect();
                return { x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height };
            });
            dirty = false;
        };
        function light(px, py, strength = 1) {
            if (dirty) measure();
            for (let i = 0; i < tiles.length; i++) {
                const r = rects[i];
                const st = tiles[i].style;
                st.setProperty('--mx', `${(px - r.x).toFixed(1)}px`);
                st.setProperty('--my', `${(py - r.y).toFixed(1)}px`);
                const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
                const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
                const lit = clamp(1 - Math.hypot(dx, dy) / radius, 0, 1) * strength;
                st.setProperty('--lit', lit.toFixed(3));
            }
            root.style.setProperty('--gx', `${px.toFixed(1)}px`);
            root.style.setProperty('--gy', `${py.toFixed(1)}px`);
        }
        function dark() {
            tiles.forEach((t) => {
                t.style.setProperty('--lit', '0');
                t.style.setProperty('--mx', '-9999px');
                t.style.setProperty('--my', '-9999px');
            });
            root.style.setProperty('--gx', '-9999px');
        }
        const onMove = (e) => {
            if (e.pointerType === 'touch') return;
            if (!pointerIn) { pointerIn = true; orbit.stop(); dirty = true; }
            light(e.clientX - rr.left, e.clientY - rr.top);
        };
        const onEnter = (e) => { if (e.pointerType !== 'touch') { pointerIn = true; orbit.stop(); measure(); } };
        const onLeave = () => { pointerIn = false; dark(); t0 = 0; if (idle()) orbit.start(); };
        const markDirty = () => { dirty = true; };
        root.addEventListener('pointerenter', onEnter);
        root.addEventListener('pointermove', onMove);
        root.addEventListener('pointerleave', onLeave);
        window.addEventListener('scroll', markDirty, { passive: true });
        const ro = new ResizeObserver(markDirty);
        ro.observe(root);

        let t0 = 0;
        const orbit = makeLoop((dt, t) => {
            if (dirty) measure();
            if (!t0) t0 = t;
            const s = (t - t0) / 1000;
            light(rr.width * (0.5 + Math.cos(s * 0.45) * 0.4), rr.height * (0.5 + Math.sin(s * 0.7) * 0.38), 0.85);
        }, 30);
        dark();
        return {
            start() { active = true; if (idle()) orbit.start(); },
            stop() { active = false; orbit.stop(); },
            destroy() {
                orbit.stop();
                ro.disconnect();
                window.removeEventListener('scroll', markDirty);
            },
            refresh: markDirty,
        };
    }

    // =============================================================== 2 / ★  JONLI BENTO

    const DEMO_TEXT = {
        hello: { en: 'Hello, world!', uz: 'Salom, dunyo!', ru: 'Привет, мир!' },
        start: { en: 'Start', uz: 'Boshlash', ru: 'Старт' },
        click: { en: 'Click me', uz: 'Bosing', ru: 'Нажми' },
        clicks: { en: 'clicks', uz: 'marta', ru: 'нажатий' },
        tapToTry: { en: 'tap to try', uz: "bosib ko'ring", ru: 'попробуйте' },
        badge: { en: 'New', uz: 'Yangi', ru: 'Новое' },
        commit: { en: 'commit', uz: 'commit', ru: 'commit' },
    };

    // HTML: kod harfma-harf yoziladi, o'ngda natija paydo bo'ladi
    function demoHtml() {
        const lines = [
            '<section class="card">',
            `  <h1>${T(DEMO_TEXT.hello)}</h1>`,
            `  <button>${T(DEMO_TEXT.start)}</button>`,
            '</section>',
        ];
        const full = lines.join('\n');
        // Har belgining rangi oldindan: teg, atribut, qator, matn
        const kinds = [];
        let inTag = false;
        let inStr = false;
        let afterName = false;
        for (let i = 0; i < full.length; i++) {
            const c = full[i];
            if (!inTag && c === '<') { inTag = true; afterName = false; kinds.push('t'); continue; }
            if (inTag) {
                if (inStr) { kinds.push('s'); if (c === '"') inStr = false; continue; }
                if (c === '"') { inStr = true; kinds.push('s'); continue; }
                if (c === '>') { inTag = false; kinds.push('t'); continue; }
                if (c === ' ') afterName = true;
                kinds.push(afterName ? (c === '=' ? 'p' : 'a') : 't');
                continue;
            }
            kinds.push('x');
        }
        const ends = [];
        let acc = 0;
        lines.forEach((l) => { acc += l.length + 1; ends.push(acc - 1); });
        const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        function paint(n) {
            let out = '';
            let i = 0;
            while (i < n) {
                const k = kinds[i];
                let j = i;
                while (j < n && kinds[j] === k) j++;
                out += `<span class="k-${k}">${esc(full.slice(i, j))}</span>`;
                i = j;
            }
            return out;
        }
        return {
            html: `<div class="sk-demo sk-demo-html">
                <pre class="sk-code" aria-hidden="true"><code></code><span class="sk-caret"></span></pre>
                <div class="sk-html-preview" aria-hidden="true">
                    <div class="sk-hp-card"><div class="sk-hp-h1">${T(DEMO_TEXT.hello)}</div><div class="sk-hp-btn">${T(DEMO_TEXT.start)}</div></div>
                </div>
            </div>`,
            mount(el) {
                const code = el.querySelector('code');
                const card = el.querySelector('.sk-hp-card');
                const h1 = el.querySelector('.sk-hp-h1');
                const btn = el.querySelector('.sk-hp-btn');
                let n = -1;
                let wait = 0;
                function show(c) {
                    if (c === n) return;
                    n = c;
                    code.innerHTML = paint(c);
                    card.classList.toggle('on', c > ends[0]);
                    h1.classList.toggle('on', c >= ends[1]);
                    btn.classList.toggle('on', c >= ends[2]);
                }
                let pos = 0;
                if (reduced()) show(full.length);
                return {
                    tick(dt) {
                        if (wait > 0) { wait -= dt; if (wait <= 0 && pos >= full.length) pos = 0; return; }
                        pos = Math.min(full.length, pos + dt * 26);
                        show(Math.floor(pos));
                        if (pos >= full.length) wait = 2.6;
                    },
                    still() { show(full.length); },
                };
            },
        };
    }

    // CSS: shakl; xususiyatlar tugma bilan yoqiladi, o'ng tomonda kod
    function demoCss() {
        const props = [
            { k: 'radius', label: 'border-radius', decl: 'border-radius: 42% 58% 63% 37%;' },
            { k: 'rotate', label: 'rotate', decl: 'rotate: 45deg;' },
            { k: 'grad', label: 'gradient', decl: 'background: linear-gradient(…);' },
            { k: 'glow', label: 'box-shadow', decl: 'box-shadow: 0 0 40px …;' },
        ];
        return {
            html: `<div class="sk-demo sk-demo-css">
                <div class="sk-css-stage"><div class="sk-blob"></div></div>
                <div class="sk-chips-row">${props.map((p) => `<button type="button" class="sk-mini" data-p="${p.k}" aria-pressed="false">${p.label}</button>`).join('')}</div>
                <pre class="sk-code sk-code-sm" aria-hidden="true"><code></code></pre>
            </div>`,
            mount(el) {
                const blob = el.querySelector('.sk-blob');
                const code = el.querySelector('code');
                const btns = [...el.querySelectorAll('[data-p]')];
                const on = new Set(['radius', 'grad']);
                let auto = true;
                let timer = 0;
                let ai = 0;
                function render() {
                    btns.forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.p))));
                    props.forEach((p) => blob.classList.toggle(`p-${p.k}`, on.has(p.k)));
                    const decl = props.filter((p) => on.has(p.k)).map((p) => `  <span class="k-a">${p.decl.split(':')[0]}</span>:${p.decl.slice(p.decl.indexOf(':') + 1)}`);
                    code.innerHTML = `<span class="k-t">.blob</span> {\n${decl.join('\n') || '  <span class="k-c">/* … */</span>'}\n}`;
                }
                el.addEventListener('click', (e) => {
                    const b = e.target.closest('[data-p]');
                    if (!b) return;
                    auto = false;
                    const k = b.dataset.p;
                    on.has(k) ? on.delete(k) : on.add(k);
                    render();
                });
                render();
                return {
                    tick(dt) {
                        if (!auto) return;
                        timer += dt;
                        if (timer < 1.8) return;
                        timer = 0;
                        const k = props[ai++ % props.length].k;
                        on.has(k) ? on.delete(k) : on.add(k);
                        render();
                    },
                };
            },
        };
    }

    // JS: hisoblagich
    function demoJs() {
        return {
            html: `<div class="sk-demo sk-demo-js">
                <pre class="sk-code sk-code-sm" aria-hidden="true"><code><span class="k-a">let</span> clicks = <span class="k-n">0</span>;
btn.<span class="k-f">onclick</span> = () =&gt; clicks++;</code></pre>
                <div class="sk-js-row">
                    <span class="sk-js-num" aria-live="polite">0</span><span class="sk-js-unit">${T(DEMO_TEXT.clicks)}</span>
                    <button type="button" class="sk-js-btn">${T(DEMO_TEXT.click)}</button>
                </div>
            </div>`,
            mount(el) {
                const num = el.querySelector('.sk-js-num');
                const codeN = el.querySelector('.k-n');
                let count = 0;
                let auto = true;
                let timer = 0;
                function bump() {
                    count++;
                    num.textContent = String(count);
                    codeN.textContent = String(count);
                    num.classList.remove('pop');
                    void num.offsetWidth;
                    num.classList.add('pop');
                }
                el.querySelector('.sk-js-btn').addEventListener('click', () => { auto = false; bump(); });
                return {
                    tick(dt) {
                        if (!auto) return;
                        timer += dt;
                        if (timer > 1.6) { timer = 0; bump(); }
                    },
                };
            },
        };
    }

    // Tailwind: klasslar bosilganda tugma ko'rinishi o'zgaradi
    function demoTailwind() {
        const cls = ['bg-orange-500', 'rounded-full', 'shadow-lg', 'px-8', 'uppercase', 'ring-2'];
        return {
            html: `<div class="sk-demo sk-demo-tw">
                <div class="sk-tw-stage"><span class="sk-tw-btn">${T(DEMO_TEXT.start)}</span></div>
                <div class="sk-tw-side">
                    <div class="sk-chips-row">${cls.map((c) => `<button type="button" class="sk-mini" data-c="${c}" aria-pressed="false">${c}</button>`).join('')}</div>
                    <pre class="sk-code sk-code-sm" aria-hidden="true"><code></code></pre>
                </div>
            </div>`,
            mount(el) {
                const btn = el.querySelector('.sk-tw-btn');
                const code = el.querySelector('code');
                const chips = [...el.querySelectorAll('[data-c]')];
                const on = new Set(['bg-orange-500', 'rounded-full']);
                let auto = true;
                let timer = 0;
                let ai = 2;
                function render() {
                    chips.forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.c))));
                    cls.forEach((c) => btn.classList.toggle(`tw-${c}`, on.has(c)));
                    code.innerHTML = `&lt;<span class="k-t">button</span> <span class="k-a">class</span>=<span class="k-s">"${[...on].join(' ')}"</span>&gt;`;
                }
                el.addEventListener('click', (e) => {
                    const b = e.target.closest('[data-c]');
                    if (!b) return;
                    auto = false;
                    on.has(b.dataset.c) ? on.delete(b.dataset.c) : on.add(b.dataset.c);
                    render();
                });
                render();
                return {
                    tick(dt) {
                        if (!auto) return;
                        timer += dt;
                        if (timer < 1.5) return;
                        timer = 0;
                        const c = cls[ai++ % cls.length];
                        on.has(c) ? on.delete(c) : on.add(c);
                        render();
                    },
                };
            },
        };
    }

    // Sass: o'zgaruvchi rangi almashadi
    function demoSass() {
        const colors = ['#f97316', '#38bdf8', '#cc6699', '#3fcf8e'];
        return {
            html: `<div class="sk-demo sk-demo-sass">
                <pre class="sk-code sk-code-sm" aria-hidden="true"><code><span class="k-v">$brand</span>: <span class="k-s sk-sass-val">#f97316</span>;
<span class="k-t">.badge</span> { <span class="k-a">background</span>: <span class="k-v">$brand</span>; }</code></pre>
                <div class="sk-sass-row">
                    <span class="sk-sass-badge">${T(DEMO_TEXT.badge)}</span>
                    <span class="sk-swatches">${colors.map((c) => `<button type="button" class="sk-swatch" data-col="${c}" style="--sw:${c}" aria-label="${c}"></button>`).join('')}</span>
                </div>
            </div>`,
            mount(el) {
                const val = el.querySelector('.sk-sass-val');
                const badge = el.querySelector('.sk-sass-badge');
                const sw = [...el.querySelectorAll('[data-col]')];
                let i = 0;
                let auto = true;
                let timer = 0;
                function set(c) {
                    val.textContent = c;
                    badge.style.setProperty('--sw', c);
                    sw.forEach((b) => b.classList.toggle('on', b.dataset.col === c));
                }
                el.addEventListener('click', (e) => {
                    const b = e.target.closest('[data-col]');
                    if (!b) return;
                    auto = false;
                    set(b.dataset.col);
                });
                set(colors[0]);
                return {
                    tick(dt) {
                        if (!auto) return;
                        timer += dt;
                        if (timer > 1.7) { timer = 0; set(colors[++i % colors.length]); }
                    },
                };
            },
        };
    }

    // Git: commit grafigi navbat bilan chiziladi; tugma bilan keyingi commit
    function demoGit() {
        const C = [
            { x: 30, y: 74, m: 'init' }, { x: 92, y: 74, m: 'add layout' }, { x: 152, y: 30, m: 'feat: timer' },
            { x: 200, y: 30, m: 'feat: billing' }, { x: 252, y: 74, m: 'merge feature' }, { x: 312, y: 74, m: 'deploy' },
        ];
        // [qaysi qadamda paydo bo'ladi, yo'l]
        const SEG = [
            [1, 'M30 74 H92'], [2, 'M92 74 C122 74 122 30 152 30'], [3, 'M152 30 H200'],
            [4, 'M200 30 C230 30 230 74 252 74'], [4, 'M92 74 H252'], [5, 'M252 74 H312'],
        ];
        return {
            html: `<div class="sk-demo sk-demo-git">
                <svg class="sk-git-svg" viewBox="0 0 340 100" aria-hidden="true">
                    ${SEG.map(([s, d], i) => `<path class="sk-git-seg ${i === 1 || i === 2 || i === 3 ? 'br' : ''}" data-s="${s}" d="${d}" pathLength="1"/>`).join('')}
                    ${C.map((c, i) => `<circle class="sk-git-dot ${c.y < 50 ? 'br' : ''}" data-s="${i}" cx="${c.x}" cy="${c.y}" r="7"/>`).join('')}
                    <text x="30" y="96" class="sk-git-lbl">main</text><text x="152" y="14" class="sk-git-lbl br">feature</text>
                </svg>
                <div class="sk-git-row">
                    <code class="sk-git-msg"></code>
                    <button type="button" class="sk-mini sk-git-btn">git ${T(DEMO_TEXT.commit)}</button>
                </div>
            </div>`,
            mount(el) {
                const nodes = [...el.querySelectorAll('[data-s]')];
                const msg = el.querySelector('.sk-git-msg');
                let step = -1;
                let timer = 0;
                function go(s) {
                    step = s;
                    nodes.forEach((n) => n.classList.toggle('on', Number(n.dataset.s) <= s));
                    msg.textContent = s >= 0 ? `git commit -m "${C[s].m}"` : '';
                }
                function next() { go(step >= C.length - 1 ? 0 : step + 1); }
                el.querySelector('.sk-git-btn').addEventListener('click', () => { timer = -2; next(); });
                if (reduced()) go(C.length - 1); else go(0);
                return {
                    tick(dt) {
                        timer += dt;
                        const hold = step >= C.length - 1 ? 2.8 : 0.85;
                        if (timer > hold) { timer = 0; next(); }
                    },
                    still() { go(C.length - 1); },
                };
            },
        };
    }

    const DEMOS = { html: demoHtml, css: demoCss, js: demoJs, tailwind: demoTailwind, sass: demoSass, git: demoGit };

    function buildBento(root, combo) {
        const tiles = ['html', 'css', 'js', 'git', 'sass', 'tailwind'].map((id) => {
            const s = byId[id];
            const d = DEMOS[id]();
            const foot = combo && s.projects.length
                ? `<div class="sk-bt-foot"><span class="sk-bt-foot-l">${T(UI.usedIn)}</span>${projectButtons(s.projects)}</div>`
                : '';
            return { s, d, html: `<article class="sk-bt sk-bt-${id} ${combo ? 'sk-spot' : ''}" style="${brand(s)}">
                <header class="sk-bt-head">${icon(s, 'sk-ico sk-bt-ico')}<h3>${combo && id === 'sass' ? sname(s) : s.name}</h3>${combo ? `<span class="sk-bt-use">${usage(s)}</span>` : ''}</header>
                ${d.html}${foot}
            </article>` };
        });
        const extra = ['shipped', 'tools', 'learning'].map((g) => `<div class="sk-ship-g">
            <span class="sk-ship-l">${T(GROUPS[g])}</span>
            <div class="sk-ship-chips">${inGroup(g).map((s) => combo && s.projects.length
                ? `<button type="button" class="sk-chip" data-where="${s.id}" style="${brand(s)}" aria-expanded="false">${icon(s)}${s.name}<sup>${s.projects.length}</sup></button>`
                : `<span class="sk-chip ${g === 'learning' ? 'is-learning' : ''}" style="${brand(s)}" title="${usage(s)}">${icon(s)}${s.name}</span>`).join('')}</div>
        </div>`).join('');
        root.innerHTML = `<div class="sk-bento ${combo ? 'is-combo' : ''}">
            ${tiles.map((t) => t.html).join('')}
            <article class="sk-bt sk-bt-ship ${combo ? 'sk-spot' : ''}">
                <header class="sk-bt-head"><h3>${T(UI.alsoShipped)}</h3></header>
                ${extra}
                ${combo ? '<div class="sk-ship-where" hidden></div>' : ''}
            </article>
        </div>`;
        const els = [...root.querySelectorAll('.sk-bt')];
        const demos = tiles.map((t, i) => t.d.mount(els[i]));
        if (combo) {
            wireGo(root);
            const where = root.querySelector('.sk-ship-where');
            root.addEventListener('click', (e) => {
                const b = e.target.closest('[data-where]');
                if (!b) return;
                const was = b.getAttribute('aria-expanded') === 'true';
                root.querySelectorAll('[data-where]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
                if (was) { where.hidden = true; return; }
                b.setAttribute('aria-expanded', 'true');
                const s = byId[b.dataset.where];
                where.innerHTML = `<span class="sk-bt-foot-l">${s.name} →</span>${projectButtons(s.projects)}`;
                where.hidden = false;
            });
        }
        const spot = combo ? attachSpot(root.querySelector('.sk-bento'), '.sk-spot', 420) : null;
        const loop = makeLoop((dt) => demos.forEach((d) => d.tick && d.tick(dt)), 30);
        if (reduced()) demos.forEach((d) => d.still && d.still());
        return {
            start() { if (!reduced()) loop.start(); spot && spot.start(); },
            stop() { loop.stop(); spot && spot.stop(); },
            destroy() { spot && spot.destroy(); },
        };
    }

    // =============================================================== 1  ISBOT

    function buildProof(root) {
        root.innerHTML = `<div class="sk-proof">
            <div class="sk-proof-list">
                <p class="sk-hint">${T(UI.proofHint)}</p>
                ${GKEYS.map((g) => `<div class="sk-proof-g">
                    <h3 class="sk-proof-gl">${T(GROUPS[g])}</h3>
                    <div class="sk-proof-chips">${inGroup(g).map((s) => `<button type="button" class="sk-pchip" data-id="${s.id}" style="${brand(s)}" aria-pressed="false">
                        ${icon(s)}<span>${s.name}</span><b class="${s.projects.length ? '' : 'none'}">${s.projects.length || '·'}</b></button>`).join('')}</div>
                </div>`).join('')}
            </div>
            <div class="sk-proof-panel"><div class="sk-proof-inner"></div></div>
        </div>`;
        const inner = root.querySelector('.sk-proof-inner');
        const chips = [...root.querySelectorAll('.sk-pchip')];
        let cur = '';
        function select(id) {
            if (id === cur) return;
            cur = id;
            const s = byId[id];
            chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === id)));
            const l = lang();
            const cards = s.projects.map((k) => {
                const p = PROJECTS[k];
                return `<button type="button" class="sk-pcard" data-go="${k}">
                    <img src="projects/${p.cover}-${l}-640.webp" alt="" loading="lazy" decoding="async" width="1280" height="800">
                    <span class="sk-pcard-body"><b>${p.name}</b><small>${T(p.kind)}</small></span>
                    <span class="sk-pcard-go">${T(UI.view)} ↓</span>
                </button>`;
            }).join('');
            inner.innerHTML = `<div class="sk-proof-head" style="${brand(s)}">
                    <span class="sk-proof-ico">${icon(s)}</span>
                    <div><h3>${s.name}</h3><p>${T(GROUPS[s.group])} · ${usage(s)}</p></div>
                </div>
                ${cards ? `<div class="sk-pcards n${s.projects.length}">${cards}</div>`
                    : `<p class="sk-proof-empty">${T(STATUS_LONG[s.group] || STATUS_LONG.core)}</p>`}`;
            inner.classList.remove('in');
            void inner.offsetWidth;
            inner.classList.add('in');
        }
        const list = root.querySelector('.sk-proof-list');
        list.addEventListener('click', (e) => { const c = e.target.closest('.sk-pchip'); if (c) select(c.dataset.id); });
        list.addEventListener('focusin', (e) => { const c = e.target.closest('.sk-pchip'); if (c) select(c.dataset.id); });
        list.addEventListener('pointerover', (e) => {
            if (e.pointerType !== 'mouse') return;
            const c = e.target.closest('.sk-pchip');
            if (c) select(c.dataset.id);
        });
        wireGo(inner);
        select('js');
        return {};
    }

    // =============================================================== 3  TERMINAL

    function buildTerminal(root) {
        const TX = {
            hint: { en: 'Type <b>help</b> or tap a command below.', uz: '<b>help</b> deb yozing yoki pastdagi buyruqni bosing.', ru: 'Введите <b>help</b> или нажмите команду ниже.' },
            notFound: { en: 'command not found', uz: 'buyruq topilmadi', ru: 'команда не найдена' },
            noSkill: { en: 'no such skill', uz: "bunday ko'nikma yo'q", ru: 'нет такого навыка' },
            noProject: { en: 'no such project', uz: "bunday loyiha yo'q", ru: 'нет такого проекта' },
            opening: { en: 'opening', uz: 'ochilmoqda', ru: 'открываю' },
            usage: { en: 'usage', uz: 'ishlatish', ru: 'использование' },
            help: [
                ['skills', { en: 'all skills, grouped', uz: "hamma ko'nikmalar, guruhlab", ru: 'все навыки по группам' }],
                ['skills --core', { en: 'one group (core, shipped, tools, learning)', uz: 'bitta guruh (core, shipped, tools, learning)', ru: 'одна группа (core, shipped, tools, learning)' }],
                ['where js', { en: 'projects that use a skill', uz: "ko'nikma ishlatilgan loyihalar", ru: 'проекты с этим навыком' }],
                ['projects', { en: 'projects and their stack', uz: 'loyihalar va ularning stack’i', ru: 'проекты и их стек' }],
                ['open zm', { en: 'scroll to a project (zm, gc, dq, hb)', uz: "loyihaga o'tish (zm, gc, dq, hb)", ru: 'перейти к проекту (zm, gc, dq, hb)' }],
                ['clear', { en: 'clear the screen', uz: 'ekranni tozalash', ru: 'очистить экран' }],
            ],
        };
        const CHIPS = ['skills', 'skills --core', 'skills --shipped', 'where js', 'projects', 'help', 'clear'];
        root.innerHTML = `<div class="sk-term">
            <div class="sk-term-win">
                <div class="sk-term-bar"><i></i><i></i><i></i><span>alobek@portfolio: ~/skills</span></div>
                <div class="sk-term-body">
                    <div class="sk-term-out" role="log"></div>
                    <form class="sk-term-form" autocomplete="off">
                        <span class="sk-term-ps">~/skills $</span>
                        <input class="sk-term-in" type="text" spellcheck="false" autocapitalize="off" aria-label="Terminal" placeholder="help">
                    </form>
                </div>
            </div>
            <div class="sk-term-chips">${CHIPS.map((c) => `<button type="button" class="sk-mini" data-cmd="${c}">${c}</button>`).join('')}</div>
        </div>`;
        const out = root.querySelector('.sk-term-out');
        const body = root.querySelector('.sk-term-body');
        const input = root.querySelector('.sk-term-in');
        const form = root.querySelector('.sk-term-form');
        const history = [];
        let hi = 0;
        let busy = false;
        let introDone = false;
        let timers = [];
        const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };

        const print = (html, cls = '') => {
            const d = document.createElement('div');
            d.className = `sk-tl ${cls}`;
            d.innerHTML = html;
            out.appendChild(d);
            body.scrollTop = body.scrollHeight;
        };
        const prompt = (cmd) => `<span class="sk-term-ps">~/skills $</span> <span class="sk-tc">${cmd.replace(/</g, '&lt;')}</span>`;
        const dot = (s) => `<i class="sk-tdot" style="${brand(s)}"></i>`;
        const pad = (str, n) => (str.length >= n ? `${str} ` : `${str} ${'.'.repeat(n - str.length)} `);

        function skillLine(s, prefix) {
            return `${prefix}${dot(s)} <span class="sk-tn">${pad(s.name, 15)}</span><span class="sk-tu ${s.projects.length ? '' : 'dim'}">${usage(s)}</span>`;
        }
        function listGroups(groups) {
            print('<span class="sk-tdir">skills/</span>');
            groups.forEach((g, gi) => {
                const lastG = gi === groups.length - 1;
                print(`${lastG ? '└──' : '├──'} <span class="sk-tdir">${g}/</span> <span class="dim">${T(GROUPS[g])}</span>`);
                const items = inGroup(g);
                items.forEach((s, i) => print(skillLine(s, `${lastG ? '    ' : '│   '}${i === items.length - 1 ? '└── ' : '├── '}`)));
            });
        }
        const findSkill = (q) => {
            q = q.toLowerCase();
            return SKILLS.find((s) => s.id === q || s.name.toLowerCase() === q || (s.short || '').toLowerCase() === q || (s.alias || []).includes(q))
                || SKILLS.find((s) => s.name.toLowerCase().startsWith(q));
        };
        const findProject = (q) => {
            q = q.toLowerCase();
            return PKEYS.find((k) => k === q || PROJECTS[k].name.toLowerCase().startsWith(q) || pname(k).toLowerCase() === q);
        };

        function run(raw) {
            const cmd = raw.trim().replace(/\s+/g, ' ');
            if (!cmd) return;
            const [c, ...rest] = cmd.split(' ');
            const arg = rest.join(' ');
            const name = c.toLowerCase();
            if (name === 'clear' || name === 'cls') { out.innerHTML = ''; return; }
            if (name === 'help' || name === '?') {
                TX.help.forEach(([k, d]) => print(`  <span class="sk-tc">${pad(k, 16)}</span><span class="dim">${T(d)}</span>`));
                return;
            }
            if (name === 'skills' || name === 'ls') {
                const g = arg.replace(/^-+/, '').toLowerCase();
                if (!g) { listGroups(GKEYS); return; }
                if (GROUPS[g]) { listGroups([g]); return; }
                print(`<span class="err">skills: ${arg}?</span> <span class="dim">core · shipped · tools · learning</span>`);
                return;
            }
            if (name === 'where' || name === 'grep') {
                if (!arg) { print(`<span class="dim">${T(TX.usage)}:</span> where &lt;skill&gt; <span class="dim">(where js, where supabase)</span>`); return; }
                const s = findSkill(arg);
                if (!s) { print(`<span class="err">where: ${arg}: ${T(TX.noSkill)}</span>`); return; }
                if (!s.projects.length) { print(`${dot(s)} <span class="sk-tn">${s.name}</span> <span class="dim">→ ${T(STATUS_LONG[s.group] || STATUS_LONG.core)}</span>`); return; }
                print(`${dot(s)} <span class="sk-tn">${s.name}</span> <span class="dim">→</span> ${s.projects.map((k) => `<button type="button" class="sk-tlink" data-go="${k}">${pname(k)}</button>`).join('<span class="dim">, </span>')}`);
                return;
            }
            if (name === 'projects') {
                PKEYS.forEach((k) => print(`<button type="button" class="sk-tlink" data-go="${k}">${pad(pname(k), 13)}</button><span class="dim">${projectStack(k).map(sname).join(' · ')}</span>`, 'sk-wrap'));
                return;
            }
            if (name === 'open' || name === 'cd') {
                const k = arg && findProject(arg);
                if (!k) { print(`<span class="err">${c}: ${arg || '?'}: ${T(TX.noProject)}</span> <span class="dim">zm · gc · dq · hb</span>`); return; }
                print(`<span class="dim">${T(TX.opening)} ${PROJECTS[k].name} …</span>`);
                later(() => goToProject(k), 350);
                return;
            }
            if (name === 'sudo') { print('<span class="err">nice try 🙂</span>'); return; }
            print(`<span class="err">${c}: ${T(TX.notFound)}</span> <span class="dim">— help</span>`);
        }

        // Buyruqni harfma-harf yozib, keyin bajaradi
        function typeAndRun(cmd, done) {
            if (busy) return;
            if (reduced()) { print(prompt(cmd)); run(cmd); done && done(); return; }
            busy = true;
            const line = document.createElement('div');
            line.className = 'sk-tl';
            out.appendChild(line);
            let i = 0;
            const step = () => {
                line.innerHTML = `${prompt(cmd.slice(0, i))}<span class="sk-caret"></span>`;
                body.scrollTop = body.scrollHeight;
                if (i++ < cmd.length) { later(step, 38 + Math.random() * 40); return; }
                later(() => {
                    line.innerHTML = prompt(cmd);
                    run(cmd);
                    busy = false;
                    done && done();
                }, 180);
            };
            step();
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const v = input.value;
            input.value = '';
            if (!v.trim() || busy) return;
            history.push(v);
            hi = history.length;
            print(prompt(v));
            run(v);
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowUp' && hi > 0) { hi--; input.value = history[hi]; e.preventDefault(); }
            if (e.key === 'ArrowDown') { hi = Math.min(history.length, hi + 1); input.value = history[hi] || ''; e.preventDefault(); }
        });
        root.querySelector('.sk-term-chips').addEventListener('click', (e) => {
            const b = e.target.closest('[data-cmd]');
            if (b) typeAndRun(b.dataset.cmd);
        });
        body.addEventListener('click', (e) => {
            if (e.target.closest('[data-go]')) return;
            if (hoverMq.matches && !window.getSelection().toString()) input.focus({ preventScroll: true });
        });
        wireGo(out);
        return {
            start() {
                if (introDone) return;
                introDone = true;
                later(() => typeAndRun('skills', () => print(T(TX.hint), 'sk-thint')), 300);
            },
            destroy() { timers.forEach(clearTimeout); },
        };
    }

    // =============================================================== 4  FIZIKA

    function buildGravity(root) {
        root.innerHTML = `<div class="sk-grav">
            <div class="sk-grav-top"><span class="sk-hint">${T(UI.dragHint)}</span>
                <button type="button" class="sk-mini sk-grav-reset">↻ ${T(UI.replay)}</button></div>
            <div class="sk-grav-box">
                ${SKILLS.map((s) => `<div class="sk-ball sk-ball-${s.group}" data-id="${s.id}" style="${brand(s)}" role="img" aria-label="${s.name}: ${usage(s)}">
                    ${icon(s)}<span>${sname(s)}</span></div>`).join('')}
                <div class="sk-grav-tip" hidden></div>
            </div>
        </div>`;
        const box = root.querySelector('.sk-grav-box');
        const tip = root.querySelector('.sk-grav-tip');
        const BASE = { core: 62, shipped: 50, tools: 44, learning: 44 };
        const bodies = [...box.querySelectorAll('.sk-ball')].map((el) => ({ el, s: byId[el.dataset.id], x: 0, y: 0, vx: 0, vy: 0, r: 40 }));
        let W = 0;
        let H = 0;
        let drag = null;
        let calm = 0;
        let tipTimer = 0;
        let started = false;
        const G = 2400;
        const REST = 0.3;

        function size() {
            W = box.clientWidth;
            H = box.clientHeight;
            const k = clamp(W / 1100, 0.6, 1);
            bodies.forEach((b) => {
                b.r = BASE[b.s.group] * k;
                b.el.style.width = b.el.style.height = `${(b.r * 2).toFixed(1)}px`;
                b.x = clamp(b.x, b.r, W - b.r);
                b.y = Math.min(b.y, H - b.r);
            });
        }
        function spawn() {
            const order = bodies.slice().sort(() => Math.random() - 0.5);
            order.forEach((b, i) => {
                b.x = b.r + Math.random() * (W - 2 * b.r);
                b.y = -b.r - i * (H / order.length) * 1.1 - Math.random() * 40;
                b.vx = (Math.random() - 0.5) * 200;
                b.vy = 0;
            });
        }
        function render() {
            for (const b of bodies) b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0)`;
        }
        function step(dt) {
            for (const b of bodies) {
                if (b === drag) {
                    const nvx = (drag.tx - b.x) / dt;
                    const nvy = (drag.ty - b.y) / dt;
                    b.vx = b.vx * 0.5 + nvx * 0.5;
                    b.vy = b.vy * 0.5 + nvy * 0.5;
                    b.x = drag.tx;
                    b.y = drag.ty;
                } else {
                    b.vy += G * dt;
                    b.vx *= 0.999;
                    b.x += b.vx * dt;
                    b.y += b.vy * dt;
                }
                if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * REST; }
                if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * REST; }
                if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * REST; b.vx *= 0.94; }
                if (b === drag && b.y < b.r) b.y = b.r;
            }
            for (let it = 0; it < 2; it++) {
                for (let i = 0; i < bodies.length; i++) {
                    const a = bodies[i];
                    for (let j = i + 1; j < bodies.length; j++) {
                        const c = bodies[j];
                        const dx = c.x - a.x;
                        const dy = c.y - a.y;
                        const rr = a.r + c.r;
                        const d2 = dx * dx + dy * dy;
                        if (d2 >= rr * rr || d2 === 0) continue;
                        const d = Math.sqrt(d2);
                        const nx = dx / d;
                        const ny = dy / d;
                        const ia = a === drag ? 0 : 1 / (a.r * a.r);
                        const ic = c === drag ? 0 : 1 / (c.r * c.r);
                        const sum = ia + ic;
                        if (!sum) continue;
                        const over = rr - d;
                        a.x -= nx * over * (ia / sum);
                        a.y -= ny * over * (ia / sum);
                        c.x += nx * over * (ic / sum);
                        c.y += ny * over * (ic / sum);
                        const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
                        if (vn < 0) {
                            const jimp = (-(1 + REST) * vn) / sum;
                            a.vx -= jimp * ia * nx; a.vy -= jimp * ia * ny;
                            c.vx += jimp * ic * nx; c.vy += jimp * ic * ny;
                        }
                    }
                }
            }
        }
        const loop = makeLoop((dt) => {
            const n = 3;
            for (let i = 0; i < n; i++) step(dt / n);
            render();
            // Hammasi tinchlansa sikl to'xtaydi (protsessor bo'sh turadi)
            let maxV = 0;
            for (const b of bodies) maxV = Math.max(maxV, Math.abs(b.vx), Math.abs(b.vy));
            calm = !drag && maxV < 12 && bodies.every((b) => b.y > 0) ? calm + 1 : 0;
            if (calm > 40) loop.stop();
        }, 60);
        const wake = () => { calm = 0; if (!loop.running && visibleNow) loop.start(); };
        let visibleNow = false;

        function settleInstantly() {
            for (let i = 0; i < 900; i++) step(1 / 120);
            render();
        }

        function showTip(b) {
            const s = b.s;
            tip.innerHTML = `<b>${s.name}</b><span>${usage(s)}</span>${s.projects.length ? `<span class="sk-tip-p">${projectButtons(s.projects)}</span>` : ''}`;
            tip.hidden = false;
            const tw = tip.offsetWidth;
            const th = tip.offsetHeight;
            tip.style.left = `${clamp(b.x - tw / 2, 6, W - tw - 6)}px`;
            tip.style.top = `${clamp(b.y - b.r - th - 10, 6, H - th - 6)}px`;
            clearTimeout(tipTimer);
            tipTimer = setTimeout(() => { tip.hidden = true; }, 3800);
        }

        let down = null;
        box.addEventListener('pointerdown', (e) => {
            if (e.target.closest('.sk-grav-tip')) return;
            const rect = box.getBoundingClientRect();
            const px = e.clientX - rect.left;
            const py = e.clientY - rect.top;
            const el = e.target.closest('.sk-ball');
            if (el) {
                const b = bodies.find((x) => x.el === el);
                el.setPointerCapture(e.pointerId);
                drag = b;
                drag.ox = px - b.x;
                drag.oy = py - b.y;
                drag.tx = b.x;
                drag.ty = b.y;
                el.classList.add('grab');
                down = { x: px, y: py, t: performance.now(), b };
                tip.hidden = true;
                wake();
                return;
            }
            if (e.pointerType !== 'mouse') return;
            // Bo'sh joy bosilsa — atrofdagilar sochiladi
            for (const b of bodies) {
                const dx = b.x - px;
                const dy = b.y - py;
                const d = Math.hypot(dx, dy) || 1;
                if (d < 240) {
                    const f = (1 - d / 240) * 1300;
                    b.vx += (dx / d) * f;
                    b.vy += (dy / d) * f - 300;
                }
            }
            wake();
        });
        box.addEventListener('pointermove', (e) => {
            if (!drag) return;
            const rect = box.getBoundingClientRect();
            drag.tx = clamp(e.clientX - rect.left - drag.ox, drag.r, W - drag.r);
            drag.ty = clamp(e.clientY - rect.top - drag.oy, drag.r, H - drag.r);
        });
        const release = (e) => {
            if (!drag) return;
            const b = drag;
            b.el.classList.remove('grab');
            drag = null;
            b.vx = clamp(b.vx, -2600, 2600);
            b.vy = clamp(b.vy, -2600, 2600);
            if (down && down.b === b) {
                const rect = box.getBoundingClientRect();
                const moved = Math.hypot(e.clientX - rect.left - down.x, e.clientY - rect.top - down.y);
                if (moved < 6 && performance.now() - down.t < 350) { b.vx = 0; b.vy = 0; showTip(b); }
            }
            down = null;
            wake();
        };
        box.addEventListener('pointerup', release);
        box.addEventListener('pointercancel', release);
        wireGo(tip);
        root.querySelector('.sk-grav-reset').addEventListener('click', () => {
            tip.hidden = true;
            spawn();
            if (reduced()) settleInstantly(); else wake();
        });
        const ro = new ResizeObserver(() => {
            const w = W;
            size();
            if (!started) return;
            if (w !== W) { render(); wake(); }
        });
        ro.observe(box);
        size();
        render();
        return {
            start() {
                visibleNow = true;
                if (!started) {
                    started = true;
                    size();
                    spawn();
                    if (reduced()) { settleInstantly(); return; }
                }
                wake();
            },
            stop() { visibleNow = false; loop.stop(); },
            destroy() { ro.disconnect(); clearTimeout(tipTimer); },
        };
    }

    // =============================================================== 5  XARITA

    function buildMap(root) {
        const node = (s) => `<button type="button" class="sk-node ${s.projects.length ? '' : 'is-free'}" data-id="${s.id}" style="${brand(s)}">
            ${icon(s)}<span class="sk-node-n">${s.name}</span><span class="sk-node-u">${usage(s)}</span></button>`;
        const col = (groups, cls) => `<div class="sk-map-col ${cls}">${groups.map((g) => `<div class="sk-map-g"><span class="sk-map-gl">${T(GROUPS[g])}</span>${inGroup(g).map(node).join('')}</div>`).join('')}</div>`;
        root.innerHTML = `<div class="sk-map">
            <p class="sk-hint">${T(UI.mapHint)}</p>
            <div class="sk-map-grid">
                <svg class="sk-map-svg" aria-hidden="true"></svg>
                ${col(['core', 'tools'], 'a')}
                <div class="sk-map-col p"><span class="sk-map-gl">${T(UI.projectsTitle)}</span>${PKEYS.map((k) => `<div class="sk-pnode" data-p="${k}" tabindex="0">
                    <b>${PROJECTS[k].name}</b><small>${T(PROJECTS[k].kind)}</small>
                    <button type="button" class="sk-pnode-go" data-go="${k}" aria-label="${T(UI.go)}: ${PROJECTS[k].name}">↓</button></div>`).join('')}</div>
                ${col(['shipped', 'learning'], 'b')}
            </div>
        </div>`;
        const grid = root.querySelector('.sk-map-grid');
        const svg = root.querySelector('.sk-map-svg');
        const NS = 'http://www.w3.org/2000/svg';
        const edges = [];
        SKILLS.forEach((s) => s.projects.forEach((k) => {
            const g = document.createElementNS(NS, 'g');
            g.setAttribute('class', 'sk-edge');
            g.dataset.s = s.id;
            g.dataset.p = k;
            g.style.cssText = brand(s);
            const base = document.createElementNS(NS, 'path');
            base.setAttribute('class', 'sk-edge-base');
            base.setAttribute('pathLength', '1');
            const flow = document.createElementNS(NS, 'path');
            flow.setAttribute('class', 'sk-edge-flow');
            flow.setAttribute('pathLength', '1');
            g.append(base, flow);
            svg.appendChild(g);
            edges.push({ g, base, flow, s: s.id, p: k });
        }));
        const nodeEl = Object.fromEntries([...grid.querySelectorAll('.sk-node')].map((n) => [n.dataset.id, n]));
        const projEl = Object.fromEntries([...grid.querySelectorAll('.sk-pnode')].map((n) => [n.dataset.p, n]));

        function layout() {
            const gr = grid.getBoundingClientRect();
            svg.setAttribute('width', gr.width);
            svg.setAttribute('height', gr.height);
            svg.setAttribute('viewBox', `0 0 ${gr.width} ${gr.height}`);
            edges.forEach((e) => {
                const a = nodeEl[e.s].getBoundingClientRect();
                const b = projEl[e.p].getBoundingClientRect();
                const left = a.left + a.width / 2 < b.left + b.width / 2;
                const sx = (left ? a.right : a.left) - gr.left;
                const sy = a.top + a.height / 2 - gr.top;
                const ex = (left ? b.left : b.right) - gr.left;
                const ey = b.top + b.height / 2 - gr.top;
                const mx = (sx + ex) / 2;
                const d = `M${sx.toFixed(1)} ${sy.toFixed(1)} C${mx.toFixed(1)} ${sy.toFixed(1)} ${mx.toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
                e.base.setAttribute('d', d);
                e.flow.setAttribute('d', d);
            });
        }
        let focus = null;
        function setFocus(f) {
            focus = f;
            grid.classList.toggle('has-focus', !!f);
            const onS = new Set();
            const onP = new Set();
            if (f && f.s) { onS.add(f.s); byId[f.s].projects.forEach((k) => onP.add(k)); }
            if (f && f.p) { onP.add(f.p); projectStack(f.p).forEach((s) => onS.add(s.id)); }
            Object.entries(nodeEl).forEach(([id, n]) => n.classList.toggle('is-on', onS.has(id)));
            Object.entries(projEl).forEach(([k, n]) => n.classList.toggle('is-on', onP.has(k)));
            edges.forEach((e) => e.g.classList.toggle('is-on', !!f && (f.s ? e.s === f.s : e.p === f.p)));
        }
        const target = (e) => {
            const n = e.target.closest('.sk-node');
            if (n) return { s: n.dataset.id };
            const p = e.target.closest('.sk-pnode');
            if (p) return { p: p.dataset.p };
            return null;
        };
        const same = (a, b) => !!a && !!b && a.s === b.s && a.p === b.p;
        grid.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { const t = target(e); if (t && !same(t, focus)) setFocus(t); } });
        grid.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setFocus(null); });
        grid.addEventListener('focusin', (e) => { const t = target(e); if (t) setFocus(t); });
        grid.addEventListener('click', (e) => {
            if (e.target.closest('[data-go]')) return;
            const t = target(e);
            setFocus(t && !same(t, focus) ? t : (hoverMq.matches ? t : null));
        });
        wireGo(grid);

        // Bo'sh turganda tasodifiy chiziq bo'ylab nur yuguradi
        let pulseT = 0;
        const loop = makeLoop((dt) => {
            pulseT += dt;
            if (pulseT < 1.3 || focus) return;
            pulseT = 0;
            const e = edges[Math.floor(Math.random() * edges.length)];
            e.g.classList.remove('pulse');
            void e.g.getBoundingClientRect();
            e.g.classList.add('pulse');
            setTimeout(() => e.g.classList.remove('pulse'), 1500);
        }, 10);
        const ro = new ResizeObserver(layout);
        ro.observe(grid);
        let drawn = false;
        requestAnimationFrame(layout);
        return {
            start() {
                layout();
                if (!drawn) {
                    drawn = true;
                    edges.forEach((e, i) => e.g.style.setProperty('--d', `${(i * 0.04).toFixed(2)}s`));
                    grid.classList.add('is-drawn');
                }
                if (!reduced()) loop.start();
            },
            stop() { loop.stop(); },
            destroy() { ro.disconnect(); },
        };
    }

    // =============================================================== 6  SPOTLIGHT

    function buildSpotlight(root) {
        root.innerHTML = `<div class="sk-spotwrap">
            ${GKEYS.map((g) => `<div class="sk-sg">
                <h3 class="sk-sg-l">${T(GROUPS[g])}</h3>
                <div class="sk-sg-grid sk-sg-${g}">${inGroup(g).map((s) => `<div class="sk-st sk-spot" style="${brand(s)}" tabindex="0">
                    <span class="sk-st-ico">${icon(s)}</span>
                    <b>${s.name}</b>
                    <span class="sk-st-sub"><span class="sk-st-use">${usage(s)}</span>${s.projects.length ? `<span class="sk-st-proj">${s.projects.map(pname).join(' · ')}</span>` : ''}</span>
                </div>`).join('')}</div>
            </div>`).join('')}
        </div>`;
        const wrap = root.querySelector('.sk-spotwrap');
        const spot = attachSpot(wrap, '.sk-spot', 300);
        // Magnit: belgi kursor tomonga biroz tortiladi
        wrap.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            const t = e.target.closest('.sk-st');
            if (!t) return;
            const r = t.getBoundingClientRect();
            t.style.setProperty('--tx', `${(((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(1)}px`);
            t.style.setProperty('--ty', `${(((e.clientY - r.top) / r.height - 0.5) * 12).toFixed(1)}px`);
        });
        wrap.addEventListener('pointerout', (e) => {
            const t = e.target.closest('.sk-st');
            if (t && !t.contains(e.relatedTarget)) { t.style.setProperty('--tx', '0px'); t.style.setProperty('--ty', '0px'); }
        });
        return { start: spot.start, stop: spot.stop, destroy: spot.destroy };
    }

    // =============================================================== tanlagich

    const VARIANTS = {
        combo: (r) => buildBento(r, true),
        proof: buildProof,
        bento: (r) => buildBento(r, false),
        terminal: buildTerminal,
        gravity: buildGravity,
        map: buildMap,
        spotlight: buildSpotlight,
    };
    const STORE_KEY = 'skillsVariant';
    const buttons = [...switcher.querySelectorAll('.sk-pick')];
    let current = '';
    let inst = null;
    let visible = false;

    function run() {
        if (!inst) return;
        const on = visible && !document.hidden;
        stage.classList.toggle('is-paused', !on);
        if (on) inst.start && inst.start();
        else inst.stop && inst.stop();
    }
    function mount(name) {
        if (inst) { inst.stop && inst.stop(); inst.destroy && inst.destroy(); inst = null; }
        stage.innerHTML = '';
        stage.className = 'sk-stage';
        if (name === 'classic') {
            classic.hidden = false;
            stage.hidden = true;
            return;
        }
        classic.hidden = true;
        stage.hidden = false;
        stage.classList.add(`sk-v-${name}`);
        // Har safar yangi idish: eski variantning tinglovchilari u bilan birga yo'qoladi
        const host = document.createElement('div');
        host.className = 'sk-host';
        stage.appendChild(host);
        inst = VARIANTS[name](host) || {};
        run();
    }
    function select(name) {
        if (name !== 'classic' && !VARIANTS[name]) name = 'combo';
        current = name;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === name)));
        try { localStorage.setItem(STORE_KEY, name); } catch { /* maxfiy rejim */ }
        try {
            const u = new URL(location.href);
            u.searchParams.set('skills', name);
            history.replaceState(history.state, '', u);
        } catch { /* file:// */ }
        mount(name);
    }
    buttons.forEach((b) => b.addEventListener('click', () => { if (b.dataset.pick !== current) select(b.dataset.pick); }));

    // Til almashsa tanlangan variant shu tilda qayta quriladi
    new MutationObserver(() => { if (current && current !== 'classic') mount(current); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        run();
    }, { rootMargin: '120px 0px' }).observe(document.getElementById('skills'));
    document.addEventListener('visibilitychange', run);

    let wanted = new URLSearchParams(location.search).get('skills');
    if (!wanted) { try { wanted = localStorage.getItem(STORE_KEY); } catch { /* maxfiy rejim */ } }
    select(wanted || 'combo');
})();
