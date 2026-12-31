// Read-only smoke checks for the shared footer. No login, writes or sponsor navigation.
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:3010';
const expectedRoutes = [
  '/', '/discussions', '/communities', '/discussions/new', '/messages', '/profile',
  '/hesaplama', '/hesaplama/balthazard', '/hesaplama/otv', '/hesaplama/erken-emeklilik',
  '/hesaplama/vergi-indirimi', '/hesaplama/engelli-ayligi', '/hesaplama/evde-bakim', '/hesaplama/kidem-ihbar',
  '/help', '/accessibility-settings', '/accessibility', '/security', '/tercihler', '/terms', '/privacy',
  '/about', '/developers', '/webmcp', '/widgets', '/tools', '/brand',
];
const paths = ['/', '/help', '/about', '/hesaplama', '/developers', '/privacy', '/messages'];
const widths = [320, 390, 768, 960, 1366, 1920];
const results = [];
function expect(value, message) { if (!value) throw new Error(message); }
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage'] } : {}),
  });
  try {
    for (const locale of ['tr', 'en']) {
      const context = await browser.newContext({ locale: locale === 'tr' ? 'tr-TR' : 'en-US', reducedMotion: 'reduce', viewport: { width: 960, height: 850 } });
      await context.addCookies([{ name: 'NEXT_LOCALE', value: locale, url: base }]);
      await context.addInitScript(() => {
        localStorage.setItem('engelsizforum_cookie_consent_v2', JSON.stringify({ necessary: true, analytics: false, marketing: false }));
      });
      const p = await context.newPage();
      for (const path of paths) {
        await p.goto(base + path, { waitUntil: 'domcontentloaded' });
        const footer = p.locator('#site-footer');
        await footer.waitFor();
        const nav = footer.locator('nav');
        const links = await nav.locator('a').evaluateAll(elements => elements.map(el => el.getAttribute('href')));
        expect(links.length === expectedRoutes.length && expectedRoutes.every(route => links.includes(route)), locale + ' ' + path + ' missing or duplicate footer destination');
        for (const width of widths) {
          await p.setViewportSize({ width, height: 850 });
          await p.waitForTimeout(100);
          const d = await footer.evaluate(el => ({
            doc: document.documentElement.clientWidth,
            width: el.clientWidth,
            scroll: el.scrollWidth,
            bad: Array.from(el.querySelectorAll('a,button')).filter(node => {
              const r = node.getBoundingClientRect();
              return r.width && (r.left < -2 || r.right > document.documentElement.clientWidth + 2);
            }).map(node => (node.getAttribute('href') || node.textContent || '').trim()),
          }));
          expect(d.scroll <= d.width + 2 && d.bad.length === 0, locale + ' ' + path + ' ' + width + ' footer overflow ' + JSON.stringify(d));
          results.push({ locale, path, width, footer: 'pass' });
        }
      }
      await p.setViewportSize({ width: 390, height: 850 });
      await p.goto(base + '/help', { waitUntil: 'domcontentloaded' });
      const footer = p.locator('#site-footer');
      expect(await footer.locator('nav a[href="/help"][aria-current="page"]').count() === 1, 'Current destination not marked');
      const cookie = footer.getByRole('button', { name: locale === 'tr' ? 'Çerez Tercihleri' : 'Cookie Preferences' });
      await cookie.click();
      await p.locator('aside[role="dialog"]').waitFor({ state: 'visible' });
      results.push({ locale, path: '/help', cookies: 'pass' });
      // Reload instead of saving any cookie choices through the privacy panel.
      await p.reload({ waitUntil: 'domcontentloaded' });
      await footer.getByRole('button', { name: locale === 'tr' ? 'Sayfanın Başına Dön' : 'Back to the top of the page' }).click();
      await p.waitForFunction(() => window.scrollY < 5);
      expect(await p.evaluate(() => document.activeElement?.matches('header.ef-global-nav a[href="/"]')), 'Focus did not move to top navigation');
      results.push({ locale, path: '/help', scrollToTop: 'pass' });
      // Exercise an actual footer client-side navigation.
      await footer.locator('nav a[href="/security"]').click();
      await p.waitForURL(base + '/security');
      results.push({ locale, destination: '/security', footerNavigation: 'pass' });
      await context.close();
    }
    console.log(JSON.stringify({ passed: results.length, results }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message); console.error(JSON.stringify(results)); process.exit(1); });
