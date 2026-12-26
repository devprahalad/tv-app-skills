'use strict';
const path = require('node:path');
const { ROOT } = require('./repo');

let playwright = null;
try { playwright = require('playwright'); } catch { /* the browser tests are skipped */ }

/** Options for describe(): skips the suite when Playwright is not installed. */
const needsBrowser = { skip: playwright ? false : 'Playwright is not installed' };

const asset = (skill, name) => path.join(ROOT, 'skills', skill, 'assets', `${name}.js`);

/** Opens a 1920 x 1080 page that collects script errors in page.problems. */
async function openPage(browser, { html, scripts = [] } = {}) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.problems = [];
  page.on('pageerror', (error) => page.problems.push(error.message));
  if (html) await page.setContent(`<!DOCTYPE html><html><body style="margin:0">${html}</body></html>`);
  for (const file of scripts) await page.addScriptTag({ path: file });
  return page;
}

module.exports = { needsBrowser, openPage, asset, launch: () => playwright.chromium.launch() };
