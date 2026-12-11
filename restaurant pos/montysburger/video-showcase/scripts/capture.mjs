import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const config = JSON.parse(await readFile(new URL('../video.config.json', import.meta.url), 'utf8'));
const domain = process.env.REPLIT_DEV_DOMAIN;
const baseUrl = process.env.SHOWCASE_BASE_URL || (domain ? `https://${domain}` : 'http://127.0.0.1:5000');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/repl/tools/bin/chromium';
const captures = new URL('../captures/', import.meta.url);
const recordingDir = fileURLToPath(new URL('../captures/recordings/', import.meta.url));
await mkdir(captures, { recursive: true });
await mkdir(recordingDir, { recursive: true });

let browser;
const errors = [];
const manifest = [];
const actions = [];
const focusTargets = {};
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const pageStarts = new WeakMap();
const pageNames = new WeakMap();

// The recorder captures page pixels, not the system pointer. This small pointer
// is part of the capture only; the application's source code is unchanged.
function addCaptureCursor(context) {
  return context.addInitScript(() => {
    const attach = () => {
      if (document.getElementById('showcase-cursor')) return;
      const pointer = document.createElement('div');
      pointer.id = 'showcase-cursor';
      pointer.setAttribute('aria-hidden', 'true');
      pointer.style.cssText = 'position:fixed;left:-50px;top:-50px;width:28px;height:32px;pointer-events:none;z-index:2147483647;filter:drop-shadow(1px 2px 2px #0008);display:none';
      pointer.innerHTML = '<svg width="28" height="32" viewBox="0 0 28 32" xmlns="http://www.w3.org/2000/svg"><path d="M2 2V25L8.5 19.2L13 29L19 26L14 16.5H25Z" fill="#fff" stroke="#2B0B12" stroke-width="2" stroke-linejoin="round"/></svg>';
      document.body.append(pointer);
      document.addEventListener('mousemove', event => {
        pointer.style.left = `${event.clientX}px`;
        pointer.style.top = `${event.clientY}px`;
        pointer.style.display = 'block';
      }, { passive: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach, { once: true });
    else attach();
  });
}

async function clickRecorded(page, locator, id) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error(`Cannot focus ${id}: target has no visible bounds`);
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const from = {
    x: Math.max(40, Math.min(config.viewport.width - 40, point.x - 160)),
    y: Math.max(40, Math.min(config.viewport.height - 40, point.y + 92)),
  };
  const startedAt = Date.now();
  await page.evaluate(bounds => {
    document.getElementById('showcase-click-focus')?.remove();
    const glow = document.createElement('div');
    glow.id = 'showcase-click-focus';
    glow.setAttribute('aria-hidden', 'true');
    glow.style.cssText = `position:fixed;left:${bounds.x - 5}px;top:${bounds.y - 5}px;width:${bounds.width + 10}px;height:${bounds.height + 10}px;border:2px solid #EFBF4B;border-radius:9px;box-shadow:0 0 0 6px #EFBF4B26,0 0 24px #EFBF4B5c;pointer-events:none;z-index:2147483646;opacity:0;transition:opacity 200ms ease`;
    document.body.append(glow);
    requestAnimationFrame(() => { glow.style.opacity = '1'; });
  }, box);
  await page.mouse.move(from.x, from.y);
  await pause(160);
  for (let i = 1; i <= 12; i += 1) {
    const t = i / 12;
    const smooth = t * t * (3 - 2 * t);
    await page.mouse.move(from.x + (point.x - from.x) * smooth, from.y + (point.y - from.y) * smooth);
    await pause(42);
  }
  await pause(260);
  await locator.click();
  const clickedAt = Date.now();
  await pause(500);
  await page.evaluate(() => document.getElementById('showcase-click-focus')?.remove()).catch(() => {});
  actions.push({
    id,
    role: pageNames.get(page),
    startSeconds: Math.max(0, (startedAt - pageStarts.get(page)) / 1000),
    clickSeconds: (clickedAt - pageStarts.get(page)) / 1000,
    endSeconds: (Date.now() - pageStarts.get(page)) / 1000,
    target: box,
  });
  console.log(`RECORDED CLICK ${id}`);
}

async function shot(page, id, note = '') {
  await pause(500);
  const path = fileURLToPath(new URL(`${id}.png`, captures));
  await page.screenshot({ path, fullPage: false });
  manifest.push({ id, note, url: page.url() });
  console.log(`CAPTURED ${id}${note ? ` — ${note}` : ''}`);
}

function observe(page, role) {
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`${role}: ${message.text()}`);
  });
  page.on('pageerror', error => errors.push(`${role}: ${error.message}`));
}

async function open(page, path) {
  const response = await page.goto(new URL(path, baseUrl).href, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  if (!response || response.status() >= 400) throw new Error(`${path} returned ${response?.status()}`);
}

async function managerCard(page, token, label) {
  const card = page.locator(`.ops-board-column[aria-label="${label} orders"] .ops-order-card`).filter({ hasText: token }).first();
  await card.waitFor({ state: 'visible', timeout: 12_000 });
  return card;
}

async function kitchenCard(page, token, label) {
  const card = page.locator(`.kds-column[aria-label="${label} orders"] .kds-card`).filter({ hasText: token }).first();
  await card.waitFor({ state: 'visible', timeout: 12_000 });
  return card;
}

try {
  browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({
    viewport: config.viewport,
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    colorScheme: 'light',
    recordVideo: { dir: recordingDir, size: config.viewport },
  });
  await addCaptureCursor(context);

  const manager = await context.newPage();
  pageStarts.set(manager, Date.now()); pageNames.set(manager, 'Manager');
  const owner = await context.newPage();
  pageStarts.set(owner, Date.now()); pageNames.set(owner, 'Owner');
  const customer = await context.newPage();
  pageStarts.set(customer, Date.now()); pageNames.set(customer, 'Customer');
  const kitchen = await context.newPage();
  pageStarts.set(kitchen, Date.now()); pageNames.set(kitchen, 'Kitchen');
  for (const [page, name] of [[manager, 'Manager'], [owner, 'Owner'], [customer, 'Customer'], [kitchen, 'Kitchen']]) observe(page, name);
  manager.on('dialog', dialog => void dialog.accept());

  await open(manager, '/manager-demo?demo=1');
  await manager.getByRole('button', { name: /Reset Demo/i }).click();
  await manager.getByRole('heading', { name: 'Operations' }).waitFor();
  await open(owner, '/owner-demo?demo=1');
  await owner.getByRole('heading', { name: 'Overview' }).waitFor();

  await open(customer, '/?demo=1');
  await customer.locator('.home-hero').waitFor({ state: 'visible' });
  await shot(customer, '01-hero', 'Homepage hero');
  await customer.evaluate(() => window.scrollTo({ top: Math.round(document.body.scrollHeight * 0.38), behavior: 'instant' }));
  await pause(900);
  await shot(customer, '02-home-story', 'Homepage brand story');

  await open(customer, '/menu?demo=1');
  await customer.locator('.product-card').first().waitFor({ state: 'visible' });
  await shot(customer, '03-menu', 'Menu categories and products');
  let card = customer.locator('.product-card').filter({ hasText: config.demo.item }).first();
  if (await card.count() === 0) card = customer.locator('.product-card').first();
  const itemName = (await card.locator('.product-title-link h3').innerText()).trim();
  await card.locator('.product-title-link').click();
  await customer.locator('.detail-copy h1').waitFor({ state: 'visible' });
  await shot(customer, '04-product', itemName);
  await clickRecorded(customer, customer.locator('.detail-actions').getByRole('button', { name: /Add to cart/i }), 'add-to-cart');
  await customer.locator('.header-cart').click();
  await customer.getByRole('heading', { name: 'THE CART.' }).waitFor();
  await customer.getByRole('button', { name: new RegExp(`Increase ${itemName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} quantity`) }).click();
  await shot(customer, '05-cart', 'Quantity 2 and updated totals');
  await clickRecorded(customer, customer.getByRole('button', { name: /Continue to checkout/i }), 'checkout');
  await customer.getByRole('heading', { name: 'DEMO CHECKOUT.' }).waitFor();
  await customer.locator('input[placeholder="Guest"]').fill(config.demo.customerName);
  await customer.locator('textarea[placeholder="Anything the kitchen should know?"]').fill(config.demo.orderNote);
  await customer.getByRole('radio', { name: /Pickup/ }).check();
  await shot(customer, '06-checkout', 'Pickup checkout');
  await clickRecorded(customer, customer.getByRole('button', { name: /Place order/i }), 'place-order');
  await customer.waitForURL(/\/order\//);
  await customer.locator('.order-tracking-hero').waitFor();
  const token = (await customer.locator('.order-token').innerText()).trim();
  const orderId = decodeURIComponent(new URL(customer.url()).pathname.split('/').at(-1) || '');
  await shot(customer, '07-tracking', `${orderId} · ${token}`);

  const placed = await managerCard(manager, token, 'NEEDS ACCEPTANCE');
  await placed.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  focusTargets['08-manager-live'] = await placed.boundingBox();
  await shot(manager, '08-manager-live', `New website order ${token}`);
  await clickRecorded(manager, placed.getByRole('button', { name: /Accept order/i }), 'accept-order');
  await managerCard(manager, token, 'ACCEPTED');
  await customer.getByText('Order accepted. The kitchen will start shortly.', { exact: true }).waitFor();
  await shot(customer, '09-customer-accepted', 'Customer accepted status');

  await open(kitchen, '/kitchen-demo?demo=1');
  const accepted = await kitchenCard(kitchen, token, 'ACCEPTED');
  await accepted.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  focusTargets['10-kitchen-accepted'] = await accepted.boundingBox();
  await shot(kitchen, '10-kitchen-accepted', 'Order appears automatically');
  await clickRecorded(kitchen, accepted.getByRole('button', { name: /START PREPARATION/i }), 'start-preparation');
  await kitchenCard(kitchen, token, 'PREPARING');
  await shot(kitchen, '11-kitchen-preparing', 'Preparation started');
  await customer.getByText('Your order is being prepared.', { exact: true }).waitFor();
  await shot(customer, '12-customer-preparing', 'Customer sees preparing');

  const preparing = await kitchenCard(kitchen, token, 'PREPARING');
  await preparing.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await shot(kitchen, '13-kitchen-ready-before', 'Preparation before the ready action');
  await clickRecorded(kitchen, preparing.getByRole('button', { name: /MARK READY/i }), 'mark-ready');
  await kitchenCard(kitchen, token, 'READY');
  await shot(kitchen, '13-kitchen-ready', 'Ready in kitchen');
  await customer.getByRole('heading', { name: 'ORDER READY' }).waitFor();
  await customer.locator('.order-ready-toast').waitFor();
  await shot(customer, '14-customer-ready', 'Ready toast and progress');

  const ready = await managerCard(manager, token, 'READY');
  await ready.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await shot(manager, '15-manager-completed-before', 'Ready order before Manager completion');
  await clickRecorded(manager, ready.getByRole('button', { name: /Mark Completed/i }), 'complete-order');
  await customer.getByRole('heading', { name: 'ORDER COMPLETED' }).waitFor();
  await manager.getByRole('button', { name: /^Orders/ }).click();
  const managerHistory = manager.locator('.ops-list-row').filter({ hasText: token });
  await managerHistory.waitFor({ state: 'visible', timeout: 12_000 });
  await managerHistory.scrollIntoViewIfNeeded();
  await shot(manager, '15-manager-completed', 'Completed order in Manager history');
  await kitchen.getByRole('button', { name: /History/ }).click();
  const kitchenHistory = kitchen.locator('.ops-list-row').filter({ hasText: token });
  await kitchenHistory.waitFor({ state: 'visible', timeout: 12_000 });
  await kitchenHistory.scrollIntoViewIfNeeded();
  await shot(kitchen, '16-kitchen-completed', 'Completed order in Kitchen history');
  await shot(customer, '17-completed', 'Completed customer journey');

  await owner.reload({ waitUntil: 'domcontentloaded' });
  await owner.getByRole('heading', { name: 'Overview' }).waitFor();
  await owner.locator('.dash-order-stat-strip').scrollIntoViewIfNeeded();
  await shot(owner, '18-owner-overview', 'Updated demo metrics');
  const products = owner.locator('.dash-website-products');
  await products.scrollIntoViewIfNeeded();
  await shot(owner, '19-owner-products', 'Product performance');

  await manager.getByRole('button', { name: 'Menu Availability' }).click();
  const row = manager.locator('.ops-list-row').filter({ hasText: itemName }).first();
  await row.scrollIntoViewIfNeeded();
  const toggle = row.locator('button');
  await shot(manager, '20-availability-manager-before', `${itemName} available before the toggle`);
  if (await toggle.getAttribute('aria-pressed') === 'true') await clickRecorded(manager, toggle, 'mark-unavailable');
  await shot(manager, '20-availability-manager', `${itemName} unavailable`);
  await open(customer, '/menu?demo=1');
  await customer.locator('.product-card').first().waitFor();
  await customer.locator('.product-card').filter({ hasText: itemName }).first().scrollIntoViewIfNeeded();
  await shot(customer, '21-availability-customer', 'Unavailable customer state');

  await manager.getByRole('button', { name: /^Orders/ }).click();
  await manager.locator('.ops-list-row').filter({ hasText: token }).waitFor();
  await manager.reload({ waitUntil: 'domcontentloaded' });
  await manager.getByRole('button', { name: /^Orders/ }).click();
  await manager.locator('.ops-list-row').filter({ hasText: token }).waitFor();
  await shot(manager, '22-persistence', 'Completed order after refresh');
  await open(customer, '/?demo=1');
  await customer.locator('.home-hero').waitFor();
  await shot(customer, '23-final', 'Closing brand image');

  const pages = { Manager: manager, Owner: owner, Customer: customer, Kitchen: kitchen };
  await context.close();
  const videos = Object.fromEntries(await Promise.all(Object.entries(pages).map(async ([role, page]) => [role, await page.video().path()])));
  await writeFile(new URL('../captures/manifest.json', import.meta.url), JSON.stringify({ generatedAt: new Date().toISOString(), itemName, orderId, token, captures: manifest, actions, focusTargets, videos, consoleErrors: errors }, null, 2));
  if (errors.length) throw new Error(`Browser errors detected:\n${errors.join('\n')}`);
  console.log(`Capture complete: ${manifest.length} scenes, ${itemName}, ${token}`);
} finally {
  await browser?.close();
}