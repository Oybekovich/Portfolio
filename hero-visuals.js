// Hero vizuali: texnologiya logotiplari nuqtalardan (About bo'limining o'ng tomoni).
//
// Logotip kichik rastrga chiziladi va qirrasi biroz bo'rtgan 3D plastinka qilinadi; undan bir necha
// ming yumaloq nuqta olinadi. Logotip 3D model kabi burilib, yuqoriga-pastga suzib turadi, har nuqta
// esa o'z joyi atrofida sekin "nafas oladi". Logotiplar navbat bilan almashadi: eskisi sochilib
// ketadi, bo'laklar havoda sekinlashadi va keyingi logotipga yig'iladi.
//
// Logotip ostida uning nomi yoziladi: logotip bilan birga buriladi va suzadi; logotip sochilganda
// eski nom so'nadi, yangisi logotip yig'ilayotganda paydo bo'ladi.
//
// Ostida nuqtalar qatori: har logotipga bitta nuqta, hozirgisi cho'zilib logotip rangida to'lib
// boradi (qachon almashishini ko'rsatadi). Nuqta bosilsa shu logotip yig'iladi.
//
// Qora tuynuk (kursor): yaqinidagi nuqtalar tezlik bilan chetga itariladi va prujinadek joyiga
// qaytadi — kursor atrofida bo'sh doira ochiladi, nuqtalar uni suyuqlikdek aylanib o'tadi.
// Tugma bosib turilsa nuqtalar kursorga tortiladi, qo'yib yuborilganda sochiladi.
//
// Logotiplar — Simple Icons (CC0), icons/stack.svg bilan bir xil; VS Code — chiziqli belgi.
(() => {
    'use strict';

    const root = document.getElementById('hero-visual');
    const canvas = root && root.querySelector('.hv-canvas');
    if (!canvas) return;
    const stage = canvas.parentElement;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isDark = () => document.body.classList.contains('dark');

    // ---------------------------------------------------------------- yordamchilar

    // requestAnimationFrame sikli, kadr tezligi cheklovi bilan
    function makeLoop(frame, fps) {
        let id = 0;
        let last = 0;
        const minDt = 1000 / fps;
        function tick(t) {
            id = requestAnimationFrame(tick);
            if (last && t - last < minDt - 2) return;
            const dt = last ? Math.min(t - last, 70) : minDt;
            last = t;
            frame(dt / 1000);
        }
        return {
            get running() { return id !== 0; },
            start() { if (!id) { last = 0; id = requestAnimationFrame(tick); } },
            stop() { if (id) cancelAnimationFrame(id); id = 0; },
        };
    }

    // Canvas ichki o'lchamini CSS o'lchamiga moslaydi
    function fitCanvas(c, maxDpr = 2) {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const w = Math.max(1, Math.round(c.clientWidth * dpr));
        const h = Math.max(1, Math.round(c.clientHeight * dpr));
        if (c.width === w && c.height === h) return false;
        c.width = w;
        c.height = h;
        return true;
    }

    const lerp = (a, b, t) => a + (b - a) * t;
    function hexToRgb(hex) {
        const n = parseInt(hex.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
    function norm3(a) {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
    }

    // ---------------------------------------------------------------- logotiplar (rastr → hajm)
    // Logotip kichik canvas'ga oq rangda chiziladi. Oldi yuzidan va qirralaridan nuqtalar olinadi;
    // qirra yaqinidagi normal xiralashtirilgan niqob gradientidan — logotip bo'rtib (faska) ko'rinadi.
    // Har nuqta: x, y, z, nx, ny, nz, w (w — yorug'lik kuchi: yon devor xiraroq).
    const RW = 240;
    const STRIDE = 7;

    function raster(h, draw) {
        const c = document.createElement('canvas');
        c.width = RW;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.setTransform(RW / 2, 0, 0, RW / 2, RW / 2, h / 2); // birlik koordinatalar: x −1..1
        g.fillStyle = '#fff';
        draw(g);
        return g.getImageData(0, 0, RW, h);
    }

    function boxBlur(src, w, h, r) {
        const tmp = new Float32Array(w * h);
        const out = new Float32Array(w * h);
        const span = 2 * r + 1;
        for (let y = 0; y < h; y++) {
            let s = 0;
            for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
            for (let x = 0; x < w; x++) {
                tmp[y * w + x] = s / span;
                s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
            }
        }
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
            for (let y = 0; y < h; y++) {
                out[y * w + x] = s / span;
                s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
            }
        }
        return out;
    }

    function extrude(img, n, size, depth) {
        const { width: w, height: h, data } = img;
        const A = new Float32Array(w * h);
        let inside = 0;
        for (let i = 0; i < w * h; i++) {
            if (data[i * 4 + 3] < 128) continue;
            A[i] = 1;
            inside++;
        }
        if (!inside) return [];
        const B = boxBlur(boxBlur(A, w, h, 3), w, h, 3);
        const k = size / (w / 2);
        const BEV = 1.2;
        const grad = (x, y) => {
            const xl = Math.max(0, x - 1), xr = Math.min(w - 1, x + 1);
            const yu = Math.max(0, y - 1), yd = Math.min(h - 1, y + 1);
            return [B[y * w + xr] - B[y * w + xl], B[yd * w + x] - B[yu * w + x]];
        };
        const P = [];
        const step = Math.sqrt(inside / (n * 0.74));
        for (let y = step / 2; y < h; y += step) {
            for (let x = step / 2; x < w; x += step) {
                // biroz tasodifiy siljitiladi — nuqtalar qator-qator bo'lib qolmasin
                const fx = Math.min(w - 1, Math.max(0, x + (Math.random() - 0.5) * step));
                const fy = Math.min(h - 1, Math.max(0, y + (Math.random() - 0.5) * step));
                const xi = fx | 0, yi = fy | 0;
                if (!A[yi * w + xi]) continue;
                const [gx, gy] = grad(xi, yi);
                const nn = norm3([-gx * BEV, gy * BEV, 1]);
                P.push((fx - w / 2) * k, -(fy - h / 2) * k, depth, nn[0], nn[1], nn[2], 1);
            }
        }
        // Qirralar (yon devor) — bir necha qatlam chuqurlikda
        const edge = [];
        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const i = y * w + x;
                if (A[i] && (!A[i - 1] || !A[i + 1] || !A[i - w] || !A[i + w])) edge.push(i);
            }
        }
        const layers = 3;
        const want = Math.max(0, n - P.length / STRIDE);
        const stride = Math.max(1, Math.round((edge.length * layers) / Math.max(1, want)));
        for (let e = 0; e < edge.length; e += stride) {
            const i = edge[e], xi = i % w, yi = (i / w) | 0;
            const [gx, gy] = grad(xi, yi);
            const nn = norm3([-gx, gy, 0]);
            for (let L = 0; L < layers; L++) {
                const z = depth - ((L + 1) / layers) * depth * 2;
                P.push((xi - w / 2) * k, -(yi - h / 2) * k, z, nn[0], nn[1], nn[2], 0.22); // xira: harf teshiklari ochiq qoladi
            }
        }
        return P;
    }

    // Navbatdagi logotiplar (24x24 yo'llar) va brend ranglari; tintDark — tungi rejimda ko'rinishi uchun
    const LOGOS = [
        { id: "html5", name: "HTML5", tint: "#e34f26",
          paths: ['M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z'] },
        { id: "css3", name: "CSS3", tint: "#2f8fe0",
          paths: ['M1.5 0h21l-1.91 21.563L11.977 24l-8.565-2.438L1.5 0zm17.09 4.413L5.41 4.41l.213 2.622 10.125.002-.255 2.716h-6.64l.24 2.573h6.182l-.366 3.523-2.91.804-2.956-.81-.188-2.11h-2.61l.29 3.855L12 19.288l5.373-1.53L18.59 4.414z'] },
        { id: "javascript", name: "JavaScript", tint: "#f7df1e",
          paths: ['M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z'] },
        { id: "tailwind", name: "Tailwind CSS", tint: "#38bdf8",
          paths: ['M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 C13.666,10.618,15.027,12,18.001,12c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 c1.177,1.194,2.538,2.576,5.512,2.576c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C10.337,13.382,8.976,12,6.001,12z'] },
        { id: "sass", name: "Sass", tint: "#cc6699",
          paths: ['M12 0c6.627 0 12 5.373 12 12s-5.373 12-12 12S0 18.627 0 12 5.373 0 12 0zM9.615 15.998c.175.645.156 1.248-.024 1.792l-.065.18c-.024.061-.052.12-.078.176-.14.29-.326.56-.555.81-.698.759-1.672 1.047-2.09.805-.45-.262-.226-1.335.584-2.19.871-.918 2.12-1.509 2.12-1.509v-.003l.108-.061zm9.911-10.861c-.542-2.133-4.077-2.834-7.422-1.645-1.989.707-4.144 1.818-5.693 3.267C4.568 8.48 4.275 9.98 4.396 10.607c.427 2.211 3.457 3.657 4.703 4.73v.006c-.367.18-3.056 1.529-3.686 2.925-.675 1.47.105 2.521.615 2.655 1.575.436 3.195-.36 4.065-1.649.84-1.261.766-2.881.404-3.676.496-.135 1.08-.195 1.83-.104 2.101.24 2.521 1.56 2.43 2.1-.09.539-.523.854-.674.944-.15.091-.195.12-.181.181.015.09.091.09.21.075.165-.03 1.096-.45 1.141-1.471.045-1.29-1.186-2.729-3.375-2.7-.9.016-1.471.091-1.875.256-.03-.045-.061-.075-.105-.105-1.35-1.455-3.855-2.475-3.75-4.41.03-.705.285-2.564 4.8-4.814 3.705-1.846 6.661-1.335 7.171-.21.733 1.604-1.576 4.59-5.431 5.024-1.47.165-2.235-.404-2.431-.615-.209-.225-.239-.24-.314-.194-.12.06-.045.255 0 .375.12.3.585.825 1.396 1.095.704.225 2.43.359 4.5-.45 2.324-.899 4.139-3.405 3.614-5.505l.073.067z'] },
        { id: "git", name: "Git", tint: "#f05032",
          paths: ['M23.546 10.93L13.067.452c-.604-.603-1.582-.603-2.188 0L8.708 2.627l2.76 2.76c.645-.215 1.379-.07 1.889.441.516.515.658 1.258.438 1.9l2.658 2.66c.645-.223 1.387-.078 1.9.435.721.72.721 1.884 0 2.604-.719.719-1.881.719-2.6 0-.539-.541-.674-1.337-.404-1.996L12.86 8.955v6.525c.176.086.342.203.488.348.713.721.713 1.883 0 2.6-.719.721-1.889.721-2.609 0-.719-.719-.719-1.879 0-2.598.182-.18.387-.316.605-.406V8.835c-.217-.091-.424-.222-.6-.401-.545-.545-.676-1.342-.396-2.009L7.636 3.7.45 10.881c-.6.605-.6 1.584 0 2.189l10.48 10.477c.604.604 1.582.604 2.186 0l10.43-10.43c.605-.603.605-1.582 0-2.187'] },
        { id: "supabase", name: "Supabase", tint: "#3ecf8e",
          paths: ['M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z'] },
        { id: "postgresql", name: "PostgreSQL", tint: "#4169e1", tintDark: "#6d8cf0",
          paths: ['M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z'] },
        { id: "pwa", name: "PWA", tint: "#5a0fc8", tintDark: "#9a5cf5",
          paths: ['M20.5967 7.482L24 16.518h-2.5098l-.5816-1.6184h-3.2452l.6933-1.7532h2.0019l-.95-2.6597 1.1881-3.0047zm-8.111 0l1.7722 5.8393L16.75 7.482h2.4154l-3.6433 9.036h-2.3833l-1.6395-5.2366-1.7196 5.2366h-2.377l-1.233-2.1161 1.2144-3.7415 1.342 2.6609 1.9029-5.8393h1.8566zm-8.7453 0c1.0635 0 1.8713.3055 2.4234.9166a2.647 2.647 0 01.2806.3684l-1.0753 3.3128-.3847 1.1854c-.352.1006-.7533.1509-1.204.1509H2.2928v3.102H0V7.482zm-.5816 1.7532h-.866v2.4276h.8597c.5577 0 .9406-.1194 1.1485-.3582.1896-.215.2845-.5058.2845-.8724 0-.364-.1079-.6544-.3235-.8714-.2157-.217-.5834-.3256-1.1032-.3256z'] },
        { id: "vercel", name: "Vercel", tint: "#111111", tintDark: "#f4f4f5",
          paths: ['M24 22.525H0l12-21.05 12 21.05z'] },
        { id: "cloudflare", name: "Cloudflare", tint: "#f38020",
          paths: ['M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727'] },
        { id: "bash", name: "Bash", tint: "#4eaa25",
          paths: ['M21.038,4.9l-7.577-4.498C13.009,0.134,12.505,0,12,0c-0.505,0-1.009,0.134-1.462,0.403L2.961,4.9 C2.057,5.437,1.5,6.429,1.5,7.503v8.995c0,1.073,0.557,2.066,1.462,2.603l7.577,4.497C10.991,23.866,11.495,24,12,24 c0.505,0,1.009-0.134,1.461-0.402l7.577-4.497c0.904-0.537,1.462-1.529,1.462-2.603V7.503C22.5,6.429,21.943,5.437,21.038,4.9z M15.17,18.946l0.013,0.646c0.001,0.078-0.05,0.167-0.111,0.198l-0.383,0.22c-0.061,0.031-0.111-0.007-0.112-0.085L14.57,19.29 c-0.328,0.136-0.66,0.169-0.872,0.084c-0.04-0.016-0.057-0.075-0.041-0.142l0.139-0.584c0.011-0.046,0.036-0.092,0.069-0.121 c0.012-0.011,0.024-0.02,0.036-0.026c0.022-0.011,0.043-0.014,0.062-0.006c0.229,0.077,0.521,0.041,0.802-0.101 c0.357-0.181,0.596-0.545,0.592-0.907c-0.003-0.328-0.181-0.465-0.613-0.468c-0.55,0.001-1.064-0.107-1.072-0.917 c-0.007-0.667,0.34-1.361,0.889-1.8l-0.007-0.652c-0.001-0.08,0.048-0.168,0.111-0.2l0.37-0.236 c0.061-0.031,0.111,0.007,0.112,0.087l0.006,0.653c0.273-0.109,0.511-0.138,0.726-0.088c0.047,0.012,0.067,0.076,0.048,0.151 l-0.144,0.578c-0.011,0.044-0.036,0.088-0.065,0.116c-0.012,0.012-0.025,0.021-0.038,0.028c-0.019,0.01-0.038,0.013-0.057,0.009 c-0.098-0.022-0.332-0.073-0.699,0.113c-0.385,0.195-0.52,0.53-0.517,0.778c0.003,0.297,0.155,0.387,0.681,0.396 c0.7,0.012,1.003,0.318,1.01,1.023C16.105,17.747,15.736,18.491,15.17,18.946z M19.143,17.859c0,0.06-0.008,0.116-0.058,0.145 l-1.916,1.164c-0.05,0.029-0.09,0.004-0.09-0.056v-0.494c0-0.06,0.037-0.093,0.087-0.122l1.887-1.129 c0.05-0.029,0.09-0.004,0.09,0.056V17.859z M20.459,6.797l-7.168,4.427c-0.894,0.523-1.553,1.109-1.553,2.187v8.833 c0,0.645,0.26,1.063,0.66,1.184c-0.131,0.023-0.264,0.039-0.398,0.039c-0.42,0-0.833-0.114-1.197-0.33L3.226,18.64 c-0.741-0.44-1.201-1.261-1.201-2.142V7.503c0-0.881,0.46-1.702,1.201-2.142l7.577-4.498c0.363-0.216,0.777-0.33,1.197-0.33 c0.419,0,0.833,0.114,1.197,0.33l7.577,4.498c0.624,0.371,1.046,1.013,1.164,1.732C21.686,6.557,21.12,6.411,20.459,6.797z'] },
        { id: "vscode", name: "VS Code", tint: "#007acc", tintDark: "#2aa3f0", stroke: true,
          paths: ['m18 16 4-4-4-4', 'm6 8-4 4 4 4', 'm14.5 4-5 16'] },
        { id: "androidstudio", name: "Android Studio", tint: "#3ddc84",
          paths: ['M19.2693 10.3368c-.3321 0-.6026.2705-.6026.6031v9.8324h-1.7379l-3.3355-6.9396c.476-.5387.6797-1.286.5243-2.0009a2.2862 2.2862 0 0 0-1.2893-1.6248v-.8124c.0121-.2871-.1426-.5787-.4043-.7407-.1391-.0825-.2884-.1234-.4402-.1234a.8478.8478 0 0 0-.4318.1182c-.2701.1671-.4248.4587-.4123.7662l-.0003.721c-1.0149.3668-1.6619 1.4153-1.4867 2.5197a2.282 2.282 0 0 0 .5916 1.2103l-3.2096 6.9064H4.0928c-1.0949-.007-1.9797-.8948-1.9832-1.9896V5.016c-.0055 1.1024.8836 2.0006 1.9859 2.0062a2.024 2.024 0 0 0 .1326-.0037h14.7453s2.5343-.2189 2.8619 1.5392c-.2491.0287-.4449.2321-.4449.4889 0 .7115-.5791 1.2901-1.3028 1.2901h-.8183zM17.222 22.5366c.2347.4837.0329 1.066-.4507 1.3007-.1296.0629-.2666.0895-.4018.0927a.9738.9738 0 0 1-.3194-.0455c-.024-.0078-.046-.0209-.0694-.0305a.9701.9701 0 0 1-.2277-.1321c-.0247-.0192-.0495-.038-.0724-.0598-.0825-.0783-.1574-.1672-.21-.2757l-1.2554-2.6143-1.5585-3.2452a.7725.7725 0 0 0-.6995-.4443h-.0024a.792.792 0 0 0-.7083.4443l-1.5109 3.2452-1.2321 2.6464a.9722.9722 0 0 1-.7985.5795c-.0626.0053-.1238-.0024-.185-.0087-.0344-.0036-.069-.0053-.1025-.0124-.0489-.0103-.0954-.0278-.142-.0452-.0301-.0113-.0613-.0197-.0901-.0339-.0496-.0244-.0948-.0565-.1397-.0889-.0217-.0156-.0457-.0275-.0662-.045a.9862.9862 0 0 1-.1695-.1844.9788.9788 0 0 1-.0708-.9852l.8469-1.8223 3.2676-7.0314a1.7964 1.7964 0 0 1-.7072-1.1637c-.1555-.9799.5129-1.9003 1.4928-2.0559V9.3946a.3542.3542 0 0 1 .1674-.3155.3468.3468 0 0 1 .3541 0 .354.354 0 0 1 .1674.3155v1.159l.0129.0064a1.8028 1.8028 0 0 1 1.2878 1.378 1.7835 1.7835 0 0 1-.6439 1.7836l3.3889 7.0507.8481 1.7643zM12.9841 12.306c.0042-.6081-.4854-1.1044-1.0935-1.1085a1.1204 1.1204 0 0 0-.7856.3219 1.101 1.101 0 0 0-.323.7716c-.0042.6081.4854 1.1044 1.0935 1.1085h.0077c.6046 0 1.0967-.488 1.1009-1.0935zm-1.027 5.2768c-.1119.0005-.2121.0632-.2571.1553l-1.4127 3.0342h3.3733l-1.4564-3.0328a.274.274 0 0 0-.2471-.1567zm8.1432-6.7459l-.0129-.0001h-.8177a.103.103 0 0 0-.103.103v12.9103a.103.103 0 0 0 .0966.103h.8435c.9861-.0035 1.7836-.804 1.7836-1.79V9.0468c0 .9887-.8014 1.7901-1.7901 1.7901zM2.6098 5.0161v.019c.0039.816.6719 1.483 1.4874 1.4869a12.061 12.061 0 0 1 .1309-.0034h1.1286c.1972-1.315.7607-2.525 1.638-3.4859H4.0993c-.9266.0031-1.6971.6401-1.9191 1.4975.2417.0355.4296.235.4296.4859zm6.3381-2.8977L7.9112.3284a.219.219 0 0 1 0-.2189A.2384.2384 0 0 1 8.098 0a.219.219 0 0 1 .1867.1094l1.0496 1.8158a6.4907 6.4907 0 0 1 5.3186 0L15.696.1094a.2189.2189 0 0 1 .3734.2189l-1.0302 1.79c1.6671.9125 2.7974 2.5439 3.0975 4.4018l-12.286-.0014c.3004-1.8572 1.4305-3.488 3.0972-4.4003zm5.3774 2.6202a.515.515 0 0 0 .5271.5028.515.515 0 0 0 .5151-.5151.5213.5213 0 0 0-.8885-.367.5151.5151 0 0 0-.1537.3793zm-5.7178-.0067a.5151.5151 0 0 0 .5207.5095.5086.5086 0 0 0 .367-.1481.5215.5215 0 1 0-.734-.7341.515.515 0 0 0-.1537.3727z'] },
    ];
    const logo = (L) => (n) =>
        extrude(
            raster(208, (g) => {
                g.translate(-0.8, -0.8);
                g.scale(1.6 / 24, 1.6 / 24);
                for (const d of L.paths) {
                    const p = new Path2D(d);
                    if (!L.stroke) { g.fill(p); continue; }
                    g.lineWidth = 3.2;
                    g.lineCap = 'round';
                    g.lineJoin = 'round';
                    g.strokeStyle = '#fff';
                    g.stroke(p);
                }
            }),
            n,
            0.95,
            0.06,
        );
    const NAME_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    const tintOf = (L) => (isDark() && L.tintDark) || L.tint;
    const SCENES = LOGOS.map((L) => ({ id: L.id, build: logo(L), get tint() { return tintOf(L); } }));
    const DUR = 5.4; // bitta logotip necha soniya turadi (yig'ilish vaqti bilan birga)

    // ---------------------------------------------------------------- dvigatel

    const CAM = 4.5; // kamera masofasi (perspektiva)
    const LIGHT = norm3([-0.45, 0.6, 0.66]);
    const AMB = 0.62;
    const LEVELS = 8;

    function createEngine() {
        const ctx = canvas.getContext('2d');
        const ptr = { x: -1e4, y: -1e4, active: false, down: false };
        let pop = null; // tugma qo'yib yuborilgan joy — shu yerdan nuqtalar sochiladi

        // mode: 0 — logotipda (p* — logotip ichidagi joyi);
        // 1 — sochilib uchmoqda, 2 — yangi logotipga qaytmoqda (w* — sahna fazosidagi joyi).
        // q* — ekrandagi siljish (piksel): qora tuynuk, nafas va bosish shu orqali
        let N = 0;
        let px, py, pz, wx, wy, wz, ux, uy, uz, vx, vy, vz, home, mode, qx, qy, qvx, qvy, rad, ph;
        let T = null;
        const cache = new Map();
        let W = 0, H = 0, dpr = 1, S = 1, cx = 0, cy = 0, R0 = 1;
        let si = 0, tau = 0, clock = 0, burstAt = 0;
        let nameAt = -10, oldName = ''; // yangi nom shu paytdan ko'rinadi, eskisi sochilganda so'nadi
        let yaw = 0, pitch = 0.08;
        let still = false;
        let palNew = null, palOld = null, prevTint = null;
        const paths = Array.from({ length: 2 * (LEVELS + 1) }, () => null);

        const loop = makeLoop(frame, 60);

        function alloc(n) {
            N = n;
            const F = () => new Float32Array(n);
            px = F(); py = F(); pz = F(); wx = F(); wy = F(); wz = F(); ux = F(); uy = F(); uz = F();
            vx = F(); vy = F(); vz = F(); home = F(); qx = F(); qy = F(); qvx = F(); qvy = F();
            rad = F(); ph = F();
            mode = new Uint8Array(n);
            for (let i = 0; i < n; i++) {
                rad[i] = 0.55 + Math.random() * 1.05;
                ph[i] = Math.random() * Math.PI * 2;
            }
            T = null;
            cache.clear();
        }

        function layout() {
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            if (!W || !H) return false;
            dpr = canvas.width / W;
            S = Math.min(W, H) * 0.4;
            cx = W / 2;
            cy = H / 2;
            R0 = Math.min(W, H) / 2;
            const n = W < 420 ? 1500 : 2600;
            if (n !== N) {
                alloc(n);
                intro();
                prewarm();
            }
            return true;
        }

        // Logotip nuqtalari N taga keltiriladi va x bo'yicha tartiblanadi — chapdagi nuqta
        // keyingi logotipda ham chap tomonga boradi, yo'llar qisqa bo'ladi
        function fitN(P) {
            const M = P.length / STRIDE;
            const out = new Float32Array(N * STRIDE);
            if (!M) return out;
            const order = new Uint32Array(M);
            for (let i = 0; i < M; i++) order[i] = i;
            order.sort((a, b) => P[a * STRIDE] - P[b * STRIDE] || P[b * STRIDE + 1] - P[a * STRIDE + 1]);
            for (let i = 0; i < N; i++) {
                const s = order[Math.min(M - 1, Math.floor(((i + 0.5) * M) / N))] * STRIDE;
                for (let k = 0; k < STRIDE; k++) out[i * STRIDE + k] = P[s + k];
            }
            return out;
        }

        function targets(k) {
            const sc = SCENES[k];
            let t = cache.get(sc.id);
            if (!t) {
                try {
                    t = fitN(sc.build(N));
                } catch (err) {
                    console.error('Hero logotip:', sc.id, err);
                    t = new Float32Array(N * STRIDE);
                }
                cache.set(sc.id, t);
            }
            return t;
        }

        // Qolgan logotiplar bo'sh paytda oldindan hisoblanadi: almashish paytida hisoblash
        // asosiy oqimni band qilib, animatsiya qotib qolmasin
        let warmId = 0;
        function prewarm() {
            const id = ++warmId;
            const idle = window.requestIdleCallback || ((f) => setTimeout(f, 120));
            let k = 1;
            const one = () => {
                if (id !== warmId || k >= SCENES.length) return;
                targets((si + k++) % SCENES.length);
                idle(one, { timeout: 1500 });
            };
            idle(one, { timeout: 1500 });
        }

        function rot() {
            return [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
        }

        // ---------------------------------------------------------- ranglar
        // Och sariq (JS) oq fonda ham ko'rinsin — yorug' mavzuda to'qroq
        function colorOf(tint) {
            const c = hexToRgb(tint);
            const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
            return !isDark() && lum > 0.55 ? mix(c, [0, 0, 0], 0.32) : c;
        }

        // Yorug'lik darajalari: xira → to'liq rang (qorong'i mavzuda biroz oqaradi). Juda yorqin emas.
        function ramp(c) {
            const dark = isDark();
            const out = [''];
            for (let l = 1; l <= LEVELS; l++) {
                const t = (l - 1) / (LEVELS - 1);
                const col = dark ? mix(c, [255, 255, 255], Math.max(0, t - 0.6) * 0.45) : mix(c, [0, 0, 0], Math.max(0, t - 0.6) * 0.5);
                out.push(rgba(col, lerp(dark ? 0.35 : 0.4, dark ? 0.85 : 0.9, t)));
            }
            return out;
        }

        function paint() {
            palNew = ramp(colorOf(SCENES[si].tint));
            palOld = prevTint ? ramp(colorOf(prevTint)) : palNew;
        }

        // ---------------------------------------------------------- almashish
        // Hamma nuqta darhol logotipdagi joyida (harakatsiz rejim)
        function snap(k) {
            si = k;
            tau = 0;
            T = targets(si);
            for (let i = 0; i < N; i++) {
                const j = i * STRIDE;
                px[i] = T[j]; py[i] = T[j + 1]; pz[i] = T[j + 2];
                vx[i] = vy[i] = vz[i] = qx[i] = qy[i] = qvx[i] = qvy[i] = 0;
                mode[i] = 0;
            }
            yaw = 0;
            pitch = 0.08;
            prevTint = null;
            nameAt = -10;
            oldName = '';
            paint();
            dots.set(si);
        }

        // Boshida nuqtalar tarqoq bulut bo'lib turadi va birinchi logotipga yig'iladi
        function intro() {
            if (still) { snap(si); return; }
            tau = 0;
            T = targets(si);
            for (let i = 0; i < N; i++) {
                const a = Math.random() * Math.PI * 2;
                const r = 0.25 + Math.pow(Math.random(), 0.7) * 1.2;
                wx[i] = Math.cos(a) * r;
                wy[i] = Math.sin(a) * r;
                wz[i] = (Math.random() - 0.5) * 0.6;
                ux[i] = uy[i] = uz[i] = 0;
                mode[i] = 1;
                home[i] = clock + Math.random() * 0.7;
            }
            nameAt = clock + 0.5;
            oldName = '';
            prevTint = null;
            paint();
            dots.set(si);
        }

        // Logotip sochiladi: har bo'lak markazdan tashqariga uchadi, havoda sekinlashadi,
        // keyin yangi logotipdagi joyiga qaytadi
        function next(to) {
            const [ca, sa, cp, sp] = rot();
            for (let i = 0; i < N; i++) {
                if (mode[i] === 0) {
                    const x = px[i], y = py[i], z = pz[i];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    wx[i] = x1;
                    wy[i] = y * cp - z1 * sp;
                    wz[i] = y * sp + z1 * cp;
                }
                const d = Math.min(1, Math.hypot(wx[i], wy[i]));
                const a = Math.atan2(wy[i], wx[i]) + (Math.random() - 0.5) * 0.9;
                const q = Math.random();
                const v = (0.006 + q * q * 0.055) * (0.5 + 0.7 * d); // ko'pi sekin, ozi uzoqqa uchadi
                ux[i] = Math.cos(a) * v;
                uy[i] = Math.sin(a) * v;
                uz[i] = (Math.random() - 0.35) * 0.05;
                mode[i] = 1;
                home[i] = clock + 0.45 + Math.random() * 0.5;
            }
            burstAt = clock;
            oldName = LOGOS[si].name;
            nameAt = clock + 0.75;
            prevTint = SCENES[si].tint;
            si = to === undefined ? (si + 1) % SCENES.length : to;
            tau = 0;
            T = targets(si);
            paint();
            dots.set(si);
        }

        // ---------------------------------------------------------- fizika (sahna fazosi)
        function step(f) {
            // f — 30 kadr/s ga nisbatan qadam
            const fr = Math.pow(0.8, f), K = 0.075 * f;
            const drag = Math.pow(0.92, f), hfr = Math.pow(0.78, f), HK = 0.055 * f;

            // logotip 3D model kabi o'ng-chapga burilib turadi, biroz oldinga-orqaga egiladi
            const kr = 1 - Math.pow(0.9, f);
            yaw += (0.75 * Math.sin(clock * 0.42) - yaw) * kr;
            pitch += (0.08 + 0.14 * Math.sin(clock * 0.31 + 1) - pitch) * kr;
            const [ca, sa, cp, sp] = rot();

            for (let i = 0; i < N; i++) {
                const m = mode[i];
                if (m === 0) {
                    const j = i * STRIDE;
                    vx[i] = vx[i] * fr + (T[j] - px[i]) * K;
                    vy[i] = vy[i] * fr + (T[j + 1] - py[i]) * K;
                    vz[i] = vz[i] * fr + (T[j + 2] - pz[i]) * K;
                    px[i] += vx[i] * f;
                    py[i] += vy[i] * f;
                    pz[i] += vz[i] * f;
                    continue;
                }
                if (m === 1) {
                    wx[i] += ux[i] * f;
                    wy[i] += uy[i] * f;
                    wz[i] += uz[i] * f;
                    ux[i] *= drag;
                    uy[i] *= drag;
                    uz[i] *= drag;
                    if (clock >= home[i]) mode[i] = 2;
                    continue;
                }
                // 2 — yangi logotipdagi joyiga prujina bilan tortiladi
                const j = i * STRIDE;
                const x = T[j], y = T[j + 1], z = T[j + 2];
                const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                const dx = x1 - wx[i], dy = y * cp - z1 * sp - wy[i], dz = y * sp + z1 * cp - wz[i];
                ux[i] = ux[i] * hfr + dx * HK;
                uy[i] = uy[i] * hfr + dy * HK;
                uz[i] = uz[i] * hfr + dz * HK;
                wx[i] += ux[i] * f;
                wy[i] += uy[i] * f;
                wz[i] += uz[i] * f;
                const near = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 0.012 && Math.abs(ux[i]) + Math.abs(uy[i]) < 0.006;
                if (near || clock > home[i] + 2.2) {
                    mode[i] = 0;
                    px[i] = x; py[i] = y; pz[i] = z;
                    vx[i] = vy[i] = vz[i] = 0;
                }
            }
        }

        // ---------------------------------------------------------- chizish (+ qora tuynuk)
        function render(g) {
            // g — 60 kadr/s ga nisbatan qadam (0 — harakatsiz)
            if (!palNew) paint();
            const [ca, sa, cp, sp] = rot();
            const bob = still ? 0 : Math.sin(clock * 0.9) * S * 0.05; // butun shakl yuqoriga-pastga suzadi
            const lift = S * 0.14; // logotip biroz yuqorida — ostida nomga joy
            const m0 = Math.min(W, H);
            const RC = m0 * 0.22; // qora tuynuk ta'sir radiusi
            const PUSH = 9 * (m0 / 480), BURST = 22 * (m0 / 480), RB = m0 * 0.36;
            const WOB = 2.4 * (m0 / 480); // nuqtaning o'z joyi atrofida tebranishi
            const sgn = ptr.down ? -0.6 : 1; // bosib turilsa tortadi
            const hot = g > 0 && ptr.active;
            const spring = 0.058 * g, damp = Math.pow(0.86, g);
            const fadeOld = 1 - 0.5 * Math.min(1, (clock - burstAt) / 0.9);
            const sc = W < 420 ? 1.05 : 1.3;
            const pv = pop;
            pop = null;
            for (let k = 0; k < paths.length; k++) paths[k] = null;

            for (let i = 0; i < N; i++) {
                const m = mode[i];
                let X, Y, Z, level, kind = 0;
                if (m === 0) {
                    const j = i * STRIDE;
                    const nx = T[j + 3], ny = T[j + 4], nz = T[j + 5];
                    const nx1 = nx * ca + nz * sa, nz1 = -nx * sa + nz * ca;
                    const ny1 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
                    if (nz2 < -0.2) continue; // orqa tomon ko'rinmaydi
                    const x = px[i], y = py[i], z = pz[i];
                    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
                    X = x1;
                    Y = y * cp - z1 * sp;
                    Z = y * sp + z1 * cp;
                    const dif = Math.max(0, nx1 * LIGHT[0] + ny1 * LIGHT[1] + nz2 * LIGHT[2]);
                    const L = (AMB + 0.6 * dif) * T[j + 6] * (0.85 + 0.15 * Z);
                    level = 1 + Math.min(LEVELS - 1, Math.max(0, (L * LEVELS) | 0));
                } else {
                    X = wx[i]; Y = wy[i]; Z = wz[i];
                    level = Math.max(2, Math.min(LEVELS - 1, Math.round(5 + Z * 3)));
                    if (m === 1) { level = Math.max(1, Math.round(level * fadeOld)); kind = 1; }
                }

                const pf = CAM / (CAM - Z);
                const bx = cx + X * S * pf;
                const by = cy - Y * S * pf + bob - lift;

                if (g > 0) {
                    // ekrandagi siljish: nafas (o'z joyi atrofida), prujina, qora tuynuk, bosish
                    const tx = WOB * Math.sin(1.2 * clock + ph[i]);
                    const ty = WOB * 0.7 * Math.cos(0.9 * clock + ph[i] * 1.7);
                    let vxx = qvx[i] + (tx - qx[i]) * spring;
                    let vyy = qvy[i] + (ty - qy[i]) * spring;
                    if (hot) {
                        const dx = bx + qx[i] - ptr.x, dy = by + qy[i] - ptr.y;
                        const dd = dx * dx + dy * dy;
                        if (dd < RC * RC && dd > 0.25) {
                            const d = Math.sqrt(dd), e = Math.pow((RC - d) / RC, 1.6) * PUSH * sgn * g;
                            vxx += (dx / d) * e;
                            vyy += (dy / d) * e;
                        }
                    }
                    if (pv) {
                        const dx = bx + qx[i] - pv.x, dy = by + qy[i] - pv.y;
                        const dd = dx * dx + dy * dy;
                        if (dd < RB * RB && dd > 0.25) {
                            const d = Math.sqrt(dd), e = Math.pow((RB - d) / RB, 1.2) * BURST;
                            vxx += (dx / d) * e;
                            vyy += (dy / d) * e;
                        }
                    }
                    vxx *= damp;
                    vyy *= damp;
                    qvx[i] = vxx;
                    qvy[i] = vyy;
                    qx[i] += vxx * g;
                    qy[i] += vyy * g;
                    // tez harakatlanayotgan nuqta biroz yorqinroq
                    const spd = Math.abs(vxx) + Math.abs(vyy);
                    if (spd > 1.5) level = Math.min(LEVELS, level + (spd > 5 ? 2 : 1));
                }
                const X2 = bx + qx[i], Y2 = by + qy[i];

                if (m !== 0) {
                    // maydon chetiga yaqinlashgan bo'laklar so'nadi — chegara ko'rinmaydi
                    const fade = (R0 - Math.hypot(X2 - cx, Y2 - cy)) / (R0 * 0.35);
                    if (fade <= 0) continue;
                    if (fade < 1) level = Math.max(1, Math.round(level * fade));
                }
                const r = rad[i] * pf * sc;
                const k = kind * (LEVELS + 1) + level;
                let p = paths[k];
                if (!p) p = paths[k] = new Path2D();
                p.moveTo(X2 + r, Y2);
                p.arc(X2, Y2, r, 0, 6.2832);
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            for (let kind = 1; kind >= 0; kind--) {
                const pal = kind ? palOld : palNew;
                for (let l = 1; l <= LEVELS; l++) {
                    const p = paths[kind * (LEVELS + 1) + l];
                    if (!p) continue;
                    ctx.fillStyle = pal[l];
                    ctx.fill(p);
                }
            }
            drawName(ca, sa, cp, sp, bob - lift);
        }

        // Logotip nomi: logotip tekisligida, uning ostida — u bilan birga buriladi, egiladi va suzadi
        function drawName(ca, sa, cp, sp, dy) {
            const y = -0.98; // sahna birligida, logotip markazidan pastda
            const pf = CAM / (CAM - y * sp);
            const ty = cy - y * cp * S * pf + dy;
            ctx.font = `700 ${Math.max(13, S * 0.17).toFixed(1)}px ${NAME_FONT}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const draw = (name, a, tint) => {
                if (a <= 0.01 || !name) return;
                ctx.setTransform(dpr * ca * pf, -dpr * sa * sp * 0.25, 0, dpr * cp * pf, dpr * cx, dpr * ty);
                ctx.fillStyle = rgba(colorOf(tint), a * (isDark() ? 0.92 : 0.88));
                ctx.fillText(name, 0, 0);
            };
            const ease = (t) => t * t * (3 - 2 * t);
            const aNew = still ? 1 : ease(Math.min(1, Math.max(0, (clock - nameAt) / 0.8)));
            const aOld = ease(Math.max(0, 1 - (clock - burstAt) / 0.35));
            if (oldName && prevTint) draw(oldName, aOld, prevTint);
            draw(LOGOS[si].name, aNew, SCENES[si].tint);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function frame(dt) {
            if (!N) return;
            clock += dt;
            tau += dt;
            if (tau >= DUR) next();
            step(dt * 30);
            render(dt * 60);
        }

        // ---------------------------------------------------------- tashqi boshqaruv
        function localPoint(e) {
            const r = canvas.getBoundingClientRect();
            const k = r.width ? W / r.width : 1;
            return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
        }
        function leave() {
            ptr.active = false;
            ptr.down = false;
        }
        stage.addEventListener('pointermove', (e) => {
            [ptr.x, ptr.y] = localPoint(e);
            ptr.active = true;
        });
        stage.addEventListener('pointerdown', (e) => {
            [ptr.x, ptr.y] = localPoint(e);
            ptr.active = true;
            ptr.down = true;
        });
        stage.addEventListener('pointerup', (e) => {
            if (!ptr.down) return;
            ptr.down = false;
            const [x, y] = localPoint(e);
            pop = { x, y };
            if (e.pointerType !== 'mouse') ptr.active = false; // barmoq ko'tarildi
        });
        stage.addEventListener('pointerleave', leave);
        stage.addEventListener('pointercancel', leave);

        new ResizeObserver(() => {
            if (!stage.clientWidth) return;
            if (!fitCanvas(canvas) && N) return;
            if (layout() && !loop.running) render(0);
        }).observe(stage);

        return {
            start(s) {
                const wasStill = still;
                still = s;
                if (!N) { fitCanvas(canvas); layout(); }
                if (!N) return;
                if (still) {
                    loop.stop();
                    if (!wasStill || mode.some((m) => m !== 0)) snap(si);
                    render(0);
                    return;
                }
                loop.start();
            },
            stop() { loop.stop(); },
            // Harakatsiz rejimda logotiplar animatsiyasiz almashadi
            advance() {
                if (!N || !still) return;
                snap((si + 1) % SCENES.length);
                render(0);
            },
            // Nuqta bosilganda: shu logotipga o'tish
            goto(k) {
                if (!N || k === si) return;
                if (still) { snap(k); render(0); return; }
                next(k);
            },
            progress: () => Math.min(1, tau / DUR),
            theme() {
                dots.color(si);
                if (!N) return;
                paint();
                if (!loop.running) render(0);
            },
        };
    }

    // ---------------------------------------------------------------- nuqtalar
    // Har logotipga bitta nuqta; hozirgisi cho'zilib, logotip rangida chapdan o'ngga to'ladi
    const dots = (() => {
        const bar = document.createElement('div');
        bar.className = 'hv-dots is-paused'; // dvigatel ishga tushguncha birinchi nuqta to'lmay turadi
        bar.innerHTML = LOGOS.map((L, k) =>
            `<button type="button" class="hv-dot${k ? '' : ' is-on'}" data-k="${k}" aria-label="${L.name}"${k ? '' : ' aria-current="true"'}><span class="hv-pill"><i></i></span></button>`).join('');
        root.appendChild(bar);
        const items = [...bar.children];
        const fill = items.map((b) => b.querySelector('i'));
        let cur = -1;
        bar.addEventListener('click', (e) => {
            const b = e.target.closest('.hv-dot');
            if (b) goto(+b.dataset.k);
        });
        bar.style.setProperty('--hv-dur', `${DUR}s`);
        bar.style.setProperty('--hv-c', tintOf(LOGOS[0]));
        // To'lish — CSS animatsiyasi (brauzer uni alohida chizadi, sahifa band bo'lsa ham silliq);
        // p — qayerdan boshlash (0..1)
        function restart(p) {
            const f = fill[cur];
            if (!f) return;
            f.style.animation = 'none';
            void f.offsetWidth;
            f.style.animation = '';
            f.style.animationDelay = `${(-p * DUR).toFixed(3)}s`;
        }
        return {
            set(k) {
                cur = k;
                this.color(k);
                items.forEach((b, i) => {
                    const on = i === k;
                    b.classList.toggle('is-on', on);
                    if (on) b.setAttribute('aria-current', 'true');
                    else b.removeAttribute('aria-current');
                });
                restart(0);
            },
            color(k) {
                bar.style.setProperty('--hv-c', tintOf(LOGOS[k]));
            },
            // dvigatel to'xtasa (ekrandan chiqsa) to'lish ham to'xtaydi, qaytganda shu joydan davom etadi
            play(on, p) {
                bar.classList.toggle('is-paused', !on);
                if (on) restart(p);
            },
        };
    })();

    // ---------------------------------------------------------------- boshqaruv

    // Dvigatel sahifa yuklanib bo'lgach, bo'sh paytda ishga tushadi: logotipni nuqtalarga aylantirish
    // og'ir hisob — birinchi chizish va boshqa skriptlarga xalaqit bermasin (Lighthouse: TBT, LCP)
    let engine = null;
    function goto(k) {
        if (!engine) return;
        engine.goto(k);
        if (reduceMq.matches) run(); // harakatsiz rejimda taymer shu logotipdan qayta boshlanadi
    }
    let inView = false;
    let stillTimer = 0;

    function run() {
        clearInterval(stillTimer);
        stillTimer = 0;
        if (!engine) return;
        if (!inView || document.hidden) {
            engine.stop();
            dots.play(false);
            return;
        }
        engine.start(reduceMq.matches);
        dots.play(true, engine.progress());
        if (reduceMq.matches) stillTimer = setInterval(() => engine.advance(), DUR * 1000);
    }

    function boot() {
        engine = createEngine();
        new IntersectionObserver((entries) => {
            inView = entries[entries.length - 1].isIntersecting;
            run();
        }).observe(root);

        document.addEventListener('visibilitychange', run);
        reduceMq.addEventListener?.('change', run);

        // Tungi/kunduzgi rejim almashsa ranglar yangilanadi
        new MutationObserver(() => engine.theme())
            .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const later = () => idle(boot, { timeout: 2500 });
    // Telefonda vizual ko'rsatilmaydi (style.css) — dvigatel ham ishga tushmaydi; ekran kengaysa ishga tushadi
    const phoneMq = window.matchMedia('(max-width: 767px)');
    function whenShown() {
        if (!phoneMq.matches) { later(); return; }
        phoneMq.addEventListener('change', function wait() {
            if (phoneMq.matches) return;
            phoneMq.removeEventListener('change', wait);
            later();
        });
    }
    if (document.readyState === 'complete') whenShown();
    else window.addEventListener('load', whenShown, { once: true });
})();
