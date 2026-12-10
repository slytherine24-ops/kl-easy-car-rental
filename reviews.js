'use strict';

/** Masa antara langkah auto-tatal (ms). */
const AUTO_STEP_MS = 4000;

const carousel = document.querySelector('.review-carousel');
const track = document.querySelector('.review-track');
const toggle = document.querySelector('.review-toggle');
const prev = document.querySelector('.review-prev');
const next = document.querySelector('.review-next');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let timer = null;
let userPaused = false;
let hovered = false;
let focused = false;

/**
 * @returns {number} lebar satu langkah: kad pertama ditambah jurang
 */
function stepSize() {
  const card = track.firstElementChild;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return card ? card.offsetWidth + gap : track.clientWidth;
}

/**
 * Tatal satu langkah. Di hujung, kembali ke permulaan (atau sebaliknya).
 * @param {1 | -1} direction
 */
function move(direction) {
  const max = track.scrollWidth - track.clientWidth;
  if (direction > 0 && track.scrollLeft >= max - 2) {
    track.scrollTo({ left: 0, behavior: 'smooth' });
    return;
  }
  if (direction < 0 && track.scrollLeft <= 2) {
    track.scrollTo({ left: max, behavior: 'smooth' });
    return;
  }
  track.scrollBy({ left: direction * stepSize(), behavior: 'smooth' });
}

/** @returns {boolean} sama ada auto-tatal patut berjalan sekarang */
function shouldRun() {
  return !reducedMotion.matches && !userPaused && !hovered && !focused && !document.hidden;
}

/** Mulakan atau henti pemasa mengikut keadaan semasa. */
function syncTimer() {
  if (shouldRun() && timer === null) {
    timer = setInterval(() => move(1), AUTO_STEP_MS);
  } else if (!shouldRun() && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

/** Kemas kini butang Jeda/Main dan sembunyikannya jika pengguna mahu kurang gerakan. */
function renderToggle() {
  toggle.hidden = reducedMotion.matches;
  toggle.textContent = userPaused ? 'Main' : 'Jeda';
  toggle.setAttribute('aria-pressed', String(userPaused));
}

toggle.addEventListener('click', () => {
  userPaused = !userPaused;
  renderToggle();
  syncTimer();
});

prev.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));

carousel.addEventListener('pointerenter', () => {
  hovered = true;
  syncTimer();
});
carousel.addEventListener('pointerleave', () => {
  hovered = false;
  syncTimer();
});
carousel.addEventListener('focusin', () => {
  focused = true;
  syncTimer();
});
carousel.addEventListener('focusout', () => {
  focused = false;
  syncTimer();
});

document.addEventListener('visibilitychange', syncTimer);
reducedMotion.addEventListener('change', () => {
  renderToggle();
  syncTimer();
});

renderToggle();
syncTimer();
