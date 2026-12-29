import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = 'http://localhost:4174/';
const axeSrc = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const results = [];
const fail = (m) => { results.push('FAIL ' + m); };
const pass = (m) => { results.push('ok   ' + m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch();
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => errors.push('requestfailed ' + r.url()));
  page.on('response', (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()} ${r.url()}`));
  await page.goto(BASE);
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
// Tap like a finger: bring the element into view, let scroll-linked motion
// (card settle) come to rest, then tap its centre. locator.tap() scrolls and
// taps in the same instant, so a settling card can move between press and
// release and the click lands on its parent instead.
async function tapSettled(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const bb = await locator.boundingBox();
  await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
}
// Smooth scrolling takes longer the further it goes, so after a jump link wait
// until the page has stopped moving instead of a fixed time.
async function scrollSettled(page, max = 5000) {
  await page.waitForTimeout(600);
  let last = await page.evaluate(() => scrollY), still = 0;
  for (let t = 600; t < max && still < 3; t += 100) {
    await page.waitForTimeout(100);
    const y = await page.evaluate(() => scrollY);
    still = y === last ? still + 1 : 0; last = y;
  }
  await page.waitForTimeout(150);
}
async function scrollAll(page) {
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 300) { await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(60); }
  await page.waitForTimeout(1700);
}

// ---------- 1. layout at every width, both themes ----------
for (const colorScheme of ['light', 'dark']) {
  for (const width of [320, 360, 390, 414, 600, 734, 735, 833, 834, 1024, 1068, 1069, 1280, 1440, 1920]) {
    const { ctx, page, errors } = await open({ viewport: { width, height: 800 }, colorScheme });
    await scrollAll(page);
    const r = await page.evaluate(() => {
      const out = {};
      out.overflowX = document.documentElement.scrollWidth - window.innerWidth;
      // elements poking outside the viewport horizontally
      out.outside = [...document.querySelectorAll('body *')].filter((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width || getComputedStyle(el).position === 'fixed') return false;
        if (el.closest('.visually-hidden, dialog, .toast-region, .globalnav-flyout, .skip-link, .projects-track, .section-chips-track')) return false;
        return b.right > window.innerWidth + 0.5 || b.left < -0.5;
      }).map((el) => el.className || el.tagName).slice(0, 5);
      const btns = [...document.querySelectorAll('main .button, footer .button')].filter((b) => b.offsetParent);
      out.heights = [...new Set(btns.map((b) => b.offsetHeight))];
      out.iconRule = [...document.querySelectorAll('.button')].filter((b) => b.offsetParent).every((b) => b.querySelectorAll('svg').length === 1 && b.firstElementChild?.tagName.toLowerCase() === 'svg');
      const vis = [...document.querySelectorAll('.button')].filter((b) => b.offsetParent);
      out.primaryLook = [...new Set(vis.filter((b) => !b.classList.contains('button-secondary')).map((b) => { const c = getComputedStyle(b); return c.backgroundColor + '|' + c.color; }))];
      out.secondaryLook = [...new Set(vis.filter((b) => b.classList.contains('button-secondary')).map((b) => { const c = getComputedStyle(b); return c.borderTopColor + '|' + c.color; }))];
      out.widths = [...new Set(btns.map((b) => b.offsetWidth))];
      out.cardStyles = [...new Set([...document.querySelectorAll('.card, .tile')].map((el) => { const c = getComputedStyle(el); return [c.backgroundColor, c.borderTopLeftRadius, c.textAlign].join('/'); }))];
      out.groups = [...document.querySelectorAll('main .button-group')].map((g) =>
        [...new Set([...g.querySelectorAll('.button')].map((b) => b.offsetWidth))]);
      // text overflowing its own box (clipped words)
      out.textOverflow = [...document.querySelectorAll('main *')].filter((el) => el.children.length === 0 && !el.closest('.visually-hidden') && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible').length;
      out.hidden = 0;
      out.theme = document.documentElement.dataset.theme;
      out.stats = [...document.querySelectorAll('.stat-value > span[aria-hidden="true"]:not(.stat-value-ghost)')].map((s) => s.textContent);
      out.statMisaligned = [...document.querySelectorAll('.stats')].some((row) => {
        const vals = [...row.querySelectorAll('.stat-value')].map((v) => v.getBoundingClientRect());
        const rows = {};
        vals.forEach((v) => { const k = Math.round(v.top / 40); (rows[k] ||= []).push(v.top); });
        return vals.some((v, i) => vals.some((u) => Math.abs(u.top - v.top) > 0.5 && Math.abs(u.top - v.top) < 40));
      });
      out.tileBgs = [...new Set([...document.querySelectorAll('.tile')].map((el) => getComputedStyle(el).backgroundColor))];
      out.cardBgs = [...new Set([...document.querySelectorAll('.card, .contact-card')].map((el) => getComputedStyle(el).backgroundColor))];
      const allText = document.body.innerText + document.title + [...document.querySelectorAll('meta')].map((m) => m.content).join(' ') + [...document.querySelectorAll('[aria-label],[alt]')].map((e) => e.getAttribute('aria-label') || e.getAttribute('alt')).join(' ');
      out.emDash = (allText.match(/\u2014/g) || []).length;
      out.smallTargets = [...document.querySelectorAll('a, button')].filter((el) => el.offsetParent && !el.closest('.skip-link, .globalnav-flyout')).map((el) => { const b = el.getBoundingClientRect(); return [el.textContent.trim().slice(0, 20) || el.getAttribute('aria-label'), Math.round(b.width), Math.round(b.height)]; }).filter(([, w, h]) => w < 24 || h < 24);
      out.navLinksVisible = getComputedStyle(document.querySelector('.globalnav-list')).display !== 'none';
      out.menuBtnVisible = getComputedStyle(document.querySelector('.globalnav-menu-toggle')).display !== 'none';
      // nav: every link fits (no overlap between list and actions)
      const list = document.querySelector('.globalnav-list').getBoundingClientRect();
      const actions = document.querySelector('.globalnav-actions').getBoundingClientRect();
      const brand = document.querySelector('.globalnav-brand').getBoundingClientRect();
      out.navOverlap = out.navLinksVisible && (list.right > actions.left + 0.5 || brand.right > list.left + 0.5);
      out.navH = Math.round(document.querySelector('.globalnav').getBoundingClientRect().height);
      return out;
    });
    const tag = `${colorScheme} ${width}px`;
    check(r.overflowX <= 0 && r.outside.length === 0, `${tag}: no horizontal overflow ${r.overflowX} ${r.outside.join(',')}`);
    check(r.heights.length === 1 && r.heights[0] === 44, `${tag}: all buttons 44px tall ${JSON.stringify(r.heights)}`);
    const expectP = colorScheme === 'dark' ? 'rgb(245, 245, 247)|rgb(29, 29, 31)' : 'rgb(0, 113, 227)|rgb(255, 255, 255)';
    const expectS = colorScheme === 'dark' ? 'rgb(245, 245, 247)|rgb(245, 245, 247)' : 'rgb(0, 102, 204)|rgb(0, 102, 204)';
    check(r.primaryLook.length === 1 && r.primaryLook[0] === expectP && r.secondaryLook.length === 1 && r.secondaryLook[0] === expectS, `${tag}: theme-specific, uniform button colours ${JSON.stringify([r.primaryLook, r.secondaryLook])}`);
    check(r.iconRule, `${tag}: every button has exactly one leading icon`);
    check(r.widths.length === 1, `${tag}: every button the same width ${JSON.stringify(r.widths)}`);
    check(r.cardStyles.length === 1, `${tag}: experience cards match other cards ${JSON.stringify(r.cardStyles)}`);
    check(r.groups.every((g) => g.length === 1), `${tag}: buttons in each pair equal width ${JSON.stringify(r.groups)}`);
    check(r.textOverflow === 0, `${tag}: no clipped text (${r.textOverflow})`);
        check(r.tileBgs.length === 1 && r.cardBgs.length === 1, `${tag}: uniform tiles/cards ${r.tileBgs} | ${r.cardBgs}`);
    check(r.tileBgs[0] !== 'rgb(0, 0, 0)' || colorScheme === 'dark', `${tag}: no black tiles in light mode`);
    check(r.emDash === 0, `${tag}: no em dashes in text/meta/labels (${r.emDash})`);
    check(r.smallTargets.length === 0, `${tag}: all targets >= 24x24 (WCAG 2.5.8) ${JSON.stringify(r.smallTargets)}`);
    check(!r.statMisaligned, `${tag}: stat numbers aligned per row`);
    check(r.theme === colorScheme, `${tag}: theme follows system (${r.theme})`);
    check(JSON.stringify(r.stats) === JSON.stringify(['1,210', '412', '3 weeks', '1,210', '100+', '95%+', '20%', '37', '9', '37', '18/18']), `${tag}: counters land on data values ${r.stats.join(' ')}`);
    check(r.navLinksVisible === width > 833 && r.menuBtnVisible === width <= 833, `${tag}: nav mode correct (links ${r.navLinksVisible}, menu ${r.menuBtnVisible})`);
    check(!r.navOverlap && r.navH === 44, `${tag}: nav 44px, no overlap (h=${r.navH})`);
    check(errors.length === 0, `${tag}: no console/network errors ${errors.join(' | ')}`);
    await ctx.close();
  }
}

// ---------- 2. nav links + anchors (desktop) ----------
{
  const { ctx, page, errors } = await open();
  for (const id of ['about', 'featured', 'experience', 'cases', 'projects', 'github', 'skills', 'certifications', 'contact']) {
    await page.click(`.globalnav-list a[href="#${id}"]`);
    await scrollSettled(page);
    const top = await page.evaluate((id) => {
      const el = document.getElementById(id);
      const atBottom = Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
      return { top: Math.round(el.getBoundingClientRect().top), atBottom, hash: location.hash };
    }, id);
    check((Math.abs(top.top - 44) <= 1 || top.atBottom) && top.hash === '#' + id, `nav "${id}" scrolls section under nav (top=${top.top}, hash=${top.hash})`);
  }
  await page.click('.globalnav-brand'); await scrollSettled(page);
  const brand = await page.evaluate(() => ({ y: scrollY, hash: location.hash, href: location.href, focus: document.activeElement?.id }));
  check(brand.y === 0 && brand.hash === '' && brand.href === 'http://localhost:4174/' && brand.focus === 'main', 'name link: back to top, clean address, focus on main ' + JSON.stringify(brand));
  {
    const fresh = await ctx.newPage();
    await fresh.goto(BASE + '#top'); await fresh.waitForTimeout(400);
    check((await fresh.evaluate(() => location.href)) === 'http://localhost:4174/', 'old #top links get a clean address on load');
    await fresh.close();
  }
  // footer section links
  for (const id of ['about', 'contact']) {
    await page.click(`.footer a[href="#${id}"]`); await scrollSettled(page);
    const t = await page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), id);
    const atBottom = await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1);
    check(Math.abs(t - 44) <= 1 || atBottom, `footer "${id}" link works (top=${t})`);
  }
  // hero Contact button
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.click('.hero a[href="#contact"]'); await scrollSettled(page);
  check(await page.evaluate(() => location.hash === '#contact'), 'hero Contact button goes to #contact');
  check(errors.length === 0, 'nav: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 2b. motion: progress bar, scrollspy, spotlight, theme reveal ----------
{
  const { ctx, page, errors } = await open();
  check(await page.evaluate(() => !document.querySelector('.globalnav-progress')), 'no separate progress bar under the nav (only the section underline)');
  for (const id of ['experience', 'skills', 'certifications']) {
    await page.click(`.globalnav-list a[href="#${id}"]`); await scrollSettled(page);
    const r = await page.evaluate((id) => {
      const link = document.querySelector(`.globalnav-list a[href="#${id}"]`);
      const ind = document.querySelector('.globalnav-indicator');
      const a = link.getBoundingClientRect(); const b = ind.getBoundingClientRect();
      return { current: link.getAttribute('aria-current'), others: document.querySelectorAll('.globalnav-list a[aria-current]').length, op: getComputedStyle(ind).opacity, under: Math.abs((a.left + a.width / 2) - (b.left + b.width / 2)) < 2 && b.width > 10 };
    }, id);
    check(r.current === 'location' && r.others === 1 && r.op === '1' && r.under, `scrollspy marks ${id} and underline sits under it ${JSON.stringify(r)}`);
  }
  // spotlight follows the cursor over a card
  const card = page.locator('#skills .card').first();
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.move(box.x + 60, box.y + 50); await page.waitForTimeout(500);
  const spot = await card.evaluate((el) => ({ mx: el.style.getPropertyValue('--mx'), my: el.style.getPropertyValue('--my'), glow: getComputedStyle(el, '::before').opacity }));
  check(Math.abs(parseFloat(spot.mx) - 60) < 1 && Math.abs(parseFloat(spot.my) - 50) < 1 && spot.glow === '1', 'card spotlight follows the cursor ' + JSON.stringify(spot));
  await page.mouse.move(2, 2);
  // theme toggle uses a view transition and spins the icon in
  await page.evaluate(() => { window.__vt = 0; const o = document.startViewTransition.bind(document); document.startViewTransition = (cb) => { window.__vt++; return o(cb); }; });
  await page.click(`.globalnav-actions button[aria-label^="Switch to"]`); await page.waitForTimeout(800);
  const vt = await page.evaluate(() => ({ vt: window.__vt, theme: document.documentElement.dataset.theme, icon: document.querySelector('.theme-icon').dataset.mode, rays: getComputedStyle(document.querySelector('.theme-icon-rays')).opacity }));
  check(vt.vt === 1 && vt.theme === 'dark' && vt.icon === 'dark' && vt.rays === '0', 'theme toggle: crossfade view transition, icon morphed to moon ' + JSON.stringify(vt));
  // fallback without View Transitions: colour fade class for the fade duration, icon still morphs
  await page.evaluate(() => { document.startViewTransition = undefined; });
  await page.click(`.globalnav-actions button[aria-label^="Switch to"]`); await page.waitForTimeout(60);
  const fb = await page.evaluate(() => ({ fading: document.documentElement.classList.contains('theme-fading'), theme: document.documentElement.dataset.theme, morphing: document.querySelector('.theme-icon-rays').getAnimations().length > 0 }));
  await page.waitForTimeout(1000);
  const fb2 = await page.evaluate(() => document.documentElement.classList.contains('theme-fading'));
  check(fb.fading && fb.theme === 'light' && fb.morphing && !fb2, 'fallback theme fade (no View Transitions) ' + JSON.stringify(fb));
  check(errors.length === 0, 'motion: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page } = await open({ reducedMotion: 'reduce' });
  await page.evaluate(() => { window.__vt = 0; const o = document.startViewTransition.bind(document); document.startViewTransition = (cb) => { window.__vt++; return o(cb); }; });
  const r = await page.evaluate(async () => {
    document.querySelector(`.globalnav-actions button[aria-label^="Switch to"]`).click();
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    return { vt: window.__vt, iconMoves: document.querySelector('.theme-icon-rays').getAnimations().some((a) => a.effect.getTiming().duration > 50) };
  });
  await page.waitForTimeout(1000);
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check(r.vt === 1 && !r.iconMoves && theme === 'dark', 'reduced motion: theme still crossfades, icon swaps without spin/scale ' + JSON.stringify(r));
  await ctx.close();
}

// ---------- 2d. button hover: same glow + lift on filled and outline buttons ----------
for (const colorScheme of ['light', 'dark']) {
  const { ctx, page } = await open({ colorScheme });
  const out = [];
  for (const sel of ['.hero .button:not(.button-secondary)', '.hero .button-secondary']) {
    const btn = page.locator(sel);
    const before = await btn.evaluate((b) => getComputedStyle(b).backgroundColor);
    await btn.hover(); await page.waitForTimeout(450);
    const s = await btn.evaluate((b) => { const c = getComputedStyle(b); return { bg: c.backgroundColor, shadow: c.boxShadow, tf: c.transform }; });
    out.push({ sel, changed: s.bg !== before, glow: s.shadow !== 'none', lifted: s.tf !== 'none' });
    await page.mouse.move(2, 2); await page.waitForTimeout(400);
  }
  check(out.every((o) => o.changed && o.glow && o.lifted), `${colorScheme}: hover glows, lifts and changes colour on filled and outline buttons ${JSON.stringify(out)}`);
  await ctx.close();
}

// ---------- 2c. phone motion: tap ripple, bottom sheet, current section in menu ----------
{
  const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const card = page.locator('#skills .card').first();
  await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); // let it settle to full size
  const box = await card.boundingBox();
  await page.touchscreen.tap(box.x + 40, box.y + 30); await page.waitForTimeout(80);
  const tap = await card.evaluate((el) => ({ tapped: el.classList.contains('is-tapped'), mx: el.style.getPropertyValue('--mx'), anim: getComputedStyle(el, '::before').animationName }));
  await page.waitForTimeout(900);
  const after = await card.evaluate((el) => el.classList.contains('is-tapped'));
  check(tap.tapped && Math.abs(parseFloat(tap.mx) - 40) < 1 && tap.anim === 'tap-glow' && !after, 'tap sends a glow ripple from the tap point ' + JSON.stringify(tap));
  // current section is marked in the phone menu
  await page.evaluate(() => document.getElementById('skills').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(500);
  // Tap by coordinates: Playwright's locator.tap() scrolls sticky elements, a real tap doesn't.
  const tapMenu = async () => { const bb = await page.locator('.globalnav-menu-toggle').boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); };
  await tapMenu(); await page.waitForTimeout(400);
  const cur = await page.evaluate(() => [...document.querySelectorAll('.globalnav-flyout-link[aria-current="location"]')].map((a) => a.getAttribute('href')));
  check(JSON.stringify(cur) === '["#skills"]', 'phone menu marks the current section ' + JSON.stringify(cur));
  await tapMenu(); await page.waitForTimeout(400);
  // details slide up as a bottom sheet
  await tapSettled(page, page.locator('.tile .button:not(.button-secondary)').first()); await page.waitForTimeout(60);
  const sheet = await page.evaluate(() => getComputedStyle(document.querySelector('dialog.modal')).animationName);
  check(sheet === 'sheet-in', 'phone details open as a bottom sheet (' + sheet + ')');
  await page.waitForTimeout(600); await page.locator('.modal-close').tap(); await page.waitForTimeout(60);
  const out = await page.evaluate(() => getComputedStyle(document.querySelector('dialog.modal')).animationName);
  await page.waitForTimeout(500);
  check(out === 'sheet-out' && !(await page.evaluate(() => document.querySelector('dialog.modal').open)), 'bottom sheet slides away on close');
  check(errors.length === 0, 'phone motion: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 2e. phone extras: back-to-top, projects carousel, swipe-to-close sheet, haptics ----------
{
  const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await page.evaluate(() => { window.__vib = []; navigator.vibrate = (ms) => { window.__vib.push(ms); return true; }; });
  // back to top
  const btt = () => page.evaluate(() => { const b = document.querySelector('.back-to-top'); return { shown: b.classList.contains('is-shown'), inert: b.hasAttribute('inert'), off: +b.querySelectorAll('circle')[1].getAttribute('stroke-dashoffset') }; });
  const top0 = await btt();
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: 'instant' })); await page.waitForTimeout(500);
  const mid = await btt();
  check(!top0.shown && top0.inert && mid.shown && !mid.inert && mid.off < top0.off, 'back-to-top hidden at top, appears after scrolling with ring filling ' + JSON.stringify([top0, mid]));
  const bb = await page.locator('.back-to-top').boundingBox();
  await page.touchscreen.tap(bb.x + 24, bb.y + 24); await page.waitForTimeout(1500);
  const after = await page.evaluate(() => ({ y: scrollY, url: location.href }));
  check(after.y === 0 && after.url === 'http://localhost:4174/' && !(await btt()).shown, 'back-to-top returns to the top with a clean address ' + JSON.stringify(after));
  // carousel
  await page.evaluate(() => document.getElementById('projects').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(300);
  const car = await page.evaluate(() => { const t = document.querySelector('.projects-track'); return { scrolls: t.scrollWidth > t.clientWidth + 50, snap: getComputedStyle(t).scrollSnapType, dots: document.querySelectorAll('.carousel-dot').length, active: [...document.querySelectorAll('.carousel-dot')].findIndex((d) => d.classList.contains('is-active')) }; });
  check(car.scrolls && car.snap.startsWith('x') && car.dots === 3 && car.active === 0, 'projects are a snapping carousel with 3 dots ' + JSON.stringify(car));
  await page.locator('.carousel-dots').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const dot3 = await page.locator('.carousel-dot').nth(2).boundingBox();
  await page.touchscreen.tap(dot3.x + dot3.width / 2, dot3.y + dot3.height / 2); await page.waitForTimeout(900);
  const car2 = await page.evaluate(() => { const t = document.querySelector('.projects-track'); const c = t.children[2].getBoundingClientRect(); return { active: [...document.querySelectorAll('.carousel-dot')].findIndex((d) => d.classList.contains('is-active')), current: document.querySelector('.carousel-dot[aria-current="true"]')?.getAttribute('aria-label'), visible: c.left >= 0 && c.right <= innerWidth + 1 }; });
  check(car2.active === 2 && car2.visible && /3 of 3/.test(car2.current), 'tapping the third dot shows the third project ' + JSON.stringify(car2));
  await page.evaluate(() => { const t = document.querySelector('.projects-track'); t.scrollTo({ left: t.children[1].offsetLeft - 20, behavior: 'instant' }); }); await page.waitForTimeout(400);
  check((await page.evaluate(() => [...document.querySelectorAll('.carousel-dot')].findIndex((d) => d.classList.contains('is-active')))) === 1, 'swiping to the second project moves the active dot');
  // sheet: short drag snaps back, long drag closes
  const cdp = await ctx.newCDPSession(page);
  const drag = async (from, to) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: from }] });
    for (let y = from; y <= to; y += 20) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y }] });
    await page.waitForTimeout(250); // slow release, so only the distance counts
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await tapSettled(page, page.locator('.tile .button:not(.button-secondary)').first()); await page.waitForTimeout(700);
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.sheet-grabber')).display === 'block'), 'phone sheet shows a grab handle');
  await drag(120, 180); await page.waitForTimeout(500);
  const snap = await page.evaluate(() => ({ open: document.querySelector('dialog.modal').open, tf: document.querySelector('dialog.modal').style.transform }));
  check(snap.open && snap.tf === '', 'short drag snaps the sheet back ' + JSON.stringify(snap));
  await drag(120, 400); await page.waitForTimeout(700);
  check(!(await page.evaluate(() => document.querySelector('dialog.modal').open)), 'dragging the sheet down closes it');
  // haptics on theme toggle (Android-style vibrate stub)
  const tb = await page.locator(`.globalnav-actions button[aria-label^="Switch to"]`).first().boundingBox();
  await page.touchscreen.tap(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.waitForTimeout(300);
  check((await page.evaluate(() => window.__vib.length)) >= 2, 'haptic tick on back-to-top, sheet swipe and theme toggle');
  check(errors.length === 0, 'phone extras: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page } = await open();
  const d = await page.evaluate(() => ({ dots: getComputedStyle(document.querySelector('.carousel-dots')).display, grid: getComputedStyle(document.querySelector('.projects-track')).display }));
  check(d.dots === 'none' && d.grid === 'grid', 'desktop keeps the projects grid, no carousel dots ' + JSON.stringify(d));
  // back-to-top on desktop too
  const st = () => page.evaluate(() => { const b = document.querySelector('.back-to-top'); return { shown: b.classList.contains('is-shown'), inert: b.hasAttribute('inert'), op: getComputedStyle(b).opacity }; });
  const a0 = await st();
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' })); await page.waitForTimeout(600);
  const a1 = await st();
  await page.click('.back-to-top'); await page.waitForTimeout(1500);
  const a2 = await page.evaluate(() => ({ y: scrollY, url: location.href, focus: document.activeElement?.id }));
  check(!a0.shown && a0.inert && a1.shown && !a1.inert && a1.op === '1' && a2.y === 0 && a2.url === 'http://localhost:4174/' && a2.focus === 'main', 'desktop back-to-top appears after scrolling and returns to the top ' + JSON.stringify([a0, a1, a2]));
  // it never covers footer text at the very bottom
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(500);
  const cover = await page.evaluate(() => { const b = document.querySelector('.back-to-top').getBoundingClientRect(); return [...document.querySelectorAll('.footer a, .footer p, .footer h2')].filter((el) => { const r = el.getBoundingClientRect(); return !(r.right < b.left || r.left > b.right || r.bottom < b.top || r.top > b.bottom); }).map((el) => el.textContent); });
  check(cover.length === 0, 'back-to-top does not cover footer text ' + JSON.stringify(cover));
  await ctx.close();
}

// ---------- 2f. desktop extras: ⌘K palette, copy toast, tilt, stat replay ----------
{
  const { ctx, page, errors } = await open();
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost:4174' });
  const state = () => page.evaluate(() => { const d = document.querySelector('dialog.palette'); return { open: d.open, focus: document.activeElement?.className, opts: d.querySelectorAll('[role=option]').length, active: document.querySelector('.palette-input').getAttribute('aria-activedescendant') }; });
  await page.keyboard.press('Control+k'); await page.waitForTimeout(300);
  const s1 = await state();
  check(s1.open && s1.focus === 'palette-input' && s1.opts === 14 && s1.active === 'cmd-go-about', 'Ctrl+K opens the palette with the search focused and 14 actions ' + JSON.stringify(s1));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  check((await state()).active === 'cmd-go-experience', 'arrow keys move the highlighted option');
  await page.keyboard.type('cv'); await page.waitForTimeout(100);
  const s2 = await state();
  check(s2.opts === 1 && s2.active === 'cmd-download', 'typing filters results ' + JSON.stringify(s2));
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.keyboard.press('Enter')]);
  check(dl.suggestedFilename() === 'Muhammad-Abdullah-CV.pdf' && !(await state()).open, 'Enter on "Download CV" downloads it and closes the palette');
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250); await page.keyboard.type('email'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  const clip = await page.evaluate(async () => ({ clip: await navigator.clipboard.readText(), toast: document.querySelector('.toast.is-shown')?.textContent, live: document.querySelector('.toast-region').getAttribute('aria-live') }));
  check(clip.clip === 'muhammaddabddullah@outlook.com' && clip.toast === 'Email address copied' && clip.live === 'polite', 'copy email puts it on the clipboard and shows an announced toast ' + JSON.stringify(clip));
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250); await page.keyboard.type('skills'); await page.keyboard.press('Enter'); await scrollSettled(page);
  const nav = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('skills').getBoundingClientRect().top) }));
  check(nav.hash === '#skills' && Math.abs(nav.top - 44) <= 1, 'palette "Skills" jumps to the section ' + JSON.stringify(nav));
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250); await page.keyboard.type('zzzz'); await page.waitForTimeout(100);
  check(await page.evaluate(() => document.querySelector('.palette-empty')?.textContent === 'No matches'), 'no-match state shown');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  check(!(await state()).open, 'Escape closes the palette');
  // nav button opens it; focus returns to the button on close
    await page.click('.globalnav-kbd'); await page.waitForTimeout(300);
  check((await state()).open, 'key-hint button in the nav opens the palette');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  check(await page.evaluate(() => document.activeElement?.classList.contains('globalnav-kbd')), 'focus returns to the nav button after closing');
  // tilt follows the cursor on a contact card
  const cc = page.locator('.contact-card').first(); await cc.scrollIntoViewIfNeeded(); const cb = await cc.boundingBox();
  await page.mouse.move(cb.x + cb.width - 10, cb.y + 10); await page.waitForTimeout(400);
  const tilt = await cc.evaluate((el) => ({ rx: parseFloat(el.style.getPropertyValue('--rx')), ry: parseFloat(el.style.getPropertyValue('--ry')), tf: getComputedStyle(el).transform }));
  check(tilt.rx > 0 && tilt.ry > 0 && tilt.ry <= 2 && tilt.tf.startsWith('matrix3d'), 'contact card tilts toward the cursor (≤2°) ' + JSON.stringify(tilt));
  await page.mouse.move(2, 2);
  // hovering a stat replays its count-up
  const stat = page.locator('#experience .stat-value').first(); await stat.scrollIntoViewIfNeeded(); await page.waitForTimeout(1800);
  await stat.hover(); await page.waitForTimeout(150);
  const mid = await stat.evaluate((el) => el.querySelector('span[aria-hidden="true"]:not(.stat-value-ghost)').textContent);
  await page.waitForTimeout(1600);
  const end = await stat.evaluate((el) => el.querySelector('span[aria-hidden="true"]:not(.stat-value-ghost)').textContent);
  check(mid !== '1,210' && end === '1,210', `hovering a stat replays its count-up (${mid} -> ${end})`);
  check(errors.length === 0, 'desktop extras: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.globalnav-kbd')).display === 'none'), 'phones: no ⌘K button in the nav');
  await ctx.close();
}
for (const colorScheme of ['light', 'dark']) {
  const { ctx, page } = await open({ colorScheme, reducedMotion: 'reduce', bypassCSP: true });
  await page.addScriptTag({ content: axeSrc });
  await page.keyboard.press('Control+k'); await page.waitForTimeout(300);
  const v = await page.evaluate(async () => (await axe.run(document.querySelector('dialog.palette'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).join(', ')}`));
  check(v.length === 0, `axe palette ${colorScheme}: ${v.join(' || ') || 'clean'}`);
  await ctx.close();
}

// ---------- 2g. scroll-linked effects: settle, hero recede, About word highlight ----------
{
  const { ctx, page, errors } = await open();
  const read = () => page.evaluate(() => {
    const card = document.querySelector('#skills .card');
    const cs = getComputedStyle(card);
    const words = document.querySelectorAll('.about-copy [data-word]');
    return { settle: parseFloat(card.style.getPropertyValue('--settle') || '1'), scale: cs.scale, cardTop: Math.round(card.getBoundingClientRect().top), lit: document.querySelectorAll('.about-copy [data-word].is-lit').length, words: words.length, recede: parseFloat(document.querySelector('.hero-content').style.getPropertyValue('--recede') || '0'), heroOpacity: getComputedStyle(document.querySelector('.hero-content')).opacity };
  });
  const r0 = await read();
  check(r0.recede === 0 && r0.heroOpacity === '1' && r0.lit < r0.words, 'at the top: hero at full size/opacity, About text not yet lit ' + JSON.stringify(r0));
  // skills card just peeking in at the bottom: still settling
  await page.evaluate(() => { const c = document.querySelector('#skills .card'); scrollTo({ top: c.getBoundingClientRect().top + scrollY - innerHeight + 40, behavior: 'instant' }); }); await page.waitForTimeout(200);
  const r1 = await read();
  await page.evaluate(() => { const c = document.querySelector('#skills .card'); scrollTo({ top: c.getBoundingClientRect().top + scrollY - 150, behavior: 'instant' }); }); await page.waitForTimeout(200);
  const r2 = await read();
  check(r1.settle < 0.3 && parseFloat(r1.scale) < 0.975 && r2.settle === 1 && parseFloat(r2.scale) === 1, `cards settle into place as they scroll in (${r1.settle}, scale ${r1.scale} -> ${r2.settle}, scale ${r2.scale})`);
  check(r2.recede === 1 && parseFloat(r2.heroOpacity) < 0.5, 'hero has receded once scrolled past ' + JSON.stringify({ recede: r2.recede, op: r2.heroOpacity }));
  check(r2.lit === r2.words, 'About words are all lit once read past');
  // mid-About: some words lit, some not
  await page.evaluate(() => { const a = document.querySelector('.about-copy'); scrollTo({ top: a.getBoundingClientRect().top + scrollY - innerHeight * 0.62 + a.offsetHeight / 2, behavior: 'instant' }); }); await page.waitForTimeout(200);
  const r3 = await read();
  const colors = await page.evaluate(() => { const lit = document.querySelector('.about-copy [data-word].is-lit'); const dim = document.querySelector('.about-copy [data-word]:not(.is-lit)'); return [getComputedStyle(lit).color, getComputedStyle(dim).color]; });
  check(r3.lit > 10 && r3.lit < r3.words - 10 && colors[0] !== colors[1], `About text lights up word by word (${r3.lit}/${r3.words} lit) ${colors}`);
  check(errors.length === 0, 'scroll effects: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page } = await open({ reducedMotion: 'reduce' });
  await page.evaluate(() => { const c = document.querySelector('#skills .card'); scrollTo({ top: c.getBoundingClientRect().top + scrollY - innerHeight + 40, behavior: 'instant' }); }); await page.waitForTimeout(200);
  const r = await page.evaluate(() => ({ scale: getComputedStyle(document.querySelector('#skills .card')).scale, lit: document.querySelectorAll('.about-copy [data-word].is-lit').length, words: document.querySelectorAll('.about-copy [data-word]').length }));
  check((r.scale === 'none' || parseFloat(r.scale) === 1) && r.lit === r.words, 'reduced motion: no settle/recede movement, About highlight still works ' + JSON.stringify(r));
  await ctx.close();
}

// ---------- 2h. phone section chips + whoami ----------
{
  const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const chips = () => page.evaluate(() => ({ shown: getComputedStyle(document.querySelector('.section-chips')).display, top: Math.round(document.querySelector('.section-chips').getBoundingClientRect().top), current: [...document.querySelectorAll('.section-chip[aria-current="location"]')].map((a) => a.getAttribute('href')) }));
  const c0 = await chips();
  await page.evaluate(() => document.getElementById('certifications').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(700);
  const c1 = await chips();
  const vis = await page.evaluate(() => { const t = document.querySelector('.section-chips-track'); const a = t.querySelector('.is-current').getBoundingClientRect(); return a.left >= 0 && a.right <= innerWidth; });
  check(c0.shown === 'block' && c1.top === 44 && JSON.stringify(c1.current) === '["#certifications"]' && vis, 'phone chips stick under the nav and track the current section ' + JSON.stringify([c0, c1, vis]));
  const skills = await page.locator('.section-chip[href="#skills"]').boundingBox();
  await page.touchscreen.tap(skills.x + skills.width / 2, skills.y + skills.height / 2); await scrollSettled(page);
  const land = await page.evaluate(() => Math.round(document.getElementById('skills').getBoundingClientRect().top));
  check(Math.abs(land - 88) <= 1, 'tapping a chip lands the section just below both bars (' + land + ')');
  check(errors.length === 0, 'chips: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page } = await open();
  const w = await page.evaluate(() => ({ chips: getComputedStyle(document.querySelector('.section-chips')).display, text: document.querySelector('.whoami')?.textContent, blink: getComputedStyle(document.querySelector('.whoami-caret')).animationName }));
  check(w.chips === 'none' && /\$ whoami\s*muhammad abdullah · soc analyst · islamabad, pk/.test(w.text) && w.blink === 'caret-blink', 'desktop: no chips; whoami line with blinking caret ' + JSON.stringify(w));
  await ctx.close();
  const r = await open({ reducedMotion: 'reduce' });
  check((await r.page.evaluate(() => getComputedStyle(document.querySelector('.whoami-caret')).animationName)) === 'none', 'reduced motion: caret does not blink');
  await r.ctx.close();
}

// ---------- 2h2. GitHub repositories ----------
{
  const { ctx, page, errors } = await open();
  const g = await page.evaluate(() => {
    const groups = [...document.querySelectorAll('#github .repo-group')].map((el) => ({
      label: el.querySelector('h3')?.textContent,
      rows: el.querySelectorAll('.cert-row').length,
    }));
    const links = [...document.querySelectorAll('#github a.repo-name')];
    return {
      groups,
      links: links.length,
      ok: links.every((a) => a.target === '_blank' && a.rel.includes('noopener') && a.href.startsWith('https://github.com/muhammad1502/') && a.textContent.includes('opens in a new tab')),
      unique: new Set(links.map((a) => a.href)).size,
      minH: Math.min(...links.map((a) => a.getBoundingClientRect().height)),
    };
  });
  check(JSON.stringify(g.groups) === '[{"label":"Own projects","rows":16},{"label":"University","rows":7}]', 'GitHub: own projects (16) then University (7) ' + JSON.stringify(g.groups));
  check(g.links === 23 && g.unique === 23 && g.ok && g.minH >= 24, 'GitHub: 23 distinct repo links, new tab, 24px+ targets ' + JSON.stringify(g));
  check(errors.length === 0, 'GitHub: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 2i. write-up ----------
{
  const { ctx, page, errors } = await open();
  const btn = page.locator('#projects .button:not(.button-secondary)');
  check((await btn.count()) === 1, 'one "Read write-up" button (GitLab Triage Accelerator)');
  await btn.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await btn.click(); await page.waitForTimeout(600);
  const m = await page.evaluate(() => { const d = document.querySelector('dialog.modal'); return { open: d.open, title: d.querySelector('.modal-headline')?.textContent, sections: [...d.querySelectorAll('.modal-section-title')].map((h) => h.textContent), link: d.querySelector('a.button')?.getAttribute('href'), emdash: (d.innerText.match(/\u2014/g) || []).length }; });
  check(m.open && m.title === 'Taking the repetitive clicks out of GitLab triage' && m.sections.length === 5 && m.link === 'https://github.com/muhammad1502/gitlab-automator' && m.emdash === 0, 'write-up opens with its 5 sections and repo link ' + JSON.stringify(m));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  check(await page.evaluate(() => document.activeElement?.textContent.startsWith('Read write-up')), 'focus returns to "Read write-up"');
  check(errors.length === 0, 'write-up: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 2j. case studies ----------
{
  const { ctx, page, errors } = await open();
  const btns = page.locator('#cases .button');
  const n = await btns.count();
  check(n === 7, 'seven case study buttons ' + n);
  // Client and people names that must never be published, stored only as
  // truncated SHA-256 fingerprints so this public file doesn't reveal them.
  // Add one: node -e "console.log(require('crypto').createHash('sha256').update('name in lowercase').digest('hex').slice(0,16))"
  const CLIENT_FINGERPRINTS = new Set(['0007a2812d74bb9a', '020803e743bf2eb4', '0366133051436aa9', '03fa5f4c2a3e699c', '058458ef7745f013', '059d49674f2e2802', '08c5ef873ca16c6c', '0919f46ddbf14188', '0d621740828ed64d', '10e0c42f859510bc', '123ae28ae5e27208', '12884795d9986131', '15ab606df16afe83', '19593374e8562344', '1ab4838653f86499', '1bb36097d74b302b', '1c4226d9e630e3c9', '1fda7c7785109d40', '22f7283ed560d512', '23dfd84297977a37', '2401a803f70c2865', '2807b668735f291f', '2a8b87ec63e8d1a5', '2aba5e12849e070d', '2c3792b49cf7b4f4', '312281f3d0ccc78e', '3218efd4ad01179b', '321a261b46d7c70a', '334a423d91e7e2c6', '36832c71ac5ca6c8', '3863e6e577d68b3e', '3a7e322677f2de65', '3ba86a659b0ac217', '3bf39bf3fe465c06', '3f1b39a2f993e40c', '3fb832a644f7547a', '4663e43ba749eecd', '49184e60115f91df', '4aa59b5a3761c438', '4d889be38f13ead7', '4d9caf0249151896', '5416cebfd961d9e8', '54235e6a8c59a289', '56ae443127a552fa', '58783b218b78dfcf', '5afa4da2d9445416', '5cbb80cf8115f2b0', '6177321eac992341', '638ed0d663c09e70', '674fb0c64a7ad9dd', '67a816d391c1b6c8', '6b8815a393a03188', '6f45c06c3b4df2b1', '72be71d5b8458748', '7625de1bfa7adbff', '76f033c39fd4a453', '7783b4d7e4372c28', '77b8373259bc2f3d', '7bbcc8947278171a', '7f0ac8e484538003', '8043ad4da4891854', '80bf6fc4679a2201', '81534ac816cf8f1b', '81f52337ebb4cb16', '83494f7df1f4ffbb', '834ed71fa93f140c', '839500de870b3641', '8549cdc621bbca74', '877d41bc540c57e0', '87ba3505a03af9e8', '88680483c57ba911', '88a2c44bae1248ec', '88fbbd1980352aaa', '8d3989eec065acf8', '8e97354cf6a0fe74', '94c0353779c38670', '95f3e4b198639d6e', '9b539313a13526e4', '9b7d36f9603f7e8c', '9c758eed31287539', '9c9e592f19dbce91', '9e38d730d4b40240', '9fc4c9f0bfe1a320', 'a26f54b76e7c7316', 'a395f42a3b70e963', 'a6607f3d5561db4c', 'a66b9a1037f36ab4', 'a8c8e67572860bc9', 'aaafc2f23d0a6199', 'aff83039e2e64112', 'b361bac85798f165', 'b6b23eb935d1eefb', 'b7aed48f5b32828b', 'ba457bdc422ee4d6', 'ba83f79d43537a52', 'ba86c3e52a81fe02', 'bd1176b8d83f1694', 'c4dc8ffa25ab2db0', 'c80bfc751a4452d3', 'c8cfbf4b28fbcdde', 'c9f0c8f5075ef685', 'd294fcce0cc88587', 'd4969549921b153c', 'd4ddd4ca2d3153d2', 'd5e5bc451b519150', 'd97263673f897d69', 'dc35386314434611', 'ded7f49f5f72de93', 'dfeafebf3520f260', 'e47990900518722b', 'e6737495bfc64d4e', 'ee3aac7deefe880d', 'eed011e934dbb976', 'ef41d19de33b6f2b', 'f0684fbb8d8b3ba4', 'f1eab8435e6c54d3', 'f354ee99e2bc863c', 'f4bc4997c0f3eee7', 'f855072624a309d3', 'f91e7b4f7f7308a7', 'fcb2f37b3a95a324']);
  const crypto = await import('node:crypto');
  const fingerprintHits = (text) => {
    const words = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const hits = new Set();
    for (let i = 0; i < words.length; i++) {
      for (let n = 1; n <= 3 && i + n <= words.length; n++) {
        const h = crypto.createHash('sha256').update(words.slice(i, i + n).join(' ')).digest('hex').slice(0, 16);
        if (CLIENT_FINGERPRINTS.has(h)) hits.add(h);
      }
    }
    return [...hits];
  };
  // Everything a visitor or crawler can read: the page, the scripts (which
  // hold the modal text), llms.txt and the CV's text.
  const sources = [await page.evaluate(() => document.body.innerText + ' ' + document.head.innerHTML)];
  for (const src of await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.src))) sources.push(await (await fetch(src)).text());
  sources.push(await (await fetch(BASE + 'llms.txt')).text());
  const leaks = fingerprintHits(sources.join(' '));
  check(leaks.length === 0, 'no client identifiers on the page, in scripts or llms.txt ' + leaks.join(','));
  // The first three case studies: exact titles and section counts (the step
  // flow is checked on its own below, so it is not counted as a section here).
  const EXPECTED_CASES = [
    ['A PDF editor that was really an infostealer', 4],
    ['An admin login nobody expected', 4],
    ['A remote-access installer that never ran', 4],
  ];
  for (let i = 0; i < n; i++) {
    const b = btns.nth(i);
    const card = await b.evaluate((el) => el.closest('article').querySelector('.card-title').textContent);
    await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await b.click(); await page.waitForTimeout(600);
    const m = await page.evaluate(() => { const d = document.querySelector('dialog.modal'); return { open: d.open, title: d.querySelector('.modal-headline')?.textContent, sections: d.querySelectorAll('.modal-section:not(:has(.flow)) > .modal-section-title').length, emdash: (d.innerText.match(/\u2014/g) || []).length }; });
    check(m.open && m.title === card && m.sections >= 3 && m.emdash === 0, `case study ${i + 1} opens with its sections ` + JSON.stringify(m));
    if (EXPECTED_CASES[i]) check(m.title === EXPECTED_CASES[i][0] && m.sections === EXPECTED_CASES[i][1] && m.emdash === 0, `case study ${i + 1} is "${EXPECTED_CASES[i][0]}" with ${EXPECTED_CASES[i][1]} sections, no em dashes ` + JSON.stringify(m));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    check(await page.evaluate(() => document.activeElement?.textContent.startsWith('Read write-up')), `focus returns to case study ${i + 1} button`);
  }
  check(errors.length === 0, 'case studies: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 2j2. what I bring: two strengths, each opening its proof ----------
{
  const { ctx, page, errors } = await open();
  const s = await page.evaluate(() => ({
    first: document.querySelector('main > section[id]:has(.card)')?.id,
    beforeAbout: document.getElementById('strengths')?.nextElementSibling?.id === 'about',
    titles: [...document.querySelectorAll('#strengths .card-title')].map((t) => t.textContent),
  }));
  check(s.first === 'strengths' && s.beforeAbout, '"What I bring" sits between the hero and About ' + JSON.stringify(s));
  check(JSON.stringify(s.titles) === JSON.stringify(['Repetitive work, automated safely', 'Security and IT in one person']), 'two strengths ' + JSON.stringify(s.titles));
  const proofs = ['Closing routine alerts only with proof', 'Security Operations Analyst'];
  for (let i = 0; i < proofs.length; i++) {
    const b = page.locator('#strengths .button').nth(i);
    await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(600);
    const title = await page.evaluate(() => { const d = document.querySelector('dialog.modal'); return d.open && d.querySelector('.modal-headline')?.textContent; });
    check(title === proofs[i], `strength ${i + 1} opens its proof: ${title}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    check(await page.evaluate(() => document.activeElement?.closest('#strengths') !== null), `focus returns to strength ${i + 1}`);
  }
  check(errors.length === 0, 'what I bring: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 2k. featured block + write-up step flows ----------
{
  const { ctx, page, errors } = await open();
  const f = await page.evaluate(() => {
    const sec = document.getElementById('featured');
    const ids = [...document.querySelectorAll('main > section[id]')].map((s) => s.id);
    return {
      exists: !!sec,
      afterAbout: ids.indexOf('featured') === ids.indexOf('about') + 1 && ids.indexOf('experience') === ids.indexOf('featured') + 1,
      kicker: sec?.querySelector('.tile-eyebrow')?.textContent,
      title: sec?.querySelector('.card-title')?.textContent,
      line: sec?.querySelector('.tile-description')?.textContent,
      stats: [...(sec?.querySelectorAll('.stat') ?? [])].map((s) => [s.querySelector('.visually-hidden').textContent, s.querySelector('.stat-label').textContent]),
      guardrails: sec?.querySelector('.featured-guardrails')?.textContent,
      buttons: [...(sec?.querySelectorAll('.button') ?? [])].map((b) => b.textContent),
      nav: [...document.querySelectorAll('.globalnav-list a')].map((a) => a.getAttribute('href')).indexOf('#featured'),
      chips: !!document.querySelector('.section-chip[href="#featured"]'),
      footer: !!document.querySelector('.footer a[href="#featured"]'),
      inCases: [...document.querySelectorAll('#cases .card-title')].some((t) => t.textContent === 'Closing routine alerts only with proof'),
    };
  });
  check(f.exists && f.afterAbout, 'featured section sits right after About, before Experience ' + JSON.stringify(f.afterAbout));
  check(f.kicker === 'Automation · Python and Elastic' && f.title === 'Closing routine alerts only with proof' && f.line === 'A Python pipeline that checks each routine alert against the evidence in Elastic before closing it with a written reason, and hands everything else to an analyst.' && f.guardrails === 'Every rule is scoped to one client and one exact behavior. High-risk alerts always go to a person.', 'featured copy is exact ' + JSON.stringify([f.kicker, f.title]));
  check(JSON.stringify(f.stats) === JSON.stringify([['1,210', 'alerts closed with verified evidence'], ['412', 'escalated for analyst review'], ['3 weeks', 'from launch']]), 'featured has its 3 stats ' + JSON.stringify(f.stats));
  check(f.buttons.length === 1 && f.buttons[0].startsWith('Read write-up'), 'featured has one "Read write-up" button ' + JSON.stringify(f.buttons));
  check(f.nav === 1 && f.chips && f.footer, `featured is in the nav (position ${f.nav}), phone chips and footer`);
  check(!f.inCases, 'the featured write-up is not repeated in Case studies');
  const fb = page.locator('#featured .button');
  await fb.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await fb.click(); await page.waitForTimeout(600);
  const fm = await page.evaluate(() => { const d = document.querySelector('dialog.modal'); return { open: d.open, title: d.querySelector('.modal-headline')?.textContent, sections: d.querySelectorAll('.modal-section:not(:has(.flow)) > .modal-section-title').length }; });
  check(fm.open && fm.title === 'Closing routine alerts only with proof' && fm.sections === 5, 'featured "Read write-up" opens the automation write-up with its 5 sections ' + JSON.stringify(fm));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  check(await page.evaluate(() => document.activeElement?.closest('#featured') !== null && document.activeElement?.textContent.startsWith('Read write-up')), 'focus returns to the featured "Read write-up" button');

  // Every write-up except GitLab has an <ol> step flow with the exact steps.
  const FLOWS = {
    'Closing routine alerts only with proof': ['How the pipeline works', 4],
    'An admin login nobody expected': ['How it unfolded', 6],
    'A PDF editor that was really an infostealer': ['How it unfolded', 5],
    'A remote-access installer that never ran': ['How it unfolded', 5],
    'A malware alert that was really a compiler': ['The process chain', 5],
    'Bank security codes that "never arrived"': ['How it unfolded', 5],
    'Unpacking a malicious USB drive': ['The chain', 5],
    'A phishing link that asked for a device code': ['How it unfolded', 5],
  };
  const flowProbe = () => {
    const d = document.querySelector('dialog.modal');
    const ol = d.querySelector('ol.flow');
    const secs = [...d.querySelectorAll('.modal-section')];
    return {
      title: d.querySelector('.modal-headline')?.textContent,
      flows: d.querySelectorAll('.flow').length,
      tag: ol?.tagName,
      label: ol?.getAttribute('aria-label'),
      heading: ol?.closest('.modal-section')?.querySelector('.modal-section-title')?.textContent,
      steps: ol ? ol.querySelectorAll(':scope > li').length : 0,
      position: secs.findIndex((s) => s.querySelector('.flow')),
      emdash: (d.innerText.match(/\u2014/g) || []).length,
      overflow: ol ? Math.max(0, ol.scrollWidth - ol.clientWidth, ...[...ol.children].map((li) => li.getBoundingClientRect().right - d.querySelector('.modal-scroll').getBoundingClientRect().right)) : 0,
    };
  };
  const seen = new Set();
  for (const sel of ['#featured .button', '#cases .button', '#projects .button:not(.button-secondary)']) {
    const btns = page.locator(sel);
    for (let i = 0; i < (await btns.count()); i++) {
      const b = btns.nth(i);
      await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await b.click(); await page.waitForTimeout(500);
      const r = await page.evaluate(flowProbe);
      seen.add(r.title);
      const want = FLOWS[r.title];
      if (want) check(r.flows === 1 && r.tag === 'OL' && r.label === want[0] && r.heading === want[0] && r.steps === want[1] && r.position === 1 && r.emdash === 0, `"${r.title}" has its ${want[1]}-step flow "${want[0]}" after the first section ` + JSON.stringify(r));
      else check(r.flows === 0, `"${r.title}" has no step flow`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    }
  }
  check(Object.keys(FLOWS).every((t) => seen.has(t)) && seen.size === 9, `all 9 write-ups checked for flows (${seen.size})`);
  check(errors.length === 0, 'featured and flows: no errors ' + errors.join('|'));
  await ctx.close();
}
// Flow layout at every width: no horizontal overflow; rows on wide screens, one column on phones.
for (const width of [320, 360, 390, 414, 600, 734, 735, 833, 834, 1024, 1068, 1069, 1280, 1440, 1920]) {
  const { ctx, page, errors } = await open({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const out = [];
  for (const sel of ['#featured .button', '#cases .project-card:nth-child(1) .button', '#cases .project-card:nth-child(2) .button']) {
    const b = page.locator(sel);
    await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(150); await b.click(); await page.waitForTimeout(300);
    out.push(await page.evaluate(() => {
      const d = document.querySelector('dialog.modal');
      const sc = d.querySelector('.modal-scroll');
      const ol = d.querySelector('ol.flow');
      const lis = [...ol.children].map((li) => li.getBoundingClientRect());
      const tops = new Set(lis.map((r) => Math.round(r.top)));
      const box = sc.getBoundingClientRect();
      // Connector pseudo-elements stay inside the list's box.
      const conn = [...ol.children].map((li, i) => { const s = getComputedStyle(li, '::after'); return s.content === 'none' ? null : [i, s.left, s.top]; }).filter(Boolean);
      // Balanced rows: every row's last card ends at the list's right edge (no gap).
      const olBox = ol.getBoundingClientRect();
      const rowEnds = [...tops].map((t) => Math.max(...lis.filter((r) => Math.round(r.top) === t).map((r) => r.right)));
      const gaps = rowEnds.filter((r) => olBox.right - r > 1).length;
      return { scrollX: sc.scrollWidth - sc.clientWidth, docX: document.documentElement.scrollWidth - innerWidth, outside: lis.filter((r) => r.left < box.left - 1 || r.right > box.right + 1).length, rows: tops.size, n: lis.length, connectors: conn.length, gaps };
    }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  }
  const ok = out.every((r) => r.scrollX <= 0 && r.docX <= 0 && r.outside === 0 && r.gaps === 0 && r.connectors === r.n - r.rows + (width <= 734 ? r.rows - 1 : 0));
  const stacked = out.every((r) => (width <= 734 ? r.rows === r.n : r.rows < r.n));
  check(ok && stacked, `${width}px: step flows (4, 6 and 5 steps) fit with no horizontal overflow, ${width <= 734 ? 'one column' : 'in full rows with no gaps'}, connectors only between steps ${JSON.stringify(out)}`);
  // Odd-count grids lead with a full-width first card on wide screens; no card trails alone.
  const grids = await page.evaluate(() => ['#cases', '#projects'].map((id) => {
    const grid = document.querySelector(`${id} .card-grid`);
    const cards = [...grid.children].map((c) => c.getBoundingClientRect());
    const gb = grid.getBoundingClientRect();
    const rows = {};
    cards.forEach((r) => { (rows[Math.round(r.top)] ||= []).push(r); });
    const sizes = Object.keys(rows).sort((a, b) => a - b).map((k) => rows[k].length);
    return { id, display: getComputedStyle(grid).display, sizes, firstFull: Math.abs(cards[0].width - gb.width) < 2 };
  }));
  if (width >= 1069) check(grids.every((g) => g.firstFull && g.sizes[0] === 1 && g.sizes.slice(1).every((n) => n === 2)), `${width}px: case studies and projects lead with one full-width card, then pairs ${JSON.stringify(grids)}`);
  // Featured: story and numbers side by side on wide screens, stacked below.
  const fl = await page.evaluate(() => { const c = document.querySelector('#featured .featured-card'); const t = c.querySelector('.card-title').getBoundingClientRect(); const s = c.querySelector('.stats').getBoundingClientRect(); const b = c.querySelector('.button').getBoundingClientRect(); return { side: s.left >= t.right, below: s.top >= t.bottom, btn: Math.round(b.width), btnInCard: b.left >= c.getBoundingClientRect().left }; });
  check((width >= 735 ? fl.side : fl.below) && fl.btnInCard && fl.btn === 188, `${width}px: featured numbers sit ${width >= 735 ? 'beside' : 'below'} the story, standard button ${JSON.stringify(fl)}`);
  // Contact: one row of three on large screens, email full width over a pair on tablets.
  const ct = await page.evaluate(() => { const r = [...document.querySelectorAll('#contact .contact-grid > li')].map((li) => li.getBoundingClientRect()); const g = document.querySelector('#contact .contact-grid').getBoundingClientRect(); return { rows: new Set(r.map((x) => Math.round(x.top))).size, emailFull: Math.abs(r[0].width - g.width) < 2 }; });
  const wantRows = width >= 1069 ? 1 : width >= 735 ? 2 : 3;
  check(ct.rows === wantRows && (width >= 1069 ? !ct.emailFull : ct.emailFull), `${width}px: contact cards in ${wantRows} row(s) ${JSON.stringify(ct)}`);
  // whoami: the caret stays on the same line as the last phrase.
  const wh = await page.evaluate(() => { const tails = [...document.querySelectorAll('.whoami-tail')]; const c = document.querySelector('.whoami-caret').getBoundingClientRect(); const last = tails.at(-1).getBoundingClientRect(); return { tailsOneLine: tails.every((t) => t.getClientRects().length === 1), caretWithLast: Math.abs(c.top + c.height / 2 - (last.top + last.height / 2)) < 6 }; });
  check(wh.tailsOneLine && wh.caretWithLast, `${width}px: whoami breaks only between phrases and the caret stays with the last one ${JSON.stringify(wh)}`);
  check(errors.length === 0, `${width}px flows: no errors ${errors.join('|')}`);
  await ctx.close();
}

// ---------- 3. downloads (all four entry points) ----------
{
  const { ctx, page } = await open();
  const selectors = ['.hero a[download]', '.globalnav-actions a[download]', '.contact-cta a[download]', '.footer a[download]'];
  for (const sel of selectors) {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click(sel)]);
    const p = await dl.path();
    const head = fs.readFileSync(p).subarray(0, 5).toString();
    check(dl.suggestedFilename() === 'Muhammad-Abdullah-CV.pdf' && head === '%PDF-', `download via ${sel} -> ${dl.suggestedFilename()} (${head})`);
  }
  await ctx.close();
}

// ---------- 4. modal: every Learn more, three ways to close, focus return ----------
{
  const { ctx, page, errors } = await open();
  const n = await page.locator('.tile .button:not(.button-secondary)').count();
  check(n === 3, `3 "Learn more" buttons (entries with details): ${n}`);
  const titles = await page.locator('.tile .card-title').allTextContents();
  for (let i = 0; i < n; i++) {
    for (const how of ['x', 'esc', 'backdrop']) {
      const btn = page.locator('.tile .button:not(.button-secondary)').nth(i);
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      await page.waitForTimeout(500);
      const st = await page.evaluate(() => {
        const d = document.querySelector('dialog.modal');
        return { open: d.open, title: d.querySelector('.modal-headline')?.textContent, sections: d.querySelectorAll('.modal-section').length, lock: document.documentElement.style.overflow, focusIn: d.contains(document.activeElement) };
      });
      const tileTitle = await btn.evaluate((b) => b.closest('.tile').querySelector('.card-title').textContent);
      check(st.open && st.title === tileTitle && st.sections > 0 && st.lock === 'hidden' && st.focusIn, `modal ${i} opens with "${st.title}" (${st.sections} sections, scroll locked, focus inside)`);
      if (how === 'x') await page.click('.modal-close');
      if (how === 'esc') await page.keyboard.press('Escape');
      if (how === 'backdrop') await page.mouse.click(8, 450);
      await page.waitForTimeout(500);
      const after = await page.evaluate(() => ({ open: document.querySelector('dialog.modal').open, lock: document.documentElement.style.overflow, active: document.activeElement?.textContent }));
      check(!after.open && after.lock === '' && after.active === 'Learn more', `modal ${i} closes via ${how}, scroll unlocked, focus back on trigger`);
    }
  }
  // clicking inside modal content must NOT close it
  await page.locator('.tile .button:not(.button-secondary)').first().click(); await page.waitForTimeout(500);
  await page.click('.modal-headline'); await page.waitForTimeout(400);
  check(await page.evaluate(() => document.querySelector('dialog.modal').open), 'click inside modal content keeps it open');
  const link = await page.locator('dialog.modal a.button').getAttribute('href');
  check(link === 'https://www.ninpo.com/en/', 'modal link points at entry href ' + link);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  check(errors.length === 0, 'modal: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 5. theme toggle + persistence ----------
{
  const { ctx, page } = await open({ colorScheme: 'light' });
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check((await bg()) === 'rgb(255, 255, 255)', 'light bg white');
  await page.click('.globalnav-actions button[aria-label="Switch to dark mode"]');
  await page.waitForTimeout(1000); // let the crossfade and colour transition finish
  check((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark' && (await bg()) === 'rgb(0, 0, 0)', 'toggle -> dark');
  await page.reload(); await page.waitForTimeout(300);
  check((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'dark persists after reload (overrides system light)');
  check((await page.getAttribute(`.globalnav-actions button[aria-label^="Switch to"]`, 'aria-label')) === 'Switch to light mode', 'toggle label updates');
  await page.click(`.globalnav-actions button[aria-label^="Switch to"]`); await page.waitForTimeout(300);
  check((await page.evaluate(() => localStorage.getItem('theme-mode'))) === 'light', 'toggle back -> light stored');
  await ctx.close();
}

// ---------- 6. mobile menu ----------
{
  const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const toggle = page.locator('.globalnav-menu-toggle');
  check((await toggle.getAttribute('aria-expanded')) === 'false', 'menu starts closed');
  check(await page.evaluate(() => document.getElementById('globalnav-flyout').hasAttribute('inert')), 'closed flyout is inert (not tabbable)');
  await toggle.click(); await page.waitForTimeout(500);
  const st = await page.evaluate(() => ({ exp: document.querySelector('.globalnav-menu-toggle').getAttribute('aria-expanded'), vis: getComputedStyle(document.querySelector('.globalnav-flyout')).visibility, lock: document.documentElement.style.overflow, links: [...document.querySelectorAll('.globalnav-flyout-link')].filter((a) => { const b = a.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('a') === a; }).length }));
  check(st.exp === 'true' && st.vis === 'visible' && st.lock === 'hidden' && st.links === 9, `menu opens: ${JSON.stringify(st)}`);
  await page.click('.globalnav-flyout-link[href="#skills"]'); await scrollSettled(page);
  const after = await page.evaluate(() => ({ exp: document.querySelector('.globalnav-menu-toggle').getAttribute('aria-expanded'), top: Math.round(document.getElementById('skills').getBoundingClientRect().top), lock: document.documentElement.style.overflow }));
  check(after.exp === 'false' && Math.abs(after.top - 88) <= 1 && after.lock === '', `menu link navigates + closes, section lands below nav + chips ${JSON.stringify(after)}`);
  await toggle.click(); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  check((await toggle.getAttribute('aria-expanded')) === 'false', 'Escape closes menu');
  await toggle.click(); await page.waitForTimeout(300);
  await page.setViewportSize({ width: 1200, height: 800 }); await page.waitForTimeout(300);
  check((await toggle.getAttribute('aria-expanded')) === 'false' && (await page.evaluate(() => document.documentElement.style.overflow)) === '', 'menu auto-closes when resized to desktop');
  // mobile modal fills screen and closes
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  await page.locator('.tile .button:not(.button-secondary)').first().click(); await page.waitForTimeout(500);
  const box = await page.locator('dialog.modal').boundingBox();
  check(box.width === 390 && Math.round(box.height) === 844, `mobile modal is full screen ${box.width}x${box.height}`);
  await page.click('.modal-close'); await page.waitForTimeout(400);
  check(!(await page.evaluate(() => document.querySelector('dialog.modal').open)), 'mobile modal closes');
  // tap targets
  const small = await page.evaluate(() => [...document.querySelectorAll('a, button')].filter((el) => el.offsetParent && !el.closest('.footer, .skip-link')).map((el) => { const t = el.classList.contains('repo-name') ? el.closest('.cert-row') : el; return [el.className || el.textContent, t.offsetWidth, t.offsetHeight]; }).filter(([c, w, h]) => (/carousel-dot/.test(c) ? w < 32 : w < 44) || h < 44));
  check(small.length === 0, 'mobile tap targets ≥44px (carousel dots 32×44; repo links use their whole row; footer text links excluded) ' + JSON.stringify(small));
  check(errors.length === 0, 'mobile: no errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 7. links: every href valid, externals open safely ----------
{
  const { ctx, page } = await open();
  const links = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel, text: a.textContent.trim() || a.getAttribute('aria-label') })));
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id));
  for (const l of links) {
    if (l.href.startsWith('#')) check(ids.includes(l.href.slice(1)), `anchor ${l.href} target exists (${l.text})`);
    else if (l.href.startsWith('http')) check(l.target === '_blank' && l.rel.includes('noopener'), `external ${l.href} opens new tab safely`);
    else if (l.href.startsWith('mailto:')) check(l.href === 'mailto:muhammaddabddullah@outlook.com' && !l.target, `mailto ok (${l.text})`);
    else check(l.href === '/resume.pdf' || (l.href === '/' && l.text === 'Muhammad Abdullah'), `internal ${l.href}`);
  }
  // external link click actually opens a popup
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('.tile a[href="https://www.ninpo.com/en/"]')]);
  check(/ninpo\.com/.test(popup.url()) || popup.url().startsWith('chrome-error') /* sandbox has no route to ninpo.com; the tab still opened */, 'external CTA opens new tab: ' + popup.url());
  await popup.close();
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  check(dupIds.length === 0, 'no duplicate ids ' + dupIds);
  const heads = await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].filter((h) => !h.closest('dialog')).map((h) => +h.tagName[1]));
  check(heads[0] === 1 && heads.filter((h) => h === 1).length === 1 && heads.every((h, i) => i === 0 || h - heads[i - 1] <= 1), 'heading hierarchy: single h1, no skipped levels ' + heads.join(''));
  await ctx.close();
}

// ---------- 8. keyboard ----------
{
  const { ctx, page } = await open();
  check(await page.evaluate(() => document.querySelector('.skip-link').getBoundingClientRect().bottom <= 0), 'skip link off-screen until focused');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(400); // slide-in transition
  const skip = await page.evaluate(() => ({ t: document.activeElement.textContent, top: document.activeElement.getBoundingClientRect().top }));
  check(skip.t === 'Skip to main content' && skip.top >= 0, 'first Tab = visible skip link');
  await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  check(await page.evaluate(() => document.activeElement.id === 'main'), 'skip link moves focus to main');
  // Learn more via keyboard
  await page.locator('.tile .button:not(.button-secondary)').first().focus();
  await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  check(await page.evaluate(() => document.querySelector('dialog.modal').open), 'Learn more works with Enter');
  // focus trap: tab many times, stays inside
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.querySelector('dialog.modal').contains(document.activeElement) || document.activeElement === document.body), 'focus stays in modal');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check(outline === 'solid', 'focused button shows focus ring: ' + outline);
  await ctx.close();
}

// ---------- 9. instant content: nothing faded/hidden right after load ----------
for (const width of [1440, 390]) {
  const { ctx, page } = await open({ viewport: { width, height: 800 } });
  const r = await page.evaluate(() => {
    const els = [...document.querySelectorAll('main *, footer *')];
    const faded = els.filter((el) => el.classList.contains('whoami-caret') ? false : true).filter((el) => {
      let n = el;
      while (n && n !== document.body) { if (parseFloat(getComputedStyle(n).opacity) < 1) return true; n = n.parentElement; }
      return false;
    }).length;
    const transformed = els.filter((el) => { const tr = getComputedStyle(el).transform; return tr !== 'none' && !el.closest('dialog'); }).length;
    const running = document.getAnimations().filter((a) => a.animationName !== 'caret-blink').length;
    return { faded, transformed, running, reveal: document.querySelectorAll('[data-reveal]').length };
  });
  check(r.faded === 0 && r.transformed === 0 && r.running === 0 && r.reveal === 0, `${width}px: all content fully visible immediately on load ${JSON.stringify(r)}`);
  await ctx.close();
}
{
  const { ctx, page } = await open({ reducedMotion: 'reduce' });
  const stats = await page.evaluate(() => [...document.querySelectorAll('.stat-value > span[aria-hidden="true"]:not(.stat-value-ghost)')].map((s) => s.textContent).join(' '));
  check(stats === '1,210 412 3 weeks 1,210 100+ 95%+ 20% 37 9 37 18/18', 'reduced motion: counters show final values immediately');
  await ctx.close();
}

// ---------- 9b. WCAG 2.4.11 focus not obscured: tab through every control ----------
for (const width of [1440, 390]) {
  const { ctx, page } = await open({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const total = await page.evaluate(() => [...document.querySelectorAll('a, button')].filter((e) => e.offsetParent || e.closest('.globalnav')).length);
  const hidden = [];
  let seen = 0;
  for (let i = 0; i < total + 5; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(40);
    const r = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const b = el.getBoundingClientRect();
      const inNav = !!el.closest('.globalnav, .skip-link');
      const visible = b.bottom > (inNav ? 0 : 44) && b.top < innerHeight;
      return { t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), visible };
    });
    if (!r) continue;
    seen++;
    if (!r.visible) hidden.push(r.t);
  }
  check(hidden.length === 0 && seen > 10, `${width}px: every Tab stop visible, not under sticky nav (${seen} stops) ${hidden.join(', ')}`);
  await ctx.close();
}

// ---------- 9c. WCAG 1.4.12 text spacing ----------
for (const width of [1440, 390]) {
  const { ctx, page } = await open({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - innerWidth,
    clipped: [...document.querySelectorAll('main *, footer *')].filter((el) => !el.closest('.visually-hidden') && el.children.length === 0 && el.textContent.trim() && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && getComputedStyle(el).overflow !== 'visible').length,
    btnOverflow: [...document.querySelectorAll('.button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent),
  }));
  check(r.overflowX <= 0 && r.clipped === 0, `${width}px: text spacing override causes no loss (overflowX ${r.overflowX}, clipped ${r.clipped}, buttons ${r.btnOverflow})`);
  await ctx.close();
}

// ---------- 10. axe accessibility, both themes, desktop + mobile ----------
for (const colorScheme of ['light', 'dark']) for (const width of [1440, 390]) {
  const { ctx, page } = await open({ colorScheme, viewport: { width, height: 900 }, reducedMotion: 'reduce', bypassCSP: true /* test-only: lets axe be injected */ });
  await page.addScriptTag({ content: axeSrc });
  const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((x) => `${x.id}(${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`));
  check(v.length === 0, `axe ${colorScheme} ${width}: ${v.join(' || ') || 'clean'}`);
  // also with modal open
  await page.locator('.tile .button:not(.button-secondary)').nth(2).click(); await page.waitForTimeout(300);
  const vm = await page.evaluate(async () => (await axe.run(document.querySelector('dialog.modal'), { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).join(', ')}`));
  check(vm.length === 0, `axe modal ${colorScheme} ${width}: ${vm.join(' || ') || 'clean'}`);
  // and a write-up with a step flow (6 steps, the longest)
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.locator('#cases .project-card').nth(1).locator('.button').click(); await page.waitForTimeout(300);
  const vf = await page.evaluate(async () => (await axe.run(document.querySelector('dialog.modal'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).join(', ')}`));
  check(vf.length === 0, `axe write-up with step flow ${colorScheme} ${width}: ${vf.join(' || ') || 'clean'}`);
  await ctx.close();
}

// ---------- 10a. highlight accent: teal only on non-interactive data and category labels ----------
const highlightProbe = (scopeSel) => {
  const scope = scopeSel ? document.querySelector(scopeSel) : document;
  const toRgb = (c) => { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; };
  const parse = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  // Effective background: blend each translucent layer over the one beneath it.
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c.a > 0) { layers.push(c); if (c.a === 1) break; } }
    let base = { r: 255, g: 255, b: 255 };
    if (!layers.length || layers[layers.length - 1].a < 1) base = parse(getComputedStyle(document.documentElement).backgroundColor);
    for (const l of layers.reverse()) base = { r: l.r * l.a + base.r * (1 - l.a), g: l.g * l.a + base.g * (1 - l.a), b: l.b * l.a + base.b * (1 - l.a) };
    return base;
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const root = getComputedStyle(document.documentElement);
  const hl = toRgb(root.getPropertyValue('--highlight').trim());
  const link = toRgb(root.getPropertyValue('--link').trim());
  const btnBg = toRgb(root.getPropertyValue('--btn-bg').trim());
  const outline = toRgb(root.getPropertyValue('--btn-outline').trim());
  const out = { hl, groups: {}, wrong: [], interactive: [], minRatio: Infinity, worst: '' };
  // Bold figures outside About stay in the primary text colour, never teal.
  const text = toRgb(root.getPropertyValue('--text').trim());
  out.plainMetrics = [...scope.querySelectorAll('.metric')].filter((e) => e.getClientRects().length && !e.closest('.about-copy'));
  out.plainWrong = out.plainMetrics.filter((e) => getComputedStyle(e).color !== text || getComputedStyle(e).fontWeight !== '600').map((e) => `${e.textContent.trim().slice(0, 20)} = ${getComputedStyle(e).color}`);
  out.plainMetrics = out.plainMetrics.length;
  for (const [name, sel] of [['stat values', '.stat-value'], ['About figures', '.about-copy .metric'], ['kind eyebrows', '.tile-eyebrow']]) {
    const els = [...scope.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
    out.groups[name] = els.length;
    for (const e of els) {
      const c = getComputedStyle(e).color;
      if (c !== hl) out.wrong.push(`${name}: ${e.textContent.trim().slice(0, 20)} = ${c}`);
      if (e.closest('a, button, [role="button"], summary, label, input, select, textarea')) out.interactive.push(`${name} inside a control: ${e.textContent.trim().slice(0, 20)}`);
      const r = ratio(parse(c), bgOf(e));
      if (r < out.minRatio) { out.minRatio = r; out.worst = `${name} "${e.textContent.trim().slice(0, 20)}"`; }
    }
  }
  // Controls never pick up the highlight colour (text, fill or border).
  for (const e of scope.querySelectorAll('a, button, [role="button"], input, summary')) {
    if (!e.getClientRects().length) continue;
    const s = getComputedStyle(e);
    if ([s.color, s.backgroundColor, s.borderTopColor, s.outlineColor].includes(hl)) out.interactive.push(`control uses highlight: ${e.className || e.tagName} "${e.textContent.trim().slice(0, 20)}"`);
  }
  const shown = (sel) => [...scope.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
  out.primaryBtnsBlue = shown('.button:not(.button-secondary)').every((b) => getComputedStyle(b).backgroundColor === btnBg);
  out.secondaryBtns = shown('.button-secondary').every((b) => getComputedStyle(b).color === outline && getComputedStyle(b).borderTopColor === outline);
  out.inlineLinks = shown('.contact-card-value').map((a) => getComputedStyle(a).color);
  out.linksBlue = out.inlineLinks.length > 0 && out.inlineLinks.every((c) => c === link);
  out.minRatio = Math.round(out.minRatio * 100) / 100;
  // Card hover spotlight: worst case is the glow's full strength right under the text.
  const glow = parse(toRgb(root.getPropertyValue('--spotlight').trim()));
  const tile = parse(toRgb(root.getPropertyValue('--bg-alt').trim()));
  const under = { r: glow.r * glow.a + tile.r * (1 - glow.a), g: glow.g * glow.a + tile.g * (1 - glow.a), b: glow.b * glow.a + tile.b * (1 - glow.a) };
  out.hoverRatio = Math.round(ratio(parse(hl), under) * 100) / 100;
  return out;
};
for (const colorScheme of ['light', 'dark']) for (const width of [1440, 390]) {
  const { ctx, page, errors } = await open({ colorScheme, viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await scrollAll(page);
  const r = await page.evaluate(highlightProbe);
  const tag = `${colorScheme} ${width}`;
  check(r.groups['stat values'] >= 4 && r.groups['About figures'] >= 3 && r.groups['kind eyebrows'] >= 8 && r.wrong.length === 0, `${tag}: stat values, About figures and kind eyebrows use --highlight ${r.hl} ${JSON.stringify(r.groups)} ${r.wrong.join(' | ')}`);
  check(r.plainMetrics >= 2 && r.plainWrong.length === 0, `${tag}: ${r.plainMetrics} bold figures outside About use the primary text colour, not teal ${r.plainWrong.join(' | ')}`);
  check(r.interactive.length === 0, `${tag}: nothing interactive uses the highlight colour ${r.interactive.join(' | ')}`);
  check(r.primaryBtnsBlue && r.secondaryBtns && r.linksBlue, `${tag}: filled buttons keep --btn-bg, outline buttons keep --btn-outline, contact links keep --link (${[...new Set(r.inlineLinks)].join(', ')})`);
  check(r.minRatio >= 4.5, `${tag}: highlight contrast >= 4.5:1 on page (min ${r.minRatio} at ${r.worst})`);
  check(r.hoverRatio >= 4.5, `${tag}: highlight contrast >= 4.5:1 under the card hover spotlight (${r.hoverRatio})`);
  // Inside the featured write-up modal: teal kicker; bold figures and flow numbers in text colours.
  await page.locator('#featured .button').click(); await page.waitForTimeout(500);
  const m = await page.evaluate(() => { const d = document.querySelector('dialog.modal[open]'); return d && { eyebrow: !!d.querySelector('.tile-eyebrow'), metrics: d.querySelectorAll('.metric').length, tealNumbers: [...d.querySelectorAll('.flow-number')].filter((n) => getComputedStyle(n).color === getComputedStyle(d.querySelector('.tile-eyebrow')).color).length }; });
  const rm = await page.evaluate(highlightProbe, 'dialog.modal[open]');
  check(m && m.eyebrow && m.metrics > 0 && m.tealNumbers === 0 && rm.wrong.length === 0 && rm.plainWrong.length === 0 && rm.plainMetrics === m.metrics && rm.interactive.length === 0 && rm.minRatio >= 4.5, `${tag}: write-up modal kicker is teal, its ${m?.metrics} bold figures and flow numbers are not, contrast min ${rm.minRatio} (${rm.worst}) ${rm.wrong.join(' | ')} ${rm.plainWrong.join(' | ')}`);
  check(errors.length === 0, `${tag}: highlight checks ran with no errors ${errors.join('|')}`);
  await ctx.close();
}
// Count-up in flight still shows the highlight colour.
for (const colorScheme of ['light', 'dark']) {
  const { ctx, page } = await open({ colorScheme });
  const stat = page.locator('.stat-value').first();
  await stat.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
  await stat.hover(); await page.waitForTimeout(120);
  const r = await stat.evaluate((e) => ({ color: getComputedStyle(e).color, hl: (() => { const d = document.createElement('i'); d.style.color = getComputedStyle(document.documentElement).getPropertyValue('--highlight'); document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; })(), text: e.textContent }));
  check(r.color === r.hl, `${colorScheme}: stat value is highlight during count-up (${r.text}: ${r.color})`);
  await ctx.close();
}

// ---------- 10b. security surface ----------
{
  const get = async (u) => { const r = await fetch(BASE.replace(/\/$/, '') + u); return { status: r.status, type: r.headers.get('content-type'), csp: r.headers.get('content-security-policy'), body: await r.text() }; };
  const home = await get('/');
  check(/script-src 'self';/.test(home.csp) && !/script-src[^;]*unsafe-inline/.test(home.csp), 'CSP forbids inline scripts');
  check(!/<script>(?!\s*$)/.test(home.body.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'index.html has no inline executable <script>');
  for (const u of ['/.env', '/.git/config', '/package.json', '/src/main.tsx', '/nope']) {
    const r = await get(u);
    check(r.status === 404 && /Page not found/.test(r.body), `${u} -> 404 page (got ${r.status})`);
  }
  const sec = await get('/.well-known/security.txt');
  check(sec.status === 200 && /^Contact: mailto:/m.test(sec.body) && /^Expires: /m.test(sec.body), 'security.txt served with Contact + Expires');
  const { ctx, page, errors } = await open();
  await page.goto(BASE + 'nope'); await page.waitForTimeout(300);
  check(errors.filter((e) => !/404/.test(e)).length === 0 && (await page.title()).startsWith('Page not found'), '404 page renders with no CSP errors ' + errors.join('|'));
  await ctx.close();
}

// ---------- 10c. pre-rendered HTML: content is there before any JavaScript ----------
{
  const r = await fetch(BASE);
  const html = await r.text();
  const has = ['Muhammad Abdullah', 'Security Operations Analyst', 'GitLab Triage Accelerator', 'Certifications and training', 'muhammaddabddullah@outlook.com'].every((s) => html.includes(s));
  check(has && /<div id="root"><a class="skip-link"/.test(html), 'page content is in the HTML itself (pre-rendered)');
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE); await page.waitForTimeout(300);
  const nojs = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, tiles: document.querySelectorAll('.tile').length, styled: getComputedStyle(document.querySelector('.globalnav')).position }));
  check(nojs.h1 === 'Muhammad Abdullah' && nojs.tiles === 3 && nojs.styled === 'sticky', 'with JavaScript off the page still renders, styled ' + JSON.stringify(nojs));
  await ctx.close();
}
for (const colorScheme of ['light', 'dark']) {
  const { ctx, page, errors } = await open({ colorScheme });
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, icon: document.querySelector('.theme-icon').dataset.mode, label: document.querySelector('.globalnav-actions button[aria-label^="Switch to"]').getAttribute('aria-label'), iconAnims: [...document.querySelectorAll('.theme-icon *')].flatMap((e) => e.getAnimations()).length }));
  const want = colorScheme === 'dark' ? ['dark', 'Switch to light mode'] : ['light', 'Switch to dark mode'];
  check(r.theme === want[0] && r.icon === want[0] && r.label === want[1] && r.iconAnims === 0 && errors.length === 0, `${colorScheme}: hydration matches the theme with no icon animation or errors ` + JSON.stringify(r) + errors.join('|'));
  await ctx.close();
}

// ---------- 10b. polish and high-craft transitions ----------
{
  // Desktop nav underline sits under the link text at both padding widths.
  for (const width of [1440, 1024]) {
    const { ctx, page, errors } = await open({ viewport: { width, height: 900 } });
    await page.click('.globalnav-list a[href="#skills"]'); await scrollSettled(page); await page.waitForTimeout(600);
    const u = await page.evaluate(() => {
      const a = document.querySelector('.globalnav-link.is-current'); const i = document.querySelector('.globalnav-indicator');
      const pad = parseFloat(getComputedStyle(a).paddingLeft); const ar = a.getBoundingClientRect(); const ir = i.getBoundingClientRect();
      return { dl: Math.round(ir.left - (ar.left + pad)), dw: Math.round(ir.width - (ar.width - pad * 2)) };
    });
    check(Math.abs(u.dl) <= 1 && Math.abs(u.dw) <= 1, `${width}px: nav underline glides under the current link text ` + JSON.stringify(u));
    check(errors.length === 0, `${width}px nav underline: no errors ` + errors.join('|'));
    await ctx.close();
  }
  const { ctx, page, errors } = await open();
  // Search expand: from the shortcut button the palette grows out of it; by keyboard it does not.
  await page.click('.globalnav-kbd'); await page.waitForTimeout(80);
  const g = await page.evaluate(() => { const d = document.querySelector('dialog.palette'); const k = document.querySelector('.globalnav-kbd').getBoundingClientRect(); const r = { left: d.offsetLeft, top: d.offsetTop }; const [ox, oy] = d.style.transformOrigin.split(' ').map(parseFloat); return { from: d.dataset.from, anims: d.getAnimations().map((a) => a.animationName), ox: Math.round(r.left + ox - (k.left + k.width / 2)), oy: Math.round(r.top + oy - (k.top + k.height / 2)) }; });
  check(g.from === 'control' && g.anims.includes('palette-grow') && Math.abs(g.ox) <= 2 && Math.abs(g.oy) <= 2, 'palette grows out of the shortcut button ' + JSON.stringify(g));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.keyboard.press('Control+k'); await page.waitForTimeout(80);
  const kb = await page.evaluate(() => ({ from: document.querySelector('dialog.palette').dataset.from ?? null, anims: document.querySelector('dialog.palette').getAnimations().map((a) => a.animationName) }));
  check(kb.from === null && !kb.anims.includes('palette-grow'), 'palette opened by keyboard does not grow ' + JSON.stringify(kb));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // Toggle squash: pressing the theme button squashes its icon.
  const tb = await page.locator('.globalnav-theme').boundingBox();
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.mouse.down(); await page.waitForTimeout(200);
  const sq = await page.evaluate(() => getComputedStyle(document.querySelector('.globalnav-theme .theme-icon')).scale);
  await page.mouse.up(); await page.waitForTimeout(900);
  const sq2 = await page.evaluate(() => getComputedStyle(document.querySelector('.globalnav-theme .theme-icon')).scale);
  check(sq === '1.18 0.82' && sq2 === 'none', `theme icon squashes while pressed and springs back (${sq} then ${sq2})`);
  // Magnetic back-to-top: leans toward the mouse, returns on leave.
  await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' })); await page.waitForTimeout(600);
  const bb = await page.locator('.back-to-top').boundingBox();
  await page.mouse.move(bb.x + bb.width - 2, bb.y + 2); await page.waitForTimeout(50);
  const t1 = await page.evaluate(() => document.querySelector('.back-to-top').style.translate);
  await page.mouse.move(10, 10); await page.waitForTimeout(50);
  const t2 = await page.evaluate(() => document.querySelector('.back-to-top').style.translate);
  check(t1 === '6px -6px' && t2 === '', `back-to-top leans toward the pointer and lets go (${t1} / "${t2}")`);
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.whoami')).fontVariantNumeric) === 'slashed-zero', 'terminal line uses slashed zeros');
  check(errors.length === 0, 'polish desktop: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  // Pill glide: one pill sits under the current chip.
  await page.evaluate(() => document.getElementById('certifications').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(900);
  const p = await page.evaluate(() => { const pill = document.querySelector('.section-chips-pill').getBoundingClientRect(); const cur = document.querySelector('.section-chip.is-current span').getBoundingClientRect(); return { dx: Math.round(pill.left - cur.left), dw: Math.round(pill.width - cur.width), dy: Math.round(pill.top - cur.top), dh: Math.round(pill.height - cur.height), glide: document.querySelector('.section-chips-track').hasAttribute('data-glide') }; });
  check(p.glide && Math.abs(p.dx) <= 1 && Math.abs(p.dw) <= 1 && Math.abs(p.dy) <= 1 && Math.abs(p.dh) <= 1, 'chip pill glides to the current chip ' + JSON.stringify(p));
  // Origin-aware menu: grows from the menu button and fades as one piece.
  const m0 = await page.evaluate(() => { const f = getComputedStyle(document.querySelector('.globalnav-flyout')); return { scale: f.scale, origin: f.transformOrigin }; });
  await page.click('.globalnav-menu-toggle'); await page.waitForTimeout(600);
  const m1 = await page.evaluate(() => ({ scale: getComputedStyle(document.querySelector('.globalnav-flyout')).scale, links: [...document.querySelectorAll('.globalnav-flyout-link')].every((a) => getComputedStyle(a).opacity === '1') }));
  check(m0.scale === '0.96' && m0.origin.startsWith('368px 0px') && m1.scale === '1' && m1.links, 'phone menu grows from its button as one piece ' + JSON.stringify([m0, m1]));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  // Velocity tilt: a fast swipe tilts the project cards, which settle flat.
  await page.evaluate(() => document.getElementById('projects').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(500);
  const tilt = await page.evaluate(async () => {
    const t = document.querySelector('.projects-track'); let max = 0;
    for (let i = 1; i <= 8; i++) { t.scrollLeft = i * 40; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); max = Math.max(max, Math.abs(parseFloat(t.style.getPropertyValue('--tilt')) || 0)); }
    await new Promise((r) => setTimeout(r, 300));
    return { max, after: t.style.getPropertyValue('--tilt') };
  });
  check(tilt.max > 0 && tilt.max <= 8 && tilt.after === '0deg', 'project cards tilt with swipe speed and settle flat ' + JSON.stringify(tilt));
  check(errors.length === 0, 'polish phone: no errors ' + errors.join('|'));
  await ctx.close();
}
{
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await page.evaluate(() => document.getElementById('projects').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(300);
  const r = await page.evaluate(async () => { const t = document.querySelector('.projects-track'); t.scrollLeft = 200; await new Promise((res) => setTimeout(res, 100)); return { tilt: t.style.getPropertyValue('--tilt'), flyout: getComputedStyle(document.querySelector('.globalnav-flyout')).scale }; });
  check(r.tilt === '' && r.flyout === 'none', 'reduced motion: no tilt, menu does not scale ' + JSON.stringify(r));
  await ctx.close();
}

// ---------- 10e. /decant share page: tags for link previews, people sent on to the app ----------
{
  const app = 'https://decant.mabddullah.workers.dev/';
  const html = await (await fetch(BASE + 'decant')).text();
  check(html.includes('og:url" content="https://mabddullah.vercel.app/decant"') && html.includes('og:image" content="https://mabddullah.vercel.app/decant/og.png"') && !html.includes('rel="canonical"'), 'decant page: share tags use full Vercel addresses');
  check((await fetch(BASE + 'decant/og.png')).headers.get('content-type') === 'image/png', 'decant page: share image is served');
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.route(app, (r) => r.fulfill({ contentType: 'text/html', body: '<h1>app</h1>' }));
  await page.goto(BASE + 'decant', { waitUntil: 'commit' }); await page.waitForURL(app, { timeout: 5000 }).catch(() => {});
  check(page.url() === app, 'decant page: visitors go on to Decant ' + page.url());
  await ctx.close();
  const plain = await browser.newContext({ javaScriptEnabled: false }); const p2 = await plain.newPage();
  await p2.goto(BASE + 'decant');
  check(await p2.getByRole('link', { name: 'Open Decant' }).getAttribute('href') === app, 'decant page: a link works without JavaScript');
  await plain.close();
}

// ---------- 11. print route unaffected ----------
{
  const { ctx, page, errors } = await open();
  await page.goto(BASE + '?print'); await page.waitForTimeout(500);
  const r = await page.evaluate(() => ({ nav: !!document.querySelector('.globalnav'), siteCss: document.querySelectorAll('link[rel=stylesheet]').length > 0 || [...document.querySelectorAll('style')].some((s) => s.textContent.includes('.globalnav')), text: document.body.innerText.slice(0, 40), font: getComputedStyle(document.querySelector('h1')).fontFamily, fontsOk: [...document.fonts].some((f) => f.family.includes('Inter') && f.status === 'loaded') }));
  check(!r.nav && !r.siteCss && /muhammad/i.test(r.text) && r.fontsOk, 'print route renders standalone, without site CSS, with its own Inter font ' + JSON.stringify(r));
  check(errors.length === 0, 'print: no errors ' + errors.join('|'));
  await ctx.close();
}

await browser.close();
const fails = results.filter((r) => r.startsWith('FAIL'));
console.log(results.filter((r) => !r.startsWith('ok')).join('\n'));
console.log(`\n${results.length - fails.length}/${results.length} passed`);
fs.writeFileSync('qa-results.txt', results.join('\n'));
