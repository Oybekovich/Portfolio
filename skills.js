// "Skills" bo'limi: ko'nikmalar xaritasi. Chapda va o'ngda ko'nikmalar, o'rtada "markaz", ular chiziqlar
// bilan ulangan. Markaz uchun 5 variant (egasi bittasini tanlagach qolganlari olib tashlanadi):
//
//   1 Loyihalar  — ko'nikma qaysi loyihalarda ishlatilgan (chiziqlar loyiha kartalariga boradi)
//   2 Yadro      — o'rtada egasi; tanlangan ko'nikmaning tafsiloti va loyihalari shu yerda chiqadi
//   3 Bosqichlar — mahsulot qurilishi: Interfeys → Mantiq → Ma'lumot → Platforma → Ishga tushirish → AI
//   4 Kod oynasi — o'rtada muharrir; tanlangan ko'nikmadan kod namunasi
//   5 Orbita     — ko'nikmalar markaz atrofida uch halqada aylanadi
//
// Ma'lumot bitta joyda (SKILLS, PROJECTS, STAGES, SNIPPETS); ko'nikma → loyiha bog'lanishi loyiha
// kartalaridagi teglardan. Tanlov localStorage va ?skills=<nom> da saqlanadi. Faqat bo'lim ekranda
// bo'lganda harakatlanadi; reduced-motion'da harakat yo'q. Tashqi kutubxona yo'q.
(() => {
    'use strict';

    const stage = document.getElementById('sk-stage');
    const switcher = document.getElementById('sk-switcher');
    if (!stage || !switcher) return;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const narrowMq = window.matchMedia('(max-width: 860px)');
    const reduced = () => reduceMq.matches;
    const lang = () => {
        const l = document.documentElement.lang;
        return l === 'uz' || l === 'ru' ? l : 'en';
    };
    const T = (o) => (typeof o === 'string' ? o : o[lang()] || o.en);
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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
    const pname = (k) => PROJECTS[k].short || PROJECTS[k].name;

    const GROUPS = {
        core: { en: 'Core', uz: 'Asosiy', ru: 'Основное' },
        shipped: { en: 'In shipped projects', uz: 'Loyihalarimda', ru: 'В моих проектах' },
        tools: { en: 'Tools & platforms', uz: 'Vositalar', ru: 'Инструменты' },
        learning: { en: 'Exploring now', uz: "Hozir o'rganyapman", ru: 'Сейчас изучаю' },
    };

    // id, nom, sprayt belgisi (icons/stack.svg), brend rangi, guruh, loyihalar, bosqich
    const SKILLS = [
        { id: 'html', name: 'HTML5', icon: 'html5', color: '#E34F26', group: 'core', projects: ['zm', 'gc', 'dq'], stage: 'ui' },
        { id: 'css', name: 'CSS3', icon: 'css3', color: '#2F8FE0', group: 'core', projects: ['zm', 'gc', 'dq'], stage: 'ui' },
        { id: 'js', name: 'JavaScript', icon: 'javascript', color: '#F7DF1E', group: 'core', projects: ['zm', 'gc', 'dq'], stage: 'logic' },
        { id: 'tailwind', name: 'Tailwind CSS', short: 'Tailwind', icon: 'tailwind', color: '#38BDF8', group: 'core', projects: [], stage: 'ui' },
        { id: 'sass', name: 'SCSS / SASS', short: 'Sass', icon: 'sass', color: '#CC6699', group: 'core', projects: [], stage: 'ui' },
        { id: 'git', name: 'Git / GitHub', short: 'Git', icon: 'git', color: '#F05032', group: 'core', projects: ['zm', 'gc', 'dq', 'hb'], stage: 'ship' },
        { id: 'supabase', name: 'Supabase', icon: 'supabase', color: '#3FCF8E', group: 'shipped', projects: ['zm', 'hb'], stage: 'data' },
        { id: 'postgres', name: 'PostgreSQL', short: 'Postgres', icon: 'postgresql', color: '#4169E1', group: 'shipped', projects: ['zm'], stage: 'data' },
        { id: 'pwa', name: 'PWA', icon: 'pwa', color: '#5A0FC8', group: 'shipped', projects: ['zm'], stage: 'platform' },
        { id: 'dotnet', name: 'C# · .NET', short: 'C# .NET', icon: 'dotnet', color: '#512BD4', group: 'shipped', projects: ['gc'], stage: 'logic' },
        { id: 'aspnet', name: 'ASP.NET Core', short: 'ASP.NET', icon: 'server', color: '#512BD4', group: 'shipped', projects: ['gc'], stage: 'data' },
        { id: 'signalr', name: 'SignalR', icon: 'radio', color: '#0078D4', group: 'shipped', projects: ['gc'], stage: 'data' },
        { id: 'wpf', name: 'WPF', icon: 'window', color: '#0078D4', group: 'shipped', projects: ['gc'], stage: 'platform' },
        { id: 'vercel', name: 'Vercel', icon: 'vercel', color: '', group: 'shipped', projects: ['zm', 'gc', 'dq', 'hb'], stage: 'ship' },
        { id: 'bash', name: 'Bash', icon: 'bash', color: '#4EAA25', group: 'tools', projects: [], stage: 'ship' },
        { id: 'vscode', name: 'VS Code', icon: 'vscode', color: '#007ACC', group: 'tools', projects: [], stage: 'logic' },
        { id: 'astudio', name: 'Android Studio', short: 'Android St.', icon: 'androidstudio', color: '#3DDC84', group: 'tools', projects: ['hb'], stage: 'platform' },
        { id: 'cloudflare', name: 'Cloudflare', icon: 'cloudflare', color: '#F38020', group: 'tools', projects: [], stage: 'ship' },
        { id: 'openai', name: 'OpenAI API', short: 'OpenAI', icon: 'openai', color: '#10A37F', group: 'learning', projects: [], stage: 'next' },
        { id: 'genai', name: 'Generative AI', short: 'Gen AI', icon: 'sparkles', color: '#8E75B2', group: 'learning', projects: [], stage: 'next' },
    ];
    const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
    const inGroup = (g) => SKILLS.filter((s) => s.group === g);
    const sname = (s) => s.short || s.name;

    // Mahsulot qurilish bosqichlari (3-variant)
    const STAGES = [
        { k: 'ui', t: { en: 'Interface', uz: 'Interfeys', ru: 'Интерфейс' }, d: { en: 'What people see', uz: "Odamlar ko'radigan qism", ru: 'То, что видят люди' } },
        { k: 'logic', t: { en: 'Logic', uz: 'Mantiq', ru: 'Логика' }, d: { en: 'How it behaves', uz: 'Qanday ishlashi', ru: 'Как это работает' } },
        { k: 'data', t: { en: 'Data & server', uz: "Ma'lumot va server", ru: 'Данные и сервер' }, d: { en: 'Storage and live sync', uz: 'Saqlash va jonli aloqa', ru: 'Хранение и живая связь' } },
        { k: 'platform', t: { en: 'Platform', uz: 'Platforma', ru: 'Платформа' }, d: { en: 'Web, Windows, Android', uz: 'Veb, Windows, Android', ru: 'Веб, Windows, Android' } },
        { k: 'ship', t: { en: 'Ship', uz: 'Ishga tushirish', ru: 'Запуск' }, d: { en: 'Versions, deploy, domain', uz: 'Versiya, deploy, domen', ru: 'Версии, деплой, домен' } },
        { k: 'next', t: { en: 'Next: AI', uz: 'Keyingisi: AI', ru: 'Дальше: ИИ' }, d: { en: 'Learning now', uz: "Hozir o'rganyapman", ru: 'Изучаю сейчас' }, next: true },
    ];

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

    function usage(s) {
        const n = s.projects.length;
        if (!n) return T(STATUS[s.group] || STATUS.core);
        return T({ en: `In ${n} project${n > 1 ? 's' : ''}`, uz: `${n} ta loyihada`, ru: `В ${n} проект${n > 1 ? 'ах' : 'е'}` });
    }

    const UI = {
        hint: {
            projects: { en: 'Hover or tap a skill to see where it is used', uz: "Ko'nikma ustiga boring yoki bosing — qayerda ishlatilgani yonadi", ru: 'Наведите или нажмите на навык — подсветятся проекты' },
            core: { en: 'Hover or tap a skill — its story appears in the centre', uz: "Ko'nikma ustiga boring yoki bosing — markazda uning tafsiloti chiqadi", ru: 'Наведите или нажмите на навык — в центре появятся детали' },
            stages: { en: 'How I build a product — from the interface to launch', uz: 'Mahsulotni qanday quraman — interfeysdan ishga tushirishgacha', ru: 'Как я делаю продукт — от интерфейса до запуска' },
            code: { en: 'Hover or tap a skill — a piece of code in that style appears', uz: "Ko'nikma ustiga boring yoki bosing — undan kod namunasi chiqadi", ru: 'Наведите или нажмите на навык — появится пример кода' },
            orbit: { en: 'My skills orbit around me — hover or tap any of them', uz: "Ko'nikmalarim atrofimda aylanadi — istalganini tanlang", ru: 'Мои навыки вращаются вокруг меня — выберите любой' },
        },
        projects: { en: 'Projects', uz: 'Loyihalar', ru: 'Проекты' },
        stages: { en: 'How I build', uz: 'Qanday quraman', ru: 'Как я строю' },
        go: { en: 'Go to project', uz: "Loyihaga o'tish", ru: 'К проекту' },
        skills: { en: 'skills', uz: "ko'nikma", ru: 'навыков' },
        projectsN: { en: 'projects', uz: 'loyiha', ru: 'проекта' },
        role: { en: 'Frontend developer', uz: 'Frontend dasturchi', ru: 'Frontend-разработчик' },
        name: { en: "A'lobek Olimboyev", uz: "Olimboyev A'lobek", ru: 'Алобек Олимбоев' },
        example: { en: 'example', uz: 'namuna', ru: 'пример' },
    };

    // Kod oynasi uchun namunalar (fayl nomi, kod). Uslub loyihalardagi kodga o'xshash.
    const SNIPPETS = {
        html: ['tables.html', '<main class="tables">\n  <article class="table busy">\n    <h2>Stol 3</h2>\n    <time>01:24:07</time>\n  </article>\n</main>'],
        css: ['style.css', '.table.busy {\n  border-color: var(--accent);\n  animation: pulse 2s infinite;\n}'],
        js: ['timer.js', 'const left = endsAt - Date.now();\ntimer.textContent = format(left);\nif (left <= 0) lockTable(id);'],
        tailwind: ['button.html', '<button class="rounded-full\n  bg-orange-500 px-6 py-2\n  font-semibold text-white\n  hover:bg-orange-600">Start</button>'],
        sass: ['_card.scss', '$accent: #f97316;\n.card {\n  border: 1px solid rgba($accent, .3);\n  &:hover { border-color: $accent; }\n}'],
        git: ['terminal', '$ git switch -c feat/packages\n$ git commit -m "Paketlar bo\'limi"\n$ git push -u origin feat/packages'],
        supabase: ['db.js', 'const { data } = await supabase\n  .from(\'sessions\')\n  .select(\'*, tables(name)\')\n  .eq(\'club_id\', clubId);'],
        postgres: ['revenue.sql', 'select date_trunc(\'day\', ended_at) as d,\n       sum(amount) as revenue\nfrom sessions\ngroup by d order by d desc;'],
        pwa: ['sw.js', 'self.addEventListener(\'fetch\', (e) => {\n  e.respondWith(caches.match(e.request)\n    .then((r) => r || fetch(e.request)));\n});'],
        dotnet: ['BillingService.cs', 'public long PlayedAmount(int sec, long rate)\n{\n    var sum = (sec * rate + 3599) / 3600;\n    return (sum + 99) / 100 * 100;\n}'],
        aspnet: ['Program.cs', 'app.MapPost("/api/session/{id}",\n  async (int id, StartDto dto,\n         SessionService s) =>\n    await s.StartAsync(id, dto));'],
        signalr: ['ClientHub.cs', 'await Clients.Client(connectionId)\n    .SendAsync("SessionStarted",\n               remainingSeconds);'],
        wpf: ['MainWindow.xaml', '<Window WindowStyle="None"\n        WindowState="Maximized"\n        Topmost="True">\n  <local:KinoScreen />\n</Window>'],
        vercel: ['vercel.json', '{\n  "cleanUrls": true,\n  "trailingSlash": false\n}'],
        bash: ['deploy.sh', '#!/usr/bin/env bash\nset -euo pipefail\nnode --check script.js\ngit push origin main'],
        vscode: ['settings.json', '{\n  "editor.formatOnSave": true,\n  "editor.fontLigatures": true,\n  "files.eol": "\\n"\n}'],
        astudio: ['DebtRow.kt', '@Composable\nfun DebtRow(debt: Debt) {\n  Row(Modifier.padding(16.dp)) {\n    Text(debt.name, Modifier.weight(1f))\n    Text(debt.amount.toSom())\n  }\n}'],
        cloudflare: ['worker.js', 'export default {\n  async fetch(request) {\n    return new Response("Salom!");\n  },\n};'],
        openai: ['ai.js', 'const res = await openai.responses.create({\n  model: "gpt-4.1-mini",\n  input: "Savolga 4 ta variant yoz",\n});'],
        genai: ['prompt.md', '# Rol: imtihon yordamchisi\nSavolni o\'qi, 4 ta javob variantini\nyoz va to\'g\'risini belgilab qo\'y.'],
    };
    const ABOUT_SNIPPET = () => ['about.js', `const alobek = {\n  role: "${T(UI.role).toLowerCase()}",\n  skills: ${SKILLS.length},\n  projects: [\n    "Zone Manager", "Game Club",\n    "DAK Quiz", "Hisobim",\n  ],\n};`];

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

    function wireGo(root) {
        root.addEventListener('click', (e) => {
            const b = e.target.closest('[data-go]');
            if (b && root.contains(b)) goToProject(b.dataset.go);
        });
    }

    // Markazdagi ma'lumot: egasi (bo'sh holat) yoki tanlangan ko'nikma
    function meHtml(compact) {
        return `<div class="sk-info-me">
            <span class="sk-me-av" aria-hidden="true"><span>A</span></span>
            <b>${T(UI.name)}</b><small>${T(UI.role)}</small>
            ${compact ? '' : `<span class="sk-me-stats"><b>${SKILLS.length}</b> ${T(UI.skills)} · <b>${PKEYS.length}</b> ${T(UI.projectsN)}</span>`}
        </div>`;
    }
    function skillInfoHtml(s, compact) {
        return `<div class="sk-info-skill" style="${brand(s)}">
            <span class="sk-info-ico">${icon(s)}</span>
            <b class="sk-info-n">${s.name}</b>
            <small>${compact ? usage(s) : `${T(GROUPS[s.group])} · ${usage(s)}`}</small>
            ${compact ? '' : (s.projects.length
                ? `<span class="sk-info-p">${projectButtons(s.projects)}</span>`
                : `<p class="sk-info-empty">${T(STATUS_LONG[s.group] || STATUS_LONG.core)}</p>`)}
        </div>`;
    }
    function setInfo(el, s, compact) {
        const key = (s ? s.id : 'me') + (compact ? '-c' : '');
        if (el.dataset.key === key) return;
        el.dataset.key = key;
        el.innerHTML = s ? skillInfoHtml(s, compact) : meHtml(compact);
        el.classList.remove('in');
        void el.offsetWidth;
        el.classList.add('in');
    }

    // Kodni ranglash (oddiy: izoh, qator, teg, kalit so'z, raqam, funksiya)
    const KW = /^(const|let|var|await|async|function|return|new|public|class|import|export|default|from|select|where|group|by|order|desc|as|sum|if|fun|val|using|self|set|true|false)$/;
    function highlight(code) {
        return code.split('\n').map((line) => {
            if (/^\s*(#|--|\/\/)/.test(line)) return `<span class="k-c">${esc(line)}</span>`;
            const re = /("[^"\n]*"|'[^'\n]*')|(<\/?[\w:.-]+|\/?>)|(\$[\w-]+|@\w+)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
            let out = '';
            let last = 0;
            let m;
            while ((m = re.exec(line))) {
                out += esc(line.slice(last, m.index));
                const [tok, str, tag, vari, num, word] = m;
                if (str) out += `<span class="k-s">${esc(tok)}</span>`;
                else if (tag) out += `<span class="k-t">${esc(tok)}</span>`;
                else if (vari) out += `<span class="k-v">${esc(tok)}</span>`;
                else if (num) out += `<span class="k-n">${tok}</span>`;
                else if (word && KW.test(word)) out += `<span class="k-a">${tok}</span>`;
                else if (word && line[re.lastIndex] === '(') out += `<span class="k-f">${tok}</span>`;
                else out += esc(tok);
                last = re.lastIndex;
            }
            return out + esc(line.slice(last));
        });
    }

    // =============================================================== XARITA (1–4)

    // Markazning turi: o'rtadagi kartalar (hub) va ko'nikma → hub bog'lanishi
    function hubSpec(mode) {
        if (mode === 'projects') {
            return {
                title: T(UI.projects),
                hubs: PKEYS.map((k) => `<div class="sk-hub sk-pnode" data-h="${k}" tabindex="0">
                    <b>${PROJECTS[k].name}</b><small>${T(PROJECTS[k].kind)}</small>
                    <button type="button" class="sk-pnode-go" data-go="${k}" aria-label="${T(UI.go)}: ${PROJECTS[k].name}">↓</button></div>`).join(''),
                links: (s) => s.projects,
            };
        }
        if (mode === 'stages') {
            return {
                title: T(UI.stages),
                hubs: STAGES.map((st, i) => `<div class="sk-hub sk-stagecard ${st.next ? 'is-next' : ''}" data-h="${st.k}" tabindex="0">
                    <span class="sk-stage-n">${String(i + 1).padStart(2, '0')}</span>
                    <span class="sk-stage-t"><b>${T(st.t)}</b><small>${T(st.d)}</small></span>
                    <span class="sk-stage-c">${SKILLS.filter((s) => s.stage === st.k).length}</span></div>`).join(''),
                links: (s) => [s.stage],
            };
        }
        if (mode === 'core') {
            return {
                single: true,
                hubs: `<div class="sk-hub sk-core" data-h="hub"><span class="sk-core-ring" aria-hidden="true"></span><div class="sk-info" aria-live="polite"></div></div>`,
                links: () => ['hub'],
                mount(hub) {
                    const info = hub.querySelector('.sk-info');
                    wireGo(info);
                    return (s) => setInfo(info, s, false);
                },
            };
        }
        // code
        return {
            single: true,
            hubs: `<div class="sk-hub sk-editor" data-h="hub">
                <div class="sk-ed-bar"><i></i><i></i><i></i><span class="sk-ed-tab"></span><span class="sk-ed-tag">${T(UI.example)}</span></div>
                <pre class="sk-ed-code"><code></code></pre>
                <div class="sk-ed-foot"></div>
            </div>`,
            links: () => ['hub'],
            mount(hub) {
                const tab = hub.querySelector('.sk-ed-tab');
                const code = hub.querySelector('code');
                const foot = hub.querySelector('.sk-ed-foot');
                wireGo(foot);
                let cur = '';
                return (s) => {
                    const key = s ? s.id : 'about';
                    if (key === cur) return;
                    cur = key;
                    const [file, src] = s ? SNIPPETS[s.id] : ABOUT_SNIPPET();
                    tab.innerHTML = s ? `${icon(s)}${file}` : file;
                    tab.style.cssText = s ? brand(s) : '';
                    code.innerHTML = highlight(src)
                        .map((l, i) => `<span class="sk-ed-l" style="--i:${i}"><i>${i + 1}</i>${l || ' '}</span>`)
                        .join('') + '<span class="sk-caret"></span>';
                    foot.innerHTML = s
                        ? (s.projects.length ? `<span>${usage(s)}</span>${projectButtons(s.projects)}` : `<span>${T(STATUS_LONG[s.group] || STATUS_LONG.core)}</span>`)
                        : `<span>${SKILLS.length} ${T(UI.skills)} · ${PKEYS.length} ${T(UI.projectsN)}</span>`;
                };
            },
        };
    }

    function buildMap(root, mode) {
        const spec = hubSpec(mode);
        const free = (s) => !spec.single && mode !== 'stages' && !s.projects.length;
        const node = (s) => `<button type="button" class="sk-node ${free(s) ? 'is-free' : ''}" data-id="${s.id}" style="${brand(s)}">
            ${icon(s)}<span class="sk-node-n">${s.name}</span><span class="sk-node-u">${usage(s)}</span></button>`;
        // "Bosqichlar"da guruh ichidagi tartib bosqichlar tartibida — chiziqlar kamroq kesishadi
        const order = (list) => (mode === 'stages'
            ? [...list].sort((p, q) => STAGES.findIndex((t) => t.k === p.stage) - STAGES.findIndex((t) => t.k === q.stage))
            : list);
        const col = (groups, cls) => `<div class="sk-map-col ${cls}">${groups.map((g) => `<div class="sk-map-g"><span class="sk-map-gl">${T(GROUPS[g])}</span>${order(inGroup(g)).map(node).join('')}</div>`).join('')}</div>`;
        root.innerHTML = `<div class="sk-map m-${mode} ${spec.single ? 'm-single' : ''}">
            <p class="sk-hint">${T(UI.hint[mode])}</p>
            <div class="sk-map-grid">
                <svg class="sk-map-svg" aria-hidden="true"></svg>
                ${col(['core', 'tools'], 'a')}
                <div class="sk-map-col p">${spec.title ? `<span class="sk-map-gl">${spec.title}</span>` : ''}${spec.hubs}</div>
                ${col(['shipped', 'learning'], 'b')}
            </div>
        </div>`;
        const grid = root.querySelector('.sk-map-grid');
        const svg = root.querySelector('.sk-map-svg');
        const NS = 'http://www.w3.org/2000/svg';
        const edges = [];
        SKILLS.forEach((s) => spec.links(s).forEach((h) => {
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
        const show = spec.mount ? spec.mount(hubEl.hub) : null;

        // Chiziqlar: ko'nikmaning cheti → hub cheti. Bir hub'ga kelgan chiziqlar uning cheti bo'ylab
        // yoyiladi (bir nuqtaga to'planmaydi). Hub ko'nikmadan butunlay yuqorida bo'lsa (telefonda
        // "Yadro" va "Kod oynasi") chiziq tepaga, hub'ning pastki chetiga boradi.
        function layout() {
            const gr = grid.getBoundingClientRect();
            svg.setAttribute('width', gr.width);
            svg.setAttribute('height', gr.height);
            svg.setAttribute('viewBox', `0 0 ${gr.width} ${gr.height}`);
            const geo = edges.map((e) => {
                const a = nodeEl[e.s].getBoundingClientRect();
                const b = hubEl[e.h].getBoundingClientRect();
                const up = b.bottom <= a.top + 2 && a.left < b.right && a.right > b.left;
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
            if (f && f.s) { onS.add(f.s); spec.links(byId[f.s]).forEach((h) => onH.add(h)); }
            if (f && f.h && !spec.single) { onH.add(f.h); edges.forEach((e) => { if (e.h === f.h) onS.add(e.s); }); }
            Object.entries(nodeEl).forEach(([id, n]) => n.classList.toggle('is-on', onS.has(id)));
            Object.entries(hubEl).forEach(([k, n]) => n.classList.toggle('is-on', onH.has(k)));
            edges.forEach((e) => e.g.classList.toggle('is-on', onS.has(e.s) && onH.has(e.h)));
            if (show) show(f && f.s ? byId[f.s] : null);
        }
        const target = (e) => {
            const n = e.target.closest('.sk-node');
            if (n) return { s: n.dataset.id };
            const h = e.target.closest('.sk-hub');
            if (h && !spec.single) return { h: h.dataset.h };
            return null;
        };
        const same = (a, b) => !!a && !!b && a.s === b.s && a.h === b.h;
        let autoT = 0;
        let autoI = -1;
        grid.addEventListener('pointerover', (e) => {
            if (e.pointerType !== 'mouse') return;
            if (spec.single && e.target.closest('.sk-hub')) { userFocus = true; return; }
            const t = target(e);
            if (t) { userFocus = true; if (!same(t, focus)) setFocus(t); }
        });
        grid.addEventListener('pointerleave', (e) => {
            if (e.pointerType !== 'mouse') return;
            userFocus = false;
            autoT = -1.2;
            setFocus(null);
        });
        // Faqat klaviatura bilan kelgan fokus (bosilganda "click" o'zi ishlaydi)
        grid.addEventListener('focusin', (e) => {
            if (!e.target.matches(':focus-visible')) return;
            const t = target(e);
            if (t) { userFocus = true; setFocus(t); }
        });
        grid.addEventListener('click', (e) => {
            if (e.target.closest('[data-go]')) return;
            const t = target(e);
            if (!t) return;
            if (hoverMq.matches) { setFocus(t); return; }
            // Sensorli ekran: ikkinchi bosish tanlovni olib tashlaydi; avtomatik aylanish 8 s to'xtaydi
            const off = same(t, focus) && userFocus;
            userFocus = !off;
            autoT = -8;
            setFocus(off ? null : t);
        });
        wireGo(grid);

        // Bo'sh turganda: markazli variantlarda ko'nikmalar navbat bilan ko'rsatiladi,
        // boshqalarida tasodifiy chiziq bo'ylab nur yuguradi
        let pulseT = 0;
        const loop = makeLoop((dt) => {
            if (spec.single) {
                if (userFocus) return;
                autoT += dt;
                if (autoT < (autoI < 0 ? 2.4 : 3.2)) return;
                autoT = 0;
                autoI = (autoI + 1) % SKILLS.length;
                setFocus({ s: SKILLS[autoI].id });
                return;
            }
            pulseT += dt;
            if (pulseT < 1.3 || focus) return;
            pulseT = 0;
            const e = edges[Math.floor(Math.random() * edges.length)];
            e.g.classList.remove('pulse');
            void e.g.getBoundingClientRect();
            e.g.classList.add('pulse');
            setTimeout(() => e.g.classList.remove('pulse'), 1500);
        }, 10);

        // Telefonda markaz yopishqoq (sticky): sahifa surilganda chiziqlar qayta chiziladi
        let raf = 0;
        const onScroll = () => {
            if (raf || !spec.single || !narrowMq.matches) return;
            raf = requestAnimationFrame(() => { raf = 0; layout(); });
        };
        const ro = new ResizeObserver(() => layout());
        ro.observe(grid);
        Object.values(hubEl).forEach((h) => ro.observe(h));
        if (show) show(null);
        let drawn = false;
        requestAnimationFrame(layout);
        return {
            start() {
                layout();
                if (!drawn) {
                    drawn = true;
                    edges.forEach((e, i) => e.g.style.setProperty('--d', `${(i * (spec.single ? 0.05 : 0.04)).toFixed(2)}s`));
                    grid.classList.add('is-drawn');
                }
                window.addEventListener('scroll', onScroll, { passive: true });
                if (!reduced()) loop.start();
            },
            stop() {
                loop.stop();
                window.removeEventListener('scroll', onScroll);
            },
            destroy() { ro.disconnect(); cancelAnimationFrame(raf); },
        };
    }

    // =============================================================== 5  ORBITA

    function buildOrbit(root) {
        const RINGS = [
            { ids: inGroup('core').map((s) => s.id), r: 0.27, speed: 0.07 },
            { ids: inGroup('shipped').map((s) => s.id), r: 0.375, speed: -0.05 },
            { ids: [...inGroup('tools'), ...inGroup('learning')].map((s) => s.id), r: 0.47, speed: 0.035 },
        ];
        root.innerHTML = `<div class="sk-orbit">
            <p class="sk-hint">${T(UI.hint.orbit)}</p>
            <div class="sk-orb-stage">
                <svg class="sk-orb-svg" aria-hidden="true"><g class="sk-orb-rings"></g><g class="sk-orb-spokes"></g></svg>
                <div class="sk-orb-hub"><span class="sk-core-ring" aria-hidden="true"></span><div class="sk-info sk-orb-info" aria-live="polite"></div></div>
                ${SKILLS.map((s) => `<button type="button" class="sk-orb-node" data-id="${s.id}" style="${brand(s)}" aria-label="${s.name}: ${usage(s)}">
                    <span class="sk-orb-dot">${icon(s)}</span><span class="sk-orb-l">${sname(s)}</span></button>`).join('')}
            </div>
            <div class="sk-info sk-orb-panel"></div>
        </div>`;
        const box = root.querySelector('.sk-orb-stage');
        const svg = root.querySelector('.sk-orb-svg');
        const ringsG = svg.querySelector('.sk-orb-rings');
        const spokesG = svg.querySelector('.sk-orb-spokes');
        const hubInfo = root.querySelector('.sk-orb-info');
        const panel = root.querySelector('.sk-orb-panel');
        wireGo(hubInfo);
        wireGo(panel);
        const NS = 'http://www.w3.org/2000/svg';
        const nodes = [];
        RINGS.forEach((ring, ri) => {
            const c = document.createElementNS(NS, 'circle');
            c.setAttribute('class', 'sk-orb-ring');
            ringsG.appendChild(c);
            ring.el = c;
            ring.phase = -Math.PI / 2 + ri * 0.45;
            ring.ids.forEach((id, i) => {
                const line = document.createElementNS(NS, 'line');
                line.setAttribute('class', 'sk-orb-spoke');
                line.style.cssText = brand(byId[id]);
                spokesG.appendChild(line);
                nodes.push({ id, ring, i, n: ring.ids.length, el: box.querySelector(`[data-id="${id}"]`), line });
            });
        });
        let W = 0;
        let S = 0;
        let speedK = 1;
        let focus = null;
        let userFocus = false;
        let autoT = 0;
        let autoI = -1;
        let pauseT = 0;

        function size() {
            W = box.clientWidth;
            S = Math.min(W, 760);
            box.style.height = `${S}px`;
            box.style.setProperty('--S', `${S}px`);
            svg.setAttribute('viewBox', `0 0 ${W} ${S}`);
            RINGS.forEach((r) => {
                r.el.setAttribute('cx', W / 2);
                r.el.setAttribute('cy', S / 2);
                r.el.setAttribute('r', r.r * S);
            });
            const small = S < 560;
            if (box.classList.contains('is-small') !== small) {
                box.classList.toggle('is-small', small);
                hubInfo.dataset.key = '';
                setInfo(hubInfo, focus ? byId[focus] : null, small);
            }
        }
        function place() {
            const cx = W / 2;
            const cy = S / 2;
            const hubR = S * 0.155;
            for (const nd of nodes) {
                const a = nd.ring.phase + (nd.i / nd.n) * Math.PI * 2;
                const R = nd.ring.r * S;
                const x = cx + Math.cos(a) * R;
                const y = cy + Math.sin(a) * R;
                nd.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
                nd.line.setAttribute('x1', (cx + Math.cos(a) * hubR).toFixed(1));
                nd.line.setAttribute('y1', (cy + Math.sin(a) * hubR).toFixed(1));
                nd.line.setAttribute('x2', x.toFixed(1));
                nd.line.setAttribute('y2', y.toFixed(1));
            }
        }
        function setFocus(id) {
            focus = id;
            box.classList.toggle('has-focus', !!id);
            nodes.forEach((nd) => {
                const on = nd.id === id;
                nd.el.classList.toggle('is-on', on);
                nd.line.classList.toggle('is-on', on);
            });
            const s = id ? byId[id] : null;
            setInfo(hubInfo, s, box.classList.contains('is-small'));
            setInfo(panel, s, false);
        }
        const loop = makeLoop((dt) => {
            // Ustiga borilganda halqalar sekin to'xtaydi, ketganda yana aylanadi
            const want = userFocus || pauseT > 0 ? 0 : 1;
            speedK += (want - speedK) * Math.min(1, dt * 4);
            if (pauseT > 0) pauseT -= dt;
            RINGS.forEach((r) => { r.phase += r.speed * dt * speedK; });
            place();
            if (userFocus || pauseT > 0) return;
            autoT += dt;
            if (autoT < (autoI < 0 ? 2.4 : 3.2)) return;
            autoT = 0;
            autoI = (autoI + 1) % SKILLS.length;
            setFocus(SKILLS[autoI].id);
        }, 30);

        box.addEventListener('pointerover', (e) => {
            if (e.pointerType !== 'mouse') return;
            const n = e.target.closest('.sk-orb-node');
            if (n) { userFocus = true; if (focus !== n.dataset.id) setFocus(n.dataset.id); }
            else if (e.target.closest('.sk-orb-hub')) userFocus = true;
        });
        box.addEventListener('pointerleave', (e) => {
            if (e.pointerType !== 'mouse') return;
            userFocus = false;
            autoT = -1.2;
            setFocus(null);
        });
        box.addEventListener('focusin', (e) => {
            const n = e.target.closest('.sk-orb-node');
            if (n && n.matches(':focus-visible')) { userFocus = true; setFocus(n.dataset.id); }
        });
        box.addEventListener('click', (e) => {
            const n = e.target.closest('.sk-orb-node');
            if (!n || hoverMq.matches) return;
            pauseT = 8;
            autoT = 0;
            setFocus(focus === n.dataset.id ? null : n.dataset.id);
        });

        const ro = new ResizeObserver(() => { size(); place(); });
        ro.observe(box);
        size();
        place();
        setFocus(null);
        let drawn = false;
        return {
            start() {
                if (!drawn) { drawn = true; box.classList.add('is-drawn'); }
                if (!reduced()) loop.start();
            },
            stop() { loop.stop(); },
            destroy() { ro.disconnect(); },
        };
    }

    // =============================================================== tanlagich

    const VARIANTS = {
        projects: (r) => buildMap(r, 'projects'),
        core: (r) => buildMap(r, 'core'),
        stages: (r) => buildMap(r, 'stages'),
        code: (r) => buildMap(r, 'code'),
        orbit: buildOrbit,
    };
    const STORE_KEY = 'skillsMapCenter';
    const buttons = [...switcher.querySelectorAll('.sk-pick')];
    let current = '';
    let inst = null;
    let visible = false;

    function run() {
        if (!inst) return;
        const on = visible && !document.hidden;
        stage.classList.toggle('is-paused', !on);
        if (on) inst.start();
        else inst.stop();
    }
    function mount(name) {
        if (inst) { inst.stop(); inst.destroy(); inst = null; }
        stage.innerHTML = '';
        stage.className = `sk-stage sk-v-${name}`;
        // Har safar yangi idish: eski variantning tinglovchilari u bilan birga yo'qoladi
        const host = document.createElement('div');
        host.className = 'sk-host';
        stage.appendChild(host);
        inst = VARIANTS[name](host);
        run();
    }
    function select(name) {
        if (!VARIANTS[name]) name = 'projects';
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
    new MutationObserver(() => { if (current) mount(current); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        run();
    }, { rootMargin: '120px 0px' }).observe(document.getElementById('skills'));
    document.addEventListener('visibilitychange', run);

    let wanted = new URLSearchParams(location.search).get('skills');
    if (!wanted) { try { wanted = localStorage.getItem(STORE_KEY); } catch { /* maxfiy rejim */ } }
    select(wanted || 'projects');
})();
