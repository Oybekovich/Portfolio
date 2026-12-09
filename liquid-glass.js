/* ====================================================
   Liquid Glass — haqiqiy "suyuq shisha" (iOS 26 / macOS Tahoe kabi).

   Saytdagi shisha joylar (navbar, kartalar, tugmalar, forma) oldin faqat
   backdrop-filter: blur() edi — bu muzli oyna, suyuq shisha emas.
   Suyuq shishaning farqi: chetida orqadagi tasvir SINADI (refraction),
   qirrasida esa yorug'lik yaltiraydi (specular rim).

   Usul:
   1. Har element uchun uning o'lchami va burchak radiusiga mos
      "siljish xaritasi" (displacement map) canvas'da chiziladi: butun
      yuza linza kabi biroz kattalashtiradi, chetga yaqin joyda esa
      tasvir kuchli egiladi (qabariq shisha qirrasi kabi).
   2. Xarita SVG filtrga beriladi (feImage + feDisplacementMap). Qizil,
      yashil va ko'k kanallar biroz har xil kuch bilan siljiydi — chetda
      haqiqiy shishadagidek kamalak hoshiya (chromatic aberration).
   3. Filtr CSS orqali ulanadi: backdrop-filter: url(#filtr) ... — blursiz.
   4. Har elementga .lg-rim qatlami qo'shiladi: sichqonchaga ergashuvchi
      yumshoq yorug'lik (hamma brauzerda).

   SVG filtrni backdrop-filter ichida faqat Chromium (Chrome, Edge, Opera,
   Android Chrome) chizadi. Safari va Firefox'da sinish bo'lmaydi — ular
   eski blur (zaxira ko'rinish) oladi, sahifa buzilmaydi.
   ==================================================== */
(() => {
    'use strict';

    const SELECTOR = [
        '.navbar',
        '.hero-image-box',
        '.hero-status-card',
        '.skill-card',
        '.stack-group',
        '.cert-card',
        '.project-card',
        '.contact-method-card',
        '.contact-form',
        '.btn',
        '.theme-toggle',
        '.lang-switcher',
        '.social-icon',
        '.form-input',
    ].join(',');

    const nodes = Array.from(document.querySelectorAll(SELECTOR));
    if (!nodes.length) return;

    const root = document.documentElement;
    // navigator.userAgentData faqat Chromium dvigatelida bor (Safari, Firefox'da yo'q)
    const isChromium = 'userAgentData' in navigator;
    // iOS'dagi hamma brauzer (Chrome ham) WebKit — u yerda sinish yo'q
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const canRefract = isChromium && !isIOS && CSS.supports('backdrop-filter', 'url(#a)');

    root.classList.add('lg-on', canRefract ? 'lg-refract' : 'lg-fallback');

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

    if (!canRefract) return;

    /* ---------- 3. Siljish xaritasi va SVG filtrlar (faqat Chromium) ---------- */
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
    // Ikki qatlam qo'shiladi:
    //   - linza: butun yuza bo'ylab tasvir markaz tomondan olinadi
    //     (orqadagi narsa biroz kattalashib ko'rinadi);
    //   - qirra: chetga yaqinlashgan sari tasvir kuchli egiladi.
    // maxD — xaritadagi eng katta siljish (px), filtr scale shundan.
    function buildMap(w, h, radius, bezel, edge, lensX, lensY, maxD) {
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
                // Linza: markazdan uzoqlashgan sari ichkaridan olinadi (px — elementda)
                let dx = -(px / k) * lensX;
                let dy = -(py / k) * lensY;
                const f = roundedRectField(px, py, hw, hh, r);
                const depth = -f.dist; // chetdan ichkariga masofa
                if (depth < b) {
                    // Qabariq qirra: chetga yaqin joyda sinish keskin kuchayadi
                    const t = 1 - Math.max(depth, 0) / b;
                    const mag = Math.pow(t, 1.7);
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
        // Qirra keng va kuchli: kichik tugmada ham, katta kartada ham sinish yaqqol ko'rinsin
        const bezel = Math.max(10, Math.min(90, Math.min(w, h) * 0.42));
        const edge = bezel * 1.15; // qirradagi eng katta siljish, px
        // Linza: chetda ko'pi bilan ~28px siljish (keng navbarda ham me'yorida)
        const lensX = Math.min(0.08, 28 / (w / 2));
        const lensY = Math.min(0.08, 28 / (h / 2));
        const maxD = edge + Math.max(lensX * w, lensY * h) / 2 + 1;
        const scale = maxD * 2 * (255 / 254);

        const filter = el('filter', {
            id,
            x: '0', y: '0', width: String(w), height: String(h),
            filterUnits: 'userSpaceOnUse',
            primitiveUnits: 'userSpaceOnUse',
            'color-interpolation-filters': 'sRGB',
        });
        filter.appendChild(el('feImage', {
            href: buildMap(w, h, radius, bezel, edge, lensX, lensY, maxD),
            x: '0', y: '0', width: String(w), height: String(h),
            preserveAspectRatio: 'none',
            result: 'map',
        }));

        // Kamalak hoshiya: har rang kanali biroz boshqacha sinadi
        const channels = [
            ['R', scale * 1.07, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
            ['G', scale, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
            ['B', scale * 0.93, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
        ];
        channels.forEach(([c, s, matrix]) => {
            filter.appendChild(el('feDisplacementMap', {
                in: 'SourceGraphic', in2: 'map', scale: s.toFixed(2),
                xChannelSelector: 'R', yChannelSelector: 'G', result: `d${c}`,
            }));
            filter.appendChild(el('feColorMatrix', {
                in: `d${c}`, type: 'matrix', values: matrix, result: `c${c}`,
            }));
        });
        filter.appendChild(el('feBlend', { in: 'cR', in2: 'cG', mode: 'screen', result: 'rg' }));
        filter.appendChild(el('feBlend', { in: 'rg', in2: 'cB', mode: 'screen' }));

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
            list.forEach(apply);
            cleanup();
        }, 150);
    });

    // Birinchi chizish sahifa ko'rsatilgandan keyin — yuklanish tezligi buzilmasin
    const start = () => nodes.forEach((n) => ro.observe(n));
    if ('requestIdleCallback' in window) {
        requestIdleCallback(start, { timeout: 1200 });
    } else {
        setTimeout(start, 300);
    }
})();
