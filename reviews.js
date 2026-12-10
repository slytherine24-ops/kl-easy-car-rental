'use strict';

/** Kelajuan auto-tatal, kiri ke kanan (px sesaat). */
const AUTO_SPEED_PX_PER_SEC = 30;

const carousel = document.querySelector('.review-carousel');
const track = document.querySelector('.review-track');
const toggle = document.querySelector('.review-toggle');
const prev = document.querySelector('.review-prev');
const next = document.querySelector('.review-next');
const count = document.querySelector('.review-count');
const total = track.children.length;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let frame = null;
let pos = 0;
let lastTime = 0;
let userPaused = false;
let hovered = false;
let focused = false;

/** @returns {number} lebar satu kad termasuk jurang */
function stepSize() {
  const card = track.querySelector('.review-card');
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return card.getBoundingClientRect().width + gap;
}

/** Kemas kini kaunter: kedudukan kad pertama yang kelihatan. */
function updateCount() {
  const index = Math.min(total, Math.round(track.scrollLeft / stepSize()) + 1);
  count.textContent = `${index} / ${total}`;
}

/**
 * Tatal satu kad ke kiri (-1) atau kanan (1). Hujung kanan kembali ke awal.
 * @param {number} dir
 */
function move(dir) {
  const max = track.scrollWidth - track.clientWidth;
  const target = track.scrollLeft + dir * stepSize();
  track.scrollTo({ left: target > max ? 0 : Math.max(0, target), behavior: 'smooth' });
  pos = track.scrollLeft;
}

/** @returns {boolean} sama ada autoplay patut berjalan sekarang */
function shouldRun() {
  return !reducedMotion.matches && !userPaused && !hovered && !focused && !document.hidden;
}

/**
 * Satu bingkai auto-tatal. Kedudukan dikira sendiri supaya langkah kecil
 * (pecahan px) tidak hilang akibat pembundaran scrollLeft.
 * @param {number} now timestamp rAF (ms)
 */
function tick(now) {
  if (!shouldRun()) {
    frame = null;
    return;
  }
  const elapsed = lastTime ? (now - lastTime) / 1000 : 0;
  lastTime = now;
  if (Math.abs(track.scrollLeft - pos) > 1) pos = track.scrollLeft; // pengguna tatal sendiri
  const max = track.scrollWidth - track.clientWidth;
  pos += AUTO_SPEED_PX_PER_SEC * elapsed;
  if (pos >= max) pos = 0;
  track.scrollLeft = pos;
  frame = requestAnimationFrame(tick);
}

/** Mulakan atau henti auto-tatal mengikut keadaan semasa. */
function syncTimer() {
  if (shouldRun() && frame === null) {
    pos = track.scrollLeft;
    lastTime = 0;
    frame = requestAnimationFrame(tick);
  } else if (!shouldRun() && frame !== null) {
    cancelAnimationFrame(frame);
    frame = null;
  }
}

/** Kemas kini butang Autoplay; dilumpuhkan jika pengguna mahu kurang gerakan. */
function renderToggle() {
  const reduced = reducedMotion.matches;
  const autoOn = !reduced && !userPaused;
  toggle.hidden = reduced;
  toggle.textContent = autoOn ? 'Autoplay: Hidup' : 'Autoplay: Mati';
  toggle.setAttribute('aria-pressed', String(autoOn));
}

toggle.addEventListener('click', () => {
  userPaused = !userPaused;
  renderToggle();
  syncTimer();
});
prev.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));

// Fokus pada kawasan kad (bukan butang) menghentikan autoplay
track.addEventListener('focus', () => { focused = true; syncTimer(); });
track.addEventListener('blur', () => { focused = false; syncTimer(); });

track.addEventListener('scroll', updateCount, { passive: true });
carousel.addEventListener('pointerenter', () => { hovered = true; syncTimer(); });
carousel.addEventListener('pointerleave', () => { hovered = false; syncTimer(); });

document.addEventListener('visibilitychange', syncTimer);
reducedMotion.addEventListener('change', () => {
  renderToggle();
  syncTimer();
});

renderToggle();
updateCount();
syncTimer();
