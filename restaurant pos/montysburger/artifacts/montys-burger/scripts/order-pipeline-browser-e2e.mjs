import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const domain = process.env.REPLIT_DEV_DOMAIN;
const baseUrl = process.env.E2E_BASE_URL || (domain ? `https://${domain}` : 'http://127.0.0.1:5000');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/repl/tools/bin/chromium';
const timeout = 9_000;
const results = [];
const consoleErrors = [];
const data = { orderId: '', token: '', itemName: '', quantity: 2, total: 0 };
let browser;
let context;
let customer;
let manager;
let kitchen;
let owner;
let mainFlowReachedCompletion = false;
let ownerBaseline = {};

function assertIncludes(actual, expected, label = 'text') {
  assert.ok(String(actual).includes(expected), `${label} did not include "${expected}". Actual: ${actual}`);
}

function amount(text) {
  const value = Number(String(text).replace(/[^\d.]/g, ''));
  assert.ok(Number.isFinite(value), `Could not read amount from "${text}"`);
  return value;
}

function observe(page, name) {
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(`${name}: ${message.text()}`);
  });
  page.on('pageerror', error => consoleErrors.push(`${name}: ${error.message}`));
}

async function step(section, name, action) {
  try {
    const detail = await action();
    results.push({ section, name, status: 'PASS', detail: detail ? String(detail) : '' });
    console.log(`PASS [${section}] ${name}${detail ? ` — ${detail}` : ''}`);
    return { ok: true, detail };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    results.push({ section, name, status: 'FAIL', detail });
    console.error(`FAIL [${section}] ${name} — ${detail}`);
    return { ok: false, detail };
  }
}

async function openRole(page, path, name) {
  const response = await page.goto(new URL(path, baseUrl).href, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  assert.ok(response && response.status() < 400, `${name} returned HTTP ${response?.status()}`);
}

async function ownerMetric(label) {
  const strip = owner.locator('.dash-order-stat-strip');
  await strip.scrollIntoViewIfNeeded();
  const card = strip.locator('.dash-stat-card').filter({
    has: owner.getByText(label, { exact: true }),
  }).first();
  await card.waitFor({ state: 'visible', timeout });
  return card.locator('strong').innerText();
}

async function openOwnerOverview() {
  await owner.getByRole('heading', { name: 'Your business at a glance' }).waitFor({ state: 'visible', timeout });
  await owner.locator('.ods-home-card').filter({ hasText: 'Dashboard' }).click();
  await owner.getByRole('heading', { name: 'Overview' }).waitFor({ state: 'visible', timeout });
}

async function managerCard(token, column = '.ops-board-column') {
  const card = manager.locator(`${column} .ops-order-card`).filter({ hasText: token }).first();
  await card.waitFor({ state: 'visible', timeout });
  return card;
}

async function kitchenCard(token, column = '.kds-column') {
  const card = kitchen.locator(`${column} .kds-card`).filter({ hasText: token }).first();
  await card.waitFor({ state: 'visible', timeout });
  return card;
}

async function launch() {
  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  manager = await context.newPage();
  observe(manager, 'Manager');
  manager.on('dialog', dialog => { void dialog.accept(); });
  await openRole(manager, '/manager-demo?demo=1', 'Manager');
}

async function runMainPipeline() {
  await step('Main Pipeline', '1. Reset demo state', async () => {
    await manager.getByRole('button', { name: /Reset Demo/i }).click();
    await manager.getByRole('heading', { name: 'Operations' }).waitFor({ state: 'visible', timeout });
    return 'Manager reset completed';
  });

  owner = await context.newPage();
  observe(owner, 'Owner');
  await step('Main Pipeline', '2. Open Owner tab and record baseline metrics', async () => {
    await openRole(owner, '/owner-demo?demo=1', 'Owner');
    await openOwnerOverview();
    ownerBaseline.websiteOrders = amount(await ownerMetric('Website orders'));
    ownerBaseline.completed = amount(await ownerMetric('Completed'));
    ownerBaseline.completedDemoValue = amount(await ownerMetric('Completed demo value'));
    return JSON.stringify(ownerBaseline);
  });

  customer = await context.newPage();
  observe(customer, 'Customer');
  await step('Main Pipeline', '3. Open customer site and browse a menu.json item', async () => {
    await openRole(customer, '/menu?demo=1', 'Customer menu');
    await customer.locator('.product-card').first().waitFor({ state: 'visible', timeout });
    const cards = await customer.locator('.product-card').all();
    for (const card of cards) {
      const add = card.locator('.menu-add-to-cart');
      if (!(await add.isDisabled())) {
        data.itemName = (await card.locator('.product-title-link h3').innerText()).trim();
        await card.locator('.product-title-link').click();
        await customer.locator('.detail-copy h1').filter({ hasText: data.itemName }).waitFor({ state: 'visible', timeout });
        return data.itemName;
      }
    }
    throw new Error('No available menu item was rendered');
  });

  let unitPrice = 0;
  await step('Main Pipeline', '4. Read menu price and click Add to cart', async () => {
    assert.ok(data.itemName, 'Menu item selection failed');
    unitPrice = amount(await customer.locator('.detail-actions > strong').innerText());
    await customer.locator('.detail-actions').getByRole('button', { name: /Add to cart/i }).click();
    return `${data.itemName} · ${unitPrice}`;
  });

  await step('Main Pipeline', '5. Verify the cart count visibly updates', async () => {
    await customer.locator('.header-cart').waitFor({ state: 'visible', timeout });
    assertIncludes(await customer.locator('.header-cart').innerText(), '1', 'Cart link');
  });

  await step('Main Pipeline', '6. Open cart', async () => {
    await customer.locator('.header-cart').click();
    await customer.getByRole('heading', { name: 'THE CART.' }).waitFor({ state: 'visible', timeout });
  });

  await step('Main Pipeline', '7. Change quantity and verify subtotal and total', async () => {
    assert.equal(amount(await customer.locator('.order-line-subtotal').innerText()), unitPrice);
    await customer.getByRole('button', { name: `Increase ${data.itemName} quantity` }).click();
    const quantity = Number(await customer.locator('.order-quantity-control span').innerText());
    const subtotal = amount(await customer.locator('.order-line-subtotal').innerText());
    const total = amount(await customer.locator('.order-summary-row').filter({ hasText: 'Subtotal' }).locator('strong').innerText());
    assert.equal(quantity, 2);
    assert.equal(subtotal, unitPrice * 2);
    assert.equal(total, unitPrice * 2);
    data.total = total;
    return `quantity=${quantity}; subtotal=${subtotal}; total=${total}`;
  });

  await step('Main Pipeline', '8. Proceed to website checkout', async () => {
    await customer.getByRole('button', { name: /Continue to checkout/i }).click();
    await customer.getByRole('heading', { name: 'DEMO CHECKOUT.' }).waitFor({ state: 'visible', timeout });
  });

  await step('Main Pipeline', '9. Place a pickup order', async () => {
    await customer.locator('input[placeholder="Guest"]').fill('Browser QA Guest');
    await customer.locator('textarea[placeholder="Anything the kitchen should know?"]').fill('Browser QA kitchen note');
    await customer.getByRole('radio', { name: /Pickup/ }).check();
    await customer.getByRole('button', { name: /Place order/i }).click();
    await customer.waitForURL(/\/order\//, { timeout });
    const url = new URL(customer.url());
    data.orderId = decodeURIComponent(url.pathname.split('/').at(-1) || '');
    assert.ok(data.orderId.startsWith('ORD-DEMO-'), `Unexpected order id: ${data.orderId}`);
    return data.orderId;
  });

  await step('Main Pipeline', '10. Verify the actual order-tracking UI opens', async () => {
    await customer.locator('.order-tracking-hero').waitFor({ state: 'visible', timeout });
    assertIncludes(await customer.locator('.order-tracking-hero').innerText(), 'Your order has been received');
  });

  await step('Main Pipeline', '11. Capture generated order ID and token', async () => {
    data.token = (await customer.locator('.order-token').innerText()).trim();
    assert.ok(data.orderId && data.token, 'Order ID or token is missing');
    return `ID=${data.orderId}; token=${data.token}`;
  });

  await step('Main Pipeline', '12. Verify customer status is PLACED / ORDER RECEIVED', async () => {
    assertIncludes(await customer.locator('.order-tracking-hero').innerText(), 'Your order has been received');
    assert.equal(await customer.locator('.order-progress li').first().getAttribute('class').then(value => value?.includes('is-current')), true);
  });

  await step('Main Pipeline', '13. Keep Manager tab open on the order board', async () => {
    assertIncludes(manager.url(), '/manager-demo?demo=1');
    await manager.locator('.ops-board-column[aria-label="NEEDS ACCEPTANCE orders"]').waitFor({ state: 'visible', timeout });
  });

  await step('Main Pipeline', '14. Verify order appears in Manager without manual refresh', async () => {
    await managerCard(data.token, '.ops-board-column[aria-label="NEEDS ACCEPTANCE orders"]');
  });

  await step('Main Pipeline', '15. Verify token, items, quantity, total, and Website source', async () => {
    const card = await managerCard(data.token, '.ops-board-column[aria-label="NEEDS ACCEPTANCE orders"]');
    const text = await card.innerText();
    for (const expected of [data.token, data.itemName, '2 ×', 'Website']) assertIncludes(text, expected, 'Manager order card');
    assert.equal(amount(await card.locator('.ops-order-total strong').innerText()), data.total);
    assertIncludes(text, 'PLACED');
  });

  kitchen = await context.newPage();
  observe(kitchen, 'Kitchen');
  await step('Live Cross-Tab Sync', 'Kitchen does not show a PLACED order before Manager acceptance', async () => {
    await openRole(kitchen, '/kitchen-demo?demo=1', 'Kitchen');
    const premature = kitchen.locator('.kds-card').filter({ hasText: data.token });
    await premature.waitFor({ state: 'hidden', timeout: 800 });
    assert.equal(await premature.count(), 0);
  });

  await step('Main Pipeline', '16. Click ACCEPT ORDER in Manager UI', async () => {
    const card = await managerCard(data.token, '.ops-board-column[aria-label="NEEDS ACCEPTANCE orders"]');
    await card.getByRole('button', { name: /Accept order/i }).click();
  });

  await step('Main Pipeline', '17. Verify Manager visibly changes order to ACCEPTED', async () => {
    const card = await managerCard(data.token, '.ops-board-column[aria-label="ACCEPTED orders"]');
    assertIncludes(await card.innerText(), 'ACCEPTED');
  });

  await step('Live Cross-Tab Sync', '18. Verify customer status changes to ACCEPTED automatically', async () => {
    await customer.getByText('Order accepted. The kitchen will start shortly.', { exact: true }).waitFor({ state: 'visible', timeout });
  });

  await step('Main Pipeline', '19. Open Kitchen display tab', async () => {
    assertIncludes(kitchen.url(), '/kitchen-demo?demo=1');
  });

  await step('Live Cross-Tab Sync', '20. Verify accepted order appears in Kitchen automatically', async () => {
    const card = await kitchenCard(data.token, '.kds-column[aria-label="ACCEPTED orders"]');
    assertIncludes(await card.innerText(), 'ACCEPTED');
  });

  await step('Main Pipeline', '21. Click START PREPARATION in Kitchen UI', async () => {
    const card = await kitchenCard(data.token, '.kds-column[aria-label="ACCEPTED orders"]');
    await card.getByRole('button', { name: /START PREPARATION/i }).click();
  });

  await step('Main Pipeline', '22. Verify Kitchen shows PREPARING', async () => {
    assertIncludes(await (await kitchenCard(data.token, '.kds-column[aria-label="PREPARING orders"]')).innerText(), 'PREPARING');
  });

  await step('Live Cross-Tab Sync', '23. Verify Manager shows PREPARING automatically', async () => {
    assertIncludes(await (await managerCard(data.token, '.ops-board-column[aria-label="PREPARING orders"]')).innerText(), 'PREPARING');
  });

  await step('Live Cross-Tab Sync', '24. Verify customer shows being prepared automatically', async () => {
    await customer.getByText('Your order is being prepared.', { exact: true }).waitFor({ state: 'visible', timeout });
  });

  await step('Main Pipeline', '25. Click MARK READY in Kitchen UI', async () => {
    const card = await kitchenCard(data.token, '.kds-column[aria-label="PREPARING orders"]');
    await card.getByRole('button', { name: /MARK READY/i }).click();
  });

  await step('Main Pipeline', '26. Verify Kitchen displays READY', async () => {
    assertIncludes(await (await kitchenCard(data.token, '.kds-column[aria-label="READY orders"]')).innerText(), 'READY');
  });

  await step('Live Cross-Tab Sync', '27. Verify Manager displays the order in READY queue', async () => {
    assertIncludes(await (await managerCard(data.token, '.ops-board-column[aria-label="READY orders"]')).innerText(), 'READY');
  });

  await step('Live Cross-Tab Sync', '28. Verify customer tracking changes to ORDER READY', async () => {
    await customer.getByRole('heading', { name: 'ORDER READY' }).waitFor({ state: 'visible', timeout });
  });

  await step('Customer READY Notification', '29. Verify visible in-app READY toast', async () => {
    const toast = customer.locator('.order-ready-toast');
    await toast.waitFor({ state: 'visible', timeout });
    assertIncludes((await toast.innerText()).toLowerCase(), `Order ${data.token} is ready`.toLowerCase());
  });

  await step('Main Pipeline', '30. Click COMPLETE ORDER in Manager UI', async () => {
    const card = await managerCard(data.token, '.ops-board-column[aria-label="READY orders"]');
    await card.getByRole('button', { name: /Mark Completed/i }).click();
  });

  await step('Main Pipeline', '31. Verify Manager, Kitchen, and customer show completion', async () => {
    await customer.getByRole('heading', { name: 'ORDER COMPLETED' }).waitFor({ state: 'visible', timeout });
    await manager.locator('.ops-board-column[aria-label="READY orders"] .ops-order-card').filter({ hasText: data.token }).waitFor({ state: 'hidden', timeout });
    await kitchen.locator('.kds-card').filter({ hasText: data.token }).waitFor({ state: 'hidden', timeout });
    mainFlowReachedCompletion = true;
  });

  await step('Main Pipeline', '32. Verify Owner tab stayed open for live updates', async () => {
    assertIncludes(owner.url(), '/owner-demo?demo=1');
    await owner.getByRole('heading', { name: 'Overview' }).waitFor({ state: 'visible', timeout });
  });

  await step('Owner Visible Analytics Update', '33. Verify completed order count updates', async () => {
    const current = amount(await ownerMetric('Completed'));
    assert.equal(current, ownerBaseline.completed + 1, `Completed metric is ${current}; baseline was ${ownerBaseline.completed}`);
  });

  await step('Owner Visible Analytics Update', '34. Verify Website Orders increments by one', async () => {
    const current = amount(await ownerMetric('Website orders'));
    assert.equal(current, ownerBaseline.websiteOrders + 1);
  });

  await step('Owner Visible Analytics Update', '35. Verify completed demo value reflects the menu-price order', async () => {
    const current = amount(await ownerMetric('Completed demo value'));
    assert.equal(current, ownerBaseline.completedDemoValue + data.total);
  });

  await step('Owner Visible Analytics Update', '36. Verify completed units sold update for this product', async () => {
    const value = amount(await ownerMetric('Units sold (demo)'));
    assert.equal(value, data.quantity);
  });

  await step('Owner Visible Analytics Update', '37. Verify website product performance contains the completed item', async () => {
    const panel = owner.locator('.dash-website-products');
    await panel.waitFor({ state: 'visible', timeout });
    const row = panel.locator('tr').filter({ hasText: data.itemName });
    await row.waitFor({ state: 'visible', timeout });
    assertIncludes(await row.innerText(), String(data.quantity));
  });

  await step('Owner Visible Analytics Update', '38. Verify average demo order value updates', async () => {
    assert.equal(amount(await ownerMetric('Average order value (demo)')), data.total);
  });

  await step('Owner Visible Analytics Update', '39. Verify website prep and fulfillment timings update', async () => {
    const prep = await ownerMetric('Average prep time (website)');
    const fulfillment = await ownerMetric('Average fulfillment time (website)');
    assert.match(prep, /\d+\s*m/i);
    assert.match(fulfillment, /\d+\s*m/i);
  });

  await step('Owner Visible Analytics Update', '40. Verify Owner activity includes the order lifecycle', async () => {
    const activity = owner.locator('.dash-panel').filter({ hasText: 'Recent order activity' });
    const text = await activity.innerText();
    assertIncludes(text, data.token);
    for (const event of ['placed', 'accepted', 'preparing', 'ready', 'completed']) assertIncludes(text.toLowerCase(), event);
  });

  await step('Owner Visible Analytics Update', '41. Verify seeded synthetic orders are not counted as website orders', async () => {
    assert.equal(amount(await ownerMetric('Website orders')), ownerBaseline.websiteOrders + 1);
    assert.equal(amount(await ownerMetric('Completed demo value')), ownerBaseline.completedDemoValue + data.total);
  });

  await step('Persistence After Refresh', '42. Refresh all four tabs and verify customer tracking persists', async () => {
    await Promise.all([customer.reload(), manager.reload(), kitchen.reload(), owner.reload()]);
    await customer.getByRole('heading', { name: 'ORDER COMPLETED' }).waitFor({ state: 'visible', timeout });
    await openOwnerOverview();
    assertIncludes(await customer.locator('.order-token').innerText(), data.token);
  });

  await step('Persistence After Refresh', '43. Verify Manager order history persists', async () => {
    await manager.getByRole('button', { name: /^Orders/ }).click();
    const row = manager.locator('.ops-list-row').filter({ hasText: data.token });
    await row.waitFor({ state: 'visible', timeout });
    assertIncludes(await row.innerText(), 'COMPLETED');
  });

  await step('Persistence After Refresh', '44. Verify Kitchen history persists', async () => {
    await kitchen.getByRole('button', { name: /History/ }).click();
    await kitchen.locator('.ops-list-row').filter({ hasText: data.token }).waitFor({ state: 'visible', timeout });
  });

  await step('Persistence After Refresh', '45. Verify Owner metrics persist after refresh', async () => {
    assert.equal(amount(await ownerMetric('Website orders')), ownerBaseline.websiteOrders + 1);
    assert.equal(amount(await ownerMetric('Completed demo value')), ownerBaseline.completedDemoValue + data.total);
  });
}

async function testUnavailableItem() {
  await step('Additional A · Availability', 'Load a second item into the customer cart', async () => {
    await openRole(customer, '/menu?demo=1', 'Customer menu');
    const card = customer.locator('.product-card').filter({ hasText: data.itemName }).first();
    await card.locator('.menu-add-to-cart').click();
    assertIncludes(await customer.locator('.header-cart').innerText(), '1');
  });

  await step('Additional A · Availability', 'Mark the cart item unavailable from Manager UI', async () => {
    await manager.getByRole('button', { name: 'Menu Availability' }).click();
    const row = manager.locator('.ops-list-row').filter({ hasText: data.itemName }).first();
    const toggle = row.locator('button');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await toggle.click();
    assert.equal(await row.locator('button').getAttribute('aria-pressed'), 'false');
  });

  await step('Additional A · Availability', 'Unavailable menu item cannot be added', async () => {
    await openRole(customer, '/menu?demo=1', 'Customer menu');
    const card = customer.locator('.product-card').filter({ hasText: data.itemName }).first();
    assert.equal(await card.locator('.menu-add-to-cart').isDisabled(), true);
  });

  await step('Additional A · Availability', 'Stale cart item cannot be placed at checkout', async () => {
    await customer.locator('.header-cart').click();
    assertIncludes(await customer.locator('.order-cart-line').innerText(), 'Currently unavailable');
    await customer.getByRole('button', { name: /Continue to checkout/i }).click();
    await customer.getByRole('alert').waitFor({ state: 'visible', timeout });
    assert.equal(await customer.getByRole('button', { name: /Place order/i }).isDisabled(), true);
  });
}

async function testWhatsappSeparation() {
  await step('Additional E · WhatsApp separation', 'Complete the separate WhatsApp handoff without creating a website order', async () => {
    const websiteOrdersBefore = amount(await ownerMetric('Website orders'));
    const routePattern = 'https://wa.me/**';
    await context.route(routePattern, route => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<title>WhatsApp handoff intercepted for browser QA</title>',
    }));
    try {
      await customer.locator('.header-order').click();
      const dialog = customer.getByRole('dialog');
      await dialog.waitFor({ state: 'visible', timeout });
      assertIncludes(await dialog.innerText(), 'nothing is sent automatically');
      const handoff = dialog.getByRole('link', { name: /Continue on WhatsApp/i });
      const draftHref = await handoff.getAttribute('href');
      assert.match(draftHref || '', /^https:\/\/wa\.me\//i);
      const [popup] = await Promise.all([context.waitForEvent('page'), handoff.click()]);
      observe(popup, 'WhatsApp handoff preview');
      await popup.waitForLoadState('domcontentloaded', { timeout });
      assert.match(popup.url(), /^https:\/\/wa\.me\//i);
      await popup.close();
      await dialog.waitFor({ state: 'hidden', timeout });

      await manager.getByRole('button', { name: 'WhatsApp' }).click();
      const leads = manager.locator('.ops-panel').filter({ hasText: 'WhatsApp handoff leads' });
      await leads.getByText('WhatsApp Lead', { exact: true }).waitFor({ state: 'visible', timeout });
      assertIncludes((await leads.innerText()).toLowerCase(), 'handoff intent');
      assert.equal(amount(await ownerMetric('Website orders')), websiteOrdersBefore);
    } finally {
      await context.unroute(routePattern);
    }
  });
}

async function generateKitchenOrder() {
  await kitchen.getByRole('button', { name: 'Live queue' }).click();
  await manager.getByRole('button', { name: /^Orders/ }).click();
  const before = (await manager.locator('.ops-list-row strong').allTextContents()).map(value => value.trim());
  await manager.getByRole('button', { name: /Generate Demo Order/i }).click();
  await manager.locator('.ops-board-column[aria-label="NEEDS ACCEPTANCE orders"]').waitFor({ state: 'visible', timeout });
  await manager.waitForFunction(previous => {
    const current = [...document.querySelectorAll('.ops-list-row strong')].map(node => node.textContent?.trim());
    return current.some(value => value && !previous.includes(value));
  }, before, { timeout });
  const tokens = (await manager.locator('.ops-list-row strong').allTextContents()).map(value => value.trim());
  const token = tokens.find(value => value && !before.includes(value));
  assert.ok(token, 'Manager did not render a newly generated demo order');
  const card = await managerCard(token, '.ops-board-column[aria-label="NEEDS ACCEPTANCE orders"]');
  await card.getByRole('button', { name: /Accept order/i }).click();
  const kds = await kitchenCard(token, '.kds-column[aria-label="ACCEPTED orders"]');
  await kds.getByRole('button', { name: /START PREPARATION/i }).click();
  await kitchenCard(token, '.kds-column[aria-label="PREPARING orders"]');
  return token;
}

async function requestCancellation(token) {
  const card = await kitchenCard(token, '.kds-column[aria-label="PREPARING orders"]');
  await card.getByRole('button', { name: /Request cancellation/i }).click();
  const dialog = kitchen.getByRole('dialog');
  await dialog.waitFor({ state: 'visible', timeout });
  await dialog.getByRole('button', { name: 'Send to manager' }).click();
  await manager.locator('.ops-cancel-card').filter({ hasText: token }).waitFor({ state: 'visible', timeout });
}

async function testCancellations() {
  await step('Additional C · Cancellation approval', 'Request cancellation in Kitchen and approve it in Manager', async () => {
    const token = await generateKitchenOrder();
    await requestCancellation(token);
    await manager.locator('.ops-cancel-card').filter({ hasText: token }).getByRole('button', { name: 'Approve cancellation' }).click();
    const row = manager.locator('.ops-list-row').filter({ hasText: token });
    await row.waitFor({ state: 'visible', timeout });
    assertIncludes(await row.innerText(), 'CANCELLED');
    await kitchen.locator('.kds-card').filter({ hasText: token }).waitFor({ state: 'hidden', timeout });
    return token;
  });

  await step('Additional D · Cancellation denial', 'Request cancellation in Kitchen and deny it in Manager', async () => {
    const token = await generateKitchenOrder();
    await requestCancellation(token);
    await manager.locator('.ops-cancel-card').filter({ hasText: token }).getByRole('button', { name: /Deny & return to preparing/i }).click();
    assertIncludes(await (await kitchenCard(token, '.kds-column[aria-label="PREPARING orders"]')).innerText(), 'PREPARING');
    assertIncludes(await (await managerCard(token, '.ops-board-column[aria-label="PREPARING orders"]')).innerText(), 'PREPARING');
    return token;
  });
}

async function finishAndReport() {
  const completed = results.filter(result => result.status === 'PASS').length;
  const failed = results.filter(result => result.status === 'FAIL').length;
  const extras = results.filter(result => result.section.startsWith('Additional'));
  const main = results.filter(result => result.section === 'Main Pipeline');
  const bySection = title => results.filter(result => result.section === title);
  const consoleStatus = consoleErrors.length ? `FAIL · ${consoleErrors.length} browser console/page errors` : 'PASS · 0 browser console/page errors';
  const overall = failed === 0 && consoleErrors.length === 0;
  const detail = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    browser: 'Playwright + system Chromium',
    result: overall ? 'PASS' : 'FAIL',
    orderId: data.orderId,
    token: data.token,
    itemName: data.itemName,
    quantity: data.quantity,
    total: data.total,
    checksPassed: completed,
    checksFailed: failed,
    consoleErrors,
    issuesFixed: [
      'Owner overview now reports completed website demo units, product performance, average order value, prep time, and fulfillment time separately from historical fixture analytics.',
    ],
    results,
    mainFlowReachedCompletion,
  };
  await mkdir('reports', { recursive: true });
  await writeFile('reports/order-pipeline-browser-e2e-results.json', JSON.stringify(detail, null, 2));
  const rows = results.map(result => `<tr><td>${escapeHtml(result.section)}</td><td>${escapeHtml(result.name)}</td><td class="${result.status.toLowerCase()}">${result.status}</td><td>${escapeHtml(result.detail)}</td></tr>`).join('');
  const errorList = consoleErrors.length ? consoleErrors.map(error => `<li>${escapeHtml(error)}</li>`).join('') : '<li>0 console errors, page errors, or uncaught exceptions</li>';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Browser E2E QA Report</title><style>
    *{box-sizing:border-box}body{margin:0;background:#f8f5ed;color:#231f1d;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:1180px;margin:30px auto;padding:0 18px}header,section{background:#fff;border:1px solid #e5ddd1;border-radius:10px;padding:22px;margin:14px 0}header{border-top:7px solid #e6a52b}h1{margin:4px 0;font-size:32px}h2{font-size:20px;margin:0 0 12px}.muted{color:#665e58}.badge{display:inline-block;border-radius:30px;padding:5px 12px;background:${overall ? '#e5f4eb' : '#fae9e8'};color:${overall ? '#17633f' : '#9b2926'};font-weight:800}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}.metric{border:1px solid #e5ddd1;border-radius:8px;padding:11px}.metric small{display:block;color:#665e58}.metric b{font-size:19px}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #eee8df}th{position:sticky;top:0;background:#f3eee5}.pass{color:#17633f;font-weight:800}.fail{color:#a92d2a;font-weight:800}code{overflow-wrap:anywhere}.warn{border-left:3px solid #e6a52b;background:#fff8e9;padding:11px 14px}.small{font-size:12px}@media(max-width:700px){.grid{grid-template-columns:1fr 1fr}main{padding:0 10px}section{padding:14px;overflow:auto}table{min-width:720px}}</style></head><body><main>
    <header><div class="muted">MONTY'S BURGER · FINAL BROWSER-LEVEL QA</div><h1>Order Pipeline E2E Report</h1><p><span class="badge">${detail.result}</span> · ${completed} checks passed · ${failed} checks failed · ${consoleErrors.length} console errors</p><p class="muted">Run: ${escapeHtml(detail.generatedAt)} · ${escapeHtml(baseUrl)} · ${escapeHtml(detail.browser)}</p><div class="grid"><div class="metric"><small>Main pipeline</small><b>${bySection('Main Pipeline').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>Live cross-tab sync</small><b>${bySection('Live Cross-Tab Sync').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>Customer READY notice</small><b>${bySection('Customer READY Notification').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>Owner metrics</small><b>${bySection('Owner Visible Analytics Update').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>Persistence after refresh</small><b>${bySection('Persistence After Refresh').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>WhatsApp separation</small><b>${bySection('Additional E · WhatsApp separation').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>Cancellation approve/deny</small><b>${extras.filter(row => row.section.includes('Cancellation')).every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</b></div><div class="metric"><small>Browser console</small><b>${consoleErrors.length ? 'FAIL' : 'PASS'}</b></div></div></header>
    <section><h2>Order created in the browser</h2><p>Order ID: <code>${escapeHtml(data.orderId || 'not captured')}</code><br>Token: <strong>${escapeHtml(data.token || 'not captured')}</strong><br>Item: ${escapeHtml(data.itemName || 'not captured')} · Quantity: ${data.quantity} · Total: ${data.total}</p><p class="warn">This is browser-local demo state. No payment was made and no POS, live kitchen system, or real customer notification was contacted.</p></section>
    <section><h2>Requested result sections</h2><p><strong>Browser E2E Result:</strong> ${detail.result}</p><p><strong>Live Cross-Tab Sync:</strong> ${bySection('Live Cross-Tab Sync').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</p><p><strong>Customer READY Notification:</strong> ${bySection('Customer READY Notification').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</p><p><strong>Owner Visible Analytics Update:</strong> ${bySection('Owner Visible Analytics Update').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</p><p><strong>Persistence After Refresh:</strong> ${bySection('Persistence After Refresh').every(row => row.status === 'PASS') ? 'PASS' : 'FAIL'}</p><p><strong>Console Errors:</strong> ${escapeHtml(consoleStatus)}</p><p><strong>Automated Browser Tests:</strong> ${completed} passed / ${failed} failed</p><p><strong>Issues Fixed:</strong> ${escapeHtml(detail.issuesFixed.join('; '))}</p></section>
    <section><h2>Main Pipeline — step-by-step</h2><table><thead><tr><th>Section</th><th>Step</th><th>Result</th><th>Detail</th></tr></thead><tbody>${rows}</tbody></table></section>
    <section><h2>Console errors</h2><ul>${errorList}</ul></section>
    <section><h2>Scope</h2><p class="small">Playwright ran against the actual rendered application in four same-origin tabs. Refresh checks exercised browser localStorage persistence. The report does not imply production payment, authenticated staff access, POS submission, or external restaurant notifications.</p></section>
  </main></body></html>`;
  await writeFile('reports/order-pipeline-browser-e2e-report.html', html);
  console.log(`\nBrowser E2E result: ${detail.result}; ${completed} checks passed, ${failed} failed; ${consoleErrors.length} console errors.`);
  console.log('Report: reports/order-pipeline-browser-e2e-report.html');
  console.log('Raw results: reports/order-pipeline-browser-e2e-results.json');
  if (!overall) process.exitCode = 1;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

try {
  await launch();
  await runMainPipeline();
  await testUnavailableItem();
  await testWhatsappSeparation();
  await testCancellations();
  await step('Additional F · Demo reset', 'Reset restores seeded demo state and clears customer cart', async () => {
    await manager.getByRole('button', { name: /Reset Demo/i }).click();
    await manager.getByRole('heading', { name: 'Operations' }).waitFor({ state: 'visible', timeout });
    await customer.getByRole('heading', { name: 'No items to check out.' }).waitFor({ state: 'visible', timeout });
    await manager.getByRole('button', { name: 'Menu Availability' }).click();
    const itemRow = manager.locator('.ops-list-row').filter({ hasText: data.itemName }).first();
    assert.equal(await itemRow.locator('button').getAttribute('aria-pressed'), 'true');
    await owner.waitForTimeout(600);
    const resetCheck = await owner.evaluate(() => {
      const stored = JSON.parse(localStorage.getItem('montys-operations-demo-v1') || 'null');
      const card = [...document.querySelectorAll('.dash-order-stat-strip .dash-stat-card')]
        .find(node => [...node.querySelectorAll('span')].some(span => span.textContent?.trim() === 'Website orders'));
      return {
        resetAt: stored?.resetAt,
        storedWebsiteOrders: stored?.orders?.filter(order => order.source === 'website').length,
        renderedWebsiteOrders: Number(card?.querySelector('strong')?.textContent?.replace(/[^\d]/g, '')),
      };
    });
    assert.equal(resetCheck.storedWebsiteOrders, 0, `Stored state was not reset: ${JSON.stringify(resetCheck)}`);
    assert.equal(resetCheck.renderedWebsiteOrders, 0, `Owner did not reflect reset state: ${JSON.stringify(resetCheck)}`);
    assertIncludes(await manager.locator('.ops-footnote').innerText(), 'illustrative');
  });
} catch (error) {
  const detail = error instanceof Error ? error.stack || error.message : String(error);
  results.push({ section: 'Harness', name: 'Browser harness completed', status: 'FAIL', detail });
  console.error(detail);
} finally {
  await step('Console Errors', 'No browser console, React, or uncaught errors across the four tabs', async () => {
    assert.equal(consoleErrors.length, 0, consoleErrors.join('\n'));
  });
  try { await finishAndReport(); } catch (error) { console.error('Could not write browser QA report:', error); process.exitCode = 1; }
  if (browser) await browser.close();
}