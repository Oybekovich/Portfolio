// "Skills" bo'limi: ko'nikmalar xaritasi. Chapda va o'ngda ko'nikmalar, o'rtada loyihalar, ular chiziqlar
// bilan ulangan (ko'nikma qaysi loyihalarda ishlatilgan).
//
// Projects bo'limi (projects.js) bilan bog'langan: o'rtadagi loyiha kartasi bosilsa o'sha loyiha ochiladi
// ("portfolio:project" hodisasi), loyihadagi texnologiya bosilsa xaritada shu ko'nikma yonadi
// ("portfolio:skill"). Ma'lumot window.portfolioStack orqali projects.js ga beriladi.
// Faqat bo'lim ekranda bo'lganda harakatlanadi.
(() => {
    'use strict';

    const stage = document.getElementById('sk-stage');
    if (!stage) return;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = () => reduceMq.matches;
    const lang = () => {
        const l = document.documentElement.lang;
        return l === 'uz' || l === 'ru' ? l : 'en';
    };
    const T = (o) => (typeof o === 'string' ? o : o[lang()] || o.en);

    // ---------------------------------------------------------------- ma'lumot

    const PROJECTS = {
        zm: { name: 'Zone Manager', idx: 0,
            kind: { en: 'Live SaaS for game clubs', uz: "O'yin klublari uchun SaaS", ru: 'SaaS для игровых клубов' } },
        gc: { name: 'Game Club Management', short: 'Game Club', idx: 1,
            kind: { en: 'Windows system for a PC club', uz: 'Kompyuter klubi uchun Windows tizimi', ru: 'Windows-система для компьютерного клуба' } },
        dq: { name: 'DAK Quiz', idx: 2,
            kind: { en: 'Exam practice web app', uz: 'Imtihonga tayyorlov sayti', ru: 'Сайт подготовки к экзамену' } },
        hb: { name: 'Hisobim', idx: 3,
            kind: { en: 'Android debt-book app', uz: 'Android qarz daftari', ru: 'Android-приложение для долгов' } },
    };
    const PKEYS = Object.keys(PROJECTS);

    const GROUPS = {
        core: { en: 'Core', uz: 'Asosiy', ru: 'Основное' },
        shipped: { en: 'In shipped projects', uz: 'Loyihalarimda', ru: 'В моих проектах' },
        tools: { en: 'Tools & platforms', uz: 'Vositalar', ru: 'Инструменты' },
        learning: { en: 'Exploring now', uz: "Hozir o'rganyapman", ru: 'Сейчас изучаю' },
    };

    // id, nom, sprayt belgisi (icons/stack.svg), brend rangi, guruh, loyihalar, bosqich
    const SKILLS = [
        { id: 'html', name: 'HTML5', icon: 'html5', color: '#E34F26', group: 'core', projects: ['zm', 'gc', 'dq'] },
        { id: 'css', name: 'CSS3', icon: 'css3', color: '#2F8FE0', group: 'core', projects: ['zm', 'gc', 'dq'] },
        { id: 'js', name: 'JavaScript', icon: 'javascript', color: '#F7DF1E', group: 'core', projects: ['zm', 'gc', 'dq'] },
        { id: 'tailwind', name: 'Tailwind CSS', short: 'Tailwind', icon: 'tailwind', color: '#38BDF8', group: 'core', projects: [] },
        { id: 'sass', name: 'SCSS / SASS', short: 'Sass', icon: 'sass', color: '#CC6699', group: 'core', projects: [] },
        { id: 'git', name: 'Git / GitHub', short: 'Git', icon: 'git', color: '#F05032', group: 'core', projects: ['zm', 'gc', 'dq', 'hb'] },
        { id: 'supabase', name: 'Supabase', icon: 'supabase', color: '#3FCF8E', group: 'shipped', projects: ['zm', 'hb'] },
        { id: 'postgres', name: 'PostgreSQL', short: 'Postgres', icon: 'postgresql', color: '#4169E1', group: 'shipped', projects: ['zm'] },
        { id: 'pwa', name: 'PWA', icon: 'pwa', color: '#5A0FC8', group: 'shipped', projects: ['zm'] },
        { id: 'dotnet', name: 'C# · .NET', short: 'C# .NET', icon: 'dotnet', color: '#512BD4', group: 'shipped', projects: ['gc'] },
        { id: 'aspnet', name: 'ASP.NET Core', short: 'ASP.NET', icon: 'server', color: '#512BD4', group: 'shipped', projects: ['gc'] },
        { id: 'signalr', name: 'SignalR', icon: 'radio', color: '#0078D4', group: 'shipped', projects: ['gc'] },
        { id: 'wpf', name: 'WPF', icon: 'window', color: '#0078D4', group: 'shipped', projects: ['gc'] },
        { id: 'vercel', name: 'Vercel', icon: 'vercel', color: '', group: 'shipped', projects: ['zm', 'gc', 'dq', 'hb'] },
        { id: 'bash', name: 'Bash', icon: 'bash', color: '#4EAA25', group: 'tools', projects: [] },
        { id: 'vscode', name: 'VS Code', icon: 'vscode', color: '#007ACC', group: 'tools', projects: [] },
        { id: 'astudio', name: 'Android Studio', short: 'Android St.', icon: 'androidstudio', color: '#3DDC84', group: 'tools', projects: ['hb'] },
        { id: 'cloudflare', name: 'Cloudflare', icon: 'cloudflare', color: '#F38020', group: 'tools', projects: [] },
        { id: 'openai', name: 'OpenAI API', short: 'OpenAI', icon: 'openai', color: '#10A37F', group: 'learning', projects: [] },
        { id: 'genai', name: 'Generative AI', short: 'Gen AI', icon: 'sparkles', color: '#8E75B2', group: 'learning', projects: [] },
    ];
    const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
    const inGroup = (g) => SKILLS.filter((s) => s.group === g);


    const STATUS = {
        core: { en: 'Courses & practice', uz: 'Kurs va mashqlarda', ru: 'Курсы и практика' },
        tools: { en: 'Every day', uz: 'Har kuni', ru: 'Каждый день' },
        learning: { en: 'Learning now', uz: "O'rganyapman", ru: 'Изучаю' },
    };

    function usage(s) {
        const n = s.projects.length;
        if (!n) return T(STATUS[s.group] || STATUS.core);
        return T({ en: `In ${n} project${n > 1 ? 's' : ''}`, uz: `${n} ta loyihada`, ru: `В ${n} проект${n > 1 ? 'ах' : 'е'}` });
    }

    const UI = {
        hint: { en: 'Hover or tap a skill to see where it is used. Tap a project to open it', uz: "Ko'nikma ustiga boring yoki bosing — qayerda ishlatilgani yonadi. Loyihani bossangiz, o'zi ochiladi", ru: 'Наведите или нажмите на навык — подсветятся проекты. Нажмите на проект, чтобы открыть его' },
        projects: { en: 'Projects', uz: 'Loyihalar', ru: 'Проекты' },
        go: { en: 'Go to project', uz: "Loyihaga o'tish", ru: 'К проекту' },
    };

    // ---------------------------------------------------------------- yordamchilar

    const icon = (s, cls = 'sk-ico') =>
        `<svg class="${cls}" aria-hidden="true"><use href="icons/stack.svg#${s.icon}"></use></svg>`;
    const brand = (s) => `--brand:${s.color || 'var(--text-color)'}`;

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
            start() { if (!id) { last = 0; id = requestAnimationFrame(tick); } },
            stop() { cancelAnimationFrame(id); id = 0; },
        };
    }

    // Loyihani ochish: Projects bo'limi (projects.js) o'zi ko'rsatadi; u yo'q bo'lsa — eski kartaga surish
    function goToProject(key) {
        const ev = new CustomEvent('portfolio:project', { detail: { key }, cancelable: true });
        if (!document.dispatchEvent(ev)) return;
        const card = document.querySelectorAll('#projects .project-card')[PROJECTS[key].idx];
        if (!card) return;
        card.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
        card.classList.remove('sk-flash');
        void card.offsetWidth;
        card.classList.add('sk-flash');
        setTimeout(() => card.classList.remove('sk-flash'), 2400);
    }


    // =============================================================== XARITA

    // O'rtadagi loyiha kartasi — tugma: bosilsa Projects bo'limida shu loyiha ochiladi
    const hub = (k) => `<button type="button" class="sk-hub sk-pnode" data-h="${k}" title="${T(UI.go)}">
        <b>${PROJECTS[k].name}</b><small>${T(PROJECTS[k].kind)}</small><i class="sk-hub-s">${PROJECTS[k].short || PROJECTS[k].name}</i></button>`;

    // vertical — telefon: loyihalar tepada bitta qatorda, ko'nikmalar ostida, chiziqlar pastdan tepaga
    function buildMap(root, vertical = false) {
        const free = (s) => !s.projects.length;
        const node = (s) => `<button type="button" class="sk-node ${free(s) ? 'is-free' : ''}" data-id="${s.id}" style="${brand(s)}">
            ${icon(s)}<span class="sk-node-n">${vertical && s.short ? s.short : s.name}</span><span class="sk-node-u">${usage(s)}</span></button>`;
        const col = (groups, cls) => `<div class="sk-map-col ${cls}">${groups.map((g) => `<div class="sk-map-g"><span class="sk-map-gl">${T(GROUPS[g])}</span>${inGroup(g).map(node).join('')}</div>`).join('')}</div>`;
        root.innerHTML = `<div class="sk-map m-projects${vertical ? ' is-vert' : ''}">
            <p class="sk-hint">${T(UI.hint)}</p>
            <div class="sk-map-grid">
                <svg class="sk-map-svg" aria-hidden="true"></svg>
                ${col(['core', 'tools'], 'a')}
                <div class="sk-map-col p"><span class="sk-map-gl">${T(UI.projects)}</span>${PKEYS.map(hub).join('')}</div>
                ${col(['shipped', 'learning'], 'b')}
            </div>
        </div>`;
        const grid = root.querySelector('.sk-map-grid');
        const svg = root.querySelector('.sk-map-svg');
        const NS = 'http://www.w3.org/2000/svg';
        const edges = [];
        SKILLS.forEach((s) => s.projects.forEach((h) => {
            const g = document.createElementNS(NS, 'g');
            g.setAttribute('class', 'sk-edge');
            g.style.cssText = brand(s);
            const base = document.createElementNS(NS, 'path');
            base.setAttribute('class', 'sk-edge-base');
            base.setAttribute('pathLength', '1');
            const flow = document.createElementNS(NS, 'path');
            flow.setAttribute('class', 'sk-edge-flow');
            flow.setAttribute('pathLength', '1');
            g.append(base, flow);
            svg.appendChild(g);
            edges.push({ g, base, flow, s: s.id, h });
        }));
        const nodeEl = Object.fromEntries([...grid.querySelectorAll('.sk-node')].map((n) => [n.dataset.id, n]));
        const hubEl = Object.fromEntries([...grid.querySelectorAll('.sk-hub')].map((n) => [n.dataset.h, n]));

        // Chiziqlar: ko'nikmaning cheti → hub cheti. Bir hub'ga kelgan chiziqlar uning cheti bo'ylab
        // yoyiladi (bir nuqtaga to'planmaydi).
        function layout() {
            const gr = grid.getBoundingClientRect();
            svg.setAttribute('width', gr.width);
            svg.setAttribute('height', gr.height);
            svg.setAttribute('viewBox', `0 0 ${gr.width} ${gr.height}`);
            const geo = edges.map((e) => {
                const a = nodeEl[e.s].getBoundingClientRect();
                const b = hubEl[e.h].getBoundingClientRect();
                const up = vertical || (b.bottom <= a.top + 2 && a.left < b.right && a.right > b.left);
                const left = a.left + a.width / 2 < b.left + b.width / 2;
                const sx = up ? a.left + a.width / 2 : (left ? a.right : a.left);
                const sy = up ? a.top : a.top + a.height / 2;
                return { e, b, up, side: up ? 'up' : (left ? 'l' : 'r'), sx: sx - gr.left, sy: sy - gr.top };
            });
            const buckets = {};
            geo.forEach((g) => { (buckets[`${g.e.h}|${g.side}`] ||= []).push(g); });
            Object.values(buckets).forEach((list) => {
                list.sort((p, q) => (list[0].up ? p.sx - q.sx : p.sy - q.sy));
                list.forEach((g, i) => {
                    const f = list.length > 1 ? 0.18 + (0.64 * i) / (list.length - 1) : 0.5;
                    const b = g.b;
                    let d;
                    if (g.up) {
                        const ex = b.left - gr.left + b.width * f;
                        const ey = b.bottom - gr.top;
                        const my = (g.sy + ey) / 2;
                        d = `M${g.sx.toFixed(1)} ${g.sy.toFixed(1)} C${g.sx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
                    } else {
                        const ex = (g.side === 'l' ? b.left : b.right) - gr.left;
                        const ey = b.top - gr.top + b.height * f;
                        const mx = (g.sx + ex) / 2;
                        d = `M${g.sx.toFixed(1)} ${g.sy.toFixed(1)} C${mx.toFixed(1)} ${g.sy.toFixed(1)} ${mx.toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
                    }
                    g.e.base.setAttribute('d', d);
                    g.e.flow.setAttribute('d', d);
                });
            });
        }

        let focus = null;
        let userFocus = false;
        function setFocus(f) {
            focus = f;
            grid.classList.toggle('has-focus', !!f);
            const onS = new Set();
            const onH = new Set();
            if (f && f.s) { onS.add(f.s); byId[f.s].projects.forEach((h) => onH.add(h)); }
            if (f && f.h) { onH.add(f.h); edges.forEach((e) => { if (e.h === f.h) onS.add(e.s); }); }
            Object.entries(nodeEl).forEach(([id, n]) => n.classList.toggle('is-on', onS.has(id)));
            Object.entries(hubEl).forEach(([k, n]) => n.classList.toggle('is-on', onH.has(k)));
            edges.forEach((e) => e.g.classList.toggle('is-on', onS.has(e.s) && onH.has(e.h)));
        }
        const target = (e) => {
            const n = e.target.closest('.sk-node');
            if (n) return { s: n.dataset.id };
            const h = e.target.closest('.sk-hub');
            if (h) return { h: h.dataset.h };
            return null;
        };
        const same = (a, b) => !!a && !!b && a.s === b.s && a.h === b.h;
        // Projects'dan kelib yoqilgan ko'nikma: sahifa surilganda kursor ostiga tushgan boshqa ko'nikma
        // uni almashtirib yubormasin — sichqoncha haqiqatan qimirlaguncha hover e'tiborsiz
        let hold = false;
        grid.addEventListener('pointermove', (e) => { if (hold && (e.movementX || e.movementY)) hold = false; });
        grid.addEventListener('pointerover', (e) => {
            if (e.pointerType !== 'mouse' || hold) return;
            const t = target(e);
            if (t) { userFocus = true; if (!same(t, focus)) setFocus(t); }
        });
        grid.addEventListener('pointerleave', (e) => {
            if (e.pointerType !== 'mouse' || hold) return;
            userFocus = false;
            setFocus(null);
        });
        // Faqat klaviatura bilan kelgan fokus (bosilganda "click" o'zi ishlaydi)
        grid.addEventListener('focusin', (e) => {
            if (!e.target.matches(':focus-visible')) return;
            const t = target(e);
            if (t) { userFocus = true; setFocus(t); }
        });
        grid.addEventListener('click', (e) => {
            const t = target(e);
            if (!t) return;
            // Loyiha kartasi: o'sha loyihani ochish (avvalgi "↓" tugmasining ishi)
            if (t.h) { goToProject(t.h); return; }
            if (hoverMq.matches) { setFocus(t); return; }
            // Sensorli ekran: ikkinchi bosish tanlovni olib tashlaydi
            const off = same(t, focus) && userFocus;
            userFocus = !off;
            setFocus(off ? null : t);
        });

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

        const ro = new ResizeObserver(() => layout());
        ro.observe(grid);
        Object.values(hubEl).forEach((h) => ro.observe(h));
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
            // Projects bo'limidan: shu ko'nikmani yoqib qo'yish
            focusSkill(id) {
                if (!nodeEl[id]) return;
                userFocus = true;
                hold = true;
                setFocus({ s: id });
            },
        };
    }

    // =============================================================== TELEFON: FILTR
    // Tepada loyihalar, ostida ko'nikmalar plitkalari. Loyiha tanlansa uning texnologiyalari qoladi,
    // qolganlari xiralashadi; ko'nikma bosilsa u ishlatilgan loyihalar yonadi.
    const MUI = {
        all: { en: 'All', uz: 'Hammasi', ru: 'Все' },
        hintF: { en: 'Pick a project to see its stack, or tap a skill', uz: "Loyihani tanlang — nima bilan qurilgani qoladi. Yoki ko'nikmani bosing", ru: 'Выберите проект — останется его стек. Или нажмите на навык' },
        hintS: { en: 'Swipe a shelf, tap a skill to see where it is used', uz: "Qatorni suring, ko'nikmani bosing — qayerda ishlatilgani chiqadi", ru: 'Листайте ряд, нажмите на навык — покажем, где он использован' },
        open: { en: 'Open', uz: 'Ochish', ru: 'Открыть' },
        usedIn: { en: 'Used in', uz: 'Qayerda ishlatilgan', ru: 'Где использован' },
    };
    const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const tile = (s, cls) => `<button type="button" class="${cls} ${s.projects.length ? '' : 'is-free'}" data-id="${s.id}" style="${brand(s)}" aria-pressed="false">
        ${icon(s)}<span class="sk-t-n">${s.name}</span><span class="sk-t-u">${usage(s)}</span></button>`;
    const GROUP_ORDER = ['core', 'shipped', 'tools', 'learning'];

    function buildFilter(root) {
        root.innerHTML = `<div class="sk-f">
            <p class="sk-hint">${T(MUI.hintF)}</p>
            <div class="sk-f-tabs">
                <button type="button" class="sk-f-tab" data-h="" aria-pressed="true">${T(MUI.all)}</button>
                ${PKEYS.map((k) => `<button type="button" class="sk-f-tab" data-h="${k}" aria-pressed="false">${PROJECTS[k].short || PROJECTS[k].name}</button>`).join('')}
            </div>
            <button type="button" class="sk-f-go" hidden></button>
            ${GROUP_ORDER.map((g) => `<div class="sk-f-g"><span class="sk-map-gl">${T(GROUPS[g])}</span>
                <div class="sk-f-grid">${inGroup(g).map((s) => tile(s, 'sk-f-t')).join('')}</div></div>`).join('')}
        </div>`;
        const box = root.firstElementChild;
        const tabs = [...box.querySelectorAll('.sk-f-tab')];
        const tiles = [...box.querySelectorAll('.sk-f-t')];
        const go = box.querySelector('.sk-f-go');
        let proj = '';
        let skill = '';
        function paint() {
            box.classList.toggle('has-focus', !!(proj || skill));
            tabs.forEach((t) => {
                const k = t.dataset.h;
                const on = skill ? byId[skill].projects.includes(k) : k === proj;
                t.setAttribute('aria-pressed', String(on));
                t.classList.toggle('is-lit', !!skill && on);
            });
            tiles.forEach((t) => {
                const s = byId[t.dataset.id];
                const on = skill ? s.id === skill : proj ? s.projects.includes(proj) : false;
                t.classList.toggle('is-on', on);
                t.setAttribute('aria-pressed', String(skill === s.id));
            });
            go.hidden = !proj;
            if (proj) go.innerHTML = `<span>${T(MUI.open)}: <b>${PROJECTS[proj].name}</b></span>${arrow}`;
        }
        box.addEventListener('click', (e) => {
            const t = e.target.closest('.sk-f-tab');
            if (t) { proj = t.dataset.h; skill = ''; paint(); return; }
            const s = e.target.closest('.sk-f-t');
            if (s) { skill = skill === s.dataset.id ? '' : s.dataset.id; proj = ''; paint(); return; }
            if (e.target.closest('.sk-f-go') && proj) goToProject(proj);
        });
        paint();
        return {
            start() {}, stop() {}, destroy() {},
            focusSkill(id) {
                if (!byId[id]) return;
                skill = id; proj = ''; paint();
                box.querySelector(`.sk-f-t[data-id="${id}"]`).scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
            },
        };
    }

    // =============================================================== TELEFON: JAVONLAR
    // Har guruh — gorizontal suriladigan qator. Plitka bosilsa ostida ma'lumot chiqadi: qaysi
    // loyihalarda ishlatilgan (bosilsa loyiha ochiladi).
    function buildShelf(root) {
        root.innerHTML = `<div class="sk-sh">
            <p class="sk-hint">${T(MUI.hintS)}</p>
            ${GROUP_ORDER.map((g) => `<div class="sk-sh-g" data-g="${g}"><span class="sk-map-gl">${T(GROUPS[g])} <em>${inGroup(g).length}</em></span>
                <div class="sk-sh-row">${inGroup(g).map((s) => tile(s, 'sk-sh-t')).join('')}</div>
                <div class="sk-sh-info" hidden></div></div>`).join('')}
        </div>`;
        const box = root.firstElementChild;
        let cur = '';
        function info(s) {
            const ps = s.projects.map((k) => `<button type="button" class="sk-sh-p" data-h="${k}"><span><b>${PROJECTS[k].name}</b><small>${T(PROJECTS[k].kind)}</small></span>${arrow}</button>`).join('');
            return `<div class="sk-sh-ih" style="${brand(s)}">${icon(s)}<b>${s.name}</b><span>${usage(s)}</span></div>
                ${ps ? `<span class="sk-sh-l">${T(MUI.usedIn)}</span><div class="sk-sh-ps">${ps}</div>` : ''}`;
        }
        function select(id) {
            cur = id;
            box.querySelectorAll('.sk-sh-t').forEach((t) => {
                const on = t.dataset.id === id;
                t.classList.toggle('is-on', on);
                t.setAttribute('aria-pressed', String(on));
            });
            box.querySelectorAll('.sk-sh-g').forEach((g) => {
                const pane = g.querySelector('.sk-sh-info');
                const has = !!id && byId[id].group === g.dataset.g;
                pane.hidden = !has;
                if (has) pane.innerHTML = info(byId[id]);
            });
        }
        box.addEventListener('click', (e) => {
            const p = e.target.closest('.sk-sh-p');
            if (p) { goToProject(p.dataset.h); return; }
            const t = e.target.closest('.sk-sh-t');
            if (t) select(cur === t.dataset.id ? '' : t.dataset.id);
        });
        return {
            start() {}, stop() {}, destroy() {},
            focusSkill(id) {
                if (!byId[id]) return;
                select(id);
                const t = box.querySelector(`.sk-sh-t[data-id="${id}"]`);
                const row = t.parentElement;
                row.scrollTo({ left: t.offsetLeft - row.offsetLeft - 16, behavior: reduced() ? 'auto' : 'smooth' });
            },
        };
    }

    // =============================================================== boshqaruv

    let inst = null;
    let visible = false;

    function run() {
        if (!inst) return;
        const on = visible && !document.hidden;
        stage.classList.toggle('is-paused', !on);
        if (on) inst.start();
        else inst.stop();
    }
    function mount() {
        if (inst) { inst.stop(); inst.destroy(); inst = null; }
        stage.innerHTML = '';
        const v = variant();
        stage.className = `sk-stage sk-v-projects sk-m-${v}`;
        // Har safar yangi idish: eski tinglovchilar u bilan birga yo'qoladi
        const host = document.createElement('div');
        host.className = 'sk-host';
        stage.appendChild(host);
        if (v === 'filter') inst = buildFilter(host);
        else if (v === 'shelf') inst = buildShelf(host);
        else inst = buildMap(host, mobileMq.matches);
        run();
    }

    // Telefon (≤860 px): variant <html data-m-skills> da (variants.js); kattada doim xarita
    const mobileMq = window.matchMedia('(max-width: 860px)');
    function variant() {
        if (!mobileMq.matches) return 'map';
        const v = document.documentElement.getAttribute('data-m-skills');
        return v === 'filter' || v === 'shelf' ? v : 'map';
    }
    mobileMq.addEventListener('change', mount);
    document.addEventListener('portfolio:variant', (e) => { if (e.detail.k === 'skills') mount(); });

    // Til almashsa xarita shu tilda qayta quriladi
    new MutationObserver(mount)
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        run();
    }, { rootMargin: '120px 0px' }).observe(document.getElementById('skills'));
    document.addEventListener('visibilitychange', run);

    // Projects bo'limidagi texnologiya bosilganda: Skills'ga surib, shu ko'nikmani yoqish
    document.addEventListener('portfolio:skill', (e) => {
        const id = e.detail && e.detail.id;
        if (!byId[id]) return;
        document.getElementById('skills').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        setTimeout(() => inst && inst.focusSkill(id), reduced() ? 0 : 500);
    });


    // projects.js shu ma'lumotdan foydalanadi (bir joyda tursin)
    window.portfolioStack = { SKILLS, PROJECTS, byId };

    mount();
})();
