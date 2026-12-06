/* ====================================================
   Liquid Glass — iOS 26 dagi kabi "suyuq shisha".

   Oddiy blur'dan farqi: shisha chetida orqadagi tasvir SINADI (refraction).
   Usul:
   1. Har bir .lg karta uchun uning o'lchami va burchak radiusiga mos
      "siljish xaritasi" (displacement map) canvas'da chiziladi: chetdagi
      piksellar markazga qarab tortiladi (qabariq linza qirrasi kabi),
      o'rtasi tekis qoladi.
   2. Xarita SVG filtrga (feImage + feDisplacementMap) beriladi. Qizil, yashil
      va ko'k kanallar biroz har xil kuch bilan siljitiladi — chetda
      haqiqiy shishadagidek kamalak hoshiya (chromatic aberration) chiqadi.
   3. Filtr CSS orqali ulanadi: backdrop-filter: blur() url(#filtr) ...

   SVG filtrni backdrop-filter ichida faqat Chromium (Chrome, Edge, Opera,
   Android Chrome) chizadi. Safari va Firefox'da sahifa o'zi buzilmaydi:
   ular kuchli blur + yorug' hoshiya (zaxira ko'rinish) oladi.
   Sichqonchaga ergashuvchi yorug'lik hamma brauzerda ishlaydi.
   ==================================================== */
(() => {
    'use strict';

    const cards = document.querySelectorAll('.lg');
    if (!cards.length) return;

    const root = document.documentElement;
    // navigator.userAgentData faqat Chromium dvigatelida bor (Safari, Firefox'da yo'q)
    const isChromium = 'userAgentData' in navigator;
    // iOS'dagi hamma brauzer (Chrome ham) WebKit — u yerda refraction yo'q
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const canRefract = isChromium && !isIOS;

    root.classList.add(canRefract ? 'lg-refract' : 'lg-fallback');

    /* ---------- 1. Sichqonchaga ergashuvchi yorug'lik (hamma brauzerda) ---------- */
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (finePointer) {
        cards.forEach((card) => {
            let frame = 0;
            let px = 0;
            let py = 0;
            card.addEventListener('pointermove', (e) => {
                px = e.clientX;
                py = e.clientY;
                if (frame) return;
                frame = requestAnimationFrame(() => {
                    frame = 0;
                    const r = card.getBoundingClientRect();
                    const x = px - r.left;
                    const y = py - r.top;
                    card.style.setProperty('--mx', `${x}px`);
                    card.style.setProperty('--my', `${y}px`);
                    // Hoshiyadagi yorug'lik burchagi markazdan sichqonchaga qarab
                    const angle = Math.atan2(y - r.height / 2, x - r.width / 2) * 180 / Math.PI + 90;
                    card.style.setProperty('--lg-angle', `${angle.toFixed(1)}deg`);
                });
            });
            card.addEventListener('pointerenter', () => card.classList.add('lg-lit'));
            card.addEventListener('pointerleave', () => card.classList.remove('lg-lit'));
        });
    }

    /* ---------- 2. Orqa fondagi sharlar faqat bo'lim ekranda bo'lganda harakatlanadi ---------- */
    const scenes = document.querySelectorAll('.lg-section');
    if ('IntersectionObserver' in window) {
        const sceneObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => entry.target.classList.toggle('lg-playing', entry.isIntersecting));
        }, { rootMargin: '100px' });
        scenes.forEach((s) => sceneObserver.observe(s));
    }

    if (!canRefract) return;

    /* ---------- 3. Siljish xaritasi va SVG filtrlar (faqat Chromium) ---------- */
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const defsHost = document.createElementNS(SVG_NS, 'svg');
    defsHost.setAttribute('aria-hidden', 'true');
    defsHost.setAttribute('width', '0');
    defsHost.setAttribute('height', '0');
    defsHost.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    const defs = document.createElementNS(SVG_NS, 'defs');
    defsHost.appendChild(defs);
    document.body.appendChild(defsHost);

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
            const len = Math.hypot(qx, qy);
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

    // R kanal — X bo'yicha siljish, G — Y bo'yicha; 128 = siljish yo'q.
    function buildMap(w, h, radius, bezel) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        const img = ctx.createImageData(w, h);
        const data = img.data;
        const hw = w / 2;
        const hh = h / 2;
        const r = Math.min(radius, hw, hh);

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                const f = roundedRectField(x + 0.5 - hw, y + 0.5 - hh, hw, hh, r);
                const depth = -f.dist; // chetdan ichkariga masofa
                let mag = 0;
                if (depth < bezel) {
                    // Qabariq qirra: chetga yaqin joyda sinish keskin kuchayadi
                    const t = 1 - Math.max(depth, 0) / bezel;
                    mag = t * t * (3 - 2 * t);
                    mag = Math.pow(mag, 1.6);
                }
                // Tasvir markaz tomondan olinadi (normalga teskari)
                data[i] = Math.round(128 - f.nx * mag * 127);
                data[i + 1] = Math.round(128 - f.ny * mag * 127);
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
        // Qirra kengligi: kichik kartada ham, kattasida ham tabiiy ko'rinsin
        const bezel = Math.max(18, Math.min(44, Math.min(w, h) * 0.22));
        const strength = bezel * 1.15; // eng katta siljish, px
        const scale = strength * 2;

        const filter = el('filter', {
            id,
            x: '0', y: '0', width: String(w), height: String(h),
            filterUnits: 'userSpaceOnUse',
            'color-interpolation-filters': 'sRGB',
        });
        filter.appendChild(el('feImage', {
            href: buildMap(w, h, radius, bezel),
            x: '0', y: '0', width: String(w), height: String(h),
            preserveAspectRatio: 'none',
            result: 'map',
        }));

        // Kamalak hoshiya: har kanal biroz boshqacha sinadi
        const channels = [
            ['R', scale, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
            ['G', scale * 0.95, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
            ['B', scale * 0.9, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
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

    function apply(card) {
        // offsetWidth transform (hover scale) ta'sirisiz haqiqiy o'lchamni beradi
        const w = card.offsetWidth;
        const h = card.offsetHeight;
        if (!w || !h) return;
        const radius = Math.round(parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0);
        const id = makeFilter(w, h, radius);
        card.style.setProperty('--lg-filter', `url(#${id})`);
    }

    // Kartalar o'lchami o'zgarsa (oyna, til almashishi) xarita qayta chiziladi
    let pending = new Set();
    let timer = 0;
    const ro = new ResizeObserver((entries) => {
        entries.forEach((e) => pending.add(e.target));
        clearTimeout(timer);
        timer = setTimeout(() => {
            const list = pending;
            pending = new Set();
            list.forEach(apply);
            // Endi ishlatilmayotgan filtrlarni tozalash
            const used = new Set();
            cards.forEach((c) => {
                const m = /#(lg-f\d+)/.exec(c.style.getPropertyValue('--lg-filter'));
                if (m) used.add(m[1]);
            });
            filters.forEach((id, key) => {
                if (!used.has(id)) {
                    const node = document.getElementById(id);
                    if (node) node.remove();
                    filters.delete(key);
                }
            });
        }, 120);
    });
    cards.forEach((card) => {
        apply(card);
        ro.observe(card);
    });
})();
