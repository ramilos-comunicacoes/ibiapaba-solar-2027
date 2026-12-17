/* ============================================================
 *  Ibiapaba Solar — efeitos visuais e simulador
 * ============================================================ */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (n, dec = 0) =>
    n.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  /* ---------- Título do hero, palavra por palavra ---------- */
  document.querySelectorAll('[data-split]').forEach((el) => {
    if (!reduce) {
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words
        .map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`)
        .join(' ');
    }
    el.classList.add('is-split');
  });

  /* ---------- Cabeçalho, barra de progresso e parallax ---------- */
  const header = document.querySelector('.topbar');
  const progress = document.querySelector('.progress');
  const layers = [...document.querySelectorAll('.camada[data-depth]')];
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    header && header.classList.toggle('is-scrolled', y > 12);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (!reduce && y < window.innerHeight * 1.2) {
      layers.forEach((l) => {
        l.style.transform = `translateY(${-(y * parseFloat(l.dataset.depth))}px)`;
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Link do menu da seção atual ---------- */
  const navLinks = [...document.querySelectorAll('.topbar__links a')];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => navIO.observe(s));
  }

  /* ---------- Contadores ---------- */
  function countTo(el, to, { from = 0, dec = 0, dur = 1600 } = {}) {
    if (reduce) { el.textContent = fmt(to, dec); return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e, dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Revelar ao rolar ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  const counters = document.querySelectorAll('[data-count]');
  const startCounter = (el) => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    countTo(el, parseFloat(el.dataset.count), {
      from: parseFloat(el.dataset.from || 0),
      dec: parseInt(el.dataset.dec || 0, 10),
    });
  };

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
    counters.forEach(startCounter);
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));

    const cio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        // os números da fatura do hero esperam a fatura aparecer
        const delay = en.target.closest('.bill') && !reduce ? 1300 : 200;
        setTimeout(() => startCounter(en.target), delay);
        cio.unobserve(en.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => cio.observe(el));
  }

  /* ---------- Luz que segue o mouse nos cartões ---------- */
  document.querySelectorAll('.spot').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Simulador (calculado na página) ---------- */
  const DESCONTO = 0.20; // desconto máximo anunciado: até 20%
  const input = document.getElementById('calc-bill');
  const range = document.getElementById('calc-range');
  const form = document.getElementById('calc-form');
  const out = {
    monthly: document.getElementById('res-monthly'),
    yearly: document.getElementById('res-yearly'),
    before: document.getElementById('res-before'),
    after: document.getElementById('res-after'),
  };
  const big = document.querySelector('.result__big');

  function setRangeFill() {
    const p = ((range.value - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty('--p', `${p}%`);
  }

  function update(value) {
    const bill = Math.max(0, parseFloat(value) || 0);
    const monthly = bill * DESCONTO;
    out.monthly.textContent = fmt(monthly, 2);
    out.yearly.textContent = fmt(monthly * 12, 2);
    out.before.textContent = fmt(bill, 2);
    out.after.textContent = fmt(bill - monthly, 2);
    if (big && !reduce) {
      big.classList.remove('pop');
      void big.offsetWidth;
      big.classList.add('pop');
    }
  }

  if (input && range) {
    input.addEventListener('input', () => {
      range.value = Math.min(Math.max(input.value, range.min), range.max);
      setRangeFill();
      update(input.value);
    });
    range.addEventListener('input', () => {
      input.value = range.value;
      setRangeFill();
      update(range.value);
    });
    form.addEventListener('submit', (e) => e.preventDefault());
    setRangeFill();
    update(input.value);
  }

  /* ---------- Movimento reduzido: pausa animações SVG ---------- */
  if (reduce) {
    document.querySelectorAll('svg').forEach((s) => s.pauseAnimations && s.pauseAnimations());
  }
})();
