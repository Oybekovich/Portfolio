document.getElementById('year').textContent = new Date().getFullYear();

// --- Theme Management ---
const themeToggle = document.getElementById('theme-toggle');
const body = document.getElementById('body');

// Initialize Theme
const savedTheme = localStorage.getItem('theme') || 'dark';
if (savedTheme === 'light') {
    body.classList.remove('dark');
}

themeToggle.addEventListener('click', () => {
    body.classList.toggle('dark');
    const isDark = body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// --- Language Management ---
const langBtns = document.querySelectorAll('.lang-btn');
const langTexts = document.querySelectorAll('.lang-text');
const langPill = document.getElementById('lang-pill');

// Set active lang logic
// instant=true: sahifa ochilganda pill animatsiyasiz joyiga qo'yiladi (layout shift bo'lmasin).
function setLanguage(lang, instant = false) {
    // HTML allaqachon inglizcha — ochilishda 'en' bo'lsa matnlarni qayta yozish shart emas
    const needsText = !(instant && lang === 'en');
    if (needsText) langTexts.forEach(el => {
        const textObject = el.dataset;
        if (textObject[lang]) {
            // For elements that might have icons inside, we just safely change textContent.
            // But if it has inner elements, we might lose them. 
            // In our HTML, `.lang-text` elements only contain text nodes.
            el.textContent = textObject[lang];
        }
    });
    
    // Update inputs (placeholders/labels if needed)
    // currently using label text in our HTML structure

    // Update active state
    let activeBtn = null;
    langBtns.forEach(btn => {
        const isActive = btn.dataset.lang === lang;
        btn.classList.toggle('active', isActive);
        if (isActive) activeBtn = btn;
    });
    if (activeBtn) {
        // O'lchamlar bir marta o'qiladi, keyin yoziladi (majburiy reflow kamroq)
        const left = activeBtn.offsetLeft;
        const width = activeBtn.offsetWidth;
        if (instant) langPill.style.transition = 'none';
        langPill.style.transform = `translateX(${left}px)`;
        langPill.style.width = `${width}px`;
        if (instant) requestAnimationFrame(() => { langPill.style.transition = ''; });
    }

    document.documentElement.lang = lang;
    localStorage.setItem('lang', lang);
}

// Initial setup for language pill (script defer bilan yuklanadi — DOM tayyor)
setLanguage(localStorage.getItem('lang') || 'en', true);

langBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        setLanguage(btn.dataset.lang);
    });
});

// --- Mobile Menu Toggle ---
const mobileBtn = document.getElementById('mobile-menu-btn');
const mobileNav = document.getElementById('mobile-nav-links');

mobileBtn.addEventListener('click', () => {
    mobileNav.classList.toggle('active');
    mobileBtn.setAttribute('aria-expanded', mobileNav.classList.contains('active') ? 'true' : 'false');
});

// Close mobile menu on click
document.querySelectorAll('.mobile-nav-links .nav-link').forEach(link => {
    link.addEventListener('click', () => {
        mobileNav.classList.remove('active');
    });
});

// --- Intersection Observer (Scroll Animations) ---
const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            
            // Trigger skill bars animation
            if (entry.target.id === 'skills') {
                const skillBars = document.querySelectorAll('.skill-bar');
                skillBars.forEach(bar => {
                    bar.style.width = bar.dataset.width;
                });
            }
            
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.observe-section').forEach(section => {
    observer.observe(section);
});
// Activate hero manually on load
document.querySelector('.hero-section').classList.add('active');


// --- Contact Form ---
// Xabar /api/contact (Vercel serverless funksiyasi) orqali Telegram'ga ketadi.
// Bot tokeni faqat serverda turadi.
const contactForm = document.getElementById('contact-form');
const submitBtn = document.getElementById('submit-btn');
const formMessage = document.getElementById('form-message');
const formOpenedAt = Date.now();

const FORM_TEXT = {
    sent: { en: 'Message sent successfully!', uz: 'Xabar muvaffaqiyatli yuborildi!', ru: 'Сообщение успешно отправлено!' },
    sending: { en: 'Sending...', uz: 'Yuborilmoqda...', ru: 'Отправка...' },
    rate: { en: 'Too many messages. Please try again later.', uz: "Juda ko'p xabar yuborildi. Birozdan keyin urinib ko'ring.", ru: 'Слишком много сообщений. Попробуйте позже.' },
    invalid: { en: 'Please check your name, email and message.', uz: "Ism, email va xabarni tekshirib ko'ring.", ru: 'Проверьте имя, email и сообщение.' },
    error: { en: 'Something went wrong. Please try again.', uz: "Xatolik yuz berdi. Qaytadan urinib ko'ring.", ru: 'Что-то пошло не так. Попробуйте ещё раз.' },
};

function formText(key) {
    const lang = localStorage.getItem('lang') || 'en';
    return FORM_TEXT[key][lang] || FORM_TEXT[key].en;
}

function showFormMessage(key, ok) {
    formMessage.textContent = formText(key);
    formMessage.classList.add(ok ? 'text-green' : 'text-red');
    formMessage.classList.remove('hidden');
}

contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(contactForm);
    const payload = {
        name: formData.get('name'),
        email: formData.get('email'),
        message: formData.get('message'),
        company: formData.get('company') || '',
        elapsed: Date.now() - formOpenedAt,
    };

    const originalBtnText = submitBtn.innerHTML;
    const sendingLabel = document.createElement('span');
    sendingLabel.className = 'btn-text';
    sendingLabel.textContent = formText('sending');
    submitBtn.replaceChildren(sendingLabel);
    submitBtn.disabled = true;
    formMessage.className = 'form-message hidden';

    try {
        const response = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        if (response.ok) {
            contactForm.reset();
            showFormMessage('sent', true);
        } else if (response.status === 429) {
            showFormMessage('rate', false);
        } else if (response.status === 400) {
            showFormMessage('invalid', false);
        } else {
            throw new Error('Contact API responded with ' + response.status);
        }
    } catch (error) {
        console.error(error);
        showFormMessage('error', false);
    } finally {
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
        setTimeout(() => {
            formMessage.classList.add('hidden');
        }, 5000);
    }
});

// --- Hero 3D Tilt Effect ---
const heroWrapper = document.querySelector('.hero-image-wrapper');
const heroBox = document.querySelector('.hero-tilt-wrapper');

if (heroWrapper && heroBox) {
    heroWrapper.addEventListener('mousemove', (e) => {
        // Boshqa vizual tanlangan bo'lsa bu karta yashirin (offsetParent = null)
        if (!heroBox.offsetParent) return;
        const rect = heroWrapper.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        // Smoother, slightly more dynamic tilt mapping
        const rotateX = ((y - centerY) / centerY) * -20;
        const rotateY = ((x - centerX) / centerX) * 20;
        
        heroBox.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    
    heroWrapper.addEventListener('mouseleave', () => {
        heroBox.style.transform = `rotateX(0deg) rotateY(0deg)`;
    });
}
