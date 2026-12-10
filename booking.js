'use strict';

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

function localValue(date) {
  return malaysiaTime.format(date).replace(' ', 'T');
}

function malaysiaDate(value) {
  return new Date(`${value}+08:00`);
}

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
    (pickup.value ? vehicle : pickup).focus({ preventScroll: true });
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  updateLimits();
  if (!form.reportValidity()) return;

  const model = vehicle.selectedOptions[0].textContent;
  const pickupText = readableDateTime(malaysiaDate(pickup.value));
  const returnText = readableDateTime(malaysiaDate(returnTime.value));
  document.querySelector('#summary-car').textContent = model;
  document.querySelector('#summary-pickup').textContent = pickupText;
  document.querySelector('#summary-return').textContent = returnText;

  const estimate = Pricing.quote(malaysiaDate(pickup.value), malaysiaDate(returnTime.value));
  const estimateText = Pricing.describe(estimate);
  document.querySelector('#summary-days').textContent = `${estimate.days} hari`;
  document.querySelector('#summary-price').textContent = estimateText;

  const message = [
    'Salam KL Easy Car Rental @ Nestville, saya nak semak kereta sewa.',
    '',
    `Kereta: ${model}`,
    `Ambil: ${pickupText}`,
    `Pulang: ${returnText}`,
    `Tempoh: ${estimate.days} hari`,
    `Anggaran: ${estimateText}`,
    '',
    'Boleh semak ketersediaan dan beritahu jumlah harga sewaan? Terima kasih.',
  ].join('\n');
  sendLink.href = whatsappUrl(message);
  dialog.showModal();
});
