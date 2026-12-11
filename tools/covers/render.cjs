// Loyiha kartalaridagi muqova rasmlarini yasaydi: projects/<loyiha>-<til>-<640|1280>.webp
//
// Ishlatish (Portfolio papkasidan):
//   npm i -D playwright            (bir marta)
//   node tools/covers/render.cjs           — hammasi (4 loyiha × 3 til)
//   node tools/covers/render.cjs dq uz     — faqat bittasi
//
// Rasmlar loyihalarning jonli saytlaridan olinadi (internet kerak). DAK Quiz ekranlari
// shu skriptning o'zida ilovadan suratga olinadi.

const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'projects');
const COVER = pathToFileURL(path.join(__dirname, 'cover.html')).href;
const PROJECTS = { zm: 'zone-manager', gc: 'game-club', dq: 'dak-quiz', hb: 'hisobim' };
const LANGS = ['en', 'uz', 'ru'];

// DAK Quiz: mashq (to'g'ri javob), yurib turgan test va natija ekranlari
async function shootDakQuiz(browser, dir) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'dark', isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('https://dak-quiz.vercel.app/', { waitUntil: 'networkidle' });
  await page.getByText('Meva mahsulotlari texnologiyasi').click();
  await page.click('#d-start');
  await page.evaluate(() => { dIdx = 4; renderD(); pickD(dQs[dIdx].correct); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(dir, 'dak-m-practice.png') });

  await page.evaluate(() => {
    goTab('test');
    startTest();
    for (let i = 0; i < 18; i++) {
      tAns[i] = (i === 5 || i === 11) ? tShuffledOpts[i].find(o => o !== tQs[i].correct) : tQs[i].correct;
    }
    tIdx = 17; tSec = 1800 - 9 * 60 - 26; renderT();
  });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(dir, 'dak-m-test.png') });

  await page.evaluate(() => {
    for (let i = 0; i < 50; i++) tAns[i] = (i % 9 === 4) ? tShuffledOpts[i].find(o => o !== tQs[i].correct) : tQs[i].correct;
    clearInterval(tTimer); showTResult(false);
  });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(dir, 'dak-m-result.png') });
  await ctx.close();
}

// 2560x1600 PNG → 1280 va 640 px WebP (brauzer canvas'i bilan, qo'shimcha dastur kerak emas)
async function toWebp(page, png, widths) {
  const b64 = png.toString('base64');
  return page.evaluate(async ({ b64, widths }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const out = {};
    let src = img, w = img.width;
    for (const target of [...widths].sort((a, b) => b - a)) {
      while (w / 2 >= target) { // yarimlab kichraytirish — tiniqroq chiqadi
        const c = document.createElement('canvas');
        c.width = w / 2; c.height = Math.round((w / 2) * 10 / 16);
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        g.drawImage(src, 0, 0, c.width, c.height);
        src = c; w = c.width;
      }
      const c = document.createElement('canvas');
      c.width = target; c.height = Math.round(target * 10 / 16);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, c.width, c.height);
      out[target] = c.toDataURL('image/webp', 0.84).split(',')[1];
    }
    return out;
  }, { b64, widths });
}

(async () => {
  const [onlyP, onlyL] = process.argv.slice(2);
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'covers-'));
  if (!onlyP || onlyP === 'dq') await shootDakQuiz(browser, tmp);
  const dak = pathToFileURL(tmp).href + '/';

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const conv = await ctx.newPage();
  for (const p of Object.keys(PROJECTS)) {
    if (onlyP && p !== onlyP) continue;
    for (const l of LANGS) {
      if (onlyL && l !== onlyL) continue;
      await page.goto(`${COVER}?p=${p}&l=${l}&dak=${encodeURIComponent(dak)}`);
      await page.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
      await page.waitForTimeout(300);
      const png = await page.screenshot();
      const webp = await toWebp(conv, png, [1280, 640]);
      for (const [w, data] of Object.entries(webp)) {
        const file = path.join(OUT, `${PROJECTS[p]}-${l}-${w}.webp`);
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
        console.log(path.relative(ROOT, file), Math.round(fs.statSync(file).size / 1024) + ' KB');
      }
    }
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
})();
