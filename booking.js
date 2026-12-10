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
const readableTime = new Intl.DateTimeFormat('ms-MY', {
  timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short',
});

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
  const pickupText = readableTime.format(malaysiaDate(pickup.value));
  const returnText = readableTime.format(malaysiaDate(returnTime.value));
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
  const whatsapp = new URL(sendLink.href);
  whatsapp.searchParams.set('text', message);
  sendLink.href = whatsapp.href;
  dialog.showModal();
});
