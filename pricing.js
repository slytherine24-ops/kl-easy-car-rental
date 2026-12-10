'use strict';

/**
 * Struktur harga KL Easy Car Rental @ Nestville.
 * Kiraan: blok 24 jam dari masa ambil; baki masa dikira sebagai satu hari tambahan.
 */
const Pricing = (() => {
  /** @type {{weekday: number, weekend: number}} kadar asas sehari (RM) */
  const BASE_RATES = Object.freeze({ weekday: 110, weekend: 120 });

  /** Kadar sehari untuk hari 16–20 dan hari 21 ke atas (RM), menggantikan kadar biasa. */
  const DAY_RATE_16_20 = 65;
  const DAY_RATE_21_PLUS = 40;

  /** Diskaun mengikut tempoh sewa (hari), susunan menaik. */
  const DISCOUNT_TIERS = Object.freeze([
    { maxDays: 2, percent: 0 },
    { maxDays: 5, percent: 5 },
    { maxDays: 7, percent: 15 },
    { maxDays: 15, percent: 25 },
    { maxDays: 20, percent: 35 },
    { maxDays: 30, percent: 45 },
  ]);

  const DAY_MS = 24 * 60 * 60 * 1000;
  const KL_OFFSET_MS = 8 * 60 * 60 * 1000;
  const WEEKEND_DAYS = Object.freeze([0, 6]); // Ahad, Sabtu

  /**
   * @param {Date} start masa ambil
   * @param {Date} end masa pulang
   * @returns {number} bilangan hari (minimum 1)
   */
  function rentalDays(start, end) {
    const ms = end.getTime() - start.getTime();
    return Math.max(1, Math.ceil(ms / DAY_MS));
  }

  /**
   * @param {number} days
   * @returns {number | null} peratus diskaun, atau null jika perlu sebut harga
   */
  function discountPercent(days) {
    const tier = DISCOUNT_TIERS.find((item) => days <= item.maxDays);
    return tier ? tier.percent : null;
  }

  /**
   * @param {Date} start
   * @param {number} days
   * @returns {number} jumlah kadar asas sebelum diskaun (RM)
   */
  function sumBase(start, days) {
    let base = 0;
    for (let i = 0; i < days; i += 1) {
      const blockStart = new Date(start.getTime() + i * DAY_MS + KL_OFFSET_MS);
      const isWeekend = WEEKEND_DAYS.includes(blockStart.getUTCDay());
      base += dayRate(i + 1, isWeekend);
    }
    return base;
  }

  /**
   * @param {number} dayNo nombor hari sewa, bermula 1
   * @param {boolean} isWeekend
   * @returns {number} kadar sehari (RM)
   */
  function dayRate(dayNo, isWeekend) {
    if (dayNo > 20) return DAY_RATE_21_PLUS;
    if (dayNo > 15) return DAY_RATE_16_20;
    return isWeekend ? BASE_RATES.weekend : BASE_RATES.weekday;
  }

  /**
   * @param {number} value
   * @returns {number} dibundarkan kepada sen
   */
  function roundCents(value) {
    return Math.round(value * 100) / 100;
  }

  /**
   * @param {Date} start
   * @param {Date} end
   * @returns {{days: number, percent: number | null, base: number | null, total: number | null}}
   */
  function quote(start, end) {
    const days = rentalDays(start, end);
    const percent = discountPercent(days);
    if (percent === null) return { days, percent: null, base: null, total: null };
    const base = sumBase(start, days);
    return { days, percent, base, total: roundCents(base - (base * percent) / 100) };
  }

  /**
   * @param {{percent: number | null, total: number | null}} result
   * @returns {string} teks paparan untuk anggaran
   */
  function describe(result) {
    if (result.total === null) return 'Sebut harga (lebih 30 hari)';
    return `RM${result.total.toFixed(2)} (diskaun ${result.percent}%)`;
  }

  return Object.freeze({ quote, describe, rentalDays, weekdayRate: BASE_RATES.weekday });
})();
