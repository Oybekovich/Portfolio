// Sertifikatlar karuseli (coverflow) va lightbox.
//
// YANGI SERTIFIKAT QO'SHISH: rasmni certs/ papkasiga qo'ying (cert-<nom>.webp va
// ixtiyoriy kichigi cert-<nom>-400.webp), keyin quyidagi ro'yxatga bitta yozuv qo'shing.
// Tartib — ro'yxatdagi tartib. Qolganini (kartalar, nuqtalar, 03/06) kod o'zi quradi.
//
// Karusel bo'lim ekranga yaqinlashgandagina quriladi (sahifa ochilishida asosiy oqim band
// bo'lmasin — Lighthouse: Total Blocking Time). Yozuvlar o'sha paytdagi tilda chiqadi,
// keyingi til almashishlarini script.js o'zi yangilaydi (.lang-text).
const CERTS = [
    {
        img: 'cert-js-beginners', w: 661, h: 523, thumb: true,
        title: 'JavaScript for Beginners',
        issuer: 'UC Davis / Coursera',
        url: 'https://www.coursera.org/account/accomplishments/certificate/CV4LJU8FZYXO',
    },
    {
        img: 'cert-ai-apps', w: 695, h: 537, thumb: true,
        title: 'Build AI Apps with ChatGPT, Dall-E, and GPT-4',
        issuer: 'Scrimba / Coursera',
        url: 'https://www.coursera.org/account/accomplishments/certificate/MRWTW2IWI571',
    },
    {
        img: 'cert-generative-ai', w: 695, h: 537, thumb: true,
        title: 'Introduction to Generative AI',
        issuer: 'Google Cloud / Coursera',
        url: 'https://www.coursera.org/account/accomplishments/certificate/5ZNVQXPFEJGR',
    },
    {
        img: 'cert-advanced-git', w: 695, h: 537, thumb: true,
        title: 'Advanced Git and GitHub Features',
        issuer: 'Packt / Coursera',
        url: 'https://www.coursera.org/account/accomplishments/certificate/PKVYRTGNWOW0',
    },
    {
        img: 'cert-intermediate-git', w: 695, h: 537, thumb: true,
        title: 'Intermediate Git and GitHub Workflow',
        issuer: 'Packt / Coursera',
        url: 'https://www.coursera.org/account/accomplishments/certificate/D2DP196LC54G',
    },
    {
        img: 'cert-youtube-marketing', w: 695, h: 537, thumb: true,
        title: 'Small Business Marketing Using YouTube',
        issuer: 'Coursera',
        url: 'https://www.coursera.org/account/accomplishments/certificate/H3VT8X9QBKMK',
    },
];

const CERT_AUTOPLAY_MS = 3000;

const CERT_TEXT = {
    view: { en: 'View Certificate', uz: "Sertifikatni ko'rish", ru: 'Посмотреть сертификат' },
    verify: { en: 'Verify on Coursera', uz: "Coursera'da tekshirish", ru: 'Проверить на Coursera' },
    open: { en: 'Click to enlarge', uz: 'Kattalashtirish uchun bosing', ru: 'Нажмите, чтобы увеличить' },
};

(function () {
    const root = document.getElementById('cert-carousel');
    if (!root || !CERTS.length) return;
    const near = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        buildCertCarousel(root);
    }, { rootMargin: '75% 0px' });
    near.observe(root);
})();

function buildCertCarousel(root) {

    const stage = root.querySelector('.cf-stage');
    const dotsWrap = root.querySelector('.cf-dots');
    const info = root.querySelector('.cf-info');
    const counterNow = root.querySelector('.cf-count-now');
    const counterAll = root.querySelector('.cf-count-all');
    const progress = root.querySelector('.cf-progress-bar');
    const live = root.querySelector('.cf-live');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const n = CERTS.length;
    const pad = (i) => String(i).padStart(2, '0');
    const full = (c) => `certs/${c.img}.webp`;
    const small = (c) => (c.thumb ? `certs/${c.img}-400.webp` : full(c));
    const langSpan = (key) => {
        const t = CERT_TEXT[key];
        const l = document.documentElement.lang;
        return `<span class="lang-text" data-en="${t.en}" data-uz="${t.uz}" data-ru="${t.ru}">${t[l] || t.en}</span>`;
    };
    const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

    // --- Kartalar ---
    stage.innerHTML = CERTS.map((c, i) => `
        <button type="button" class="cf-card" data-i="${i}" aria-label="${esc(c.title)} (${i + 1}/${n})">
          <img data-src="${small(c)}" data-srcset="${small(c)} 400w, ${full(c)} ${c.w}w"
               sizes="(max-width: 767px) 80vw, 480px" alt="${esc(c.title)} — ${esc(c.issuer)}"
               width="${c.w}" height="${c.h}" loading="lazy" decoding="async" draggable="false" />
          <span class="cf-zoom" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
          </span>
        </button>`).join('');
    const cards = [...stage.children];

    // Rasmlar bo'lim yaqinlashgandagina yuklanadi: sahifa ochilishida tarmoqni band qilmasin
    // (brauzerning loading="lazy" chegarasi telefonda bu bo'limni ham qamrab olardi — Lighthouse LCP)
    const imgIo = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        imgIo.disconnect();
        stage.querySelectorAll('img[data-src]').forEach((img) => {
            img.srcset = img.dataset.srcset;
            img.src = img.dataset.src;
            img.removeAttribute('data-srcset');
            img.removeAttribute('data-src');
        });
    }, { rootMargin: '600px 0px' });
    imgIo.observe(root);

    dotsWrap.innerHTML = CERTS.map((c, i) =>
        `<button type="button" class="cf-dot" data-i="${i}" aria-label="${i + 1} / ${n}: ${esc(c.title)}"></button>`).join('');
    const dots = [...dotsWrap.children];
    counterAll.textContent = pad(n);

    // Ma'lumot paneli: har sertifikat uchun bitta blok, faqat faoli ko'rinadi
    // (shunda til almashtirgich hammasini birdaniga yangilaydi).
    info.innerHTML = CERTS.map((c, i) => `
        <div class="cf-info-item" data-i="${i}" ${i ? 'hidden' : ''}>
          <span class="cert-issuer">${esc(c.issuer)}</span>
          <h3 class="cf-title">${esc(c.title)}</h3>
          <a href="${c.url}" target="_blank" rel="noopener" class="cf-link">
            ${langSpan('view')}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
          </a>
        </div>`).join('');
    const infoItems = [...info.children];

    // --- Joylashuv ---
    let active = 0;

    // Faol kartadan aylana bo'yicha eng qisqa masofa: -n/2 .. n/2
    function offset(i) {
        let d = i - active;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        return d;
    }

    function layout() {
        cards.forEach((card, i) => {
            const d = offset(i);
            const a = Math.abs(d);
            card.style.setProperty('--d', d);
            card.style.setProperty('--a', a);
            card.style.zIndex = String(20 - a);
            card.classList.toggle('is-active', d === 0);
            card.classList.toggle('is-hidden', a > 2);
            card.tabIndex = d === 0 ? 0 : -1;
            card.setAttribute('aria-hidden', a > 2 ? 'true' : 'false');
        });
        dots.forEach((dot, i) => dot.setAttribute('aria-current', i === active ? 'true' : 'false'));
        infoItems.forEach((item, i) => { item.hidden = i !== active; });
        counterNow.textContent = pad(active + 1);
        const c = CERTS[active];
        cards[active].title = CERT_TEXT.open[document.documentElement.lang] || CERT_TEXT.open.en;
        live.textContent = `${active + 1} / ${n}: ${c.title}`;
    }

    function go(i, user = false) {
        active = ((i % n) + n) % n;
        layout();
        restartTimer();
        if (user) live.setAttribute('aria-live', 'polite');
    }

    // --- Avtomatik o'tish ---
    // Bir nechta sabab bir vaqtda to'xtatishi mumkin (sichqoncha ustida, fokus,
    // lightbox ochiq, bo'lim ekranda emas, sahifa yashirin) — hammasi to'plamda.
    const holds = new Set(['offscreen']);
    let timer = null;
    let remaining = CERT_AUTOPLAY_MS; // joriy sertifikatda qolgan vaqt
    let startedAt = 0;
    let bar = null; // chiziq animatsiyasi

    // Yangi sertifikat: chiziq boshidan.
    function restartTimer() {
        clearTimeout(timer);
        remaining = CERT_AUTOPLAY_MS;
        // Web Animations: majburiy qayta hisobsiz (reflow) boshidan boshlanadi
        if (bar) bar.cancel();
        bar = reduceMotion.matches ? null : progress.animate(
            [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { duration: CERT_AUTOPLAY_MS, easing: 'linear', fill: 'forwards' });
        resume();
    }
    // Pauzadan keyin to'xtagan joyidan davom etadi.
    function resume() {
        clearTimeout(timer);
        const running = !holds.size && !reduceMotion.matches;
        if (bar) running ? bar.play() : bar.pause();
        if (!running) return;
        startedAt = performance.now();
        timer = setTimeout(() => { live.setAttribute('aria-live', 'off'); go(active + 1); }, remaining);
    }
    function pause() {
        if (timer) remaining = Math.max(0, remaining - (performance.now() - startedAt));
        clearTimeout(timer);
        timer = null;
        if (bar) bar.pause();
    }
    function hold(reason, on) {
        const was = holds.size > 0;
        on ? holds.add(reason) : holds.delete(reason);
        const now = holds.size > 0;
        if (now && !was) pause();
        if (!now && was) resume();
        root.classList.toggle('is-paused', now);
    }

    // Sichqoncha faqat kartalar, strelkalar yoki pastki yozuv ustida bo'lsa to'xtatadi
    // (karusel ekranning to'liq kengligida — bo'sh chetlar to'xtatmasin).
    const hovered = new Set();
    root.querySelectorAll('.cf-stage, .cf-arrow, .cf-bottom').forEach((el) => {
        el.addEventListener('pointerenter', (e) => {
            if (e.pointerType !== 'mouse') return;
            hovered.add(el);
            hold('hover', true);
        });
        el.addEventListener('pointerleave', () => {
            hovered.delete(el);
            if (!hovered.size) hold('hover', false);
        });
    });
    // Faqat klaviatura fokusi to'xtatadi: sichqoncha/barmoq bilan bosilgan tugma
    // fokusda qolib, karuselni butunlay to'xtatib qo'ymasin.
    root.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) hold('focus', true); });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) hold('focus', false); });
    document.addEventListener('visibilitychange', () => hold('tab', document.hidden));
    new IntersectionObserver(([e]) => hold('offscreen', !e.isIntersecting), { threshold: 0.35 }).observe(root);
    reduceMotion.addEventListener?.('change', restartTimer);

    // --- Boshqaruv ---
    root.querySelector('.cf-prev').addEventListener('click', () => go(active - 1, true));
    root.querySelector('.cf-next').addEventListener('click', () => go(active + 1, true));
    dotsWrap.addEventListener('click', (e) => {
        const dot = e.target.closest('.cf-dot');
        if (dot) go(+dot.dataset.i, true);
    });
    root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1, true); cards[active].focus({ preventScroll: true }); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1, true); cards[active].focus({ preventScroll: true }); }
    });

    // Gorizontal aylantirish: noutbuk sensorli panelida ikki barmoq bilan chapga/o'ngga,
    // yoki sichqonchada Shift + g'ildirak. Bitta harakat = bitta sertifikat.
    // - Harakatning yo'nalishi boshida bir marta aniqlanadi: gorizontal bo'lsa karusel
    //   o'tadi (ozgina qiyshiq bo'lsa ham), vertikal bo'lsa sahifa odatdagidek aylanadi.
    // - Panel barmoq qo'yilgandan keyin ham "inersiya" hodisalarini yuboradi — ular
    //   o'sha harakatning davomi. Lekin inersiya paytida qilingan yangi harakat
    //   (siljish ketma-ket kuchayadi yoki yo'nalish o'zgaradi) yangi qadam hisoblanadi.
    const WHEEL_GAP = 160;   // shuncha ms hodisa bo'lmasa — yangi harakat
    const WHEEL_STEP = 30;   // o'tish uchun yetarli siljish (px)
    let g = null;            // joriy harakat
    let wheelLastAt = 0, wheelLastFire = 0, wheelLastDir = 0;
    const newGesture = () => ({ axis: null, sx: 0, sy: 0, acc: 0, fired: false, firedAt: 0, lastAbs: 0, rise: 0, dir: 0 });
    root.addEventListener('wheel', (e) => {
        if (e.ctrlKey) return; // ikki barmoq bilan kattalashtirish (pinch)
        let dx = e.deltaX, dy = e.deltaY;
        if (e.shiftKey && !dx) { dx = dy; dy = 0; } // Shift + g'ildirak
        if (e.deltaMode === 1) { dx *= 16; dy *= 16; } // qatorlarda kelsa — pikselga
        const t = performance.now();
        const ax = Math.abs(dx);
        if (!g || t - wheelLastAt > WHEEL_GAP) g = newGesture();
        else if (g.axis === 'x' && Math.abs(dy) > 4 && Math.abs(dy) > ax * 2) {
            g = newGesture(); // gorizontaldan keyin darhol vertikal — sahifa aylansin
        } else if (g.axis === 'x' && g.fired) {
            // Inersiya faqat susayadi; siljish ketma-ket o'ssa (yoki yo'nalish
            // o'zgarsa) — barmoqlar yangi harakat boshladi.
            const turned = dx && Math.sign(dx) !== g.dir;
            g.rise = ax > g.lastAbs + 0.5 ? g.rise + 1 : 0;
            if (t - g.firedAt > 200 && ax > 2 && (g.rise >= 2 || turned)) {
                g = newGesture(); g.axis = 'x';
            }
        }
        wheelLastAt = t;
        if (!g.axis) {
            g.sx += dx; g.sy += dy;
            if (Math.abs(g.sx) + Math.abs(g.sy) >= 6) g.axis = Math.abs(g.sx) > Math.abs(g.sy) ? 'x' : 'y';
            else if (ax <= Math.abs(dy)) return;
        }
        if (g.axis === 'y') return;
        e.preventDefault(); // brauzerning "orqaga/oldinga" sahifa o'tishini ham to'xtatadi
        g.lastAbs = ax;
        if (g.fired) return;
        g.acc += dx;
        if (Math.abs(g.acc) >= WHEEL_STEP) {
            g.fired = true;
            g.firedAt = t;
            g.dir = Math.sign(g.acc);
            // Sahifa qotib, hodisalar siyrak kelsa ham bitta harakat ikki marta
            // o'tkazmasin: bir yo'nalishda ketma-ket o'tishlar orasida kamida 350 ms.
            if (g.dir === wheelLastDir && t - wheelLastFire < 350) return;
            wheelLastDir = g.dir;
            wheelLastFire = t;
            go(active + g.dir, true);
        }
    }, { passive: false });

    // Surish (barmoq va sichqoncha). Kichik siljish — oddiy bosish hisoblanadi.
    let startX = null, startY = 0, dragged = false;
    stage.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        startX = e.clientX; startY = e.clientY; dragged = false;
    });
    stage.addEventListener('pointermove', (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        if (!dragged && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - startY)) {
            dragged = true;
            stage.classList.add('is-dragging');
            stage.setPointerCapture?.(e.pointerId);
        }
        if (dragged) stage.style.setProperty('--drag', `${Math.max(-1, Math.min(1, dx / 260))}`);
    });
    const endDrag = (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        stage.classList.remove('is-dragging');
        stage.style.setProperty('--drag', '0');
        if (dragged && Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1), true);
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('pointerleave', endDrag);

    stage.addEventListener('click', (e) => {
        const card = e.target.closest('.cf-card');
        if (!card || dragged) { dragged = false; return; }
        const i = +card.dataset.i;
        if (i === active) openLightbox(i);
        else go(i, true);
    });

    // --- Lightbox ---
    // Ochilish: sertifikat karuseldagi joyidan kattalashib o'rtaga uchadi, keyin
    // atrofida karta yoyiladi va yozuvlar birin-ketin chiqadi. Yopilish — teskarisi:
    // rasm karuseldagi o'z joyiga qaytib tushadi.
    const box = document.getElementById('cert-lightbox');
    const boxBg = box.querySelector('.lb-bg');
    const boxImg = box.querySelector('.lb-img');
    const boxIssuer = box.querySelector('.lb-issuer');
    const boxTitle = box.querySelector('.lb-title');
    const boxLink = box.querySelector('.lb-link');
    const boxCount = box.querySelector('.lb-count');
    const boxUi = [boxIssuer, boxTitle, boxCount, boxLink, box.querySelector('.lb-close'),
        box.querySelector('.lb-prev'), box.querySelector('.lb-next')];
    const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    let boxIndex = 0;
    let busy = false;    // ochilish/yopilish animatsiyasi ketmoqda
    let lifted = null;   // karuselda "ko'tarilgan" (yashiringan) karta
    let openAnims = null; // ochilish animatsiyalari (hali ketayotgan bo'lsa)

    function fillLightbox(i) {
        boxIndex = ((i % n) + n) % n;
        const c = CERTS[boxIndex];
        boxImg.src = full(c);
        boxImg.width = c.w;
        boxImg.height = c.h;
        boxImg.alt = `${c.title} — ${c.issuer}`;
        boxIssuer.textContent = c.issuer;
        boxTitle.textContent = c.title;
        boxLink.href = c.url;
        boxCount.textContent = `${pad(boxIndex + 1)} / ${pad(n)}`;
    }

    // Katta rasm yuklanib bo'lguncha (ko'pi bilan 300 ms) kutish — uchish bo'sh bo'lmasin.
    function ready(img) {
        if (img.complete && img.naturalWidth) return Promise.resolve();
        return Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
    }

    function lift(i) {
        if (lifted) {
            // Karta darhol (so'nmasdan) qaytsin — uchib kelgan rasm aynan uning joyida
            lifted.style.transition = 'none';
            lifted.classList.remove('is-lifted');
            void lifted.offsetWidth;
            const el = lifted;
            requestAnimationFrame(() => { el.style.transition = ''; });
        }
        lifted = i === null ? null : cards[i];
        if (lifted) lifted.classList.add('is-lifted');
    }

    // FLIP: element `to` joyida turibdi; uni `from` joyiga ko'chiradigan transform.
    // transform-origin 0 0 (chap yuqori burchak) bo'lishi SHART — aks holda
    // kattalashish markazdan bo'lib, rasm o'ng-pastga surilib qoladi.
    function flight(from, to) {
        return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    }
    // Faqat transform va opacity animatsiya qilinadi: ularni brauzer video kartada
    // (kompozitorda) chizadi, sahifaning qolgani band bo'lsa ham 60 kadr/s silliq.
    function prepFlight(...els) {
        els.forEach((el) => { el.style.transformOrigin = '0 0'; el.style.willChange = 'transform, opacity'; });
        return () => els.forEach((el) => { el.style.transformOrigin = ''; el.style.willChange = ''; });
    }

    async function openLightbox(i) {
        if (busy || box.open) return;
        busy = true;
        fillLightbox(i);
        hold('lightbox', true);
        const from = stage.getBoundingClientRect(); // faol karta har doim sahna o'rtasida
        await ready(boxImg);
        document.documentElement.classList.add('lb-open');
        box.classList.remove('is-closing');
        box.showModal();
        lift(i);
        if (reduceMotion.matches) {
            await box.animate({ opacity: [0, 1] }, { duration: 200 }).finished;
            busy = false;
            return;
        }
        const to = boxImg.getBoundingClientRect();
        const bg = boxBg.getBoundingClientRect();
        const done = prepFlight(boxImg, boxBg);
        const anims = [
            boxImg.animate(
                [{ transform: flight(from, to) }, { transform: 'none' }],
                { duration: 620, easing: EASE }),
            // Karta rasm o'lchamidan boshlab atrofga yoyiladi
            boxBg.animate(
                [{ transform: flight(to, bg), opacity: 0 }, { transform: flight(to, bg), opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1 }],
                { duration: 520, delay: 380, easing: EASE, fill: 'backwards' }),
            ...boxUi.map((el, k) => el.animate(
                [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
                { duration: 380, delay: 640 + k * 55, easing: EASE, fill: 'backwards' })),
        ];
        openAnims = anims;
        busy = false; // ochilish paytida ham yopish/almashtirish mumkin
        await Promise.allSettled(anims.map((a) => a.finished));
        if (openAnims === anims) { openAnims = null; done(); }
    }

    async function closeLightbox() {
        if (busy || !box.open) return;
        busy = true;
        // Ochilish hali tugamagan bo'lsa — darhol oxiriga yetkazamiz
        if (openAnims) { openAnims.forEach((a) => a.finish()); openAnims = null; }
        document.documentElement.classList.remove('lb-open');
        go(boxIndex); // lightbox'da ko'rilgan sertifikat karuselda faol bo'lsin
        lift(boxIndex);
        box.classList.add('is-closing'); // fon so'nadi (CSS)
        if (!reduceMotion.matches) {
            const to = stage.getBoundingClientRect();
            const img = boxImg.getBoundingClientRect();
            const bg = boxBg.getBoundingClientRect();
            const done = prepFlight(boxImg, boxBg);
            const anims = [
                ...boxUi.map((el) => el.animate(
                    [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })),
                boxBg.animate(
                    [{ transform: 'none', opacity: 1 }, { transform: flight(img, bg), opacity: 1, offset: 0.8 }, { transform: flight(img, bg), opacity: 0 }],
                    { duration: 340, delay: 80, easing: EASE, fill: 'forwards' }),
                boxImg.animate(
                    [{ transform: 'none' }, { transform: flight(to, img) }],
                    { duration: 520, delay: 300, easing: EASE, fill: 'forwards' }),
            ];
            await Promise.allSettled(anims.map((a) => a.finished));
            box.close();
            anims.forEach((a) => a.cancel());
            done();
        } else {
            await box.animate({ opacity: [1, 0] }, { duration: 160 }).finished;
            box.close();
        }
        busy = false;
    }

    // Lightbox ichida oldingi/keyingi: rasm va yozuvlar yon tomonga sirg'alib almashadi.
    async function swap(dir) {
        if (busy) return;
        busy = true;
        if (openAnims) { openAnims.forEach((a) => a.finish()); openAnims = null; }
        const parts = [boxImg, boxIssuer, boxTitle, boxCount];
        if (!reduceMotion.matches) {
            await Promise.allSettled(parts.map((el) => el.animate(
                [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 24}px)` }],
                { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished));
        }
        fillLightbox(boxIndex + dir);
        await ready(boxImg);
        parts.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
        if (!reduceMotion.matches) {
            parts.forEach((el, k) => el.animate(
                [{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }],
                { duration: 300, delay: k * 40, easing: EASE, fill: 'backwards' }));
        }
        busy = false;
    }

    box.addEventListener('close', () => {
        document.documentElement.classList.remove('lb-open');
        box.classList.remove('is-closing');
        lift(null);
        if (active !== boxIndex) go(boxIndex);
        hold('lightbox', false);
        cards[active].focus({ preventScroll: true });
    });
    box.addEventListener('cancel', (e) => { e.preventDefault(); closeLightbox(); }); // Esc
    box.querySelector('.lb-close').addEventListener('click', closeLightbox);
    box.querySelector('.lb-prev').addEventListener('click', () => swap(-1));
    box.querySelector('.lb-next').addEventListener('click', () => swap(1));
    box.addEventListener('click', (e) => { if (e.target === box) closeLightbox(); }); // fonni bosish
    box.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') swap(-1);
        if (e.key === 'ArrowRight') swap(1);
    });

    layout();
    restartTimer(); // bo'lim ekranga chiqquncha pauzada turadi
}
