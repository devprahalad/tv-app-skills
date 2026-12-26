'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { needsBrowser, launch, openPage, asset } = require('../helpers/browser');
const { read, codeBlocks } = require('../helpers/repo');

const card = (key, left, top, extra = '') =>
  `<button data-focusable data-focus-key="${key}" tabindex="-1" style="position:absolute;left:${left}px;top:${top}px;width:200px;height:100px;${extra}">${key}</button>`;
const focused = (page) => page.evaluate(() => document.activeElement.getAttribute('data-focus-key'));
const move = (page, direction) => page.evaluate((d) => window.nav.move(d), direction);
const snippet = (file, needle) => codeBlocks(read(file)).find((block) => block.lang === 'js' && block.code.includes(needle)).code;

describe('modules with real layout', needsBrowser, () => {
  let browser;
  before(async () => { browser = await launch(); });
  after(() => browser?.close());

  test('focus-manager: moves by geometry and skips hidden elements', async () => {
    const page = await openPage(browser, {
      html: card('a', 0, 0) + card('b', 300, 0) + card('hidden', 600, 0, 'display:none') + card('c', 900, 0) + card('below', 310, 300),
      scripts: [asset('remote-focus', 'focus-manager')],
    });
    await page.evaluate(() => { window.nav = TVSkills.createFocusManager({ root: document.body }); window.nav.focusFirst(); });
    assert.equal(await focused(page), 'a');
    await move(page, 'right');
    await move(page, 'right');
    assert.equal(await focused(page), 'c');
    await move(page, 'left');
    await move(page, 'down');
    assert.equal(await focused(page), 'below');
    assert.equal(await move(page, 'down'), false);
    assert.deepEqual(page.problems, []);
    await page.close();
  });

  test('focus-manager: a dialog keeps the focus and gives it back', async () => {
    const page = await openPage(browser, {
      html: `${card('page', 0, 0)}<div id="dialog" style="display:none">${card('yes', 0, 300)}${card('no', 300, 300)}</div>`,
      scripts: [asset('remote-focus', 'focus-manager')],
    });
    await page.evaluate(() => {
      window.nav = TVSkills.createFocusManager({ root: document.body });
      window.nav.focusFirst();
      document.getElementById('dialog').style.display = 'block';
      window.release = window.nav.trap(document.getElementById('dialog'));
    });
    assert.equal(await focused(page), 'yes');
    assert.equal(await move(page, 'up'), false);
    await page.evaluate(() => { document.getElementById('dialog').style.display = 'none'; window.release(); });
    assert.equal(await focused(page), 'page');
    await page.close();
  });

  test('focus-manager: a dialog gives the focus back to an element that was focused by other code', async () => {
    const page = await openPage(browser, {
      html: `${card('menu', 0, 0)}<div id="card" tabindex="-1">Card of a virtual list</div><div id="dialog">${card('ok', 0, 300)}</div>`,
      scripts: [asset('remote-focus', 'focus-manager')],
    });
    const id = await page.evaluate(() => {
      const nav = TVSkills.createFocusManager({ root: document.body });
      nav.focusFirst();
      document.getElementById('card').focus();
      nav.trap(document.getElementById('dialog'))();
      return document.activeElement.id;
    });
    assert.equal(id, 'card');
    await page.close();
  });

  test('focus-manager: continues from an element that got the focus by a pointer or element.focus()', async () => {
    const page = await openPage(browser, { html: card('a', 0, 0) + card('b', 300, 0) + card('c', 600, 0), scripts: [asset('remote-focus', 'focus-manager')] });
    await page.evaluate(() => {
      window.nav = TVSkills.createFocusManager({ root: document.body });
      window.nav.focusFirst();
      document.querySelector('[data-focus-key="b"]').focus();
    });
    await move(page, 'right');
    assert.equal(await focused(page), 'c');
    await page.close();
  });

  test('focus-manager: the focus survives a new rendering', async () => {
    const page = await openPage(browser, { html: `<div id="row">${card('a', 0, 0)}${card('b', 300, 0)}</div>`, scripts: [asset('remote-focus', 'focus-manager')] });
    await page.evaluate(() => {
      window.nav = TVSkills.createFocusManager({ root: document.body });
      window.nav.focusFirst();
      window.nav.move('right');
      const row = document.getElementById('row');
      row.innerHTML = String(row.innerHTML);
      window.nav.refresh();
    });
    assert.equal(await focused(page), 'b');
    await page.close();
  });

  test('capabilities: detects a modern engine and flexbox gap', async () => {
    const page = await openPage(browser, { html: '', scripts: [asset('legacy-tv-support', 'capabilities')] });
    const result = await page.evaluate(() => {
      const before = document.getElementsByTagName('*').length;
      const gap = TVSkills.capabilities.supportsFlexGap(document);
      return { gap, tier: TVSkills.capabilities.detect(window).tier, leftovers: document.getElementsByTagName('*').length - before };
    });
    assert.equal(result.tier, 'modern');
    assert.equal(result.gap, true);
    assert.equal(result.leftovers, 0, 'the test element is removed');
    await page.close();
  });

  test('capabilities: @supports is no proof for flexbox gap', async () => {
    const page = await openPage(browser, { html: '<style>.x, body div { gap: 0 !important; row-gap: 0 !important; }</style>', scripts: [asset('legacy-tv-support', 'capabilities')] });
    assert.deepEqual(await page.evaluate(() => [CSS.supports('gap', '1px'), TVSkills.capabilities.supportsFlexGap(document)]), [true, false]);
    await page.close();
  });

  test('virtual-list: focus() does not let the browser scroll the viewport during a transition', async () => {
    const page = await openPage(browser, {
      html: '<div id="view" style="overflow:hidden;width:1000px;height:300px"><div id="track" style="position:relative;height:300px;transition:transform 200ms"></div></div>',
      scripts: [asset('tv-performance', 'virtual-list')],
    });
    await page.evaluate(() => {
      window.list = TVSkills.createVirtualList({ track: document.getElementById('track'), count: 100, itemSize: 236, visible: 4, buffer: 1,
        render: (node, index) => { node.tabIndex = -1; node.style.cssText += ';position:absolute;width:236px;height:300px'; node.textContent = index; } });
      window.list.focus(0);
    });
    for (let i = 1; i <= 12; i += 1) {
      await page.evaluate((index) => window.list.focus(index), i);
      await page.waitForTimeout(20);
      assert.equal(await page.evaluate(() => document.getElementById('view').scrollLeft), 0, `card ${i}`);
    }
    assert.equal(await page.evaluate(() => document.activeElement.textContent), '12');
    await page.close();
  });

  test('the code in the tv-performance skill works as printed', async () => {
    const page = await openPage(browser, {
      html: '<div id="view" style="overflow:hidden;width:1800px;height:450px"><div id="track" style="position:relative;height:100%;transition:transform 200ms"></div></div><style>.card{position:absolute;width:280px;height:420px}</style>',
      scripts: ['cleanup-scope', 'image-loader', 'virtual-list'].map((name) => asset('tv-performance', name)),
    });
    const code = snippet('skills/tv-performance/SKILL.md', 'createVirtualList').replace(/^\/\/ when the page closes[\s\S]*/m, '');
    await page.addScriptTag({ content: `
      var pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      var films = []; for (var i = 0; i < 1000; i++) { films.push({ poster300: pixel }); }
      ${code}` });
    for (let i = 0; i < 30; i += 1) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(250);
    const state = await page.evaluate(() => ({
      scrolled: document.getElementById('view').scrollLeft,
      cards: document.querySelectorAll('.card').length,
      visible: (({ left, right }) => left >= 0 && right <= 1800)(document.activeElement.getBoundingClientRect()),
      card: document.activeElement.className,
    }));
    await page.evaluate(() => page.dispose());
    assert.equal(state.card, 'card');
    assert.equal(state.scrolled, 0);
    assert.ok(state.visible, 'the focused card is inside the viewport');
    assert.ok(state.cards <= 11, `${state.cards} cards exist`);
    assert.equal(await page.evaluate(() => document.querySelectorAll('.card').length), 0, 'dispose removes the cards');
    assert.deepEqual(page.problems, []);
    await page.close();
  });

  test('the programme guide of example 9 works as printed with 500 channels and 7 days', async () => {
    const page = await openPage(browser, {
      html: '<div style="overflow:hidden;width:1800px;height:720px"><div id="channels" style="position:relative;height:100%"></div></div>',
      scripts: ['virtual-list', 'epg-grid'].map((name) => asset('tv-performance', name)),
    });
    await page.addScriptTag({ content: `
      var channels = [], guide = {}, minute = 60000;
      function startOfHalfHour(time) { return Math.floor(time / 1800000) * 1800000; }
      for (var c = 0; c < 500; c++) {
        channels.push({ id: 'c' + c }); guide['c' + c] = [];
        for (var t = startOfHalfHour(Date.now()) - 12 * 60 * minute, end = t + 7 * 24 * 60 * minute, n = c; t < end; n++) {
          var length = [30, 45, 60, 180, 15][n % 5] * minute;
          guide['c' + c].push({ start: t, end: t + length, title: 'P' + n }); t += length;
        }
      }
      ${snippet('examples/09-epg-rendering/README.md', 'createCursor')}` });
    const result = await page.evaluate(() => {
      let most = 0;
      const time = cursor.current().time;
      list.show(0);
      for (let i = 0; i < 499; i += 1) { onArrow('down'); most = Math.max(most, document.getElementsByTagName('*').length); }
      const row = cursor.current().row;
      const sameTime = cursor.current().time === time;
      for (let i = 0; i < 100; i += 1) onArrow('right');
      const target = cursor.current().programme;
      return { most, row, sameTime, inWindow: target.start >= view.windowStart && target.start < view.windowEnd,
        shown: [...document.querySelectorAll('#channels *')].some((node) => node.textContent === target.title) };
    });
    assert.equal(result.row, 499);
    assert.ok(result.sameTime, 'moving down keeps the time');
    assert.ok(result.inWindow && result.shown, 'the time window follows the focus');
    assert.ok(result.most < 150, `${result.most} nodes`);
    assert.deepEqual(page.problems, []);
    await page.close();
  });
});
