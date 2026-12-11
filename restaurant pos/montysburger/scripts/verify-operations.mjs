// Browser-level smoke test for the isolated demo workflow. Requires a running dev server and Chromium.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { rm } from 'node:fs/promises';

const domain = process.env.REPLIT_DEV_DOMAIN;
if (!domain) throw new Error('REPLIT_DEV_DOMAIN is required for browser verification.');
const origin = /^https?:\/\//.test(domain) ? domain : `https://${domain}`;
const port = 9300 + (process.pid % 400);
const profile = `/tmp/montys-operations-qa-${process.pid}`;
const chrome = spawn('/repl/tools/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--ignore-certificate-errors', '--no-first-run', '--disable-background-networking',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--remote-allow-origins=*', 'about:blank',
], { stdio: 'ignore' });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const endpoint = `http://127.0.0.1:${port}`;
const pages = [];

async function waitFor(check, label, timeout = 20_000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      const result = await check();
      if (result) return result;
    } catch { /* navigation can temporarily destroy the JavaScript context */ }
    await delay(180);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
      } else this.events.get(message.method)?.forEach(handler => handler(message.params));
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, handler) {
    this.events.set(method, [...(this.events.get(method) || []), handler]);
  }
  async eval(expression) {
    const response = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
    return response.result?.value;
  }
  async click(selector, text) {
    const needle = text == null ? null : text;
    const expression = `(() => {
      const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
      const node = nodes.find(item => ${JSON.stringify(needle)} === null || item.textContent.includes(${JSON.stringify(needle)}));
      if (!node) return false;
      node.click();
      return true;
    })()`;
    assert.equal(await this.eval(expression), true, `Could not click ${selector} ${text || ''}`);
  }
  async state() { return this.eval("JSON.parse(localStorage.getItem('montys-operations-demo-v1'))"); }
  async reload() { await this.send('Page.reload', { ignoreCache: true }); }
  close() { this.ws.close(); }
}

async function openPage(path, expected) {
  const response = await fetch(`${endpoint}/json/new?${encodeURIComponent(origin + path)}`, { method: 'PUT' });
  if (!response.ok) throw new Error(`Could not open browser tab: ${response.status}`);
  const target = await response.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  const page = new Page(ws);
  pages.push(page);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Page.javascriptDialogOpening', () => { void page.send('Page.handleJavaScriptDialog', { accept: true }); });
  await waitFor(() => page.eval(`document.querySelector(${JSON.stringify(expected)})?.textContent.length > 0`), `page ${path}`);
  return page;
}

const findOrder = (state, token) => state.orders.find(order => order.tokenNumber === token);
const cardStatus = (token, cardClass) => `(() => {
  const card = [...document.querySelectorAll('${cardClass}')].find(item => item.querySelector('.ops-token,.kds-token')?.textContent === ${JSON.stringify(token)});
  return card?.querySelector('.ops-status')?.textContent.trim() || '';
})()`;
const clickCard = (token, cardClass, buttonText) => `(() => {
  const card = [...document.querySelectorAll('${cardClass}')].find(item => item.querySelector('.ops-token,.kds-token')?.textContent === ${JSON.stringify(token)});
  const button = [...(card?.querySelectorAll('button') || [])].find(item => item.textContent.includes(${JSON.stringify(buttonText)}));
  if (!button) return false;
  button.click();
  return true;
})()`;

try {
  await waitFor(async () => (await fetch(`${endpoint}/json/version`)).ok, 'Chromium debugger');
  const manager = await openPage('/manager-demo?demo=1', '.ops-manager-nav');
  const kitchen = await openPage('/kitchen-demo?demo=1', '.kds-board');
  await manager.click('.ops-toolbar button', 'Reset Demo');
  await waitFor(async () => (await manager.state())?.orders?.length === 16, 'reset seeds');
  await manager.click('.ops-role-switcher a', 'Owner');
  await waitFor(() => manager.eval("location.pathname === '/owner-demo' && !!document.querySelector('.dash-root')"), 'Owner role');
  await manager.click('.ops-role-switcher a', 'Kitchen');
  await waitFor(() => manager.eval("location.pathname === '/kitchen-demo' && !!document.querySelector('.kds-board')"), 'Kitchen role');
  await manager.click('.ops-role-switcher a', 'Manager');
  await waitFor(() => manager.eval("location.pathname === '/manager-demo' && !!document.querySelector('.ops-manager-nav')"), 'Manager role');
  await manager.click('.ops-toolbar button', 'Generate Demo Order');
  const generated = await waitFor(async () => {
    const state = await manager.state();
    return state?.orders?.find(order => /^M057-/.test(order.tokenNumber));
  }, 'generated order');
  assert.equal(generated.verificationStatus, 'DEMO_SYNTHETIC');
  await waitFor(async () => (await kitchen.eval(cardStatus(generated.tokenNumber, '.kds-card'))) === 'NEW', 'Kitchen receives NEW order');
  assert.equal(await kitchen.eval(clickCard(generated.tokenNumber, '.kds-card', 'START PREPARATION')), true);
  await waitFor(async () => (await manager.eval(cardStatus(generated.tokenNumber, '.ops-order-card'))) === 'PREPARING', 'Manager sees PREPARING');
  assert.equal(await kitchen.eval(clickCard(generated.tokenNumber, '.kds-card', 'MARK READY')), true);
  await waitFor(async () => (await manager.eval(cardStatus(generated.tokenNumber, '.ops-order-card'))) === 'READY', 'Manager sees READY');
  assert.equal(await manager.eval(clickCard(generated.tokenNumber, '.ops-order-card', 'Mark Completed')), true);
  await waitFor(async () => findOrder(await kitchen.state(), generated.tokenNumber)?.status === 'COMPLETED', 'Kitchen sees completed order');
  assert.equal(await kitchen.eval(cardStatus(generated.tokenNumber, '.kds-card')), '');
  await kitchen.click('.ops-history-tab button', 'History');
  assert.equal(await kitchen.eval(`document.querySelector('.kds-history')?.textContent.includes(${JSON.stringify(generated.tokenNumber)})`), true);
  await kitchen.click('.ops-history-tab button', 'Live queue');
  await manager.click('.ops-manager-nav button', 'Activity');
  assert.match(await manager.eval("document.querySelector('.ops-feed')?.textContent"), /moved to completed/);

  await manager.click('.ops-manager-nav button', 'Menu Availability');
  assert.equal(await manager.eval(`(() => {
    const row = [...document.querySelectorAll('.ops-list-row')].find(item => item.textContent.includes('Paneer Burger'));
    row?.querySelector('.ops-toggle')?.click();
    return !!row;
  })()`), true);
  await waitFor(async () => (await kitchen.state()).availability.MENU_ITEM_003.available === false, 'availability sync');
  const customer = await openPage('/menu', '.menu-page');
  await waitFor(() => customer.eval(`(() => {
    const card = [...document.querySelectorAll('.product-card')].find(item => item.textContent.includes('Paneer Burger'));
    return card?.textContent.includes('Currently unavailable') && card?.querySelector('.product-bottom button')?.disabled;
  })()`), 'public unavailable item');
  assert.equal(await customer.eval("!!document.querySelector('.ops-role-switcher')"), false);
  await customer.click('.floating-chat');
  const submitQuestion = async (question, expected) => {
    await customer.eval(`(() => {
      const input = document.querySelector('#monty-question');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(question)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await waitFor(() => customer.eval("!document.querySelector('.chat-input-wrap button')?.disabled"), 'assistant ready to send');
    await customer.click('.chat-input-wrap button');
    return waitFor(async () => {
      const response = await customer.eval("[...document.querySelectorAll('.chat-entry.assistant .chat-bubble')].at(-1)?.textContent");
      return expected.test(response || '') && response;
    }, 'assistant answer');
  };
  assert.match(await submitQuestion('Is Paneer Burger available?', /currently unavailable/i), /currently unavailable/i);
  assert.match(await submitQuestion('Is Paneer Burger dairy-free?', /allergen information is not available/i), /allergen information is not available/i);

  assert.equal(await kitchen.eval(clickCard('M043', '.kds-card', 'Request cancellation')), true);
  await kitchen.eval(`(() => {
    const select = document.querySelector('#kitchen-cancel-reason');
    select.value = 'Equipment issue';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await kitchen.click('.ops-confirm-actions button', 'Send to manager');
  await waitFor(async () => findOrder(await manager.state(), 'M043')?.status === 'CANCEL_REQUESTED', 'manager cancellation request');
  assert.equal(findOrder(await manager.state(), 'M043').cancellationReason, 'Equipment issue');
  await manager.click('.ops-manager-nav button', 'Operations');
  assert.equal(await manager.eval(`(() => {
    const card = [...document.querySelectorAll('.ops-cancel-card')].find(item => item.textContent.includes('M043'));
    const button = [...(card?.querySelectorAll('button') || [])].find(item => item.textContent.includes('Approve cancellation'));
    button?.click();
    return !!button;
  })()`), true);
  await waitFor(async () => findOrder(await kitchen.state(), 'M043')?.status === 'CANCELLED', 'approved cancellation');
  assert.equal(await kitchen.eval(clickCard('M050', '.kds-card', 'Request cancellation')), true);
  await kitchen.click('.ops-confirm-actions button', 'Send to manager');
  await waitFor(async () => findOrder(await manager.state(), 'M050')?.status === 'CANCEL_REQUESTED', 'second cancellation request');
  await manager.click('.ops-cancel-card button', 'Deny');
  await waitFor(async () => findOrder(await kitchen.state(), 'M050')?.status === 'PREPARING', 'denied cancellation returns to preparation');

  await manager.click('.ops-manager-nav button', 'Offers');
  await manager.click('.ops-offer-control .ops-toggle');
  const offers = await openPage('/offers', '.offer-page-content');
  await waitFor(() => offers.eval("document.querySelector('.demo-stamp')?.textContent.includes('SWITCH ENABLED')"), 'sample-only offer label');
  const expectedEvents = [
    'demo_order_created', 'kitchen_preparation_started', 'kitchen_order_ready', 'manager_order_completed',
    'menu_item_disabled', 'kitchen_cancel_requested', 'manager_cancel_approved', 'manager_cancel_denied', 'demo_offer_enabled',
  ];
  await waitFor(async () => {
    const names = await manager.eval("JSON.parse(localStorage.getItem('montys-demo-events-v1') || '[]').map(item => item.event)");
    return expectedEvents.every(name => names.includes(name));
  }, 'browser-local analytics events');

  await manager.reload();
  await kitchen.reload();
  await waitFor(async () => (await manager.eval("document.querySelector('.ops-manager-nav')?.textContent.includes('Operations')")) && (await kitchen.eval("document.querySelector('.kds-board') !== null")), 'refreshed views');
  assert.equal((await manager.state()).availability.MENU_ITEM_003.available, false);
  assert.equal(findOrder(await kitchen.state(), generated.tokenNumber).status, 'COMPLETED');
  await manager.click('.ops-toolbar button', 'Reset Demo');
  await waitFor(async () => (await kitchen.state())?.orders?.length === 16, 'final reset sync');
  assert.equal((await manager.state()).activity.length, 1);
  assert.equal((await customer.state()).availability.MENU_ITEM_003.available, true);
  await waitFor(() => customer.eval(`(() => {
    const card = [...document.querySelectorAll('.product-card')].find(item => item.textContent.includes('Paneer Burger'));
    return card?.querySelector('.product-bottom button')?.disabled === false;
  })()`), 'public menu restored');
  console.log('PASS: roles, Manager → Kitchen → Manager, history, activity, availability, assistant safety, cancellation decisions, sample offer, analytics, refresh and reset.');
} finally {
  pages.forEach(page => page.close());
  chrome.kill('SIGTERM');
  await delay(200);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}