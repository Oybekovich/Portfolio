/* ====================================================
   Liquid Glass — haqiqiy "suyuq shisha" (iOS 26 / macOS Tahoe kabi).

   Saytdagi shisha joylar (navbar, kartalar, tugmalar, forma) oldin faqat
   backdrop-filter: blur() edi — bu muzli oyna, suyuq shisha emas.
   Suyuq shishaning farqi: chetida orqadagi tasvir SINADI (refraction),
   qirrasida esa yorug'lik yaltiraydi (specular rim).

   Usul:
   1. Har shisha uchun uning o'lchami va burchak radiusiga mos
      "siljish xaritasi" (displacement map) canvas'da chiziladi: o'rtasi
      tekis, faqat ingichka qirrada orqadagi tasvir silliq egiladi
      (qabariq shisha cheti kabi).
   2. Xarita SVG filtrga beriladi (feImage + bitta feDisplacementMap).
   3. Filtr CSS orqali ulanadi: backdrop-filter: url(#filtr) ... — blursiz.
   4. Har elementga .lg-rim qatlami qo'shiladi: sichqonchaga ergashuvchi
      yumshoq yorug'lik (hamma brauzerda).
   Tezlik uchun faqat navbar va kartalar sinadi; tugmalar, til tanlash
   kabi kichik elementlar faqat tiniq rang oladi.

   SVG filtrni backdrop-filter ichida faqat Chromium (Chrome, Edge, Opera,
   Android Chrome) chizadi. Firefox'da boshqa yo'l: shisha ichiga orqa
   fonning jonli nusxasi (-moz-element) qo'yiladi va o'sha filter: url()
   bilan sindiriladi. Safari va iPhone'da sinish yo'q — shisha blursiz,
   faqat tiniq rang qoladi. Blur hech qayerda ishlatilmaydi.
   ==================================================== */
(() => {
    'use strict';

    // Sinadigan (haqiqiy shisha) elementlar. Ro'yxat ataylab qisqa:
    // har sinish filtri har kadrda qayta chiziladi — ko'p bo'lsa sayt qotadi.
    // About'dagi 3D karta (.hero-image-box) bu yerda YO'Q: unga shisha
    // qo'yilsa 3D "chiqib turish" effekti tekislanib qoladi.
    const REFRACT = [
        '.navbar',
        '.skill-card',
        '.stack-group',
        '.cert-card',
        '.project-card',
        '.contact-method-card',
        '.contact-form',
    ].join(',');
    // Kichik boshqaruvlar: sinish yo'q, faqat tiniq rang (oq chiziqsiz)
    const LITE = [
        '.btn',
        '.theme-toggle',
        '.lang-switcher',
        '.social-icon',
        '.form-input',
    ].join(',');

    const glass = Array.from(document.querySelectorAll(REFRACT));
    const nodes = Array.from(document.querySelectorAll(`${REFRACT},${LITE}`));
    if (!nodes.length) return;

    const root = document.documentElement;
    // navigator.userAgentData faqat Chromium dvigatelida bor (Safari, Firefox'da yo'q)
    const isChromium = 'userAgentData' in navigator;
    // iOS'dagi hamma brauzer (Chrome ham) WebKit — u yerda sinish yo'q
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const canRefract = isChromium && !isIOS && CSS.supports('backdrop-filter', 'url(#a)');
    // Firefox backdrop-filter ichida url() ni chizmaydi, lekin oddiy filter: url()
    // va -moz-element() (elementning jonli nusxasi) ishlaydi. Shuning uchun
    // Firefox'da shisha ortiga orqa fonning nusxasi qo'yilib, o'sha sindiriladi.
    const canMoz = !canRefract && !isIOS &&
        CSS.supports('background-image', '-moz-element(#a)');

    root.classList.add('lg-on', canRefract ? 'lg-refract' : canMoz ? 'lg-moz' : 'lg-fallback');

    /* ---------- 1. Yaltiroq qirra qatlami (hamma brauzerda) ---------- */
    // input/textarea ichiga element qo'shib bo'lmaydi — ularga faqat CSS soyasi
    const VOID = /^(INPUT|TEXTAREA|SELECT|IMG)$/;
    nodes.forEach((node) => {
        node.classList.add('lg');
        if (VOID.test(node.tagName)) return;
        const rim = document.createElement('span');
        rim.className = 'lg-rim';
        rim.setAttribute('aria-hidden', 'true');
        node.appendChild(rim);
    });

    /* ---------- 2. Sichqonchaga ergashuvchi yorug'lik ---------- */
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (finePointer && !reduceMotion) {
        nodes.forEach((node) => {
            if (VOID.test(node.tagName)) return;
            let frame = 0;
            let px = 0;
            let py = 0;
            node.addEventListener('pointermove', (e) => {
                px = e.clientX;
                py = e.clientY;
                if (frame) return;
                frame = requestAnimationFrame(() => {
                    frame = 0;
                    const r = node.getBoundingClientRect();
                    const x = px - r.left;
                    const y = py - r.top;
                    node.style.setProperty('--mx', `${x.toFixed(0)}px`);
                    node.style.setProperty('--my', `${y.toFixed(0)}px`);
                });
            });
            node.addEventListener('pointerenter', () => node.classList.add('lg-lit'));
            node.addEventListener('pointerleave', () => node.classList.remove('lg-lit'));
        });
    }

    if (!canRefract && !canMoz) return;

    /* ---------- 3. Firefox: shisha ortidagi "linza" qatlami ---------- */
    // Har shisha element ichiga orqa fon nusxasi (-moz-element) qo'yiladi va
    // unga sinish filtri beriladi. Nusxa manbalari:
    // bo'lim foni (to'r va nur) — .lg-bg elementi. Navbar Firefox'da sinmaydi.
    const SECTIONS = ['skills', 'certificates', 'projects', 'contact'];
    const lenses = new Map(); // element -> { lens, kind, section }
    const nav = document.querySelector('.navbar');

    if (canMoz) {
        SECTIONS.forEach((id) => {
            const section = document.getElementById(id);
            if (!section) return;
            const bg = document.createElement('div');
            bg.className = 'lg-bg';
            bg.id = `lg-bg-${id}`;
            bg.setAttribute('aria-hidden', 'true');
            section.prepend(bg);
        });

        nodes.forEach((node) => {
            // Navbar ortiga butun sahifa nusxasini qo'yish Firefox'da juda
            // og'ir (har kadrda sahifa qayta chiziladi) — navbar faqat rangli
            if (!glass.includes(node) || node === nav) return;
            const section = node.closest(SECTIONS.map((id) => `#${id}`).join(','));
            if (!section || !document.getElementById(`lg-bg-${section.id}`)) return;
            const kind = 'section';
            const source = `lg-bg-${section.id}`;
            const lens = document.createElement('span');
            lens.className = 'lg-lens';
            lens.setAttribute('aria-hidden', 'true');
            lens.style.setProperty('--lg-src', `-moz-element(#${source})`);
            lens.style.setProperty('--lg-sec',
                section && section.classList.contains('bg-alt') ? 'var(--bg-alt)' : 'transparent');
            node.prepend(lens);
            node.classList.add('lg-has-lens');
            lenses.set(node, { lens, kind, section });
        });
    }

    // Karta bo'lim ichida qayerda turibdi — transformlarsiz (offset* bilan)
    function placeInSection(node, info) {
        let x = node.clientLeft;
        let y = node.clientTop;
        let el = node;
        while (el && el !== info.section) {
            x += el.offsetLeft;
            y += el.offsetTop;
            const parent = el.offsetParent;
            if (parent && parent !== info.section) {
                x += parent.clientLeft;
                y += parent.clientTop;
            }
            el = parent;
        }
        info.lens.style.setProperty('--lg-bx', `${-x}px`);
        info.lens.style.setProperty('--lg-by', `${-y}px`);
    }

    /* ---------- 4. Siljish xaritasi va SVG filtrlar (Chromium va Firefox) ---------- */
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const host = document.createElementNS(SVG_NS, 'svg');
    host.setAttribute('aria-hidden', 'true');
    host.setAttribute('focusable', 'false');
    host.setAttribute('width', '0');
    host.setAttribute('height', '0');
    host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    const defs = document.createElementNS(SVG_NS, 'defs');
    host.appendChild(defs);
    document.body.appendChild(host);

    const filters = new Map(); // "WxHrR" -> filtr id
    let filterCount = 0;

    // Yumaloq burchakli to'rtburchakkacha masofa (ichkarida manfiy) va tashqi normal.
    function roundedRectField(px, py, hw, hh, r) {
        const ax = Math.abs(px);
        const ay = Math.abs(py);
        const qx = ax - (hw - r);
        const qy = ay - (hh - r);
        let nx;
        let ny;
        let dist;
        if (qx > 0 && qy > 0) {
            // Burchak yoyi
            const len = Math.hypot(qx, qy) || 1;
            dist = len - r;
            nx = qx / len;
            ny = qy / len;
        } else if (qx > qy) {
            dist = qx - r;
            nx = 1;
            ny = 0;
        } else {
            dist = qy - r;
            nx = 0;
            ny = 1;
        }
        return { dist, nx: px < 0 ? -nx : nx, ny: py < 0 ? -ny : ny };
    }

    // Xarita yarim o'lchamda chiziladi (4 marta tezroq), feImage uni
    // elementga cho'zadi — qirra baribir silliq chiqadi.
    // R kanal — X bo'yicha siljish, G — Y bo'yicha; 128 = siljish yo'q.
    // Siljish faqat ingichka qirrada (bezel): o'rtasi tekis, orqadagi narsa
    // shisha chetiga yetganda darhol va silliq egiladi.
    // maxD — xaritadagi eng katta siljish (px), filtr scale shundan.
    function buildMap(w, h, radius, bezel, edge, maxD) {
        const k = 0.5;
        const mw = Math.max(2, Math.round(w * k));
        const mh = Math.max(2, Math.round(h * k));
        const canvas = document.createElement('canvas');
        canvas.width = mw;
        canvas.height = mh;
        const ctx = canvas.getContext('2d');
        const img = ctx.createImageData(mw, mh);
        const data = img.data;
        const hw = mw / 2;
        const hh = mh / 2;
        const b = Math.max(2, bezel * k);
        // Burchak radiusi qirra kengligidan kichik bo'lsa, burchakda
        // diagonal "buklanish" chizig'i chiqadi. Shuning uchun xarita
        // kamida qirra kengligicha yumaloq burchak bilan hisoblanadi.
        const r = Math.min(Math.max(radius * k, b), hw, hh);
        const enc = (d) => Math.max(0, Math.min(255, Math.round(128 + (d / maxD) * 127)));

        for (let y = 0; y < mh; y++) {
            for (let x = 0; x < mw; x++) {
                const i = (y * mw + x) * 4;
                const px = x + 0.5 - hw;
                const py = y + 0.5 - hh;
                let dx = 0;
                let dy = 0;
                const f = roundedRectField(px, py, hw, hh, r);
                const depth = -f.dist; // chetdan ichkariga masofa
                if (depth < b) {
                    // Qabariq qirra: siljish ichkaridan chetga silliq o'sadi
                    // (smoothstep). edge < bezel/1.5 bo'lgani uchun tasvir
                    // hech qachon ko'zgudek teskari aylanmaydi — faqat siqiladi.
                    const t = 1 - Math.max(depth, 0) / b;
                    const mag = t * t * (3 - 2 * t);
                    dx -= f.nx * mag * edge;
                    dy -= f.ny * mag * edge;
                }
                data[i] = enc(dx);
                data[i + 1] = enc(dy);
                data[i + 2] = 128;
                data[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        return canvas.toDataURL('image/png');
    }

    function el(name, attrs) {
        const node = document.createElementNS(SVG_NS, name);
        Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
        return node;
    }

    function makeFilter(w, h, radius) {
        const key = `${w}x${h}r${radius}`;
        if (filters.has(key)) return filters.get(key);

        const id = `lg-f${++filterCount}`;
        // Ingichka qirra: navbarda ~13px, kartada ~20px
        const bezel = Math.max(8, Math.min(20, Math.min(w, h) * 0.2));
        const edge = bezel * 0.62; // qirradagi eng katta siljish, px
        const maxD = edge + 1;
        const scale = maxD * 2 * (255 / 254);

        const filter = el('filter', {
            id,
            x: '0', y: '0', width: String(w), height: String(h),
            filterUnits: 'userSpaceOnUse',
            primitiveUnits: 'userSpaceOnUse',
            'color-interpolation-filters': 'sRGB',
        });
        filter.appendChild(el('feImage', {
            href: buildMap(w, h, radius, bezel, edge, maxD),
            x: '0', y: '0', width: String(w), height: String(h),
            preserveAspectRatio: 'none',
            result: 'map',
        }));

        // Bitta siljish (rang kanallari alohida sindirilmaydi — tezroq va toza)
        filter.appendChild(el('feDisplacementMap', {
            in: 'SourceGraphic', in2: 'map', scale: scale.toFixed(2),
            xChannelSelector: 'R', yChannelSelector: 'G',
        }));

        defs.appendChild(filter);
        filters.set(key, id);
        return id;
    }

    function apply(node) {
        // offsetWidth transform (hover scale) ta'sirisiz haqiqiy o'lchamni beradi
        const w = node.offsetWidth;
        const h = node.offsetHeight;
        if (!w || !h) return;
        const cs = getComputedStyle(node);
        // Navbar kabi faqat pastki burchaklari yumaloq elementlarda kattarog'i olinadi
        const radius = Math.round(Math.max(
            parseFloat(cs.borderTopLeftRadius) || 0,
            parseFloat(cs.borderBottomLeftRadius) || 0,
        ));
        const id = makeFilter(w, h, radius);
        node.style.setProperty('--lg-filter', `url(#${id})`);
        node.classList.add('lg-ready');
        const info = lenses.get(node);
        if (info && info.kind === 'section') placeInSection(node, info);
    }

    function cleanup() {
        const used = new Set();
        nodes.forEach((n) => {
            const m = /#(lg-f\d+)/.exec(n.style.getPropertyValue('--lg-filter'));
            if (m) used.add(m[1]);
        });
        filters.forEach((id, key) => {
            if (!used.has(id)) {
                const f = document.getElementById(id);
                if (f) f.remove();
                filters.delete(key);
            }
        });
    }

    // Element o'lchami o'zgarsa (oyna, til, mavzu almashishi) xarita qayta chiziladi
    let pending = new Set();
    let timer = 0;
    const ro = new ResizeObserver((entries) => {
        entries.forEach((e) => pending.add(e.target));
        clearTimeout(timer);
        timer = setTimeout(() => {
            const list = pending;
            pending = new Set();
            list.forEach((t) => {
                if (glass.includes(t)) apply(t);
            });
            lenses.forEach((info, node) => {
                if (info.kind === 'section' && node.classList.contains('lg-ready')) placeInSection(node, info);
            });
            cleanup();
        }, 150);
    });

    // Birinchi chizish sahifa ko'rsatilgandan keyin — yuklanish tezligi buzilmasin
    const start = () => {
        glass.forEach((n) => ro.observe(n));
        // Bo'lim o'lchami o'zgarsa (kartalar qayta joylashsa) nusxa o'rni yangilanadi
        lenses.forEach((info, node) => {
            if (info.section) ro.observe(info.section);
        });
    };
    if ('requestIdleCallback' in window) {
        requestIdleCallback(start, { timeout: 1200 });
    } else {
        setTimeout(start, 300);
    }
})();
