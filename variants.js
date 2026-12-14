// VAQTINCHALIK: telefon ko'rinishi uchun variant tanlagich (About, Skills, Projects).
// Egasi variantni tanlagach shu fayl, index.html dagi <script> va style.css dagi
// "VARIANT TANLAGICH" bo'limi olib tashlanadi, tanlangan variant esa standart qilib qo'yiladi.
//
// Tanlov <html data-m-about|data-m-skills|data-m-projects> atributlarida turadi va
// localStorage'da saqlanadi. Havola bilan ham berish mumkin: ?about=bg&skills=filter&projects=cards
// skills.js va projects.js "portfolio:variant" hodisasida qayta quriladi.
(() => {
    'use strict';

    const OPTS = {
        about: { title: 'About — logotiplar', def: 'bg', list: [
            ['bg', 'Matn orqasida'],
            ['small', 'Ixcham'],
            ['off', "Yo'q"],
        ] },
        skills: { title: 'Skills', def: 'map', list: [
            ['map', 'Xarita'],
            ['filter', 'Filtr'],
            ['shelf', 'Javonlar'],
        ] },
        projects: { title: 'Projects', def: 'fusion', list: [
            ['fusion', 'Birlashish'],
            ['cards', 'Karusel'],
            ['list', "Ro'yxat"],
        ] },
    };

    const html = document.documentElement;
    const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(`mv-${k}`); localStorage.setItem(`mv-${k}`, v); } catch { return null; } return null; };
    const q = new URLSearchParams(location.search);
    const valid = (k, v) => OPTS[k].list.some(([id]) => id === v);

    Object.keys(OPTS).forEach((k) => {
        let v = q.get(k);
        if (valid(k, v)) store(k, v);
        else v = store(k);
        html.setAttribute(`data-m-${k}`, valid(k, v) ? v : OPTS[k].def);
    });

    function build() {
        const wrap = document.createElement('div');
        wrap.className = 'mv';
        wrap.innerHTML = `<button type="button" class="mv-fab" aria-expanded="false">Variantlar</button>
            <div class="mv-sheet" hidden>
                <div class="mv-head"><b>Telefon ko'rinishi</b><button type="button" class="mv-x" aria-label="Yopish">×</button></div>
                ${Object.entries(OPTS).map(([k, o]) => `<div class="mv-row"><span>${o.title}</span><div class="mv-seg">${o.list.map(([id, name], i) =>
                    `<button type="button" data-k="${k}" data-v="${id}">${i + 1}. ${name}</button>`).join('')}</div></div>`).join('')}
                <p class="mv-note">Tanlang — sahifa shu zahoti o'zgaradi. Bu tugma vaqtinchalik.</p>
            </div>`;
        document.body.appendChild(wrap);
        const fab = wrap.querySelector('.mv-fab');
        const sheet = wrap.querySelector('.mv-sheet');
        const paint = () => wrap.querySelectorAll('[data-v]').forEach((b) =>
            b.setAttribute('aria-pressed', String(html.getAttribute(`data-m-${b.dataset.k}`) === b.dataset.v)));
        const toggle = (on) => { sheet.hidden = !on; fab.setAttribute('aria-expanded', String(on)); };
        fab.addEventListener('click', () => toggle(sheet.hidden));
        wrap.querySelector('.mv-x').addEventListener('click', () => toggle(false));
        sheet.addEventListener('click', (e) => {
            const b = e.target.closest('[data-v]');
            if (!b) return;
            const { k, v } = b.dataset;
            html.setAttribute(`data-m-${k}`, v);
            store(k, v);
            paint();
            document.dispatchEvent(new CustomEvent('portfolio:variant', { detail: { k, v } }));
            const sec = document.getElementById(k);
            if (sec) sec.scrollIntoView({ block: 'start' });
        });
        paint();
    }

    if (document.body) build();
    else document.addEventListener('DOMContentLoaded', build, { once: true });
})();
