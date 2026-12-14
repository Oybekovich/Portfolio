// "Projects" bo'limi: loyiha tanlanganda undagi texnologiyalar "birlashib" loyihani hosil qiladi.
// 4 ta ko'rinish va tanlagich (egasi bittasini tanlagach qolganlari olib tashlanadi):
//
//   1 Birlashish     — texnologiyalar uchib kelib, aylanib, bitta nurga qo'shiladi va loyiha rasmi tug'iladi
//   2 Yulduz turkumi — texnologiyalar yulduzlar; tanlangan loyihaning yulduzlari uning belgisini chizadi
//   3 Qatlamlar      — loyiha qavatma-qavat quriladi (Skills'dagi "Bosqichlar" bilan bir xil bosqichlar)
//   4 Formula        — HTML + CSS + JavaScript = DAK Quiz
//   0 Hozirgi        — eski kartalar
//
// Skills bilan bog'liq: texnologiya bosilsa Skills xaritasida shu ko'nikma yonadi ("portfolio:skill"),
// Skills'dagi loyiha "↓" bosilsa shu yerda o'sha loyiha ochiladi ("portfolio:project").
// Loyiha matni, rasmi va havolasi index.html dagi kartalardan o'qiladi (bitta manba).
(() => {
    'use strict';

    const section = document.getElementById('projects');
    const stage = document.getElementById('pf-stage');
    const switcher = document.getElementById('pf-switcher');
    const grid = section && section.querySelector('.projects-grid');
    const stack = window.portfolioStack;
    if (!section || !stage || !switcher || !grid || !stack) return;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = () => reduceMq.matches;
    const lang = () => {
        const l = document.documentElement.lang;
        return l === 'uz' || l === 'ru' ? l : 'en';
    };
    const T = (o) => (typeof o === 'string' ? o : o[lang()] || o.en);
    const NS = 'http://www.w3.org/2000/svg';

    // ---------------------------------------------------------------- ma'lumot

    // Skills ro'yxatida yo'q, faqat Hisobim'da ishlatilgan texnologiyalar (Skills'da "Android Studio"ga ulanadi)
    const EXTRA = {
        kotlin: { id: 'kotlin', name: 'Kotlin', icon: 'kotlin', color: '#7F52FF', stage: 'logic', skill: 'astudio' },
        compose: { id: 'compose', name: 'Jetpack Compose', short: 'Compose', icon: 'compose', color: '#4285F4', stage: 'ui', skill: 'astudio' },
        android: { id: 'android', name: 'Android', icon: 'android', color: '#3DDC84', stage: 'platform', skill: 'astudio' },
    };
    const tech = (id) => EXTRA[id] || stack.byId[id];
    const skillOf = (t) => t.skill || t.id;

    const KEYS = ['zm', 'gc', 'dq', 'hb'];
    const STACKS = {
        zm: ['html', 'css', 'js', 'pwa', 'supabase', 'postgres', 'vercel'],
        gc: ['html', 'css', 'js', 'dotnet', 'aspnet', 'signalr', 'wpf'],
        dq: ['html', 'css', 'js', 'vercel'],
        hb: ['compose', 'kotlin', 'supabase', 'android'],
    };

    // Yulduz turkumi uchun loyiha belgilari (100×100). "nodes" — yulduzlar shu chiziq bo'ylab turadi.
    const SHAPES = {
        zm: { nodes: 'M50 24 A33 33 0 1 1 49.99 24', deco: 'M42 11 H58 M50 11 V24 M50 57 L64 43 M79 26 L84 21' },
        gc: { nodes: 'M10 16 H90 V68 H10 Z', deco: 'M50 68 V82 M34 84 H66' },
        dq: { nodes: 'M50 10 C71 10 83 25 81 42 C79 56 66 60 64 70 H36 C34 60 21 56 19 42 C17 25 29 10 50 10 Z', deco: 'M38 78 H62 M42 86 H58 M42 40 Q50 30 58 40' },
        hb: { nodes: 'M14 30 H86 V84 H14 Z', deco: 'M14 30 L64 14 L72 30 M66 50 H86 V64 H66 Z' },
    };

    const UI = {
        builtWith: { en: 'Built with — tap one to see it in Skills', uz: "Nima bilan qurilgan — bosing, Skills'da ko'rsatadi", ru: 'Из чего собран — нажмите, чтобы увидеть в Skills' },
        view: { en: 'View project', uz: "Loyihani ko'rish", ru: 'Посмотреть проект' },
        replay: { en: 'Play again', uz: 'Qayta', ru: 'Ещё раз' },
        stagesLink: { en: 'Same stages in Skills', uz: "Skills'dagi bosqichlar", ru: 'Те же этапы в Skills' },
        product: { en: 'Product', uz: 'Mahsulot', ru: 'Продукт' },
        hint: {
            fusion: { en: 'Pick a project — its technologies fuse into it', uz: "Loyihani tanlang — texnologiyalari birlashib uni hosil qiladi", ru: 'Выберите проект — его технологии сливаются в него' },
            constellation: { en: 'Each technology is a star — a project draws its own shape', uz: "Har texnologiya — yulduz; loyiha o'z belgisini chizadi", ru: 'Каждая технология — звезда; проект рисует свой знак' },
            layers: { en: 'A project is built layer by layer — from the base up', uz: "Loyiha qavatma-qavat quriladi — poydevordan tepaga", ru: 'Проект собирается слой за слоем — от основания вверх' },
            formula: { en: 'Technologies + technologies = a product', uz: 'Texnologiya + texnologiya = mahsulot', ru: 'Технология + технология = продукт' },
        },
    };

    // Kartalardan loyiha ma'lumoti (matn uch tilda data-* da)
    const cards = [...grid.querySelectorAll('.project-card')];
    const P = KEYS.map((key, i) => {
        const c = cards[i];
        const desc = c.querySelector('.project-desc');
        const img = c.querySelector('img[data-cover]');
        return {
            key, i,
            title: c.querySelector('.project-title').textContent.trim(),
            desc: { en: desc.dataset.en, uz: desc.dataset.uz, ru: desc.dataset.ru },
            kind: stack.PROJECTS[key].kind,
            href: c.querySelector('.project-link-btn').href,
            cover: img.dataset.cover,
            alt: img.alt,
            icon: c.querySelector('.project-icon').innerHTML,
            techs: STACKS[key].map(tech),
        };
    });

    // ---------------------------------------------------------------- yordamchilar

    const ico = (t, cls = 'pf-ico') => `<svg class="${cls}" aria-hidden="true"><use href="icons/stack.svg#${t.icon}"></use></svg>`;
    const brand = (t) => `--brand:${t.color || 'var(--text-color)'}`;
    const tname = (t) => t.short || t.name;
    const coverImg = (p, cls = '') => {
        const base = `projects/${p.cover}-${lang()}`;
        return `<img class="${cls}" src="${base}-640.webp" srcset="${base}-640.webp 640w, ${base}-1280.webp 1280w" sizes="(max-width: 860px) 92vw, 640px" alt="${p.alt.replace(/"/g, '&quot;')}" decoding="async" />`;
    };
    const chip = (t, cls = 'pf-chip', css = '') => `<button type="button" class="${cls}" data-skill="${skillOf(t)}" style="${css}${brand(t)}" title="${t.name}">${ico(t)}<span>${t.name}</span></button>`;
    const centerOf = (el, box) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    };

    // Bir loyiha ichida ishlab turgan animatsiyalar: yangi loyiha tanlansa hammasi to'xtatiladi
    function animSet() {
        const list = [];
        const timers = [];
        return {
            add(a) { list.push(a); return a; },
            later(fn, ms) { timers.push(setTimeout(fn, ms)); },
            clear() {
                list.splice(0).forEach((a) => a.cancel());
                timers.splice(0).forEach(clearTimeout);
            },
        };
    }

    // =============================================================== 1  BIRLASHISH

    function fusion(vis) {
        vis.innerHTML = `<div class="pf-fx">
            <div class="pf-fx-ring" aria-hidden="true"></div>
            <div class="pf-fx-flash" aria-hidden="true"></div>
            <div class="pf-fx-cover"></div>
            <div class="pf-fx-badges"></div>
            <div class="pf-fx-tiles" aria-hidden="true"></div>
        </div>`;
        const fx = vis.querySelector('.pf-fx');
        const ring = fx.querySelector('.pf-fx-ring');
        const flash = fx.querySelector('.pf-fx-flash');
        const cover = fx.querySelector('.pf-fx-cover');
        const badges = fx.querySelector('.pf-fx-badges');
        const tiles = fx.querySelector('.pf-fx-tiles');
        const A = animSet();

        return {
            show(p, animate) {
                A.clear();
                tiles.innerHTML = '';
                cover.innerHTML = coverImg(p);
                badges.innerHTML = p.techs.map((t) => chip(t, 'pf-badge')).join('');
                const cols = p.techs.map((t) => t.color || '#888');
                flash.style.background = `conic-gradient(${[...cols, cols[0]].join(',')})`;
                if (!animate) return;

                const box = fx.getBoundingClientRect();
                const w = box.width;
                const h = box.height;
                const cx = w / 2;
                const cy = h * 0.46;
                const R = Math.min(w, h) * 0.3;
                const far = Math.hypot(w, h) * 0.55;
                const n = p.techs.length;
                const at = (a, r) => `translate(${(cx + Math.cos(a) * r).toFixed(1)}px, ${(cy + Math.sin(a) * r).toFixed(1)}px)`;
                tiles.innerHTML = p.techs.map((t) => `<span class="pf-fx-t" style="${brand(t)}">${ico(t)}</span>`).join('');
                const D = 1700;
                const step = 70;
                [...tiles.children].forEach((el, i) => {
                    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
                    const s = a + (i % 2 ? 0.5 : -0.5);
                    A.add(el.animate([
                        { transform: `${at(s, far)} scale(.5)`, opacity: 0, easing: 'cubic-bezier(.2,.7,.2,1)' },
                        { offset: 0.34, transform: `${at(a, R)} scale(1)`, opacity: 1 },
                        { offset: 0.54, transform: `${at(a + 0.7, R)} scale(1)`, opacity: 1, easing: 'ease-in' },
                        { offset: 0.72, transform: `${at(a + 1.6, R * 0.62)} scale(.85)`, opacity: 1 },
                        { offset: 0.86, transform: `${at(a + 2.4, R * 0.3)} scale(.6)`, opacity: 1 },
                        { transform: `${at(a + 3, 0)} scale(.2)`, opacity: 0 },
                    ], { duration: D, delay: i * step, fill: 'both' }));
                });
                const hit = D + (n - 1) * step;
                A.add(ring.animate([
                    { opacity: 0, transform: 'translate(-50%,-50%) scale(1.3)' },
                    { opacity: 0.8, transform: 'translate(-50%,-50%) scale(1)', offset: 0.35 },
                    { opacity: 0.8, transform: 'translate(-50%,-50%) scale(.7) rotate(90deg)', offset: 0.7 },
                    { opacity: 0, transform: 'translate(-50%,-50%) scale(0) rotate(180deg)' },
                ], { duration: hit, fill: 'both', easing: 'ease-in-out' }));
                A.add(flash.animate([
                    { opacity: 0, transform: 'translate(-50%,-50%) scale(.1) rotate(0deg)' },
                    { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(120deg)', offset: 0.3 },
                    { opacity: 0, transform: 'translate(-50%,-50%) scale(2.6) rotate(220deg)' },
                ], { duration: 900, delay: hit - 120, fill: 'both', easing: 'ease-out' }));
                A.add(cover.animate([
                    { clipPath: 'circle(0% at 50% 46%)', filter: 'brightness(2.2) saturate(1.4)', transform: 'scale(.92)' },
                    { clipPath: 'circle(75% at 50% 46%)', filter: 'brightness(1) saturate(1)', transform: 'scale(1)' },
                ], { duration: 800, delay: hit, fill: 'both', easing: 'cubic-bezier(.2,.7,.2,1)' }));
                // Belgilar markazdan "tug'ilib" rasm ostiga tushadi
                [...badges.children].forEach((el, i) => {
                    const c = centerOf(el, box);
                    A.add(el.animate([
                        { transform: `translate(${(cx - c.x).toFixed(1)}px, ${(cy - c.y).toFixed(1)}px) scale(.2)`, opacity: 0 },
                        { transform: 'none', opacity: 1 },
                    ], { duration: 650, delay: hit + 350 + i * 60, fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1.15)' }));
                });
            },
            destroy() { A.clear(); },
        };
    }

    // =============================================================== 2  YULDUZ TURKUMI

    function constellation(vis) {
        const all = [...new Set(KEYS.flatMap((k) => STACKS[k]))].map(tech);
        // Har yulduzning bo'sh holatdagi joyi (doim bir xil — tasodif emas, xesh)
        const home = all.map((t, i) => {
            let hsh = 2166136261;
            for (const ch of t.id + i) hsh = Math.imul(hsh ^ ch.charCodeAt(0), 16777619);
            const r1 = ((hsh >>> 0) % 1000) / 1000;
            const r2 = (((hsh >>> 10) >>> 0) % 1000) / 1000;
            const side = i % 2 ? 1 : -1;
            return { x: 0.5 + side * (0.2 + r1 * 0.27), y: 0.1 + ((i * 0.37 + r2 * 0.2) % 1) * 0.8 };
        });
        vis.innerHTML = `<div class="pf-sky">
            <div class="pf-sky-dust" aria-hidden="true"></div>
            <svg class="pf-sky-svg" viewBox="0 0 100 100" aria-hidden="true">
                <path class="pf-sky-deco" pathLength="1"></path>
                <path class="pf-sky-path" pathLength="1"></path>
            </svg>
            ${all.map((t) => `<button type="button" class="pf-star" data-id="${t.id}" data-skill="${skillOf(t)}" style="${brand(t)}" title="${t.name}">
                <span class="pf-star-dot">${ico(t)}</span><span class="pf-star-l">${tname(t)}</span></button>`).join('')}
            <span class="pf-sky-name"></span>
        </div>`;
        const sky = vis.querySelector('.pf-sky');
        const svg = sky.querySelector('svg');
        const path = sky.querySelector('.pf-sky-path');
        const deco = sky.querySelector('.pf-sky-deco');
        const name = sky.querySelector('.pf-sky-name');
        const stars = Object.fromEntries([...sky.querySelectorAll('.pf-star')].map((s) => [s.dataset.id, s]));
        let cur = null;

        function layout() {
            const w = sky.clientWidth;
            const h = sky.clientHeight;
            if (!w || !cur) return;
            const size = Math.min(w * (w < 520 ? 0.74 : 0.62), h * 0.72);
            const left = (w - size) / 2;
            const top = (h - size) / 2 - h * 0.03;
            Object.assign(svg.style, { left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px` });
            svg.style.setProperty('--sw', (1.5 * 100 / size).toFixed(3));
            name.style.top = `${top + size + 6}px`;
            const ids = STACKS[cur.key];
            const L = path.getTotalLength();
            const closed = /Z\s*$/i.test(SHAPES[cur.key].nodes) || cur.key === 'zm';
            all.forEach((t, i) => {
                const k = ids.indexOf(t.id);
                let x;
                let y;
                if (k >= 0) {
                    const pt = path.getPointAtLength((closed ? (k / ids.length) : (k / (ids.length - 1))) * L);
                    x = left + (pt.x / 100) * size;
                    y = top + (pt.y / 100) * size;
                } else {
                    x = home[i].x * w;
                    y = home[i].y * h;
                }
                stars[t.id].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            });
        }
        const ro = new ResizeObserver(layout);
        ro.observe(sky);

        return {
            show(p, animate) {
                cur = p;
                const ids = STACKS[p.key];
                path.setAttribute('d', SHAPES[p.key].nodes);
                deco.setAttribute('d', SHAPES[p.key].deco);
                name.textContent = p.title;
                sky.classList.toggle('no-anim', !animate);
                Object.entries(stars).forEach(([id, s]) => {
                    const k = ids.indexOf(id);
                    s.classList.toggle('is-on', k >= 0);
                    s.style.transitionDelay = k >= 0 && animate ? `${k * 90}ms` : '0ms';
                });
                // Chiziqni qaytadan chizish
                sky.classList.remove('is-drawn');
                void sky.offsetWidth;
                layout();
                sky.classList.add('is-drawn');
            },
            destroy() { ro.disconnect(); },
        };
    }

    // =============================================================== 3  QATLAMLAR

    function layers(vis) {
        vis.innerHTML = `<div class="pf-ly-box"><div class="pf-ly-stack"></div>
            <button type="button" class="pf-ly-link">${T(UI.stagesLink)} ↑</button></div>`;
        const box = vis.querySelector('.pf-ly-stack');
        vis.querySelector('.pf-ly-link').addEventListener('click', () =>
            document.dispatchEvent(new CustomEvent('portfolio:skills-view', { detail: { view: 'stages' } })));
        return {
            show(p, animate) {
                const rows = [{ k: 'product', cover: true }];
                stack.STAGES.forEach((st, i) => {
                    const ts = p.techs.filter((t) => t.stage === st.k);
                    if (ts.length) rows.push({ k: st.k, n: i + 1, st, ts });
                });
                const n = rows.length;
                box.style.setProperty('--n', n);
                box.innerHTML = rows.map((r, i) => `<div class="pf-ly ${r.cover ? 'is-cover' : ''}" style="--i:${i};--r:${n - 1 - i}">
                    <div class="pf-ly-plane">${r.cover
                        ? coverImg(p)
                        : `<div class="pf-ly-decals">${r.ts.map((t) => `<span class="pf-ly-dec" style="${brand(t)}">${ico(t)}</span>`).join('')}</div>`}</div>
                    <div class="pf-ly-lab">
                        <span class="pf-ly-n">${r.cover ? '★' : String(r.n).padStart(2, '0')}</span>
                        <span class="pf-ly-t"><b>${r.cover ? p.title : T(r.st.t)}</b>
                        ${r.cover ? `<small>${T(UI.product)}</small>` : `<span class="pf-ly-chips">${r.ts.map((t) => chip(t, 'pf-mini')).join('')}</span>`}</span>
                    </div>
                </div>`).join('');
                box.classList.toggle('is-build', !!animate);
            },
            destroy() {},
        };
    }

    // =============================================================== 4  FORMULA

    function formula(vis) {
        vis.innerHTML = `<div class="pf-fm"><div class="pf-fm-eq"></div><div class="pf-fm-res"></div></div>`;
        const fm = vis.querySelector('.pf-fm');
        const eq = fm.querySelector('.pf-fm-eq');
        const res = fm.querySelector('.pf-fm-res');
        const A = animSet();
        return {
            show(p, animate) {
                A.clear();
                fm.querySelectorAll('.pf-fm-spark').forEach((s) => s.remove());
                const n = p.techs.length;
                eq.innerHTML = p.techs.map((t, i) => `${i ? `<span class="pf-fm-op" style="--i:${i * 2 - 1}">+</span>` : ''}${chip(t, 'pf-fm-t', `--i:${i * 2};`)}`).join('')
                    + `<span class="pf-fm-op is-eq" style="--i:${n * 2}">=</span>`;
                res.style.setProperty('--i', n * 2 + 2);
                res.innerHTML = `<div class="pf-fm-card">${coverImg(p)}<span class="pf-fm-name">${p.icon}<b>${p.title}</b></span></div>`;
                fm.classList.remove('is-play');
                void fm.offsetWidth;
                if (!animate) return;
                fm.classList.add('is-play');
                // Har texnologiyadan natijaga uchqun uchadi — "qo'shiladi"
                const box = fm.getBoundingClientRect();
                const card = res.querySelector('.pf-fm-card');
                const end = centerOf(card, box);
                const start = (n * 2 + 2) * 110 + 250;
                [...eq.querySelectorAll('.pf-fm-t')].forEach((el, i) => {
                    const c = centerOf(el, box);
                    const sp = document.createElement('span');
                    sp.className = 'pf-fm-spark';
                    sp.style.cssText = brand(p.techs[i]);
                    fm.appendChild(sp);
                    const mx = (c.x + end.x) / 2 + (i % 2 ? 40 : -40);
                    const my = Math.min(c.y, end.y) - 30;
                    A.add(sp.animate([
                        { transform: `translate(${c.x}px, ${c.y}px) scale(.4)`, opacity: 0 },
                        { transform: `translate(${c.x}px, ${c.y}px) scale(1)`, opacity: 1, offset: 0.1 },
                        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.55 },
                        { transform: `translate(${end.x}px, ${end.y}px) scale(.3)`, opacity: 0 },
                    ], { duration: 900, delay: start + i * 90, fill: 'both', easing: 'ease-in-out' }));
                });
                A.add(card.animate([
                    { boxShadow: '0 0 0 0 rgba(249,115,22,0)' },
                    { boxShadow: '0 0 0 6px rgba(249,115,22,.35), 0 0 60px 0 rgba(249,115,22,.45)' },
                    { boxShadow: '0 0 0 0 rgba(249,115,22,0)' },
                ], { duration: 900, delay: start + n * 90 + 600, easing: 'ease-out' }));
            },
            destroy() { A.clear(); },
        };
    }

    // =============================================================== umumiy ko'rinish

    const VARIANTS = { fusion, constellation, layers, formula, classic: null };
    const STORE_KEY = 'projectsVariant';
    const buttons = [...switcher.querySelectorAll('.sk-pick')];
    let current = '';
    let active = 0;
    let inst = null;
    let els = null;
    let seen = false;

    function infoHtml(p) {
        return `<span class="pf-count">${String(p.i + 1).padStart(2, '0')} / ${String(P.length).padStart(2, '0')}</span>
            <div class="pf-head"><span class="project-icon">${p.icon}</span><div><h3 class="pf-title">${p.title}</h3><span class="pf-kind">${T(p.kind)}</span></div></div>
            <p class="pf-desc">${T(p.desc)}</p>
            <span class="pf-label">${T(UI.builtWith)}</span>
            <div class="pf-chips">${p.techs.map((t) => chip(t)).join('')}</div>
            <div class="pf-actions">
                <a class="btn btn-primary btn-sm" href="${p.href}" target="_blank" rel="noopener">${T(UI.view)}
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg></a>
                <button type="button" class="pf-replay">↻ ${T(UI.replay)}</button>
            </div>`;
    }

    function open(i, animate) {
        active = i;
        if (!els) return;
        els.tabs.forEach((t, k) => {
            t.setAttribute('aria-selected', String(k === i));
            t.tabIndex = k === i ? 0 : -1;
        });
        els.info.innerHTML = infoHtml(P[i]);
        els.info.classList.remove('in');
        void els.info.offsetWidth;
        els.info.classList.add('in');
        inst.show(P[i], animate && !reduced());
    }

    function mount(name) {
        if (inst) inst.destroy();
        inst = null;
        els = null;
        stage.innerHTML = '';
        const classic = !VARIANTS[name];
        grid.hidden = !classic;
        stage.hidden = classic;
        if (classic) return;
        stage.innerHTML = `<div class="pf pf-v-${name}">
            <p class="sk-hint">${T(UI.hint[name])}</p>
            <div class="pf-tabs" role="tablist">${P.map((p) => `<button type="button" class="pf-tab" role="tab" data-i="${p.i}">
                <span class="pf-tab-n">${String(p.i + 1).padStart(2, '0')}</span>
                <span class="pf-tab-t"><b>${p.title}</b><small>${T(p.kind)}</small></span>
                <span class="pf-tab-dots" aria-hidden="true">${p.techs.map((t) => `<i style="${brand(t)}"></i>`).join('')}</span></button>`).join('')}</div>
            <div class="pf-body"><div class="pf-visual"></div><div class="pf-info"></div></div>
        </div>`;
        const root = stage.firstElementChild;
        els = {
            tabs: [...root.querySelectorAll('.pf-tab')],
            info: root.querySelector('.pf-info'),
        };
        inst = VARIANTS[name](root.querySelector('.pf-visual'));
        root.querySelector('.pf-tabs').addEventListener('click', (e) => {
            const t = e.target.closest('.pf-tab');
            if (t) open(+t.dataset.i, true);
        });
        root.querySelector('.pf-tabs').addEventListener('keydown', (e) => {
            const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            const i = (active + d + P.length) % P.length;
            open(i, true);
            els.tabs[i].focus();
        });
        root.addEventListener('click', (e) => {
            const s = e.target.closest('[data-skill]');
            if (s) {
                document.dispatchEvent(new CustomEvent('portfolio:skill', { detail: { id: s.dataset.skill } }));
                return;
            }
            if (e.target.closest('.pf-replay')) open(active, true);
        });
        // Birinchi marta ekranga chiqqanda animatsiya bilan, keyin (til almashsa) — darhol
        open(active, seen);
    }

    function select(name) {
        if (!(name in VARIANTS)) name = 'fusion';
        current = name;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === name)));
        try { localStorage.setItem(STORE_KEY, name); } catch { /* maxfiy rejim */ }
        try {
            const u = new URL(location.href);
            u.searchParams.set('projects', name);
            history.replaceState(history.state, '', u);
        } catch { /* file:// */ }
        mount(name);
    }
    buttons.forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.pick === current) return;
        seen = true;
        select(b.dataset.pick);
    }));

    // Skills'dagi loyiha "↓" bosilganda: shu yerga surib, o'sha loyihani ochish
    document.addEventListener('portfolio:project', (e) => {
        if (!els) return;
        e.preventDefault();
        const i = KEYS.indexOf(e.detail.key);
        section.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        seen = true;
        setTimeout(() => open(i, true), reduced() ? 0 : 450);
    });

    new MutationObserver(() => { if (current) mount(current); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    new IntersectionObserver((entries) => {
        const on = entries[entries.length - 1].isIntersecting;
        stage.classList.toggle('is-paused', !on);
        if (on && !seen) {
            seen = true;
            if (els) open(active, true);
        }
    }, { threshold: 0.25 }).observe(stage);

    let wanted = new URLSearchParams(location.search).get('projects');
    if (!wanted) { try { wanted = localStorage.getItem(STORE_KEY); } catch { /* maxfiy rejim */ } }
    select(wanted || 'fusion');
})();
