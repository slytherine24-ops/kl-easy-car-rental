'use strict';

/** Masa antara slaid (ms). */
const SLIDE_MS = 5000;
/** Jarak minimum (px) untuk dikira sebagai leret. */
const SWIPE_MIN_PX = 50;

const wrap = document.querySelector('.review-slide-wrap');
const slides = document.querySelector('.review-slides');
const toggle = document.querySelector('.review-toggle');
const prev = document.querySelector('.review-prev');
const next = document.querySelector('.review-next');
const count = document.querySelector('.review-count');
const total = slides.children.length;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let index = 0;
let timer = null;
let userPaused = false;
let hovered = false;
let focused = false;

/**
 * Tunjuk slaid ke-k (bulat semula di hujung).
 * @param {number} k
 */
function go(k) {
  index = (k + total) % total;
  slides.style.transform = `translateX(-${index * 100}%)`;
  count.textContent = `${index + 1} / ${total}`;
  for (let j = 0; j < total; j += 1) {
    slides.children[j].toggleAttribute('inert', j !== index);
  }
  wrap.style.height = `${slides.children[index].offsetHeight}px`;
}

/** @returns {boolean} sama ada autoplay patut berjalan sekarang */
function shouldRun() {
  return !reducedMotion.matches && !userPaused && !hovered && !focused && !document.hidden;
}

/** Mulakan atau henti pemasa autoplay mengikut keadaan semasa. */
function syncTimer() {
  if (shouldRun() && timer === null) {
    timer = setInterval(() => go(index + 1), SLIDE_MS);
  } else if (!shouldRun() && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

/** Kemas kini butang Autoplay; dilumpuhkan jika pengguna mahu kurang gerakan. */
function renderToggle() {
  const reduced = reducedMotion.matches;
  const autoOn = !reduced && !userPaused;
  toggle.disabled = reduced;
  toggle.textContent = autoOn ? 'Autoplay: Hidup' : 'Autoplay: Mati';
  toggle.setAttribute('aria-pressed', String(autoOn));
  toggle.title = reduced ? 'Autoplay dimatikan kerana tetapan kurang gerakan pada peranti' : '';
  wrap.setAttribute('aria-live', autoOn ? 'off' : 'polite');
}

toggle.addEventListener('click', () => {
  userPaused = !userPaused;
  renderToggle();
  syncTimer();
});

prev.addEventListener('click', () => go(index - 1));
next.addEventListener('click', () => go(index + 1));

// Papan kekunci: anak panah bila fokus pada kawasan slaid
wrap.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') go(index - 1);
  if (event.key === 'ArrowRight') go(index + 1);
});
// Hanya fokus pada kawasan slaid (bukan butang) menghentikan autoplay
wrap.addEventListener('focus', () => { focused = true; syncTimer(); });
wrap.addEventListener('blur', () => { focused = false; syncTimer(); });

wrap.parentElement.addEventListener('pointerenter', () => { hovered = true; syncTimer(); });
wrap.parentElement.addEventListener('pointerleave', () => { hovered = false; syncTimer(); });

document.addEventListener('visibilitychange', syncTimer);
reducedMotion.addEventListener('change', () => {
  renderToggle();
  syncTimer();
});

let dragStartX = null;
wrap.addEventListener('pointerdown', (event) => { dragStartX = event.clientX; });
wrap.addEventListener('pointerup', (event) => {
  if (dragStartX === null) return;
  const dx = event.clientX - dragStartX;
  dragStartX = null;
  if (Math.abs(dx) > SWIPE_MIN_PX) go(index + (dx < 0 ? 1 : -1));
});
wrap.addEventListener('pointercancel', () => { dragStartX = null; });

window.addEventListener('resize', () => go(index));

go(0);
renderToggle();
syncTimer();
