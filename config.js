'use strict';

/**
 * Satu sumber untuk nombor WhatsApp dan mesej pertanyaan.
 * Tukar di sini sahaja.
 */
const SiteConfig = Object.freeze({
  whatsappNumber: '60148117695',
  whatsappDisplay: '014-811 7695',
  inquiryText: 'Salam, saya nak tanya tentang sewa kereta di KL Easy Car Rental @ Nestville. Boleh bantu?',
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
  link.href = whatsappUrl(link.dataset.waText || SiteConfig.inquiryText);
}

for (const node of document.querySelectorAll('[data-wa-display]')) {
  node.textContent = SiteConfig.whatsappDisplay;
}

// Rekod klik WhatsApp ke dataLayer (GTM/GA4) jika dipasang. Tiada kesan jika tidak.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-wa]');
  if (!link || !window.dataLayer) return;
  const place = link.closest('section[id]') || link.closest('header, footer');
  window.dataLayer.push({
    event: 'whatsapp_click',
    location: place ? (place.id || place.tagName.toLowerCase()) : 'other',
  });
});
