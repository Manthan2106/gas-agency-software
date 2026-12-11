import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.E2E_BASE_URL || (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : 'http://127.0.0.1:5000');
const browser = await chromium.launch({ executablePath: '/repl/tools/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir('/tmp/montys-mobile-check', { recursive: true });
const errors = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function move(page, y, wait = 150) {
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), y);
  await pause(wait);
}

async function scene(page, selector) {
  return page.locator(selector).evaluate(node => ({
    start: node.parentElement.getBoundingClientRect().top + scrollY,
    range: node.parentElement.offsetHeight - node.offsetHeight,
    height: node.offsetHeight,
  }));
}

try {
  for (const viewport of [{ width: 375, height: 667 }, { width: 390, height: 844 }, { width: 414, height: 896 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    const mobile = viewport.width < 1000;
    const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelectorAll('.pin-spacer').length === 3);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${viewport.width}px has horizontal overflow`);

    const portal = await scene(page, '.monty-portal');
    await move(page, portal.start + portal.range * 0.8, mobile ? 200 : 1100);
    const open = await page.locator('.monty-portal__panel--left').evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m41);
    await move(page, portal.start, mobile ? 200 : 1100);
    const closed = await page.locator('.monty-portal__panel--left').evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m41);
    assert(open < -80 && Math.abs(closed) < 2, 'Portal must open and reverse on phone');

    for (const [selector, focusSelector, copySelector] of [
      ['.monty-sss', '.monty-sss__beat', '.monty-sss__copy'],
      ['.monty-grill', '.monty-grill__story', '.monty-grill__story'],
    ]) {
      const position = await scene(page, selector);
      for (const [progress, index] of [[0.07, 0], [0.60, 1], [0.995, 2], [0.07, 0]]) {
        await move(page, position.start + position.range * progress, mobile ? 200 : 1100);
        const opacity = await page.locator(focusSelector).nth(index).evaluate(node => Number(getComputedStyle(node).opacity));
        assert(opacity > 0.9, `${viewport.width}x${viewport.height} ${selector} frame ${index} opacity ${opacity}`);
        const bounds = await page.locator(copySelector).nth(index).evaluate(node => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom };
        });
        assert(bounds.top >= 60 && bounds.bottom <= viewport.height + 3, `${viewport.width}x${viewport.height} ${selector} text clipped: ${JSON.stringify(bounds)}`);
      }
      await move(page, position.start + position.range * 0.6, mobile ? 200 : 1100);
      await page.screenshot({ path: `/tmp/montys-mobile-check/${viewport.width}-${selector.slice(1)}.png` });
    }
    const gallery = page.locator('.circular-gallery');
    await gallery.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.circular-gallery')?.dataset.galleryMode === 'webgl');
    if (mobile && viewport.height > 500) {
      const before = await gallery.getAttribute('data-gallery-offset');
      await page.evaluate(() => window.scrollBy({ top: 90, behavior: 'instant' }));
      await pause(450);
      const after = await gallery.getAttribute('data-gallery-offset');
      assert.notEqual(before, after, 'Phone page scrolling must animate the gallery');
      const rect = await gallery.boundingBox();
      const client = await context.newCDPSession(page);
      const y = Math.max(100, Math.min(viewport.height - 50, rect.y + rect.height / 2));
      const x = viewport.width * 0.7;
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let step = 1; step <= 5; step++) {
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step * 22, y }] });
        await pause(20);
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await pause(200);
      assert.notEqual(after, await gallery.getAttribute('data-gallery-offset'), 'Phone horizontal swipe must move the photo track');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.querySelectorAll('.pin-spacer').length === 0);
    assert.equal(await page.locator('.monty-sss__beat, .monty-grill__item').count(), 6);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => document.querySelectorAll('.pin-spacer').length === 3);
    if (viewport.width === 390) {
      await move(page, 0);
      await page.setViewportSize({ width: 844, height: 390 });
      await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
      await pause(700);
      assert.equal(await page.locator('.pin-spacer').count(), 3, 'Rotation must retain all three scroll scenes');
      const rotated = await scene(page, '.monty-grill');
      await move(page, rotated.start + rotated.range * 0.6, 250);
      assert(await page.locator('.monty-grill__story').nth(1).evaluate(node => Number(getComputedStyle(node).opacity) > 0.9), 'Rotated phone must still animate');
      await page.setViewportSize(viewport);
      await pause(700);
      assert.equal(await page.locator('.pin-spacer').count(), 3, 'Portrait restoration must not duplicate pins');
    }
    await page.goto(`${origin}/menu`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('.pin-spacer').count(), 0, 'Navigation must clean up home pinning');
    console.log(`PASS animations ${viewport.width}x${viewport.height}: forward/reverse, text fit, reduced motion, cleanup`);
    await context.close();
  }

  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const mobile = viewport.width < 1000;
    const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/owner-demo`, { waitUntil: 'networkidle' });
    if (mobile) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('button', { name: 'Graph Analysis', exact: true }).click();
    await page.locator('[data-testid="traffic-graph-analysis"]').waitFor();
    await pause(600);
    assert.equal(await page.locator('.owner-graph-chart .recharts-wrapper').count(), 2);
    assert((await page.locator('.owner-graph-insights').innerText()).includes('308'));
    await page.getByRole('combobox', { name: 'Reporting period' }).selectOption('30');
    assert((await page.locator('.owner-graph-insights').innerText()).includes('1,163'));
    await page.getByText('View the daily chart data', { exact: true }).click();
    assert.equal(await page.locator('.owner-graphs table tbody tr').count(), 30);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Dashboard overflows horizontally');
    assert(await page.getByText('No website demo orders yet', { exact: true }).isVisible());
    const trafficChart = page.locator('.owner-graph-chart').first();
    await trafficChart.scrollIntoViewIfNeeded();
    if (mobile) {
      const bounds = await trafficChart.boundingBox();
      await page.touchscreen.tap(bounds.x + bounds.width * 0.55, bounds.y + bounds.height * 0.45);
    } else {
      await trafficChart.hover({ position: { x: 180, y: 120 } });
    }
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.owner-graph-chart .recharts-tooltip-wrapper')).visibility === 'visible');

    // Seed only this isolated test browser; do not alter workspace fixtures or user data.
    await page.evaluate(() => {
      const key = 'montys-operations-demo-v1';
      const state = JSON.parse(localStorage.getItem(key));
      const template = state.orders[0];
      const now = new Date().toISOString();
      const make = (id, status) => ({
        ...template, id, tokenNumber: id, source: 'website', orderType: 'pickup',
        status, createdAt: now, updatedAt: now, revision: 1,
        acceptedAt: status === 'COMPLETED' ? now : undefined,
        completedAt: status === 'COMPLETED' ? now : undefined,
        dataStatus: 'DEMO', verificationStatus: 'DEMO_WEBSITE',
        items: [{ menuItemId: 'MENU_ITEM_001', name: 'Chicken Smash Burger', quantity: 2, unitPrice: 320, subtotal: 640 }],
        total: 640, subtotal: 640, priority: 'normal',
      });
      state.orders.push(make('GRAPH-TEST-COMPLETE', 'COMPLETED'), make('GRAPH-TEST-PLACED', 'PLACED'));
      localStorage.setItem(key, JSON.stringify(state));
    });
    await page.reload({ waitUntil: 'networkidle' });
    if (mobile) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('button', { name: 'Graph Analysis', exact: true }).click();
    await pause(650);
    assert.equal(await page.locator('[data-testid="website-order-graphs"] .recharts-wrapper').count(), 2);
    assert((await page.locator('[data-testid="website-order-graphs"]').innerText()).includes('2 local website demo orders'));
    assert((await page.locator('[data-testid="website-order-graphs"]').innerText()).includes('2 completed demo units'));
    await page.screenshot({ path: `/tmp/montys-mobile-check/${viewport.width}-dashboard.png`, fullPage: true });
    console.log(`PASS dashboard ${viewport.width}px: navigation, 7/30-day graphs, source totals, empty/populated order graphs, no overflow`);
    await context.close();
  }
  assert.equal(errors.length, 0, `Browser exceptions: ${errors.join('; ')}`);
  console.log('PASS: all mobile animation and owner graph checks.');
} finally {
  await browser.close();
}