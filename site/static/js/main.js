/* ============================================================
 *  Ibiapaba Solar — Creative JS (Interactive & Fun)
 * ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    
    const configEl = document.getElementById('app-config');
    let APP_CONFIG = {};
    if (configEl) {
        try {
            APP_CONFIG = JSON.parse(configEl.textContent);
        } catch(e) {
            console.error('Failed to parse app-config');
        }
    }

    // 1. Mobile Menu Toggle
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => {
            mobileMenu.classList.toggle('open');
            hamburger.textContent = mobileMenu.classList.contains('open') ? '✕' : '☰';
        });

        mobileMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('open');
                hamburger.textContent = '☰';
            });
        });
    }

    // 2. Typewriter Effect
    const typewriterEl = document.getElementById('typewriter');
    if (typewriterEl) {
        const text = "A Energia do Futuro. Na Sua Conta Hoje.";
        let i = 0;
        // Small delay before starting
        setTimeout(() => {
            function type() {
                if (i < text.length) {
                    // Type one character at a time
                    typewriterEl.textContent += text.charAt(i);
                    i++;
                    setTimeout(type, 70 + Math.random() * 50); // random speed for realism
                } else {
                    // Make cursor stop blinking and disappear or just keep blinking
                    const cursor = document.querySelector('.typewriter-cursor');
                    if(cursor) cursor.style.animation = "blink 1s infinite";
                }
            }
            type();
        }, 800);
    }

    // 3. 3D Tilt Effect (Vanilla JS)
    const tiltElements = document.querySelectorAll('[data-tilt]');
    tiltElements.forEach(el => {
        el.addEventListener('mousemove', handleTilt);
        el.addEventListener('mouseleave', resetTilt);
    });

    function handleTilt(e) {
        const card = this;
        const rect = card.getBoundingClientRect();
        
        // Calculate mouse position relative to the center of the card
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;

        // Calculate rotation amounts (adjust the multiplier for more/less tilt)
        const rotateX = -(y / (rect.height / 2)) * 10; // Max 10 degrees
        const rotateY = (x / (rect.width / 2)) * 10;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        card.style.transition = 'transform 0.1s ease';
    }

    function resetTilt(e) {
        const card = this;
        card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        card.style.transition = 'transform 0.5s ease-out';
    }

    // 4. Intersection Observer (Fade-in)
    const revealElements = document.querySelectorAll('.reveal');
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, {
        root: null,
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // 5. FAQ Accordion
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        if (question) {
            question.addEventListener('click', () => {
                const isActive = item.classList.contains('active');
                faqItems.forEach(i => i.classList.remove('active'));
                if (!isActive) item.classList.add('active');
            });
        }
    });

    // 6. Calculator API
    const calcForm = document.getElementById('calc-form');
    const calcResults = document.getElementById('calc-results');
    const resYearly = document.getElementById('res-yearly');

    if (calcForm && APP_CONFIG.calculatorApiUrl) {
        calcForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = calcForm.querySelector('button');
            const originalText = btn.textContent;
            btn.textContent = 'Calculando...';
            btn.disabled = true;

            const bill = document.getElementById('calc-bill').value;

            try {
                const response = await fetch(APP_CONFIG.calculatorApiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': getCookie('csrftoken') || ''
                    },
                    body: JSON.stringify({
                        bill_value: bill,
                        city: 'Site Interativo',
                        consumption_kwh: (bill / 0.95).toFixed(2)
                    })
                });

                const data = await response.json();
                if (data.success) {
                    calcResults.classList.add('active');
                    const resMonthly = document.getElementById('res-monthly');
                    const resYearly = document.getElementById('res-yearly');
                    animateValue(resMonthly, 0, data.data.monthly_savings, 1200);
                    animateValue(resYearly, 0, data.data.annual_savings, 1200);
                }
            } catch (error) {
                console.error(error);
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });
    }

    // 7. Contact Form Submit
    const contactForm = document.getElementById('contact-form');
    if (contactForm && APP_CONFIG.contactApiUrl) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-submit');
            const originalText = btn.textContent;
            btn.textContent = 'Enviando...';
            btn.disabled = true;

            const formData = new FormData(contactForm);

            try {
                const response = await fetch(APP_CONFIG.contactApiUrl, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-CSRFToken': getCookie('csrftoken') || ''
                    }
                });

                const data = await response.json();
                
                if (data.success) {
                    btn.textContent = 'Enviado! Redirecionando...';
                    
                    const name = formData.get('name') || '';
                    const city = formData.get('city') || '';
                    const bill = formData.get('bill_value') || '';
                    
                    const message = `Olá! Meu nome é ${name}, sou da cidade de ${city} e minha conta de energia vem em média R$ ${bill}. Gostaria de mais detalhes sobre como me associar à Ibiapaba Solar!`;
                    const waUrl = `https://wa.me/558896931114?text=${encodeURIComponent(message)}`;
                    
                    setTimeout(() => {
                        window.open(waUrl, '_blank');
                        contactForm.reset();
                        btn.textContent = originalText;
                        btn.disabled = false;
                    }, 1000);
                } else {
                    alert('Erro ao enviar. Tente novamente.');
                    btn.textContent = originalText;
                    btn.disabled = false;
                }
            } catch (error) {
                const name = formData.get('name') || '';
                const waUrl = `https://wa.me/${APP_CONFIG.whatsappNumber}?text=Ol%C3%A1!%20Meu%20nome%20%C3%A9%20${name}.`;
                window.open(waUrl, '_blank');
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });
    }

    // Helper: CSRF Cookie
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    // Helper: Number Animation
    function animateValue(obj, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            // Ease out elastic
            const easeOut = Math.sin((progress * Math.PI) / 2);
            const current = Math.floor(easeOut * (end - start) + start);
            obj.innerHTML = current.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                obj.innerHTML = end.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            }
        };
        window.requestAnimationFrame(step);
    }
});
