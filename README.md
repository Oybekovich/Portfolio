# Portfolio — oybekovic.uz

Olimboyev A'lobek Oybekovichning shaxsiy portfolio sayti: loyihalar, sertifikatlar, CV va aloqa formasi. Uch tilda (EN / UZ / RU), tungi va kunduzgi rejim bilan.

## Tuzilishi

| Fayl | Vazifasi |
|---|---|
| `index.html` | Asosiy sahifa (matnlar `data-en` / `data-uz` / `data-ru` atributlarida) |
| `style.css` | Hamma uslublar |
| `script.js` | Til, mavzu, menyu, animatsiyalar va aloqa formasi |
| `liquid-glass.js` | Haqiqiy "suyuq shisha" (blursiz): navbar, kartalar, tugmalar va formada linza va chetdagi kuchli sinish (canvas siljish xaritasi + SVG `feDisplacementMap`, kamalak hoshiya). Chromium'da `backdrop-filter` orqali, Firefox'da orqa fon nusxasi (`-moz-element`) + `filter` orqali. Safari/iPhone'da sinish imkonsiz — faqat tiniq rang |
| `api/contact.js` | Vercel serverless funksiyasi: aloqa formasidan kelgan xabarni Telegram botga yuboradi |
| `cv.html`, `cv.pdf` | Rezyume |
| `certs/` | Sertifikat rasmlari (WebP) |
| `icons/stack.svg` | "Skills" bo'limidagi texnologiya belgilari (SVG sprayt: Simple Icons — CC0, Lucide — ISC) |

Build bosqichi yo'q: oddiy statik fayllar va bitta serverless funksiya.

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
