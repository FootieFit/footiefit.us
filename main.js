/* Footie Fit v2 — main.js */

// Mobile nav toggle
(function () {
  const btn = document.getElementById('mobileToggle');
  const nav = document.getElementById('mobileNav');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    btn.classList.toggle('active', isOpen);
    btn.setAttribute('aria-expanded', isOpen);
    nav.setAttribute('aria-hidden', !isOpen);
  });

  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      btn.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
      nav.setAttribute('aria-hidden', 'true');
    });
  });
})();

// Preselect the training interest when a button names one
document.querySelectorAll('[data-interest]').forEach(link => {
  link.addEventListener('click', () => {
    const select = document.getElementById('trainingInterest');
    if (select) select.value = link.dataset.interest;
  });
});

// Analytics helper: sends a GA4 event if the Google tag is loaded. Never send names, emails, or phone numbers.
function ffTrack(name, params) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  } catch (err) { /* analytics must never break the page */ }
}

// Contact form — submit via Web3Forms then show confirmation
(function () {
  const form = document.getElementById('contactForm');
  if (!form) return;
  const FF_APP = 'https://script.google.com/macros/s/AKfycbwghWGew2Mji2GwRFoDnXaTgbJrudFevzYrbg-BaHummQo-bqG4FK6cl8SWUf5hAPM/exec';
  const formRef = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); // Trying again never adds the lead twice.

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = form.querySelector('.form-submit');
    const originalText = btn.textContent;
    btn.textContent = 'Sending...';
    btn.disabled = true;

    const formData = new FormData(form);

    // The form goes to our inbox and straight to the Sales list in the app. One arriving is enough.
    const lead = {};
    formData.forEach((v, k) => { if (k !== 'access_key' && k !== 'redirect') lead[k] = String(v); });
    lead.ref = formRef;
    const toInbox = fetch('https://api.web3forms.com/submit', { method: 'POST', body: formData, keepalive: true })
      .then(res => res.json()).then(d => !!d.success);
    const toApp = fetch(FF_APP, { method: 'POST', body: JSON.stringify({ name: 'webLead', args: lead }), keepalive: true })
      .then(res => res.json()).then(d => !!(d.value && d.value.ok));
    let networkDown = 0;
    const either = new Promise(resolve => {
      let left = 2;
      [toInbox, toApp].forEach(p => p.catch(() => { networkDown++; return false; }).then(ok => { if (ok) resolve({ success: true }); else if (--left === 0) resolve({ success: false }); }));
    });

    either.then(data => {
      if (!data.success && networkDown === 2) throw new Error('network');
      if (data.success) {
        const subjectEl = form.querySelector('input[name="subject"]');
        const trainingEl = form.querySelector('[name="training"]');
        ffTrack('generate_lead', {
          form_name: subjectEl ? subjectEl.value : 'Contact form',
          training_interest: trainingEl && trainingEl.value ? trainingEl.value : '(none)',
          page_path: window.location.pathname
        });
        // Meta Pixel lead event (no personal info sent)
        try { if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: 'SAS Free Trial' }); } catch (err) {}
        form.reset();
        const successEl = form.parentElement.querySelector('.form-success');
        if (successEl) {
          form.hidden = true;
          successEl.hidden = false;
        } else {
          btn.textContent = 'Message Sent!';
          btn.style.background = '#1e4d30';
          btn.style.cursor = 'default';
        }
      } else {
        ffTrack('form_error', { page_path: window.location.pathname, reason: 'web3forms_rejected' });
        btn.textContent = 'Error — Try Again';
        btn.disabled = false;
      }
    })
    .catch(() => {
      ffTrack('form_error', { page_path: window.location.pathname, reason: 'network' });
      btn.textContent = 'Error — Try Again';
      btn.disabled = false;
    });
  });
})();

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href === '#') return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Track booking/contact button clicks (jumps to the on-page form) and email/phone link clicks
document.addEventListener('click', function (e) {
  const link = e.target.closest ? e.target.closest('a') : null;
  if (!link) return;
  const href = link.getAttribute('href') || '';
  const label = (link.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (href === '#book' || href === '#contact') {
    ffTrack('cta_click', { cta_text: label, cta_target: href, page_path: window.location.pathname });
  } else if (href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) {
    ffTrack('contact_click', { method: href.indexOf('tel:') === 0 ? 'phone' : 'email', page_path: window.location.pathname });
  }
}, true);

// Google reviews: new random order each visit, arrows or swipe, "Read more" on long ones
(function () {
  const root = document.querySelector('[data-reviews]');
  if (!root) return;
  const track = root.querySelector('.review-track');
  const nav = root.querySelector('.review-nav');
  const count = root.querySelector('.review-count');
  const cards = [...track.children];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  track.append(...cards);
  track.scrollLeft = 0;

  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const perView = () => Math.max(1, Math.round(track.clientWidth / step()));
  const index = () => Math.round(track.scrollLeft / step());

  function markLong() {
    cards.forEach(card => {
      const quote = card.querySelector('blockquote');
      let btn = card.querySelector('button');
      if (card.classList.contains('is-open')) return;
      card.classList.add('is-long');
      const long = quote.scrollHeight > quote.clientHeight + 4;
      card.classList.toggle('is-long', long);
      if (long && !btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Read more';
        btn.setAttribute('aria-expanded', 'false');
        btn.addEventListener('click', () => {
          const open = card.classList.toggle('is-open');
          btn.textContent = open ? 'Read less' : 'Read more';
          btn.setAttribute('aria-expanded', open);
        });
        card.querySelector('figcaption').append(btn);
      }
      if (btn) btn.hidden = !long;
    });
  }
  function update() {
    const first = index() + 1;
    const last = Math.min(cards.length, first + perView() - 1);
    count.textContent = (first === last ? first : first + '\u2013' + last) + ' of ' + cards.length;
  }
  nav.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const max = cards.length - perView();
    let to = index() + Number(btn.dataset.dir) * perView();
    if (to > max) to = index() >= max ? 0 : max;
    if (to < 0) to = index() <= 0 ? max : 0;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: to * step(), behavior: still ? 'auto' : 'smooth' });
  });
  let timer;
  track.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(update, 100); }, { passive: true });
  window.addEventListener('resize', () => { markLong(); update(); });
  nav.hidden = false;
  markLong();
  update();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(markLong);
})();

// Background videos: load near the screen, pause off screen, and stay on the still image
// for visitors who prefer reduced motion or save data (they can still press play)
document.querySelectorAll('[data-video]').forEach(box => {
  const video = box.querySelector('video');
  const btn = box.querySelector('.video-toggle');
  const conn = navigator.connection || {};
  let wanted = !(window.matchMedia('(prefers-reduced-motion: reduce)').matches || conn.saveData);
  video.muted = true;

  function play() {
    if (!video.src) {
      const phone = video.dataset.srcPhone && window.matchMedia('(max-width: 860px)').matches;
      video.src = phone ? video.dataset.srcPhone : video.dataset.src;
    }
    const started = video.play();
    if (started) started.catch(() => {}); // blocked autoplay: the still image and play button remain
  }
  function show() {
    const on = !video.paused;
    box.classList.toggle('is-playing', on);
    btn.setAttribute('aria-label', on ? 'Pause background video' : 'Play background video');
  }
  video.addEventListener('playing', () => { box.classList.add('has-video'); show(); });
  video.addEventListener('pause', show);
  btn.addEventListener('click', () => {
    wanted = video.paused;
    if (wanted) play(); else video.pause();
  });
  btn.hidden = false;
  if (!('IntersectionObserver' in window)) { if (wanted) play(); return; }
  new IntersectionObserver(entries => {
    const seen = entries[entries.length - 1].isIntersecting;
    if (seen && wanted) play(); else if (!seen) video.pause();
  }, { rootMargin: '100px 0px' }).observe(box);
});
