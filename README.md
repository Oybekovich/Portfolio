# Portfolio — oybekovic.uz

Olimboyev A'lobek Oybekovichning shaxsiy portfolio sayti: loyihalar, sertifikatlar, CV va aloqa formasi. Uch tilda (EN / UZ / RU), tungi va kunduzgi rejim bilan.

## Tuzilishi

| Fayl | Vazifasi |
|---|---|
| `index.html` | Asosiy sahifa (matnlar `data-en` / `data-uz` / `data-ru` atributlarida) |
| `style.css` | Hamma uslublar |
| `script.js` | Til, mavzu, menyu, animatsiyalar va aloqa formasi |
| `hero-visuals.js` | About'ning o'ng tomonidagi vizual: texnologiya logotiplari (HTML5, CSS3, JS, Tailwind, Git, Supabase) yumaloq nuqtalardan — logotip 3D burilib, suzib turadi; almashganda sochilib, nuqtalar keyingisiga yig'iladi. Kursor — "qora tuynuk": nuqtalar chetga itarilib, prujinadek qaytadi; bosib turilsa tortadi, qo'yib yuborilsa sochadi. Logotiplar: Simple Icons (CC0). Sahifa yuklanib bo'lgach, bo'sh paytda ishga tushadi (Lighthouse: birinchi chizishga xalaqit bermaydi). Telefonda (≤767 px) ko'rsatilmaydi va ishga tushmaydi |
| `skills.js` | "Skills" bo'limi. Telefon va planshetda (≤860 px) — filtr: tepada loyihalar, ostida ko'nikmalar; loyiha tanlansa uning texnologiyalari qoladi. Kattaroq ekranda — ko'nikmalar xaritasi — chap va o'ngda ko'nikmalar, o'rtada loyihalar, chiziqlar bilan ulangan. Ko'nikma → loyiha bog'lanishi `SKILLS` ro'yxatida. O'rtadagi loyiha kartasi bosilsa Projects bo'limida o'sha loyiha ochiladi. Ma'lumotni `window.portfolioStack` orqali `projects.js` ga beradi |
| `projects.js` | "Projects" bo'limi — "Birlashish": loyiha tanlanganda texnologiyalari uchib kelib aylana bo'ylab aylanadi, spiral bo'lib markazda qo'shiladi, nurdan loyiha rasmi chiqadi, texnologiyalar qayta paydo bo'lib rasm ostiga tushadi (harakat `requestAnimationFrame` da). Matn, rasm va havola `index.html` dagi kartalardan o'qiladi (JavaScript o'chiq bo'lsa shu kartalar ko'rinadi); har loyihaning texnologiyalari `STACKS` da. Skills bilan bog'langan: texnologiya bosilsa xaritada yonadi, xaritadagi loyiha kartasi shu yerda loyihani ochadi |
| `certs.js` | Sertifikatlar karuseli (3D coverflow): ro'yxat (`CERTS`), avtomatik o'tish (3 s; sichqoncha ustida, klaviatura fokusida, bo'lim ekranda bo'lmaganda va lightbox ochiqligida pauza), strelkalar, nuqtalar, surish (swipe), sensorli panelda ikki barmoq / Shift+g'ildirak, ←/→ va lightbox (sertifikat karuseldan kattalashib uchib chiqadi, atrofida karta yoyiladi, yozuvlar birin-ketin chiqadi; yopilganda joyiga qaytadi) |
| `api/contact.js` | Vercel serverless funksiyasi: aloqa formasidan kelgan xabarni Telegram botga yuboradi |
| `cv.html`, `cv.pdf` | Rezyume |
| `certs/` | Sertifikat rasmlari (WebP) |
| `projects/` | Loyiha kartalaridagi muqovalar: `<loyiha>-<til>-<640\|1280>.webp` — sarlavha, asosiy imkoniyatlar va haqiqiy ilova ekranlari; til almashganda rasm ham almashadi (`script.js`) |
| `tools/covers/` | Muqovalarni yasovchi shablon (`cover.html`) va skript (`render.cjs`). Saytga joylanmaydi (`.vercelignore`) |
| `icons/stack.svg` | "Skills" va "Projects" bo'limlaridagi texnologiya belgilari, HTML5/CSS3/JS/Tailwind/Sass/Git/Kotlin/Android/Jetpack Compose ham (SVG sprayt: Simple Icons — CC0, Lucide — ISC) |

Build bosqichi yo'q: oddiy statik fayllar va bitta serverless funksiya.

**Tezlik (Lighthouse, telefon):** pastdagi bo'limlar `content-visibility: auto` bilan — brauzer ularni ko'ringuncha chizmaydi (`style.css`, `.section`). Sertifikatlar karuseli (`certs.js`) va Projects (`projects.js`) bo'lim ekranga yaqinlashgandagina quriladi — sahifa ochilishida asosiy oqim band bo'lmaydi (Total Blocking Time). Skills esa darhol quriladi: u birinchi ekranda ko'rinadi, kechiktirilsa ish birinchi chizishdan keyinga o'tib, TBT aksincha oshadi (o'lchab ko'rilgan). Telefondagi Skills plitkalari (`.sk-f-grid`) esa birinchi aylantirishgacha `content-visibility: hidden` bilan chizilmaydi (`skills.js`, `is-lazy`) — joyi oldindan band, shuning uchun sahifa sakramaydi. CSS'ni `index.html` ichiga joylash ham sinab ko'rilgan: FCP biroz tezlashadi, lekin TBT oshadi — shuning uchun `style.css` alohida qoldi.

## Loyiha muqovalarini yangilash

Matnni o'zgartirish uchun `tools/covers/cover.html` ichidagi `T` obyektini tahrirlang, keyin:

```bash
cd tools/covers && npm i --no-save playwright && npx playwright install chromium
```

```bash
node tools/covers/render.cjs
```

Bitta loyiha va til: `node tools/covers/render.cjs hb uz` (`zm` — Zone Manager, `gc` — Game Club, `dq` — DAK Quiz, `hb` — Hisobim). Ilova ekranlari loyihalarning jonli saytlaridan olinadi, shuning uchun internet kerak.

## Yangi sertifikat qo'shish

1. Rasmni `certs/` ga qo'ying: `cert-<nom>.webp` (eni ~700 px). Ixtiyoriy: kichik nusxasi `cert-<nom>-400.webp` (eni 400 px) — sahifa tezroq ochiladi.
2. `certs.js` dagi `CERTS` ro'yxatiga bitta yozuv qo'shing (ro'yxatdagi tartib = saytdagi tartib):

```js
{
    img: 'cert-<nom>', w: 695, h: 537, thumb: true, // thumb: -400 nusxa bo'lmasa false
    title: 'Sertifikat nomi',
    issuer: 'Tashkilot / Coursera',
    url: 'https://www.coursera.org/account/accomplishments/certificate/...',
},
```

`w` va `h` — katta rasmning o'lchami. Kartalar, nuqtalar va `03 / 07` hisoblagichi o'zi yangilanadi. `index.html` dagi `<noscript>` ro'yxatiga ham havolani qo'shib qo'ying (JavaScript o'chiq brauzerlar va qidiruv tizimlari uchun).

## Aloqa formasi

Brauzer xabarni `/api/contact` ga yuboradi, funksiya esa uni Telegram'ga uzatadi. Bot tokeni **faqat Vercel sozlamalarida** turadi va brauzerga hech qachon chiqmaydi.

Vercel → Project → Settings → Environment Variables:

| Kalit | Qiymat |
|---|---|
| `TELEGRAM_BOT_TOKEN` | @BotFather bergan token (Sensitive) |
| `TELEGRAM_CHAT_ID` | xabar boradigan Telegram chat raqami |

Himoya: faqat `oybekovic.uz` va shu loyihaning Vercel preview manzillaridan qabul qiladi; odamga ko'rinmaydigan tuzoq maydon va 3 soniyalik vaqt tekshiruvi botlarni to'xtatadi; bitta IP dan 10 daqiqada ko'pi bilan 5 ta xabar; matn Telegram'ga yuborishdan oldin HTML'dan tozalanadi.

**Tokenni hech qachon kodga yozmang.** Token oshkor bo'lsa: @BotFather → `/revoke`, keyin yangisini Vercel'ga qo'ying.

## Joylash

Vercel GitHub'ga ulangan: `main` branch'iga push → `oybekovic.uz` yangilanadi, boshqa branch'lar preview bo'ladi.

## Mahalliy ko'rish

`index.html` ni brauzerda ochish yetarli. Aloqa formasini sinash uchun `vercel dev` kerak (aks holda `/api/contact` yo'q).
