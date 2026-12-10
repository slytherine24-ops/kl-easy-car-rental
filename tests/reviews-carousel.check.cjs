// Browser check for the review carousel. Needs Playwright:
//   PLAYWRIGHT_PATH=<folder containing playwright> node tests/reviews-carousel.check.cjs
'use strict';
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const PAGE = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures.push(name);
};

async function open(browser, options) {
  const page = await (await browser.newContext(options)).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE);
  await page.locator('.review-carousel').scrollIntoViewIfNeeded();
  await page.mouse.move(5, 5);
  return { page, errors };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const pos = (page) => page.locator('.review-track').evaluate((el) => Math.round(el.scrollLeft));

  // Desktop, motion allowed
  {
    const { page, errors } = await open(browser, { viewport: { width: 1400, height: 900 }, reducedMotion: 'no-preference' });
    const inner = await page.locator('.review-track').evaluate((el) => el.clientWidth - 4);
    const cardW = await page.locator('.review-track .review-card').first().evaluate((el) => el.getBoundingClientRect().width);
    check('desktop: 3 cards visible', Math.abs(cardW * 3 + 32 - inner) < 2, `card=${cardW.toFixed(1)} inner=${inner}`);
    const a = await pos(page);
    await page.waitForTimeout(1500);
    const b = await pos(page);
    check('autoplay scrolls continuously', b > a, `${a} -> ${b}`);
    await page.locator('.review-carousel').hover();
    const held = await pos(page);
    await page.waitForTimeout(1500);
    check('hover pauses autoplay', (await pos(page)) === held);
    await page.mouse.move(5, 5);
    await page.locator('.review-toggle').click();
    await page.mouse.move(5, 5);
    const off = await pos(page);
    await page.waitForTimeout(1500);
    check('toggle off stops autoplay', (await pos(page)) === off);
    check('toggle label Mati', (await page.locator('.review-toggle').innerText()) === 'Autoplay: Mati');
    await page.locator('.review-toggle').click();
    await page.mouse.move(5, 5);
    await page.locator('.review-next').click();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(700);
    const afterNext = await pos(page);
    check('next moves about one card', afterNext > 150, `pos=${afterNext}`);
    check('counter updates', (await page.locator('.review-count').innerText()) !== '1 / 155', await page.locator('.review-count').innerText());
    check('no page errors', errors.length === 0, errors.join('; '));
    await page.close();
  }

  // Reduced motion: control visible but disabled, no autoplay
  {
    const { page, errors } = await open(browser, { viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' });
    const start = await pos(page);
    await page.waitForTimeout(1500);
    check('reduced motion: no autoplay', (await pos(page)) === start);
    check('reduced motion: toggle hidden', !(await page.locator('.review-toggle').isVisible()));
    check('no page errors (reduced)', errors.length === 0, errors.join('; '));
    await page.close();
  }

  // Mobile 390px: card fits viewport
  {
    const { page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    await page.locator('.review-track').evaluate((el) => { el.scrollLeft = 0; });
    const card = await page.locator('.review-track .review-card').first().boundingBox();
    check('mobile: card within viewport', card.x >= 0 && card.x + card.width <= 391 && card.width > 300, `x=${Math.round(card.x)} w=${Math.round(card.width)}`);
    await page.locator('.review-carousel').screenshot({ path: path.join(__dirname, 'reviews-carousel-mobile.png') });
    check('mobile: no page errors', errors.length === 0, errors.join('; '));
    await page.close();
  }

  await browser.close();
  if (failures.length) {
    console.log(`\n${failures.length} failed`);
    process.exit(1);
  }
  console.log('\nall passed');
})().catch((e) => { console.error(e); process.exit(1); });
