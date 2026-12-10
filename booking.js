'use strict';

if (typeof Pricing === 'undefined' || typeof whatsappUrl !== 'function') {
  throw new Error('config.js dan pricing.js mesti dimuatkan sebelum booking.js');
}

const form = document.querySelector('#booking-form');
const pickup = document.querySelector('#pickup');
const returnTime = document.querySelector('#return');
const vehicle = document.querySelector('#vehicle');
const dialog = document.querySelector('#booking-dialog');
const sendLink = document.querySelector('#send-whatsapp');
const malaysiaTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'short', timeStyle: 'short',
});
const readableDate = new Intl.DateTimeFormat('ms-MY', {
  timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium',
});
const klClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

for (const node of document.querySelectorAll('[data-rate-weekday]')) {
  node.textContent = `RM${Pricing.weekdayRate}`;
}

/**
 * @param {number} hour jam 0-23 (Malaysia)
 * @returns {string} label waktu Bahasa Malaysia: PG (pagi), PTG (petang), MLM (malam)
 */
function periodLabel(hour) {
  if (hour < 12) return 'PG';
  if (hour < 18) return 'PTG';
  return 'MLM';
}

/**
 * @param {Date} date
 * @returns {string} contoh: "11 Dis 2026, 11:54 MLM"
 */
function readableDateTime(date) {
  const parts = Object.fromEntries(klClock.formatToParts(date).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour);
  return `${readableDate.format(date)}, ${hour % 12 || 12}:${parts.minute} ${periodLabel(hour)}`;
}

/**
 * @param {Date} date
 * @returns {string} nilai datetime-local dalam masa Malaysia
 */
function localValue(date) {
  return malaysiaTime.format(date).replace(' ', 'T');
}

/**
 * @param {string} value nilai datetime-local (masa Malaysia)
 * @returns {Date}
 */
function malaysiaDate(value) {
  return new Date(`${value}+08:00`);
}

/** Kemas kini had tarikh: ambil tidak boleh lepas, pulang mesti selepas ambil. */
function updateLimits() {
  const now = localValue(new Date());
  pickup.min = now;
  returnTime.min = pickup.value ? localValue(new Date(malaysiaDate(pickup.value).getTime() + 60_000)) : now;
  returnTime.setCustomValidity(returnTime.value && pickup.value && returnTime.value <= pickup.value
    ? 'Tarikh dan masa pulang mesti selepas masa ambil.' : '');
}

updateLimits();
pickup.addEventListener('input', updateLimits);
returnTime.addEventListener('input', updateLimits);

for (const link of document.querySelectorAll('.select-car')) {
  link.addEventListener('click', () => {
    vehicle.value = link.dataset.car;
    if (pickup.value) {
      vehicle.focus({ preventScroll: true });
    } else {
      pickup.focus({ preventScroll: true });
    }
  });
}

/**
 * @param {{model: string, pickupText: string, returnText: string, days: number, estimateText: string}} details
 * @returns {string} mesej WhatsApp pra-isi
 */
function buildInquiry({ model, pickupText, returnText, days, estimateText }) {
  return [
    'Salam KL Easy Car Rental @ Nestville, saya nak semak kereta sewa.',
    '',
    `Kereta: ${model}`,
    `Ambil: ${pickupText}`,
    `Pulang: ${returnText}`,
    `Tempoh: ${days} hari`,
    `Anggaran: ${estimateText}`,
    '',
    'Boleh semak ketersediaan dan beritahu jumlah harga sewaan? Terima kasih.',
  ].join('\n');
}

/**
 * Buka ringkasan. Jika pelayar tiada dialog modal, buka WhatsApp terus.
 * @param {HTMLDialogElement} target
 * @param {HTMLAnchorElement} link pautan WhatsApp di dalam ringkasan
 */
function showSummary(target, link) {
  if (typeof target.showModal !== 'function') {
    window.open(link.href, '_blank', 'noopener');
    return;
  }
  if (!target.open) target.showModal();
}

/**
 * Hantar borang: kira anggaran, isi ringkasan, buka dialog.
 * @param {SubmitEvent} event
 */
form.addEventListener('submit', (event) => {
  event.preventDefault();
  updateLimits();
  if (!form.reportValidity()) return;

  const model = vehicle.selectedOptions[0].textContent;
  const pickupText = readableDateTime(malaysiaDate(pickup.value));
  const returnText = readableDateTime(malaysiaDate(returnTime.value));
  const estimate = Pricing.quote(malaysiaDate(pickup.value), malaysiaDate(returnTime.value));
  const estimateText = Pricing.describe(estimate);

  document.querySelector('#summary-car').textContent = model;
  document.querySelector('#summary-pickup').textContent = pickupText;
  document.querySelector('#summary-return').textContent = returnText;
  document.querySelector('#summary-days').textContent = `${estimate.days} hari`;
  document.querySelector('#summary-price').textContent = estimateText;

  sendLink.href = whatsappUrl(buildInquiry({
    model, pickupText, returnText, days: estimate.days, estimateText,
  }));
  showSummary(dialog, sendLink);
});
