// "Projects" bo'limi — "Birlashish": loyiha tanlanganda undagi texnologiyalar uchib kelib, aylana bo'ylab
// aylanadi, spiral bo'lib markazga qo'shiladi, nurdan loyiha rasmi tug'iladi, so'ng texnologiyalar qayta
// paydo bo'lib rasm ostiga tushadi.
//
// Skills bilan bog'liq: texnologiya bosilsa Skills xaritasida shu ko'nikma yonadi ("portfolio:skill"),
// Skills'dagi loyiha kartasi bosilsa shu yerda o'sha loyiha ochiladi ("portfolio:project").
// Loyiha matni, rasmi va havolasi index.html dagi kartalardan o'qiladi (bitta manba).
(() => {
    'use strict';

    const section = document.getElementById('projects');
    const stage = document.getElementById('pf-stage');
    const grid = section && section.querySelector('.projects-grid');
    const stack = window.portfolioStack;
    if (!section || !stage || !grid || !stack) return;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = () => reduceMq.matches;
    const lang = () => {
        const l = document.documentElement.lang;
        return l === 'uz' || l === 'ru' ? l : 'en';
    };
    const T = (o) => (typeof o === 'string' ? o : o[lang()] || o.en);

    // ---------------------------------------------------------------- ma'lumot

    // Skills ro'yxatida yo'q, faqat Hisobim'da ishlatilgan texnologiyalar (Skills'da "Android Studio"ga ulanadi)
    const EXTRA = {
        kotlin: { id: 'kotlin', name: 'Kotlin', icon: 'kotlin', color: '#7F52FF', skill: 'astudio' },
        compose: { id: 'compose', name: 'Jetpack Compose', short: 'Compose', icon: 'compose', color: '#4285F4', skill: 'astudio' },
        android: { id: 'android', name: 'Android', icon: 'android', color: '#3DDC84', skill: 'astudio' },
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


    const UI = {
        builtWith: { en: 'Built with — tap one to see it in Skills', uz: "Nima bilan qurilgan — bosing, Skills'da ko'rsatadi", ru: 'Из чего собран — нажмите, чтобы увидеть в Skills' },
        view: { en: 'View project', uz: "Loyihani ko'rish", ru: 'Посмотреть проект' },
        replay: { en: 'Play again', uz: 'Qayta', ru: 'Ещё раз' },
        hint: { en: 'Pick a project — its technologies fuse into it', uz: "Loyihani tanlang — texnologiyalari birlashib uni hosil qiladi", ru: 'Выберите проект — его технологии сливаются в него' },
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
    const coverImg = (p, cls = '') => {
        const base = `projects/${p.cover}-${lang()}`;
        return `<img class="${cls}" src="${base}-640.webp" srcset="${base}-640.webp 640w, ${base}-1280.webp 1280w" sizes="(max-width: 860px) 92vw, 640px" alt="${p.alt.replace(/"/g, '&quot;')}" decoding="async" />`;
    };
    const chip = (t, cls = 'pf-chip', css = '') => `<button type="button" class="${cls}" data-skill="${skillOf(t)}" style="${css}${brand(t)}" title="${t.name}">${ico(t)}<span>${t.name}</span></button>`;
    const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
    const easeOut = (x) => 1 - (1 - x) ** 3;
    const centerOf = (el, box) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    };

    // Bir loyiha ichida ishlab turgan animatsiyalar: yangi loyiha tanlansa hammasi to'xtatiladi
    function animSet() {
        const list = [];
        const timers = [];
        const frames = [];
        return {
            add(a) { list.push(a); return a; },
            later(fn, ms) { timers.push(setTimeout(fn, ms)); },
            // requestAnimationFrame sikli: frame(ms) false qaytarguncha aylanadi
            loop(frame) {
                const t0 = performance.now();
                const tick = (now) => {
                    frames.length = 0;
                    if (frame(now - t0) !== false) frames.push(requestAnimationFrame(tick));
                };
                frames.push(requestAnimationFrame(tick));
            },
            clear() {
                list.splice(0).forEach((a) => a.cancel());
                timers.splice(0).forEach(clearTimeout);
                frames.splice(0).forEach(cancelAnimationFrame);
            },
        };
    }

    // =============================================================== BIRLASHISH
    //
    // Belgilar harakati requestAnimationFrame da qutb koordinatalarida hisoblanadi (burchak + radius),
    // shuning uchun ular haqiqiy aylana va spiral bo'ylab yuradi (kalit kadrlar orasida to'g'ri chiziq
    // bo'lmaydi). Hammasi bitta umumiy burchakda aylanadi — oralari doim teng qoladi.
    //
    //   0 … uchib kelish   — har biri navbat bilan uzoqdan buralib aylanaga kiradi
    //   … Tc               — aylana bo'ylab tekis aylanish
    //   Tc … hit           — aylanish tezlashadi, radius 0 ga tushadi: spiral bo'lib markazda qo'shiladi
    //   hit …              — markazdagi nur portlaydi, rasm ochiladi, belgilar qayta chiqib rasm ostiga tushadi

    const FLY = 720;      // bitta belgining uchib kelishi
    const STEP = 70;      // belgilar orasidagi navbat
    const HOLD = 320;     // hammasi kelgach aylanada turish
    const MERGE = 820;    // spiral bo'lib qo'shilish
    const BURST = 900;    // markazdagi nur portlashi
    const SPIN = 1.5;     // asosiy aylanish tezligi, rad/s
    const TWIST = 7.5;    // qo'shilishda qo'shimcha burilish, rad

    function fusion(vis) {
        vis.innerHTML = `<div class="pf-fx">
            <div class="pf-fx-flash" aria-hidden="true"></div>
            <div class="pf-fx-cover"></div>
            <div class="pf-fx-badges"></div>
            <div class="pf-fx-tiles" aria-hidden="true"></div>
        </div>`;
        const fx = vis.querySelector('.pf-fx');
        const flash = fx.querySelector('.pf-fx-flash');
        const cover = fx.querySelector('.pf-fx-cover');
        const badges = fx.querySelector('.pf-fx-badges');
        const tiles = fx.querySelector('.pf-fx-tiles');
        const A = animSet();

        return {
            show(p, animate) {
                A.clear();
                tiles.innerHTML = '';
                flash.style.opacity = '0';
                cover.innerHTML = coverImg(p);
                badges.innerHTML = p.techs.map((t) => chip(t, 'pf-badge')).join('');
                if (!animate) return;

                const box = fx.getBoundingClientRect();
                const w = box.width;
                const h = box.height;
                const cx = w / 2;
                const cy = h * 0.46;
                const R = Math.min(w, h) * 0.3;
                const far = Math.hypot(w, h) * 0.6;
                const n = p.techs.length;
                tiles.innerHTML = p.techs.map((t) => `<span class="pf-fx-t" style="${brand(t)}">${ico(t)}</span>`).join('');
                const els = [...tiles.children];
                const base = els.map((_, i) => -Math.PI / 2 + (i / n) * Math.PI * 2);
                const Tc = FLY + (n - 1) * STEP + HOLD;
                const hit = Tc + MERGE;
                // Umumiy burchak: tekis aylanish + qo'shilishda silliq tezlashish (u³ — boshida sakrash yo'q)
                const theta = (t) => SPIN * (t / 1000) + TWIST * clamp01((t - Tc) / MERGE) ** 3;

                A.loop((t) => {
                    const th = theta(t);
                    const u = clamp01((t - Tc) / MERGE);         // qo'shilish jarayoni
                    const shrink = 1 - u * u;                    // radius koeffitsienti
                    els.forEach((el, i) => {
                        const k = clamp01((t - i * STEP) / FLY);  // uchib kelish jarayoni
                        if (k <= 0) { el.style.opacity = '0'; return; }
                        const e = easeOut(k);
                        // Uchib kelayotganda orqadan buralib kiradi (burchak farqi 0 ga tushadi)
                        const a = base[i] + th - (1 - e) * 2.2;
                        const r = (far + (R - far) * e) * shrink;
                        const sc = (0.45 + 0.55 * e) * (1 - 0.65 * u * u);
                        const op = Math.min(1, k * 2.5) * (u > 0.78 ? 1 - (u - 0.78) / 0.22 : 1);
                        el.style.opacity = op.toFixed(3);
                        el.style.transform = `translate3d(${(cx + Math.cos(a) * r).toFixed(2)}px, ${(cy + Math.sin(a) * r).toFixed(2)}px, 0) scale(${sc.toFixed(3)})`;
                    });
                    // Markazdagi nur (bitta rang — saytning asosiy rangi): qo'shilish paytida kattalashib yonadi, keyin portlaydi
                    let fs;
                    let fo;
                    if (t < hit) {
                        fs = 0.04 + 0.3 * u * u;
                        fo = 0.9 * u;
                    } else {
                        const b = easeOut(clamp01((t - hit) / BURST));
                        fs = 0.34 + 2.3 * b;
                        fo = 0.9 * (1 - b);
                    }
                    flash.style.opacity = fo.toFixed(3);
                    flash.style.transform = `translate(-50%, -50%) scale(${fs.toFixed(3)})`;
                    if (t >= hit + BURST) {
                        tiles.innerHTML = '';
                        flash.style.opacity = '0';
                        return false;
                    }
                    return true;
                });

                // Card markazdagi nuqtadan butunligicha kattalashib chiqadi (biroz o'tib, joyiga qaytadi)
                const grow = A.add(cover.animate([
                    { transform: 'scale(.06)', opacity: 0, filter: 'brightness(1.8)', easing: 'cubic-bezier(.2,.8,.25,1)' },
                    { offset: 0.65, transform: 'scale(1.03)', opacity: 1, filter: 'brightness(1.15)', easing: 'ease-in-out' },
                    { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' },
                ], { duration: 900, delay: hit - 80, fill: 'both' }));
                grow.onfinish = () => grow.cancel();

                // Qo'shilgan belgilar markazdan qayta chiqadi: avval aylana bo'lib ochiladi, keyin rasm ostiga tushadi
                const thEnd = theta(hit);
                const rb = R * 0.55;
                [...badges.children].forEach((el, i) => {
                    const c = centerOf(el, box);
                    const dx = cx - c.x;
                    const dy = cy - c.y;
                    const a = base[i] + thEnd;
                    const an = A.add(el.animate([
                        { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(.25)`, opacity: 0, easing: 'cubic-bezier(.15,.75,.3,1)' },
                        { offset: 0.34, transform: `translate(${(dx + Math.cos(a) * rb).toFixed(1)}px, ${(dy + Math.sin(a) * rb).toFixed(1)}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(.55,0,.25,1.12)' },
                        { transform: 'none', opacity: 1 },
                    ], { duration: 1150, delay: hit + 140 + i * 55, fill: 'both' }));
                    // Tugagach animatsiya olib tashlanadi — aks holda u hover'dagi siljishni bosib qoladi
                    an.onfinish = () => an.cancel();
                });
            },
            destroy() { A.clear(); },
        };
    }

    // =============================================================== boshqaruv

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
        // Animatsiyani boshidan boshlash uchun majburiy qayta hisob — faqat kerak bo'lganda
        // (sahifa ochilayotganda keraksiz layout asosiy oqimni band qilmasin)
        if (animate) void els.info.offsetWidth;
        els.info.classList.add('in');
        inst.show(P[i], animate && !reduced());
    }

    // =============================================================== TELEFON: KARUSEL va RO'YXAT
    const arrowSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
    const MUI = {
        hintC: { en: 'Swipe to browse projects', uz: "Loyihalarni ko'rish uchun suring", ru: 'Листайте, чтобы посмотреть проекты' },
        more: { en: 'More', uz: 'Batafsil', ru: 'Подробнее' },
        less: { en: 'Less', uz: 'Yig\'ish', ru: 'Свернуть' },
    };
    const iconsRow = (p) => `<div class="pf-chips">${p.techs.map((t) => chip(t)).join('')}</div>`;

    function cardHtml(p, cls) {
        return `<article class="${cls}" data-i="${p.i}">
            <div class="pf-m-cover">${coverImg(p)}</div>
            <div class="pf-m-body">
                <span class="pf-count">${String(p.i + 1).padStart(2, '0')} / ${String(P.length).padStart(2, '0')}</span>
                <div class="pf-head"><span class="project-icon">${p.icon}</span><div><h3 class="pf-title">${p.title}</h3><span class="pf-kind">${T(p.kind)}</span></div></div>
                <p class="pf-desc">${T(p.desc)}</p>
                ${cls === 'pf-l-item' ? `<button type="button" class="pf-more" aria-expanded="false">${T(MUI.more)}</button>` : ''}
                ${iconsRow(p)}
                <a class="btn btn-primary btn-sm" href="${p.href}" target="_blank" rel="noopener">${T(UI.view)} ${arrowSvg}</a>
            </div>
        </article>`;
    }

    // Karusel: kartalar yonma-yon, barmoq bilan suriladi (scroll-snap), keyingisi chetdan ko'rinib turadi
    function buildCards(root) {
        root.innerHTML = `<div class="pf pf-v-cards">
            <p class="sk-hint">${T(MUI.hintC)}</p>
            <div class="pf-c-track">${P.map((p) => cardHtml(p, 'pf-c-card')).join('')}</div>
            <div class="pf-c-dots">${P.map((p) => `<button type="button" data-i="${p.i}" aria-label="${p.title}"></button>`).join('')}</div>
        </div>`;
        const track = root.querySelector('.pf-c-track');
        const items = [...track.children];
        const dots = [...root.querySelectorAll('.pf-c-dots button')];
        const mark = (i) => {
            active = i;
            dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
            items.forEach((c, k) => c.classList.toggle('is-on', k === i));
        };
        const go = (i, smooth = true) => track.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: smooth && !reduced() ? 'smooth' : 'auto' });
        let raf = 0;
        track.addEventListener('scroll', () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                // Chap chetga eng yaqin karta — hozirgisi
                const x = track.scrollLeft;
                let best = 0;
                items.forEach((c, k) => { if (Math.abs(c.offsetLeft - items[0].offsetLeft - x) < Math.abs(items[best].offsetLeft - items[0].offsetLeft - x)) best = k; });
                if (best !== active) mark(best);
            });
        }, { passive: true });
        root.querySelector('.pf-c-dots').addEventListener('click', (e) => {
            const d = e.target.closest('button');
            if (d) go(+d.dataset.i);
        });
        mark(active);
        requestAnimationFrame(() => go(active, false));
        return { show(i) { mark(i); go(i); }, destroy() {} };
    }

    // Ro'yxat: hamma loyiha ketma-ket, tavsif yig'ilgan ("Batafsil" ochadi)
    function buildList(root) {
        root.innerHTML = `<div class="pf pf-v-list">${P.map((p) => cardHtml(p, 'pf-l-item')).join('')}</div>`;
        const items = [...root.querySelectorAll('.pf-l-item')];
        root.addEventListener('click', (e) => {
            const b = e.target.closest('.pf-more');
            if (!b) return;
            const item = b.closest('.pf-l-item');
            const on = !item.classList.contains('is-open');
            item.classList.toggle('is-open', on);
            b.setAttribute('aria-expanded', String(on));
            b.textContent = T(on ? MUI.less : MUI.more);
        });
        return {
            show(i) {
                const it = items[i];
                it.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
                it.classList.remove('sk-flash');
                void it.offsetWidth;
                it.classList.add('sk-flash');
                setTimeout(() => it.classList.remove('sk-flash'), 2400);
            },
            destroy() {},
        };
    }

    // Telefon (≤860 px): variant <html data-m-projects> da (variants.js); kattada doim "Birlashish"
    const mobileMq = window.matchMedia('(max-width: 860px)');
    function variant() {
        if (!mobileMq.matches) return 'fusion';
        const v = document.documentElement.getAttribute('data-m-projects');
        return v === 'cards' || v === 'list' ? v : 'fusion';
    }
    let mode = 'fusion';
    let alt = null; // karusel yoki ro'yxat

    function mount() {
        if (inst) inst.destroy();
        inst = null;
        els = null;
        alt = null;
        grid.hidden = true;
        stage.hidden = false;
        mode = variant();
        if (mode !== 'fusion') {
            const host = document.createElement('div');
            stage.replaceChildren(host);
            alt = mode === 'cards' ? buildCards(host) : buildList(host);
            return;
        }
        stage.innerHTML = `<div class="pf pf-v-fusion">
            <p class="sk-hint">${T(UI.hint)}</p>
            <div class="pf-tabs" role="tablist">${P.map((p) => `<button type="button" class="pf-tab" role="tab" data-i="${p.i}">
                <b><span class="pf-tab-full">${p.title}</span><span class="pf-tab-short">${stack.PROJECTS[p.key].short || p.title}</span></b><small>${T(p.kind)}</small></button>`).join('')}</div>
            <div class="pf-body"><div class="pf-visual"></div><div class="pf-info"></div></div>
        </div>`;
        const root = stage.firstElementChild;
        els = {
            tabs: [...root.querySelectorAll('.pf-tab')],
            info: root.querySelector('.pf-info'),
        };
        inst = fusion(root.querySelector('.pf-visual'));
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
        // Telefonda rasmni chapga/o'ngga surib keyingi/oldingi loyihaga o'tish
        const vis = root.querySelector('.pf-visual');
        let sx = 0, sy = 0, tracking = false;
        vis.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; tracking = true; sx = e.clientX; sy = e.clientY; });
        vis.addEventListener('pointercancel', () => { tracking = false; });
        vis.addEventListener('pointerup', (e) => {
            if (!tracking) return;
            tracking = false;
            const dx = e.clientX - sx;
            if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(e.clientY - sy) * 1.3) return;
            open((active + (dx < 0 ? 1 : -1) + P.length) % P.length, true);
        });
        // Suriladigan joy: gorizontal surishni brauzer o'zi aylantirib yubormasin
        vis.style.touchAction = 'pan-y';
        root.addEventListener('click', (e) => {
            const s = e.target.closest('[data-skill]');
            if (s) {
                document.dispatchEvent(new CustomEvent('portfolio:skill', { detail: { id: s.dataset.skill } }));
                return;
            }
            if (e.target.closest('.pf-replay')) open(active, true);
        });
        // Birinchi marta ekranga chiqqanda animatsiya bilan, keyin (til almashsa) — darhol
        open(active, false);
    }

    // Karusel va ro'yxatda texnologiya bosilsa — Skills'da ko'rsatish
    stage.addEventListener('click', (e) => {
        if (mode === 'fusion') return;
        const s = e.target.closest('[data-skill]');
        if (s) document.dispatchEvent(new CustomEvent('portfolio:skill', { detail: { id: s.dataset.skill } }));
    });
    mobileMq.addEventListener('change', mount);
    document.addEventListener('portfolio:variant', (e) => { if (e.detail.k === 'projects') mount(); });

    // Skills'dagi loyiha kartasi bosilganda: shu yerga surib, o'sha loyihani ochish
    document.addEventListener('portfolio:project', (e) => {
        const i = KEYS.indexOf(e.detail.key);
        if (alt) {
            e.preventDefault();
            section.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
            setTimeout(() => alt && alt.show(i), reduced() ? 0 : 450);
            return;
        }
        if (!els) return;
        e.preventDefault();
        section.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        seen = true;
        setTimeout(() => open(i, true), reduced() ? 0 : 450);
    });

    new MutationObserver(mount)
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    new IntersectionObserver((entries) => {
        const on = entries[entries.length - 1].isIntersecting;
        stage.classList.toggle('is-paused', !on);
        if (on && !seen) {
            seen = true;
            if (els) open(active, true);
        }
    }, { threshold: 0.25 }).observe(stage);

    mount();
})();
