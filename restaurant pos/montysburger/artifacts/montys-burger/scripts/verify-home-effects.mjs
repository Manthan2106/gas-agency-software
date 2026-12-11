// Inspect the homepage scroll story in a real Chromium session across viewport sizes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { writeFile, rm } from 'node:fs/promises';

const domain = process.env.REPLIT_DEV_DOMAIN;
if (!domain) throw new Error('REPLIT_DEV_DOMAIN is required.');
const origin = /^https?:\/\//.test(domain) ? domain : `https://${domain}`;
const port = 9400 + process.pid % 400;
const profile = `/tmp/montys-scroll-qa-${process.pid}`;
const chrome = spawn('/repl/tools/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--ignore-certificate-errors', '--no-first-run', '--disable-background-networking',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--remote-allow-origins=*', 'about:blank',
], { stdio: 'ignore' });
const endpoint = `http://127.0.0.1:${port}`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(check, label, timeout = 18000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    try { const result = await check(); if (result) return result; } catch { /* navigation */ }
    await sleep(160);
  }
  throw new Error(`Timed out: ${label}`);
}
class CDP {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.events = new Map();
    ws.addEventListener('message', event => {
      const data = JSON.parse(event.data);
      if (data.id) {
        const request = this.pending.get(data.id);
        if (!request) return;
        this.pending.delete(data.id);
        data.error ? request.reject(new Error(data.error.message)) : request.resolve(data.result);
      } else this.events.get(data.method)?.forEach(fn => fn(data.params));
    });
  }
  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) { this.events.set(method, [...(this.events.get(method) || []), fn]); }
  async eval(expression) {
    const response = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
    return response.result?.value;
  }
  async capture(path) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(path, Buffer.from(data, 'base64'));
  }
  close() { this.ws.close(); }
}
let page;
try {
  await waitFor(async () => (await fetch(`${endpoint}/json/version`)).ok, 'Chromium debugger');
  const targetResponse = await fetch(`${endpoint}/json/new?${encodeURIComponent(origin + '/')}`, { method: 'PUT' });
  assert(targetResponse.ok);
  const target = await targetResponse.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  page = new CDP(ws);
  const errors = [];
  const consoleErrors = [];
  page.on('Runtime.exceptionThrown', event => errors.push(event.exceptionDetails?.text || 'Unknown browser exception'));
  page.on('Runtime.consoleAPICalled', event => {
    if (event.type === 'error') {
      consoleErrors.push(event.args?.map(arg => arg.value || arg.description || '').join(' '));
    }
  });
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  const viewportCases = [
    { width: 1920, height: 1080 },
    { width: 1440, height: 900, shots: ['portal-closed', 'portal-mid', 'portal-open', 'portal-exit', 'story-start', 'story-middle', 'story-end', 'grill-start', 'grill-middle', 'grill-end', 'featured'] },
    { width: 1366, height: 768 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 430, height: 932 },
    { width: 390, height: 844, shots: ['portal-closed', 'portal-mid', 'portal-open', 'story-start', 'story-middle', 'story-end', 'grill-start', 'grill-middle', 'grill-end'] },
    { width: 1440, height: 900, reduce: true, shots: ['portal-closed', 'story-start', 'story-middle', 'story-end', 'grill-start', 'grill-middle', 'grill-end'] },
  ];
  for (const { width, height, reduce = false, shots = [] } of viewportCases) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
    await page.send('Page.navigate', { url: origin + '/' });
    await waitFor(() => page.eval("!!document.querySelector('.monty-portal__stage') && !document.querySelector('.monty-scroll-blast__stage') && !!document.querySelector('.monty-sss__stage') && !!document.querySelector('.monty-grill__stage')"), `${width}px sections`);
    await waitFor(() => page.eval(`document.images.length > 0 && document.querySelector('.monty-sss__image')?.complete`), `${width}px images`);
    if (!reduce) await waitFor(() => page.eval(`document.querySelectorAll('.pin-spacer').length === ${width >= 700 ? 3 : 1}`), `${width}px expected pins`);
    else assert.equal(await page.eval("document.querySelectorAll('.pin-spacer').length"), 0, `${width}px should not pin`);
    const positions = await page.eval(`(() => {
      const top = s => {
        const node = document.querySelector(s);
        return node.getBoundingClientRect().top + window.scrollY;
      };
      return {
        portal: top('.monty-portal'),
        story: top('.monty-sss'), storySecond: top('.monty-sss__beat:nth-child(2)'), storyThird: top('.monty-sss__beat:nth-child(3)'),
        storyRange: document.querySelector('.monty-sss').parentElement.offsetHeight - document.querySelector('.monty-sss').offsetHeight,
        grill: top('.monty-grill'), grillSecond: top('.monty-grill__item:nth-child(2)'), grillThird: top('.monty-grill__item:nth-child(3)'),
        grillRange: document.querySelector('.monty-grill').parentElement.offsetHeight - document.querySelector('.monty-grill').offsetHeight,
        featured: top('.home-featured'), vh: innerHeight,
      };
    })()`);
    const move = async y => { await page.eval(`window.scrollTo({ top: ${Math.round(y)}, behavior: 'instant' })`); await sleep(1000); };
    for (const shot of shots) {
      const destination = shot === 'portal-closed' ? positions.portal
        : shot === 'portal-mid' ? positions.portal + positions.vh * (width < 700 ? 0.95 : 1.8) * 0.42
        : shot === 'portal-open' ? positions.portal + positions.vh * (width < 700 ? 0.95 : 1.8) * 0.8
        : shot === 'portal-exit' ? positions.portal + positions.vh * 1.8 * 0.97
        : shot === 'story-start' ? positions.story + (reduce ? 100 : 0)
        : shot === 'story-middle' ? reduce ? positions.storySecond - 130 : positions.story + positions.storyRange * 0.60
        : shot === 'story-end' ? reduce ? positions.storyThird - 130 : positions.story + positions.storyRange * 0.98
        : shot === 'grill-start' ? positions.grill + (reduce ? 100 : 0)
        : shot === 'grill-middle' ? reduce ? positions.grillSecond - 130 : positions.grill + positions.grillRange * 0.60
        : shot === 'grill-end' ? reduce ? positions.grillThird - 130 : positions.grill + positions.grillRange * 0.97
        : positions.featured - 80;
      await move(destination);
      if (shot !== 'featured') await waitFor(() => page.eval(`[...document.querySelectorAll('.monty-portal img, .monty-sss img, .monty-grill img')]
        .filter(image => {
          const bounds = image.getBoundingClientRect();
          return bounds.width && bounds.top < innerHeight + 200 && bounds.bottom > -200;
        }).every(image => image.complete && image.naturalWidth > 0)`), `${width}px visible photos`, 6000);
      const name = `/tmp/montys-home-${width}${reduce ? '-reduced' : ''}-${shot}.png`;
      await page.capture(name);
      console.log(`Captured ${name}`);
      if (!reduce && (shot === 'story-middle' || shot === 'story-end' || shot === 'grill-middle' || shot === 'grill-end')) {
        const activeIndex = shot.endsWith('middle') ? 1 : 2;
        const selector = shot.startsWith('story') ? '.monty-sss__beat' : '.monty-grill__story';
        const opacity = await page.eval(`[...document.querySelectorAll('${selector}')].map(el => Number(getComputedStyle(el).opacity))`);
        assert(opacity[activeIndex] > 0.8, `${shot} did not focus its image/text: ${JSON.stringify(opacity)}`);
      }
    }
    if (!reduce) {
      const range = positions.vh * (width < 700 ? 0.95 : 1.8);
      await move(positions.portal + range * 0.68);
      const open = await page.eval("new DOMMatrix(getComputedStyle(document.querySelector('.monty-portal__panel--left')).transform).m41");
      await move(positions.portal + range * 0.32);
      const returning = await page.eval("new DOMMatrix(getComputedStyle(document.querySelector('.monty-portal__panel--left')).transform).m41");
      await move(positions.portal);
      const closed = await page.eval("new DOMMatrix(getComputedStyle(document.querySelector('.monty-portal__panel--left')).transform).m41");
      assert(open < returning - 30 && Math.abs(closed) < 2, `Portal must close on upward scroll: ${JSON.stringify({ open, returning, closed })}`);
    }
    if (!reduce) {
      await move(positions.grill + positions.grillRange * 0.96);
      const thirdForward = await page.eval("Number(getComputedStyle(document.querySelectorAll('.monty-grill__story')[2]).opacity)");
      await move(positions.grill + positions.grillRange * 0.42);
      const thirdBack = await page.eval("Number(getComputedStyle(document.querySelectorAll('.monty-grill__story')[2]).opacity)");
      assert(thirdForward > thirdBack + 0.5, `Product focus must reverse on upward scroll: ${thirdForward}, ${thirdBack}`);
    }
    if (reduce) {
      const title = await page.eval(`(() => {
        const heading = document.querySelector('.monty-portal__static-title');
        const question = heading.querySelector('span');
        const a = heading.getBoundingClientRect(), b = question.getBoundingClientRect();
        return { headingHeight: a.height, questionTop: b.top - a.top, questionHeight: b.height };
      })()`);
      assert(title.questionTop >= 0 && title.questionTop + title.questionHeight <= title.headingHeight,
        `Reduced-motion title must fit on one line: ${JSON.stringify(title)}`);
      const blastSections = await page.eval("document.querySelectorAll('.monty-scroll-blast').length");
      assert.equal(blastSections, 0, 'Removed flying-burger story must stay off the homepage');
      const stories = await page.eval(`[...document.querySelectorAll('.monty-sss__beat, .monty-grill__item')]
        .filter(el => getComputedStyle(el).opacity > 0.9 && el.getBoundingClientRect().height > 0).length`);
      assert.equal(stories, 6, 'Reduced-motion mode must show all six static stories');
    }
    await move(positions.featured - 90);
    const state = await page.eval(`(() => ({
      width: document.documentElement.scrollWidth, viewport: innerWidth,
      featuredTop: document.querySelector('.home-featured').getBoundingClientRect().top,
      heading: document.querySelector('.home-featured h2')?.innerText,
      pin: document.querySelectorAll('.pin-spacer').length,
    }))()`);
    assert(state.width <= state.viewport + 1, `${width}px horizontal overflow: ${JSON.stringify(state)}`);
    assert(state.featuredTop < height, `${width}px featured section cannot be reached`);
    assert(state.heading.includes('THE ONES'), `${width}px original featured section missing`);
    console.log(`${width}x${height}${reduce ? ' reduced' : ''}: no overflow, featured reachable, pin count ${state.pin}`);
    const gallery = await page.eval(`(() => {
      const section = document.querySelector('.keep-messy');
      const track = section.querySelector('.circular-gallery');
      const images = [...track.querySelectorAll('.circular-gallery__list img')];
      return {
        top: section.getBoundingClientRect().top + scrollY,
        sectionHeight: section.getBoundingClientRect().height,
        trackTop: track.getBoundingClientRect().top + scrollY,
        trackHeight: track.getBoundingClientRect().height,
        mode: track.dataset.galleryMode,
        images: images.length,
        unique: new Set(images.map(img => img.getAttribute('src'))).size,
        usefulAlt: images.filter(img => img.alt.trim().length > 12).length,
        linkedPhotos: track.querySelectorAll('a').length,
        title: section.querySelector('h2').innerText.replace(/\\s+/g, ' ').trim(),
        canvasHidden: track.querySelector('canvas').getAttribute('aria-hidden'),
        beforeOffers: section.compareDocumentPosition(document.querySelector('.home-offers')) & Node.DOCUMENT_POSITION_FOLLOWING,
      };
    })()`);
    assert.equal(gallery.images, 14, `${width}px must have fourteen photos`);
    assert.equal(gallery.unique, 14, `${width}px gallery should not repeat photo files`);
    assert.equal(gallery.usefulAlt, 14, `${width}px every photo needs a useful accessible description`);
    assert.equal(gallery.linkedPhotos, 0, `${width}px photos should not act as navigation`);
    assert(gallery.beforeOffers, `${width}px gallery must precede offers`);
    assert.equal(gallery.title, 'KEEP IT MESSY.', `${width}px approved gallery heading must remain`);
    assert.equal(gallery.canvasHidden, 'true', `${width}px WebGL canvas must have an accessible DOM alternative`);
    if (width >= 700) assert(gallery.sectionHeight >= height * 0.85, `${width}px gallery experience should use a substantial viewport-height composition`);
    const checkVisiblePhotos = async () => waitFor(() => page.eval(`(() => {
      const track = document.querySelector('.circular-gallery');
      const images = [...track.querySelectorAll('.circular-gallery__list img')];
      return track.dataset.galleryMode === 'webgl'
        && images.length === 14
        && images.every(image => image.complete && image.naturalWidth > 0)
        && Number(getComputedStyle(track.querySelector('canvas')).opacity) > 0.9;
    })()`), `${width}px WebGL gallery photos`, 12000);
    await move(gallery.top + 8);
    if (!reduce) {
      await waitFor(() => page.eval("document.querySelector('.circular-gallery')?.dataset.galleryMode === 'webgl'"), `${width}px OGL gallery initialization`, 12000);
      await checkVisiblePhotos();
    } else {
      await waitFor(() => page.eval("document.querySelector('.circular-gallery')?.dataset.galleryMode === 'reduced'"), `${width}px reduced-motion photo strip`);
    }
    if (width === 1440 || width === 768 || width === 390) {
      const suffix = reduce ? '-reduced' : '';
      await page.capture(`/tmp/montys-gallery-${width}${suffix}-intro.png`);
      await move(gallery.top + gallery.sectionHeight * .48);
      if (!reduce) await checkVisiblePhotos();
      await page.capture(`/tmp/montys-gallery-${width}${suffix}-wall.png`);
      await move(gallery.top + gallery.sectionHeight - height * .8);
      if (!reduce) await checkVisiblePhotos();
      await page.capture(`/tmp/montys-gallery-${width}${suffix}-closing.png`);
    }
    if (!reduce && width === 1440) {
      await move(gallery.trackTop + gallery.trackHeight * .18);
      const pointerStart = await page.eval(`(() => {
        const track = document.querySelector('.circular-gallery'), rect = track.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, caption: document.querySelector('[data-circular-caption="0"]')?.style.left };
      })()`);
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pointerStart.x, y: pointerStart.y });
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pointerStart.x, y: pointerStart.y, button: 'left', buttons: 1 });
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pointerStart.x - 130, y: pointerStart.y, button: 'left', buttons: 1 });
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pointerStart.x - 130, y: pointerStart.y, button: 'left', buttons: 0 });
      await sleep(220);
      const pointerEnd = await page.eval("document.querySelector('[data-circular-caption=\"0\"]')?.style.left");
      assert.notEqual(pointerStart.caption, pointerEnd, 'Desktop drag should move the curved photo track');

      const beforeKeyboard = await page.eval("document.querySelector('[data-circular-caption=\"0\"]')?.style.left");
      await page.eval("document.querySelector('.circular-gallery').focus()");
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await sleep(220);
      const afterKeyboard = await page.eval("document.querySelector('[data-circular-caption=\"0\"]')?.style.left");
      assert.notEqual(beforeKeyboard, afterKeyboard, 'Keyboard arrows should move the curved photo track');

      const beforeWheel = await page.eval('window.scrollY');
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pointerStart.x, y: pointerStart.y, deltaX: 0, deltaY: 90 });
      await sleep(240);
      const wheelResult = await page.eval(`({
        scroll: window.scrollY,
        offset: document.querySelector('.circular-gallery').dataset.galleryOffset
      })`);
      assert(wheelResult.scroll > beforeWheel, 'Wheel input over the gallery must still allow normal page scrolling');
      assert.notEqual(Number(wheelResult.offset), 0, 'Wheel input over the gallery should also move its image track');
    }
    if (!reduce && width === 390) {
      await move(gallery.trackTop + gallery.trackHeight * .18);
      const touchResult = await page.eval(`(() => {
        const track = document.querySelector('.circular-gallery');
        const rect = track.getBoundingClientRect();
        const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        const caption = document.querySelector('[data-circular-caption="0"]');
        const before = caption?.style.left;
        const capture = track.setPointerCapture;
        track.setPointerCapture = () => {};
        const dispatch = (type, clientX) => track.dispatchEvent(new PointerEvent(type, {
          pointerId: 77, pointerType: 'touch', isPrimary: true, button: 0,
          buttons: type === 'pointerup' ? 0 : 1, clientX, clientY: y,
          bubbles: true, cancelable: true,
        }));
        dispatch('pointerdown', x);
        dispatch('pointermove', x - 85);
        dispatch('pointerup', x - 85);
        track.setPointerCapture = capture;
        return { before, touchAction: getComputedStyle(track).touchAction };
      })()`);
      await sleep(220);
      const touchEnd = await page.eval("document.querySelector('[data-circular-caption=\"0\"]')?.style.left");
      assert.equal(touchResult.touchAction, 'pan-y', 'Mobile gallery should preserve vertical page scrolling');
      assert.notEqual(touchResult.before, touchEnd, 'Touch drag should move the curved photo track');
    }
    if (reduce) {
      const reducedState = await page.eval(`(() => {
        const gallery = document.querySelector('.circular-gallery');
        return {
          count: gallery.querySelectorAll('.circular-gallery__list > li').length,
          display: getComputedStyle(gallery.querySelector('.circular-gallery__list')).display,
          canvasVisible: getComputedStyle(gallery.querySelector('canvas')).display !== 'none',
        };
      })()`);
      assert.equal(reducedState.count, 14, 'Reduced motion should retain all gallery photographs');
      assert.equal(reducedState.display, 'flex', 'Reduced motion should use a simple horizontal photo strip');
      assert(!reducedState.canvasVisible, 'Reduced motion should not render the WebGL gallery');
    }
  }
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await page.send('Page.navigate', { url: origin + '/' });
  await waitFor(() => page.eval("!!document.querySelector('.monty-portal__stage') && !document.querySelector('.monty-scroll-blast__stage')"), 'responsive home without flying-burger section');
  await waitFor(() => page.eval("document.querySelectorAll('.pin-spacer').length === 3"), 'Mobile must animate all three scroll scenes');
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await waitFor(() => page.eval("document.querySelectorAll('.pin-spacer').length === 3"), 'desktop resize must create three pins');
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await waitFor(() => page.eval("document.querySelectorAll('.pin-spacer').length === 0"), 'reduced motion must remove pin');
  await waitFor(() => page.eval("document.querySelector('.circular-gallery')?.dataset.galleryMode === 'reduced'"), 'reduced motion must switch gallery to the static strip');
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await waitFor(() => page.eval("document.querySelectorAll('.pin-spacer').length === 3"), 'motion preference must restore three pins');
  const restoredGalleryTop = await page.eval("document.querySelector('.keep-messy').getBoundingClientRect().top + scrollY");
  await page.eval(`window.scrollTo({ top: ${Math.round(restoredGalleryTop + 8)}, behavior: 'instant' })`);
  await waitFor(() => page.eval("document.querySelector('.circular-gallery')?.dataset.galleryMode === 'webgl'"), 'motion preference must restore the gallery after it enters view');
  await page.eval("document.querySelector('a[href=\"/menu\"]')?.click()");
  await waitFor(() => page.eval("location.pathname === '/menu' && document.querySelectorAll('.pin-spacer').length === 0"), 'route change must clean up pin');
  assert.equal(errors.length, 0, `Browser exceptions: ${errors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `Browser console errors: ${consoleErrors.join('; ')}`);
  console.log('PASS: requested widths, reverse scroll, reduced motion, resizing, route cleanup, and continuity checks.');
} finally {
  page?.close();
  chrome.kill('SIGTERM');
  await sleep(200);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}