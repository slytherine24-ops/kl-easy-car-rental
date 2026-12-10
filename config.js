'use strict';

/** Satu sumber untuk nombor WhatsApp. Tukar nombor di sini sahaja. */
const SiteConfig = Object.freeze({
  whatsappNumber: '60148117695',
  whatsappDisplay: '014-811 7695',
});

/**
 * @param {string} [text] mesej pra-isi
 * @returns {string} pautan wa.me
 */
function whatsappUrl(text) {
  const base = `https://wa.me/${SiteConfig.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

for (const link of document.querySelectorAll('a[data-wa]')) {
  link.href = whatsappUrl(link.dataset.waText);
}

for (const node of document.querySelectorAll('[data-wa-display]')) {
  node.textContent = SiteConfig.whatsappDisplay;
}
