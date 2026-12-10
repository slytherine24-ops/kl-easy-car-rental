import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

// pricing.js has no exports; run it in a sandbox and take the Pricing object.
const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '..', 'pricing.js'), 'utf8');
const Pricing = vm.runInNewContext(`${source}\nPricing;`);

/** @param {string} value local KL time, e.g. "2026-12-14T10:00" */
const kl = (value) => new Date(`${value}+08:00`);

test('weekday rate is RM110', () => {
  assert.equal(Pricing.weekdayRate, 110);
});

test('one day costs the weekday rate with no discount', () => {
  const q = Pricing.quote(kl('2026-12-14T10:00'), kl('2026-12-15T10:00'));
  assert.equal(q.days, 1);
  assert.equal(q.percent, 0);
  assert.equal(q.total, 110);
});

test('two days get no discount', () => {
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2026-12-16T00:00'));
  assert.equal(q.percent, 0);
  assert.equal(q.total, 220);
});

test('three weekday blocks get 5% off', () => {
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2026-12-17T00:00'));
  assert.equal(q.days, 3);
  assert.equal(q.percent, 5);
  assert.equal(q.total, 313.5);
  assert.equal(Pricing.describe(q), 'RM313.50 (diskaun 5%)');
});

test('Friday is a weekday; Saturday and Sunday use the weekend rate', () => {
  // Fri 110 + Sat 120 + Sun 120 = 350, less 5%
  const q = Pricing.quote(kl('2026-12-11T00:00'), kl('2026-12-14T00:00'));
  assert.equal(q.base, 350);
  assert.equal(q.total, 332.5);
});

test('days 16-20 are RM65 each, less 35%', () => {
  // Days 1-15 (Mon 14 Dec to Mon 28 Dec): 11 weekdays x 110 + 4 weekend days x 120 = 1690
  // Day 16 (Tue 29 Dec): 65
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2026-12-30T00:00'));
  assert.equal(q.days, 16);
  assert.equal(q.percent, 35);
  assert.equal(q.base, 1755);
  assert.equal(q.total, 1140.75);
});

test('days 21 and up are RM40 each, less 45%', () => {
  // Days 1-15: 1690; days 16-20: 5 x 65 = 325; day 21 (Sun 3 Jan): 40
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2027-01-04T00:00'));
  assert.equal(q.days, 21);
  assert.equal(q.percent, 45);
  assert.equal(q.base, 2055);
  assert.equal(q.total, 1130.25);
});

test('six days get 15% off', () => {
  // Mon-Fri 5 x 110 + Sat 120 = 670, less 15%
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2026-12-20T00:00'));
  assert.equal(q.days, 6);
  assert.equal(q.percent, 15);
  assert.equal(q.total, 569.5);
});

test('a partial day rounds up to a full day', () => {
  const q = Pricing.quote(kl('2026-12-14T10:00'), kl('2026-12-15T10:01'));
  assert.equal(q.days, 2);
  assert.equal(q.percent, 0);
});

test('30 days is still quoted, at 45% off', () => {
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2027-01-13T00:00'));
  assert.equal(q.days, 30);
  assert.equal(q.percent, 45);
  assert.notEqual(q.total, null);
});

test('more than 30 days needs a manual quote', () => {
  const q = Pricing.quote(kl('2026-12-14T00:00'), kl('2027-01-14T00:00'));
  assert.equal(q.days, 31);
  assert.equal(q.total, null);
  assert.equal(Pricing.describe(q), 'Sebut harga (lebih 30 hari)');
});

test('end before start still counts as one day', () => {
  assert.equal(Pricing.rentalDays(kl('2026-12-14T10:00'), kl('2026-12-14T09:00')), 1);
});
