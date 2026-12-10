// Browser check for the review slider. Needs Playwright:
//   PLAYWRIGHT_PATH=<folder containing playwright> node tests/reviews-slider.check.cjs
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
  await page.locator('.review-slider').scrollIntoViewIfNeeded();
  await page.mouse.move(5, 5);
  return { page, errors };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const count = (page) => page.locator('.review-count').innerText();

  // Desktop, motion allowed
  {
    const { page, errors } = await open(browser, { viewport: { width: 1400, height: 900 }, reducedMotion: 'no-preference' });
    const start = await count(page);
    await page.waitForTimeout(5300);
    check('autoplay advances', (await count(page)) !== start, `${start} -> ${await count(page)}`);
    const inertCount = await page.locator('.review-slide[inert]').count();
    check('only active slide reachable', inertCount === 154, `inert=${inertCount}`);
    check('live region off while autoplay on', (await page.locator('.review-slide-wrap').getAttribute('aria-live')) === 'off');
    const firstInOrder = await page.locator('.review-slider > *').first().getAttribute('class');
    check('autoplay control first in reading order', firstInOrder.includes('review-toggle'));
    await page.locator('.review-slider').hover();
    const held = await count(page);
    await page.waitForTimeout(5300);
    check('hover pauses autoplay', (await count(page)) === held);
    await page.mouse.move(5, 5);
    await page.locator('.review-toggle').click();
    await page.mouse.move(5, 5);
    const off = await count(page);
    await page.waitForTimeout(5300);
    check('toggle off stops autoplay', (await count(page)) === off);
    check('toggle label Mati', (await page.locator('.review-toggle').innerText()) === 'Autoplay: Mati');
    check('live region polite while paused', (await page.locator('.review-slide-wrap').getAttribute('aria-live')) === 'polite');
    const before = await count(page);
    const box = await page.locator('.review-slide-wrap').boundingBox();
    await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.mouse.move(5, 5);
    check('pointer swipe advances', (await count(page)) !== before, `${before} -> ${await count(page)}`);
    check('no page errors', errors.length === 0, errors.join('; '));
    await page.close();
  }

  // Reduced motion: control visible but disabled, no autoplay
  {
    const { page, errors } = await open(browser, { viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' });
    const start = await count(page);
    await page.waitForTimeout(5300);
    check('reduced motion: no autoplay', (await count(page)) === start);
    check('reduced motion: toggle visible', await page.locator('.review-toggle').isVisible());
    check('reduced motion: toggle disabled', await page.locator('.review-toggle').isDisabled());
    check('no page errors (reduced)', errors.length === 0, errors.join('; '));
    await page.close();
  }

  // Mobile 390px: card must fit and nav must not overflow
  {
    const { page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    const card = await page.locator('.review-slide.review-active, .review-slide').first().locator('.review-card').boundingBox();
    const navBox = await page.locator('.review-nav').boundingBox();
    const viewport = page.viewportSize().width;
    check('mobile: card within viewport', card && card.x >= 0 && card.x + card.width <= viewport + 1, card ? `x=${Math.round(card.x)} w=${Math.round(card.width)}` : 'no card');
    check('mobile: nav within viewport', navBox && navBox.x >= 0 && navBox.x + navBox.width <= viewport + 1, navBox ? `w=${Math.round(navBox.width)}` : 'no nav');
    await page.locator('.review-slider').screenshot({ path: path.join(__dirname, 'reviews-slider-mobile.png') });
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
