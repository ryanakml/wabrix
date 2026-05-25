import { spawn } from 'node:child_process';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer';

function resolveExecutablePath() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fsSync.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Arc.app/Contents/MacOS/Arc',
  ];
  for (const c of candidates) {
    if (fsSync.existsSync(c)) return c;
  }
  return undefined;
}

const WORKSPACE = path.resolve(import.meta.dirname, '..');
const ARTIFACT_DIR = path.join(WORKSPACE, 'responsive-artifacts');
const BASELINE_DIR = path.join(ARTIFACT_DIR, 'screenshots/baseline');
const PHASE1_DIR = path.join(ARTIFACT_DIR, 'screenshots/phase1');
const PHASE2_DIR = path.join(ARTIFACT_DIR, 'screenshots/phase2');
const PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const CORE_VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const BOUNDARY_WIDTHS = [320, 390, 479, 480, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1440];
const THEMES = ['dark', 'light'];

const args = process.argv.slice(2);
const modeArg = args.find((a) => a.startsWith('--mode='));
const MODE = modeArg ? modeArg.split('=')[1] : 'phase1';
const onlyArg = args.find((a) => a.startsWith('--only='));
const ONLY = onlyArg ? onlyArg.split('=')[1] : 'all';

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Server did not start at ${url}`);
}

async function openFreshPage(browser, { width, height, theme = 'dark', hash = '#dashboard/home' }) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  await page.setViewport({ width, height, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument((t) => {
    localStorage.setItem('foyer-theme-preference', t);
  }, theme);
  await page.goto(`${BASE_URL}/${hash}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 500));
  return { page, errors };
}

async function collectHomeMetrics(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const doc = document.documentElement;
    const scrollWidth = doc.scrollWidth;
    const horizontalOverflow = scrollWidth - vw;

    const sidebar = document.querySelector('aside[data-testid="desktop-sidebar"], aside');
    const main = document.querySelector('main');
    const header = document.querySelector('main header');
    const bottomNav = document.querySelector('[data-testid="mobile-bottom-nav"]');
    const tabletDrawerBtn = document.querySelector('[data-testid="tablet-nav-trigger"]');
    const mobileWorkspaceBtn = document.querySelector('[data-testid="mobile-workspace-trigger"]');
    const askTrigger = document.querySelector('[data-testid="ask-anything-trigger"]');

    const rectSummary = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || r.width === 0 || r.height === 0) {
        return null;
      }
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        width: Math.round(r.width),
        height: Math.round(r.height),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
      };
    };

    const clippedControls = [];
    const smallPrimaryTargets = [];
    const smallInputs = [];

    document.querySelectorAll('button, a, input, textarea, select, [role="button"]').forEach((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (s.display === 'none' || s.visibility === 'hidden' || r.width === 0 || r.height === 0) return;
      if (r.left < -1 || r.right > vw + 1) {
        clippedControls.push({
          tag: el.tagName,
          text: (el.textContent || '').trim().slice(0, 30),
          ariaLabel: el.getAttribute('aria-label'),
          left: Math.round(r.left),
          right: Math.round(r.right),
        });
      }
      if (vw < 768 && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
        const fs = parseFloat(s.fontSize);
        if (fs < 16) {
          smallInputs.push({ tag: el.tagName, fontSize: fs });
        }
      }
      if (vw < 768 && el.dataset.touchTarget === 'primary') {
        if (r.width < 44 || r.height < 44) {
          smallPrimaryTargets.push({
            testId: el.dataset.testid || el.getAttribute('aria-label') || el.textContent?.trim(),
            width: Math.round(r.width),
            height: Math.round(r.height),
          });
        }
      }
    });

    // Check chart tick overlap for [data-chart-ticks] and [data-chart-bar-group]
    const overlappingTicks = [];
    const checkTickList = (groupName, els) => {
      const visibleTicks = Array.from(els).filter((child) => {
        const s = getComputedStyle(child);
        const r = child.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      });
      for (let i = 0; i < visibleTicks.length - 1; i++) {
        const a = visibleTicks[i].getBoundingClientRect();
        const b = visibleTicks[i + 1].getBoundingClientRect();
        if (a.right > b.left + 1) {
          overlappingTicks.push({
            group: groupName,
            a: visibleTicks[i].textContent?.trim(),
            b: visibleTicks[i + 1].textContent?.trim(),
            overlapPx: Math.round(a.right - b.left),
          });
        }
      }
    };
    document.querySelectorAll('[data-chart-ticks]').forEach((group) => {
      checkTickList(group.getAttribute('data-chart-ticks'), group.children);
    });
    document.querySelectorAll('[data-chart-bar-group]').forEach((group) => {
      checkTickList(
        group.getAttribute('data-chart-bar-group'),
        group.querySelectorAll('[data-chart-tick-label]')
      );
    });

    const themeTokens = {
      dataTheme: doc.dataset.theme,
      appCanvas: getComputedStyle(doc).getPropertyValue('--app-canvas').trim(),
      appSheet: getComputedStyle(doc).getPropertyValue('--app-sheet').trim(),
      fgPrimary: getComputedStyle(doc).getPropertyValue('--fg-primary').trim(),
      bodyBg: getComputedStyle(document.body).backgroundColor,
    };

    const viewportMeta = document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '';

    return {
      vw,
      vh,
      scrollWidth,
      horizontalOverflow,
      sidebar: rectSummary(sidebar),
      main: rectSummary(main),
      header: rectSummary(header),
      bottomNav: rectSummary(bottomNav),
      tabletDrawerBtn: rectSummary(tabletDrawerBtn),
      mobileWorkspaceBtn: rectSummary(mobileWorkspaceBtn),
      askTrigger: rectSummary(askTrigger),
      clippedControls,
      smallPrimaryTargets,
      smallInputs,
      overlappingTicks,
      themeTokens,
      viewportMeta,
    };
  });
}

async function computeImagePixelDiff(browser, imgPathA, imgPathB) {
  const bufA = await fs.readFile(imgPathA);
  const bufB = await fs.readFile(imgPathB);
  const dataUrlA = `data:image/png;base64,${bufA.toString('base64')}`;
  const dataUrlB = `data:image/png;base64,${bufB.toString('base64')}`;

  const page = await browser.newPage();
  try {
    const result = await page.evaluate(
      async (urlA, urlB) => {
        const loadImg = (src) =>
          new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
          });
        const [imgA, imgB] = await Promise.all([loadImg(urlA), loadImg(urlB)]);
        const w = Math.min(imgA.width, imgB.width);
        const h = Math.min(imgA.height, imgB.height);
        const cA = document.createElement('canvas');
        const cB = document.createElement('canvas');
        cA.width = cB.width = w;
        cA.height = cB.height = h;
        const ctxA = cA.getContext('2d');
        const ctxB = cB.getContext('2d');
        ctxA.drawImage(imgA, 0, 0);
        ctxB.drawImage(imgB, 0, 0);
        const dA = ctxA.getImageData(0, 0, w, h).data;
        const dB = ctxB.getImageData(0, 0, w, h).data;

        let diffPixels = 0;
        const totalPixels = w * h;
        for (let i = 0; i < dA.length; i += 4) {
          const dr = Math.abs(dA[i] - dB[i]);
          const dg = Math.abs(dA[i + 1] - dB[i + 1]);
          const db = Math.abs(dA[i + 2] - dB[i + 2]);
          if (dr > 6 || dg > 6 || db > 6) {
            diffPixels++;
          }
        }
        return {
          widthA: imgA.width,
          heightA: imgA.height,
          widthB: imgB.width,
          heightB: imgB.height,
          totalPixels,
          diffPixels,
          diffPercent: Number(((diffPixels / totalPixels) * 100).toFixed(4)),
        };
      },
      dataUrlA,
      dataUrlB
    );
    return result;
  } finally {
    await page.close();
  }
}

async function runBaseline(browser) {
  await fs.mkdir(BASELINE_DIR, { recursive: true });
  const report = { mode: 'baseline', homeMatrix: [], secondary: [], errors: [] };

  for (const theme of THEMES) {
    for (const vp of CORE_VIEWPORTS) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/home',
      });
      const metrics = await collectHomeMetrics(page);
      const file = `home-${theme}-${vp.width}px.png`;
      await page.screenshot({ path: path.join(BASELINE_DIR, file) });
      report.homeMatrix.push({ theme, width: vp.width, file, ...metrics });
      report.errors.push(...errors);
      await page.close();
    }
  }

  // Empty state at 390px and 1440px (dark)
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    const { page, errors } = await openFreshPage(browser, {
      width: vp.width,
      height: vp.height,
      theme: 'dark',
      hash: '#dashboard/home',
    });
    const emptyBtn = await page.$('button[title="Switch back to pristine onboarding empty state"]');
    if (emptyBtn) {
      await emptyBtn.click();
      await new Promise((r) => setTimeout(r, 350));
    }
    await page.screenshot({ path: path.join(BASELINE_DIR, `home-empty-dark-${vp.width}px.png`) });
    report.errors.push(...errors);
    await page.close();
  }

  // Secondary routes at 390px and 768px for Phase 2/3 reference
  const secondaryRoutes = [
    { key: 'inbox', hash: '#dashboard/inbox' },
    { key: 'bot-studio', hash: '#dashboard/steep-ai' },
    { key: 'knowledge', hash: '#dashboard/knowledge' },
    { key: 'contacts', hash: '#dashboard/contacts' },
    { key: 'gateway', hash: '#dashboard/gateway' },
  ];

  for (const route of secondaryRoutes) {
    for (const vp of [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
    ]) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme: 'dark',
        hash: route.hash,
      });
      const metrics = await collectHomeMetrics(page);
      const file = `${route.key}-dark-${vp.width}px.png`;
      await page.screenshot({ path: path.join(BASELINE_DIR, file) });
      report.secondary.push({
        route: route.key,
        width: vp.width,
        file,
        horizontalOverflow: metrics.horizontalOverflow,
      });
      report.errors.push(...errors);
      await page.close();
    }
  }

  await fs.writeFile(
    path.join(BASELINE_DIR, 'baseline-metrics.json'),
    JSON.stringify(report, null, 2)
  );
  console.log('Baseline capture complete.');
  console.log(
    JSON.stringify(
      {
        homeSummary: report.homeMatrix.map((m) => ({
          theme: m.theme,
          width: m.width,
          horizontalOverflow: m.horizontalOverflow,
          sidebar: m.sidebar?.width || 0,
          main: m.main?.width || 0,
        })),
        secondarySummary: report.secondary,
        errors: report.errors,
      },
      null,
      2
    )
  );
}

async function runPhase1Verification(browser) {
  await fs.mkdir(PHASE1_DIR, { recursive: true });
  const baselineRaw = await fs.readFile(path.join(BASELINE_DIR, 'baseline-metrics.json'), 'utf8');
  const baseline = JSON.parse(baselineRaw);

  const report = {
    mode: 'phase1',
    homeMatrix: [],
    boundaryAudit: [],
    pixelDiffs: [],
    overlayChecks: {},
    keyboardChecks: {},
    statePreservation: {},
    errors: [],
  };

  // 1. 5 widths x 2 themes matrix + screenshots
  for (const theme of THEMES) {
    for (const vp of CORE_VIEWPORTS) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/home',
      });
      const metrics = await collectHomeMetrics(page);
      const file = `home-${theme}-${vp.width}px.png`;
      await page.screenshot({ path: path.join(PHASE1_DIR, file) });
      report.homeMatrix.push({ theme, width: vp.width, file, ...metrics });
      report.errors.push(...errors);

      // Core assertions
      assert(metrics.viewportMeta.includes('viewport-fit=cover'), 'Missing viewport-fit=cover');
      assert(metrics.horizontalOverflow <= 0, `Horizontal overflow at ${theme} ${vp.width}px: ${metrics.horizontalOverflow}`);
      assert(metrics.clippedControls.length === 0, `Clipped controls at ${theme} ${vp.width}px: ${JSON.stringify(metrics.clippedControls)}`);
      assert(metrics.overlappingTicks.length === 0, `Overlapping chart ticks at ${theme} ${vp.width}px: ${JSON.stringify(metrics.overlappingTicks)}`);

      if (vp.width < 768) {
        assert(metrics.smallInputs.length === 0, `Inputs < 16px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallInputs)}`);
        assert(metrics.smallPrimaryTargets.length === 0, `Primary touch targets < 44px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallPrimaryTargets)}`);
        assert(metrics.bottomNav !== null, `MobileBottomNav missing at ${vp.width}px`);
        assert(metrics.tabletDrawerBtn === null, `Redundant hamburger button found on phone ${vp.width}px`);
      } else if (vp.width >= 768 && vp.width < 1024) {
        assert(metrics.bottomNav === null, `MobileBottomNav visible at tablet ${vp.width}px`);
        assert(metrics.tabletDrawerBtn !== null, `Tablet drawer button missing at ${vp.width}px`);
      } else {
        assert(metrics.bottomNav === null, `MobileBottomNav visible at desktop ${vp.width}px`);
        assert(metrics.sidebar?.width === 210, `Desktop sidebar width changed at ${vp.width}px: ${metrics.sidebar?.width}`);
        assert(metrics.header?.height === 48, `Desktop header height changed at ${vp.width}px: ${metrics.header?.height}`);
      }

      await page.close();
    }
  }

  // 2. Desktop 1440px screenshot pixel diff & geometry parity
  for (const theme of THEMES) {
    const baseImg = path.join(BASELINE_DIR, `home-${theme}-1440px.png`);
    const newImg = path.join(PHASE1_DIR, `home-${theme}-1440px.png`);
    const diff = await computeImagePixelDiff(browser, baseImg, newImg);
    report.pixelDiffs.push({ theme, width: 1440, ...diff });

    const baseGeo = baseline.homeMatrix.find((m) => m.theme === theme && m.width === 1440);
    const newGeo = report.homeMatrix.find((m) => m.theme === theme && m.width === 1440);
    assert(baseGeo.sidebar.width === newGeo.sidebar.width, `1440px ${theme} sidebar width mismatch`);
    assert(baseGeo.main.width === newGeo.main.width, `1440px ${theme} main width mismatch`);
    assert(diff.diffPercent <= 1.0, `1440px ${theme} pixel diff too high: ${diff.diffPercent}%`);
  }

  // 3. Empty state screenshots at 390px and 1440px
  for (const theme of THEMES) {
    for (const vp of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/home',
      });
      await page.click('[data-testid="home-toggle-empty"]');
      await new Promise((r) => setTimeout(r, 350));
      const metrics = await collectHomeMetrics(page);
      assert(metrics.horizontalOverflow <= 0, `Empty state overflow at ${theme} ${vp.width}px`);
      await page.screenshot({
        path: path.join(PHASE1_DIR, `home-empty-${theme}-${vp.width}px.png`),
      });
      report.errors.push(...errors);
      await page.close();
    }
  }

  // 4. Breakpoint boundary matrix (all 13 widths, dark & light)
  for (const theme of THEMES) {
    for (const w of BOUNDARY_WIDTHS) {
      const { page, errors } = await openFreshPage(browser, {
        width: w,
        height: 844,
        theme,
        hash: '#dashboard/home',
      });
      const metrics = await collectHomeMetrics(page);
      assert(metrics.horizontalOverflow <= 0, `Boundary overflow at ${theme} ${w}px: ${metrics.horizontalOverflow}`);
      assert(metrics.clippedControls.length === 0, `Boundary clipped controls at ${theme} ${w}px`);
      assert(metrics.overlappingTicks.length === 0, `Boundary tick overlap at ${theme} ${w}px`);
      if (w < 768) {
        assert(metrics.bottomNav !== null, `Expected bottomNav at ${w}px`);
        assert(metrics.tabletDrawerBtn === null, `Unexpected hamburger at ${w}px`);
      } else if (w < 1024) {
        assert(metrics.bottomNav === null, `Unexpected bottomNav at ${w}px`);
        assert(metrics.tabletDrawerBtn !== null, `Expected tablet drawer btn at ${w}px`);
      } else {
        assert(metrics.bottomNav === null, `Unexpected bottomNav at ${w}px`);
        assert(metrics.sidebar?.width === 210, `Expected 210px docked sidebar at ${w}px`);
      }
      report.boundaryAudit.push({
        theme,
        width: w,
        overflow: metrics.horizontalOverflow,
        bottomNav: Boolean(metrics.bottomNav),
        tabletDrawerBtn: Boolean(metrics.tabletDrawerBtn),
        sidebarWidth: metrics.sidebar?.width || 0,
      });
      report.errors.push(...errors);
      await page.close();
    }
  }

  // 5. Accessible overlays (focus trap, scroll lock, nested lock, Escape focus restoration) + screenshots
  {
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme: 'dark',
      hash: '#dashboard/home',
    });

    const testOverlay = async (triggerSelector, dialogTestId, screenshotFile) => {
      await page.focus(triggerSelector);
      const triggerBefore = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        return el?.getAttribute('data-testid') || sel;
      }, triggerSelector);

      await page.click(triggerSelector);
      await new Promise((r) => setTimeout(r, 320));

      const openState = await page.evaluate((dlgId) => {
        const dlg = document.querySelector(`[data-testid="${dlgId}"]`) || document.querySelector('[role="dialog"]');
        if (!dlg) return null;
        return {
          role: dlg.getAttribute('role'),
          ariaModal: dlg.getAttribute('aria-modal'),
          focusInside: dlg.contains(document.activeElement),
          scrollLocked: getComputedStyle(document.documentElement).overflow === 'hidden',
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      }, dialogTestId);

      assert(openState !== null, `Overlay did not open for ${dialogTestId}`);
      assert(openState.role === 'dialog' && openState.ariaModal === 'true', `Missing dialog aria attrs on ${dialogTestId}`);
      assert(openState.focusInside, `Initial focus not inside ${dialogTestId}`);
      assert(openState.scrollLocked, `Scroll not locked when ${dialogTestId} open`);
      assert(openState.overflow <= 0, `Horizontal overflow while ${dialogTestId} open`);

      // Tab cycling stays inside overlay
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Tab');
        const stillInside = await page.evaluate((dlgId) => {
          const dlg = document.querySelector(`[data-testid="${dlgId}"]`) || document.querySelector('[role="dialog"]');
          return Boolean(dlg && dlg.contains(document.activeElement));
        }, dialogTestId);
        assert(stillInside, `Focus escaped ${dialogTestId} on Tab #${i + 1}`);
      }

      if (screenshotFile) {
        await page.screenshot({ path: path.join(PHASE1_DIR, screenshotFile) });
      }

      await page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 320));

      const afterClose = await page.evaluate((dlgId) => {
        const dlg = document.querySelector(`[data-testid="${dlgId}"]`);
        return {
          closed: !dlg,
          scrollUnlocked: getComputedStyle(document.documentElement).overflow !== 'hidden',
          activeTestId: document.activeElement?.getAttribute('data-testid') || null,
        };
      }, dialogTestId);

      assert(afterClose.closed, `Overlay ${dialogTestId} did not close on Escape`);
      assert(afterClose.scrollUnlocked, `Scroll remained locked after closing ${dialogTestId}`);
      assert(
        afterClose.activeTestId === triggerBefore,
        `Focus not restored to ${triggerBefore} after closing ${dialogTestId} (got ${afterClose.activeTestId})`
      );
      return openState;
    };

    report.overlayChecks.moreDrawer = await testOverlay(
      '[data-testid="mobile-nav-more"]',
      'mobile-nav-drawer',
      'overlay-drawer-dark-390px.png'
    );
    report.overlayChecks.workspaceSheet = await testOverlay(
      '[data-testid="mobile-workspace-trigger"]',
      'workspace-sheet',
      'overlay-workspace-dark-390px.png'
    );
    report.overlayChecks.askDrawer = await testOverlay(
      '[data-testid="ask-anything-trigger"]',
      'ask-anything-sheet',
      'overlay-ask-dark-390px.png'
    );
    report.overlayChecks.searchSheet = await testOverlay(
      '[data-testid="mobile-search-trigger"]',
      'search-modal',
      'overlay-search-dark-390px.png'
    );

    // Light theme overlay screenshot (More Drawer) using fresh light-themed page
    const { page: lightPage, errors: lightErrors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme: 'light',
      hash: '#dashboard/home',
    });
    await lightPage.click('[data-testid="mobile-nav-more"]');
    await new Promise((r) => setTimeout(r, 320));
    await lightPage.screenshot({ path: path.join(PHASE1_DIR, 'overlay-drawer-light-390px.png') });
    await lightPage.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 320));
    report.errors.push(...lightErrors);
    await lightPage.close();

    report.errors.push(...errors);
    await page.close();
  }

  // 6. Mobile virtual keyboard & composer visibility check (390x844 -> 390x460)
  {
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme: 'dark',
      hash: '#dashboard/home',
    });

    await page.click('main form textarea');
    await page.setViewport({ width: 390, height: 460, deviceScaleFactor: 2 });
    await new Promise((r) => setTimeout(r, 350));

    const homeKb = await page.evaluate(() => {
      const ta = document.querySelector('main form textarea');
      const sendBtn = document.querySelector('main form button[type="submit"]');
      const bottomNav = document.querySelector('[data-testid="mobile-bottom-nav"]');
      const taRect = ta?.getBoundingClientRect();
      const sendRect = sendBtn?.getBoundingClientRect();
      const navRect = bottomNav?.getBoundingClientRect();
      return {
        taVisible: Boolean(taRect && taRect.top >= 0 && taRect.bottom <= window.innerHeight),
        sendVisible: Boolean(sendRect && sendRect.top >= 0 && sendRect.bottom <= window.innerHeight),
        bottomNavHidden: !navRect || navRect.height === 0 || getComputedStyle(bottomNav).display === 'none',
      };
    });
    assert(homeKb.taVisible && homeKb.sendVisible, `Home composer obscured under mobile keyboard: ${JSON.stringify(homeKb)}`);
    assert(homeKb.bottomNavHidden, `MobileBottomNav did not yield when keyboard opened`);
    report.keyboardChecks.homeComposer = homeKb;

    // Dismiss keyboard (blur Home composer & restore height) before opening Ask Anything
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await new Promise((r) => setTimeout(r, 250));
    await page.click('[data-testid="ask-anything-trigger"]');
    await new Promise((r) => setTimeout(r, 320));
    await page.click('[data-testid="ask-anything-sheet"] form textarea');
    await page.setViewport({ width: 390, height: 460, deviceScaleFactor: 2 });
    await new Promise((r) => setTimeout(r, 350));

    const askKb = await page.evaluate(() => {
      const sheet = document.querySelector('[data-testid="ask-anything-sheet"]');
      const ta = sheet?.querySelector('form textarea');
      const sendBtn = sheet?.querySelector('form button[type="submit"]');
      const taRect = ta?.getBoundingClientRect();
      const sendRect = sendBtn?.getBoundingClientRect();
      return {
        taVisible: Boolean(taRect && taRect.top >= 0 && taRect.bottom <= window.innerHeight),
        sendVisible: Boolean(sendRect && sendRect.top >= 0 && sendRect.bottom <= window.innerHeight),
      };
    });
    assert(askKb.taVisible && askKb.sendVisible, `AskAnything composer obscured under mobile keyboard: ${JSON.stringify(askKb)}`);
    report.keyboardChecks.askComposer = askKb;

    report.errors.push(...errors);
    await page.close();
  }

  // 7. State preservation across live responsive breakpoint transitions
  {
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme: 'dark',
      hash: '#dashboard/home',
    });

    const homeDraft = 'Check weekend SLA cutoff';
    const askDraft = 'Draft reply for Nailan';

    await page.type('main form textarea', homeDraft);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await new Promise((r) => setTimeout(r, 150));
    await page.click('[data-testid="ask-anything-trigger"]');
    await new Promise((r) => setTimeout(r, 320));
    await page.type('[data-testid="ask-anything-sheet"] form textarea', askDraft);

    const transitionWidths = [479, 480, 767, 768, 1023, 1024, 1440, 390];
    for (const w of transitionWidths) {
      await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
      await new Promise((r) => setTimeout(r, 200));
    }

    const preserved = await page.evaluate(() => {
      const homeTa = document.querySelector('main form textarea');
      const askTa = document.querySelector(
        '[data-testid="ask-anything-sheet"] form textarea, [data-testid="ask-anything-docked"] form textarea'
      );
      return {
        homeDraftValue: homeTa?.value || '',
        askDraftValue: askTa?.value || '',
      };
    });

    assert(preserved.homeDraftValue === homeDraft, `Home draft lost on resize: "${preserved.homeDraftValue}"`);
    assert(preserved.askDraftValue === askDraft, `AskAnything draft lost on resize: "${preserved.askDraftValue}"`);
    report.statePreservation = preserved;
    report.errors.push(...errors);
    await page.close();
  }

  assert(report.errors.length === 0, `Runtime errors detected: ${JSON.stringify(report.errors)}`);

  await fs.writeFile(
    path.join(PHASE1_DIR, 'phase1-report.json'),
    JSON.stringify(report, null, 2)
  );
  console.log('Phase 1 verification PASSED!');
  console.log(
    JSON.stringify(
      {
        pixelDiffs: report.pixelDiffs,
        boundaryWidthsTested: report.boundaryAudit.length,
        overlayChecks: report.overlayChecks,
        keyboardChecks: report.keyboardChecks,
        statePreservation: report.statePreservation,
        errors: report.errors,
      },
      null,
      2
    )
  );
}

async function runBaselinePhase2(browser) {
  await fs.mkdir(BASELINE_DIR, { recursive: true });
  const report = { mode: 'baseline-phase2', routes: [], settings: [], errors: [] };

  const phase2Routes = [
    { key: 'inbox', hash: '#dashboard/inbox' },
    { key: 'bot-studio', hash: '#dashboard/steep-ai' },
    { key: 'contacts', hash: '#dashboard/contacts' },
    { key: 'knowledge', hash: '#dashboard/knowledge' },
    { key: 'gateway', hash: '#dashboard/gateway' },
  ];

  const viewports = [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ];

  for (const route of phase2Routes) {
    for (const theme of THEMES) {
      for (const vp of viewports) {
        const { page, errors } = await openFreshPage(browser, {
          width: vp.width,
          height: vp.height,
          theme,
          hash: route.hash,
        });
        const metrics = await collectHomeMetrics(page);
        const file = `${route.key}-${theme}-${vp.width}px.png`;
        await page.screenshot({ path: path.join(BASELINE_DIR, file) });
        report.routes.push({
          route: route.key,
          theme,
          width: vp.width,
          file,
          horizontalOverflow: metrics.horizontalOverflow,
          sidebarWidth: metrics.sidebar?.width || 0,
          mainWidth: metrics.main?.width || 0,
        });
        report.errors.push(...errors);
        await page.close();
      }
    }
  }

  // Settings modal baseline at 390px and 1440px (dark & light)
  for (const theme of THEMES) {
    for (const vp of viewports) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/home',
      });

      if (vp.width < 768) {
        await page.click('[data-testid="mobile-workspace-trigger"]');
      } else {
        await page.click('[data-testid="desktop-sidebar"] button');
      }
      await new Promise((r) => setTimeout(r, 250));

      const clickedSettings = await page.evaluate(() => {
        const sheet = document.querySelector('[data-testid="workspace-sheet"]');
        if (!sheet) return false;
        const btn = Array.from(sheet.querySelectorAll('button')).find(
          (b) => b.textContent?.trim() === 'Settings'
        );
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert(clickedSettings, `Failed to open Settings modal at ${theme} ${vp.width}px`);
      await new Promise((r) => setTimeout(r, 350));

      const modalVisible = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('*')).some((el) => {
          const text = el.textContent?.trim();
          const r = el.getBoundingClientRect();
          return text === 'General' && r.width > 0 && r.height > 0;
        });
      });
      assert(modalVisible, `Settings modal not visible at ${theme} ${vp.width}px`);

      const metrics = await collectHomeMetrics(page);
      const file = `settings-${theme}-${vp.width}px.png`;
      await page.screenshot({ path: path.join(BASELINE_DIR, file) });
      report.settings.push({
        theme,
        width: vp.width,
        file,
        horizontalOverflow: metrics.horizontalOverflow,
      });
      report.errors.push(...errors);
      await page.close();
    }
  }

  await fs.writeFile(
    path.join(BASELINE_DIR, 'baseline-phase2-metrics.json'),
    JSON.stringify(report, null, 2)
  );
  console.log('Phase 2 baseline capture complete.');
  console.log(
    JSON.stringify(
      {
        capturedRoutes: report.routes.length,
        capturedSettings: report.settings.length,
        errors: report.errors,
      },
      null,
      2
    )
  );
}

async function runOverlayCheck(page, { triggerSelector, dialogTestId, screenshotPath }) {
  await page.focus(triggerSelector);
  const triggerBefore = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el?.getAttribute('data-testid') || sel;
  }, triggerSelector);

  await page.click(triggerSelector);
  await new Promise((r) => setTimeout(r, 340));

  const openState = await page.evaluate((dlgId) => {
    const dlg =
      document.querySelector(`[data-testid="${dlgId}"]`) ||
      document.querySelector('[role="dialog"]');
    if (!dlg) return null;
    return {
      role: dlg.getAttribute('role'),
      ariaModal: dlg.getAttribute('aria-modal'),
      focusInside: dlg.contains(document.activeElement),
      scrollLocked: getComputedStyle(document.documentElement).overflow === 'hidden',
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  }, dialogTestId);

  assert(openState !== null, `Overlay did not open for ${dialogTestId}`);
  assert(
    openState.role === 'dialog' && openState.ariaModal === 'true',
    `Missing dialog aria attrs on ${dialogTestId}`
  );
  assert(openState.focusInside, `Initial focus not inside ${dialogTestId}`);
  assert(openState.scrollLocked, `Scroll not locked when ${dialogTestId} open`);
  assert(openState.overflow <= 0, `Horizontal overflow while ${dialogTestId} open`);

  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    const stillInside = await page.evaluate((dlgId) => {
      const dlg =
        document.querySelector(`[data-testid="${dlgId}"]`) ||
        document.querySelector('[role="dialog"]');
      return Boolean(dlg && dlg.contains(document.activeElement));
    }, dialogTestId);
    assert(stillInside, `Focus escaped ${dialogTestId} on Tab #${i + 1}`);
  }

  if (screenshotPath) {
    await page.screenshot({ path: screenshotPath });
  }

  await page.keyboard.press('Escape');
  await new Promise((r) => setTimeout(r, 340));

  const afterClose = await page.evaluate((dlgId) => {
    const dlg = document.querySelector(`[data-testid="${dlgId}"]`);
    return {
      closed: !dlg,
      scrollUnlocked: getComputedStyle(document.documentElement).overflow !== 'hidden',
      activeTestId: document.activeElement?.getAttribute('data-testid') || null,
    };
  }, dialogTestId);

  assert(afterClose.closed, `Overlay ${dialogTestId} did not close on Escape`);
  assert(afterClose.scrollUnlocked, `Scroll remained locked after closing ${dialogTestId}`);
  assert(
    afterClose.activeTestId === triggerBefore,
    `Focus not restored to ${triggerBefore} after closing ${dialogTestId} (got ${afterClose.activeTestId})`
  );
  return openState;
}

async function runBoundarySweep(browser, report, { pageKey, hash }) {
  for (const theme of THEMES) {
    const { page, errors } = await openFreshPage(browser, {
      width: BOUNDARY_WIDTHS[0],
      height: 844,
      theme,
      hash,
    });
    for (const w of BOUNDARY_WIDTHS) {
      await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
      await new Promise((r) => setTimeout(r, 180));
      const metrics = await collectHomeMetrics(page);
      assert(metrics.horizontalOverflow <= 0, `${pageKey} boundary overflow at ${theme} ${w}px: ${metrics.horizontalOverflow}`);
      assert(metrics.clippedControls.length === 0, `${pageKey} boundary clipped controls at ${theme} ${w}px: ${JSON.stringify(metrics.clippedControls)}`);
      report.boundaryAudit.push({ page: pageKey, theme, width: w, overflow: metrics.horizontalOverflow });
    }
    report.errors.push(...errors);
    await page.close();
  }
}

async function verifyInboxPhase2(browser, report) {
  for (const theme of THEMES) {
    for (const vp of CORE_VIEWPORTS) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/inbox',
      });
      const metrics = await collectHomeMetrics(page);
      const file = `inbox-${theme}-${vp.width}px.png`;
      await page.screenshot({ path: path.join(PHASE2_DIR, file) });
      report.matrix.push({ page: 'inbox', theme, width: vp.width, file, ...metrics });
      report.errors.push(...errors);

      assert(metrics.horizontalOverflow <= 0, `Inbox overflow at ${theme} ${vp.width}px: ${metrics.horizontalOverflow}`);
      assert(metrics.clippedControls.length === 0, `Inbox clipped controls at ${theme} ${vp.width}px: ${JSON.stringify(metrics.clippedControls)}`);

      if (vp.width < 768) {
        assert(metrics.smallInputs.length === 0, `Inbox inputs <16px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallInputs)}`);
        assert(metrics.smallPrimaryTargets.length === 0, `Inbox primary targets <44px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallPrimaryTargets)}`);
        assert(metrics.bottomNav !== null, `Inbox list missing MobileBottomNav at ${vp.width}px`);
        assert(metrics.tabletDrawerBtn === null, `Redundant hamburger on Inbox phone at ${vp.width}px`);
      } else if (vp.width < 1024) {
        assert(metrics.bottomNav === null, `MobileBottomNav visible on Inbox tablet ${vp.width}px`);
        assert(metrics.tabletDrawerBtn !== null, `Inbox tablet drawer btn missing at ${vp.width}px`);
      } else {
        assert(metrics.bottomNav === null, `MobileBottomNav visible on Inbox desktop ${vp.width}px`);
        assert(metrics.sidebar?.width === 210, `Inbox desktop sidebar width changed at ${vp.width}px`);
      }

      await page.close();
    }
  }

  for (const theme of THEMES) {
    const diff = await computeImagePixelDiff(
      browser,
      path.join(BASELINE_DIR, `inbox-${theme}-1440px.png`),
      path.join(PHASE2_DIR, `inbox-${theme}-1440px.png`)
    );
    report.pixelDiffs.push({ page: 'inbox', theme, width: 1440, ...diff });
    assert(diff.diffPercent <= 0.5, `Inbox 1440px ${theme} pixel diff too high: ${diff.diffPercent}%`);
  }

  await runBoundarySweep(browser, report, { pageKey: 'inbox', hash: '#dashboard/inbox' });

  // Mobile master-detail, light thread capture, inspector sheet accessibility, keyboard composer, resize state
  for (const theme of THEMES) {
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme,
      hash: '#dashboard/inbox',
    });

    await page.click('[data-testid="inbox-thread-row-t-sarah"]');
    await new Promise((r) => setTimeout(r, 320));

    const threadMetrics = await collectHomeMetrics(page);
    assert(threadMetrics.horizontalOverflow <= 0, `Inbox thread overflow at ${theme} 390px`);
    assert(threadMetrics.bottomNav === null, `MobileBottomNav did not hide inside mobile Inbox thread`);
    assert(threadMetrics.smallInputs.length === 0, `Inbox thread inputs <16px at ${theme} 390px`);
    assert(threadMetrics.smallPrimaryTargets.length === 0, `Inbox thread primary targets <44px at ${theme} 390px`);

    await page.screenshot({ path: path.join(PHASE2_DIR, `inbox-thread-${theme}-390px.png`) });

    if (theme === 'dark') {
      report.overlayChecks.inboxInspector = await runOverlayCheck(page, {
        triggerSelector: '[data-testid="inbox-mobile-inspector-trigger"]',
        dialogTestId: 'inbox-inspector-sheet',
        screenshotPath: path.join(PHASE2_DIR, 'inbox-inspector-dark-390px.png'),
      });

      // Keyboard composer visibility
      await page.click('[data-testid="inbox-composer-form"] textarea');
      await page.setViewport({ width: 390, height: 480, deviceScaleFactor: 2 });
      await new Promise((r) => setTimeout(r, 320));
      const kbState = await page.evaluate(() => {
        const ta = document.querySelector('[data-testid="inbox-composer-form"] textarea');
        const sendBtn = document.querySelector('[data-testid="inbox-send-btn"]');
        const tr = ta?.getBoundingClientRect();
        const sr = sendBtn?.getBoundingClientRect();
        return {
          taVisible: Boolean(tr && tr.top >= 0 && tr.bottom <= window.innerHeight),
          sendVisible: Boolean(sr && sr.top >= 0 && sr.bottom <= window.innerHeight),
        };
      });
      assert(kbState.taVisible && kbState.sendVisible, `Inbox composer obscured under keyboard: ${JSON.stringify(kbState)}`);
      report.keyboardChecks.inboxComposer = kbState;

      // Restore height & test state preservation across live responsive resizes
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
      await new Promise((r) => setTimeout(r, 200));
      const draftMsg = 'Verified replacement #WB-102-R queued';
      await page.type('[data-testid="inbox-composer-form"] textarea', draftMsg);
      for (const w of [480, 768, 1024, 1440, 390]) {
        await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
        await new Promise((r) => setTimeout(r, 180));
      }
      const preserved = await page.evaluate(() => ({
        val: document.querySelector('[data-testid="inbox-composer-form"] textarea')?.value || '',
        headerText: document.querySelector('[data-testid="inbox-mobile-back"]')?.parentElement?.textContent || '',
      }));
      assert(preserved.val === draftMsg, `Inbox draft lost across resize: "${preserved.val}"`);
      assert(preserved.headerText.includes('Sarah Jenkins'), `Inbox selected thread lost across resize`);
      report.statePreservation.inbox = preserved;

      // Back button returns to list & restores MobileBottomNav
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });
      await new Promise((r) => setTimeout(r, 150));
      await page.click('[data-testid="inbox-mobile-back"]');
      await new Promise((r) => setTimeout(r, 250));
      const backMetrics = await collectHomeMetrics(page);
      assert(backMetrics.bottomNav !== null, `MobileBottomNav did not return after leaving Inbox thread`);
    }

    report.errors.push(...errors);
    await page.close();
  }
}

async function verifyBotStudioPhase2(browser, report) {
  for (const theme of THEMES) {
    for (const vp of CORE_VIEWPORTS) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/steep-ai',
      });
      const metrics = await collectHomeMetrics(page);
      const file = `bot-studio-${theme}-${vp.width}px.png`;
      await page.screenshot({ path: path.join(PHASE2_DIR, file) });
      report.matrix.push({ page: 'bot-studio', theme, width: vp.width, file, ...metrics });
      report.errors.push(...errors);

      assert(metrics.horizontalOverflow <= 0, `BotStudio overflow at ${theme} ${vp.width}px: ${metrics.horizontalOverflow}`);
      assert(metrics.clippedControls.length === 0, `BotStudio clipped controls at ${theme} ${vp.width}px: ${JSON.stringify(metrics.clippedControls)}`);

      if (vp.width < 768) {
        assert(metrics.smallInputs.length === 0, `BotStudio inputs <16px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallInputs)}`);
        assert(metrics.smallPrimaryTargets.length === 0, `BotStudio primary targets <44px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallPrimaryTargets)}`);
        assert(metrics.bottomNav !== null, `BotStudio missing MobileBottomNav at ${vp.width}px`);
        assert(metrics.tabletDrawerBtn === null, `Redundant hamburger on BotStudio phone at ${vp.width}px`);
      } else if (vp.width < 1024) {
        assert(metrics.bottomNav === null, `MobileBottomNav visible on BotStudio tablet ${vp.width}px`);
        assert(metrics.tabletDrawerBtn !== null, `BotStudio tablet drawer btn missing at ${vp.width}px`);
      } else {
        assert(metrics.bottomNav === null, `MobileBottomNav visible on BotStudio desktop ${vp.width}px`);
        assert(metrics.sidebar?.width === 210, `BotStudio desktop sidebar width changed at ${vp.width}px`);
      }

      await page.close();
    }
  }

  for (const theme of THEMES) {
    const diff = await computeImagePixelDiff(
      browser,
      path.join(BASELINE_DIR, `bot-studio-${theme}-1440px.png`),
      path.join(PHASE2_DIR, `bot-studio-${theme}-1440px.png`)
    );
    report.pixelDiffs.push({ page: 'bot-studio', theme, width: 1440, ...diff });
    assert(diff.diffPercent <= 0.5, `BotStudio 1440px ${theme} pixel diff too high: ${diff.diffPercent}%`);
  }

  await runBoundarySweep(browser, report, { pageKey: 'bot-studio', hash: '#dashboard/steep-ai' });

  // Mobile segmented Configure <-> Preview + Keyboard + Live Resize State Preservation
  for (const theme of THEMES) {
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme,
      hash: '#dashboard/steep-ai',
    });

    if (theme === 'dark') {
      await page.screenshot({ path: path.join(PHASE2_DIR, 'bot-studio-configure-dark-390px.png') });
    }

    const addedInstr = ' + escalate VIP orders immediately.';
    if (theme === 'dark') {
      await page.evaluate(() => {
        const ta = document.querySelector('[data-testid="bot-studio-instructions"]');
        if (ta instanceof HTMLTextAreaElement) {
          ta.focus();
          ta.setSelectionRange(ta.value.length, ta.value.length);
        }
      });
      await page.type('[data-testid="bot-studio-instructions"]', addedInstr);
    }

    await page.click('[data-testid="bot-studio-tab-preview"]');
    await new Promise((r) => setTimeout(r, 250));
    const previewMetrics = await collectHomeMetrics(page);
    assert(previewMetrics.horizontalOverflow <= 0, `BotStudio preview overflow at ${theme} 390px`);
    assert(previewMetrics.smallInputs.length === 0, `BotStudio preview inputs <16px at ${theme} 390px`);
    await page.screenshot({ path: path.join(PHASE2_DIR, `bot-studio-preview-${theme}-390px.png`) });

    if (theme === 'dark') {
      const draftPrompt = 'How fast does SG Express ship?';
      await page.click('[data-testid="bot-studio-composer"] textarea');
      await page.type('[data-testid="bot-studio-composer"] textarea', draftPrompt);
      await page.setViewport({ width: 390, height: 480, deviceScaleFactor: 2 });
      await new Promise((r) => setTimeout(r, 320));

      const kbState = await page.evaluate(() => {
        const comp = document.querySelector('[data-testid="bot-studio-composer"]');
        const ta = comp?.querySelector('textarea');
        const btn = comp?.querySelector('button[type="submit"]');
        const tr = ta?.getBoundingClientRect();
        const br = btn?.getBoundingClientRect();
        return {
          taVisible: Boolean(tr && tr.top >= 0 && tr.bottom <= window.innerHeight),
          sendVisible: Boolean(br && br.top >= 0 && br.bottom <= window.innerHeight),
        };
      });
      assert(kbState.taVisible && kbState.sendVisible, `BotStudio preview composer obscured under keyboard: ${JSON.stringify(kbState)}`);
      report.keyboardChecks.botStudioComposer = kbState;

      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
      for (const w of [480, 768, 1024, 1440, 390]) {
        await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
        await new Promise((r) => setTimeout(r, 180));
      }

      const preserved = await page.evaluate(() => ({
        instructionsEndsWith: (document.querySelector('[data-testid="bot-studio-instructions"]')?.value || '').slice(-40),
        promptValue: document.querySelector('[data-testid="bot-studio-composer"] textarea')?.value || '',
      }));
      assert(preserved.instructionsEndsWith.includes(addedInstr.trim()), `BotStudio instructions lost on resize: "${preserved.instructionsEndsWith}"`);
      assert(preserved.promptValue === draftPrompt, `BotStudio sandbox draft lost on resize: "${preserved.promptValue}"`);
      report.statePreservation.botStudio = preserved;
    }

    report.errors.push(...errors);
    await page.close();
  }
}

async function verifyTablesPhase2(browser, report) {
  const routes = [
    {
      key: 'contacts',
      hash: '#dashboard/contacts',
      cardSelector: '[data-testid="contacts-mobile-card-c-2"]',
      sheetId: 'contacts-inspector-sheet',
      searchSelector: '[data-testid="contacts-search-input"]',
      searchTerm: 'Sarah',
    },
    {
      key: 'knowledge',
      hash: '#dashboard/knowledge',
      cardSelector: '[data-testid="knowledge-mobile-card-doc-2"]',
      sheetId: 'knowledge-inspector-sheet',
      searchSelector: '[data-testid="knowledge-search-input"]',
      searchTerm: 'shipping',
    },
    {
      key: 'gateway',
      hash: '#dashboard/gateway',
      cardSelector: '[data-testid="gateway-mobile-card-p-2"]',
      sheetId: 'gateway-inspector-sheet',
      searchSelector: '[data-testid="gateway-search-input"]',
      searchTerm: 'Reconciler',
    },
  ];

  for (const r of routes) {
    for (const theme of THEMES) {
      for (const vp of CORE_VIEWPORTS) {
        const { page, errors } = await openFreshPage(browser, {
          width: vp.width,
          height: vp.height,
          theme,
          hash: r.hash,
        });
        const metrics = await collectHomeMetrics(page);
        const file = `${r.key}-${theme}-${vp.width}px.png`;
        await page.screenshot({ path: path.join(PHASE2_DIR, file) });
        report.matrix.push({ page: r.key, theme, width: vp.width, file, ...metrics });
        report.errors.push(...errors);

        assert(metrics.horizontalOverflow <= 0, `${r.key} overflow at ${theme} ${vp.width}px: ${metrics.horizontalOverflow}`);
        assert(metrics.clippedControls.length === 0, `${r.key} clipped controls at ${theme} ${vp.width}px: ${JSON.stringify(metrics.clippedControls)}`);

        if (vp.width < 768) {
          assert(metrics.smallInputs.length === 0, `${r.key} inputs <16px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallInputs)}`);
          assert(metrics.smallPrimaryTargets.length === 0, `${r.key} primary targets <44px at ${theme} ${vp.width}px`);
          assert(metrics.bottomNav !== null, `${r.key} missing MobileBottomNav at ${vp.width}px`);
          assert(metrics.tabletDrawerBtn === null, `Redundant hamburger on ${r.key} phone at ${vp.width}px`);
        } else if (vp.width < 1024) {
          assert(metrics.bottomNav === null, `MobileBottomNav visible on ${r.key} tablet ${vp.width}px`);
          assert(metrics.tabletDrawerBtn !== null, `${r.key} tablet drawer btn missing at ${vp.width}px`);
        } else {
          assert(metrics.bottomNav === null, `MobileBottomNav visible on ${r.key} desktop ${vp.width}px`);
          assert(metrics.sidebar?.width === 210, `${r.key} desktop sidebar width changed at ${vp.width}px`);
        }
        await page.close();
      }
    }

    for (const theme of THEMES) {
      const diff = await computeImagePixelDiff(
        browser,
        path.join(BASELINE_DIR, `${r.key}-${theme}-1440px.png`),
        path.join(PHASE2_DIR, `${r.key}-${theme}-1440px.png`)
      );
      report.pixelDiffs.push({ page: r.key, theme, width: 1440, ...diff });
      assert(diff.diffPercent <= 0.5, `${r.key} 1440px ${theme} pixel diff too high: ${diff.diffPercent}%`);
    }

    await runBoundarySweep(browser, report, { pageKey: r.key, hash: r.hash });

    // Mobile card -> ResponsiveSheet inspector accessibility check + live resize search state preservation
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme: 'dark',
      hash: r.hash,
    });

    report.overlayChecks[`${r.key}Inspector`] = await runOverlayCheck(page, {
      triggerSelector: r.cardSelector,
      dialogTestId: r.sheetId,
      screenshotPath: path.join(PHASE2_DIR, `${r.key}-inspector-dark-390px.png`),
    });

    await page.type(r.searchSelector, r.searchTerm);
    for (const w of [480, 768, 1024, 1440, 390]) {
      await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
      await new Promise((rWait) => setTimeout(rWait, 180));
    }
    const preservedSearch = await page.evaluate(
      (sel) => document.querySelector(sel)?.value || '',
      r.searchSelector
    );
    assert(preservedSearch === r.searchTerm, `${r.key} search state lost on resize: "${preservedSearch}"`);
    report.statePreservation[r.key] = preservedSearch;

    report.errors.push(...errors);
    await page.close();
  }
}

async function openSettingsModalOnPage(page, width) {
  if (width < 768) {
    await page.click('[data-testid="mobile-workspace-trigger"]');
    await new Promise((r) => setTimeout(r, 250));
    const clicked = await page.evaluate(() => {
      const sheet = document.querySelector('[data-testid="workspace-sheet"]');
      const btn = sheet && Array.from(sheet.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Settings');
      if (!btn) return false;
      btn.click();
      return true;
    });
    assert(clicked, `Failed to open Settings from workspace sheet at ${width}px`);
  } else if (width < 1024) {
    await page.click('[data-testid="tablet-nav-trigger"]');
    await new Promise((r) => setTimeout(r, 250));
    const clicked = await page.evaluate(() => {
      const drawer = document.querySelector('[data-testid="mobile-nav-drawer"]');
      const btn = drawer && Array.from(drawer.querySelectorAll('button')).find((b) => b.textContent?.includes('Settings'));
      if (!btn) return false;
      btn.click();
      return true;
    });
    assert(clicked, `Failed to open Settings from tablet drawer at ${width}px`);
  } else {
    await page.click('[data-testid="desktop-sidebar"] button');
    await new Promise((r) => setTimeout(r, 250));
    const clicked = await page.evaluate(() => {
      const sheet = document.querySelector('[data-testid="workspace-sheet"]');
      const btn = sheet && Array.from(sheet.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Settings');
      if (!btn) return false;
      btn.click();
      return true;
    });
    assert(clicked, `Failed to open Settings from desktop sidebar at ${width}px`);
  }
  await new Promise((r) => setTimeout(r, 320));
}

async function verifySettingsPhase2(browser, report) {
  for (const theme of THEMES) {
    for (const vp of CORE_VIEWPORTS) {
      const { page, errors } = await openFreshPage(browser, {
        width: vp.width,
        height: vp.height,
        theme,
        hash: '#dashboard/home',
      });
      await openSettingsModalOnPage(page, vp.width);
      const metrics = await collectHomeMetrics(page);
      const file = `settings-${theme}-${vp.width}px.png`;
      await page.screenshot({ path: path.join(PHASE2_DIR, file) });
      report.matrix.push({ page: 'settings', theme, width: vp.width, file, ...metrics });
      report.errors.push(...errors);

      assert(metrics.horizontalOverflow <= 0, `Settings overflow at ${theme} ${vp.width}px: ${metrics.horizontalOverflow}`);
      if (vp.width < 768) {
        assert(metrics.smallInputs.length === 0, `Settings inputs <16px at ${theme} ${vp.width}px: ${JSON.stringify(metrics.smallInputs)}`);
        assert(metrics.smallPrimaryTargets.length === 0, `Settings primary targets <44px at ${theme} ${vp.width}px`);
      }

      // Note: On mobile <768px, horizontally scrolling section pills offscreen aren't clipped viewport bugs; exclude scrollable tab strip from clipped check if needed
      const nonTabClipped = metrics.clippedControls.filter(
        (c) => !c.text || !['Upgrade', 'Steep AI', 'Themes', 'Data Source', 'Integrations', 'API', 'OAuth clients'].includes(c.text)
      );
      assert(nonTabClipped.length === 0, `Settings clipped controls at ${theme} ${vp.width}px: ${JSON.stringify(nonTabClipped)}`);

      await page.close();
    }
  }

  for (const theme of THEMES) {
    const diff = await computeImagePixelDiff(
      browser,
      path.join(BASELINE_DIR, `settings-${theme}-1440px.png`),
      path.join(PHASE2_DIR, `settings-${theme}-1440px.png`)
    );
    report.pixelDiffs.push({ page: 'settings', theme, width: 1440, ...diff });
    assert(diff.diffPercent <= 0.5, `Settings 1440px ${theme} pixel diff too high: ${diff.diffPercent}%`);
  }

  // Mobile Settings interactive check: tab switching, accessible modal trap & Escape, resize state preservation
  {
    const { page, errors } = await openFreshPage(browser, {
      width: 390,
      height: 844,
      theme: 'dark',
      hash: '#dashboard/home',
    });

    await openSettingsModalOnPage(page, 390);
    const modalCheck = await page.evaluate(() => {
      const dlg = document.querySelector('[data-testid="settings-modal"]');
      if (!dlg) return null;
      return {
        role: dlg.getAttribute('role'),
        ariaModal: dlg.getAttribute('aria-modal'),
        focusInside: dlg.contains(document.activeElement),
        scrollLocked: getComputedStyle(document.documentElement).overflow === 'hidden',
      };
    });
    assert(modalCheck?.role === 'dialog' && modalCheck?.ariaModal === 'true', 'Settings modal missing dialog aria');
    assert(modalCheck?.focusInside && modalCheck?.scrollLocked, `Settings modal focus/scroll lock failed: ${JSON.stringify(modalCheck)}`);

    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => Boolean(document.querySelector('[data-testid="settings-modal"]')?.contains(document.activeElement)));
      assert(inside, `Settings modal focus escaped on Tab #${i + 1}`);
    }

    await page.click('[data-testid="settings-mobile-tab-members"]');
    await new Promise((r) => setTimeout(r, 200));
    await page.screenshot({ path: path.join(PHASE2_DIR, 'settings-members-dark-390px.png') });

    await page.click('[data-testid="settings-mobile-tab-themes"]');
    await new Promise((r) => setTimeout(r, 200));
    await page.screenshot({ path: path.join(PHASE2_DIR, 'settings-themes-dark-390px.png') });

    await page.click('[data-testid="settings-mobile-tab-general"]');
    await new Promise((r) => setTimeout(r, 200));
    await page.type('[data-testid="settings-workspace-name-input"]', ' Enterprise');

    for (const w of [480, 768, 1024, 1440, 390]) {
      await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
      await new Promise((r) => setTimeout(r, 180));
    }
    const preservedName = await page.evaluate(() => document.querySelector('[data-testid="settings-workspace-name-input"]')?.value || '');
    assert(preservedName === 'Foyer Enterprise', `Settings workspace name lost on resize: "${preservedName}"`);
    report.statePreservation.settings = preservedName;

    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 260));
    const afterEsc = await page.evaluate(() => ({
      closed: !document.querySelector('[data-testid="settings-modal"]'),
      scrollUnlocked: getComputedStyle(document.documentElement).overflow !== 'hidden',
    }));
    assert(afterEsc.closed && afterEsc.scrollUnlocked, `Settings modal failed Escape close/unlock: ${JSON.stringify(afterEsc)}`);
    report.overlayChecks.settingsModal = modalCheck;

    report.errors.push(...errors);
    await page.close();
  }
}

async function runPhase2Verification(browser) {
  await fs.mkdir(PHASE2_DIR, { recursive: true });
  const report = {
    mode: 'phase2',
    only: ONLY,
    matrix: [],
    boundaryAudit: [],
    pixelDiffs: [],
    overlayChecks: {},
    keyboardChecks: {},
    statePreservation: {},
    errors: [],
  };

  if (ONLY === 'all' || ONLY === 'inbox') {
    await verifyInboxPhase2(browser, report);
  }
  if (ONLY === 'all' || ONLY === 'bot-studio') {
    await verifyBotStudioPhase2(browser, report);
  }
  if (ONLY === 'all' || ONLY === 'tables') {
    await verifyTablesPhase2(browser, report);
  }
  if (ONLY === 'all' || ONLY === 'settings') {
    await verifySettingsPhase2(browser, report);
  }

  assert(report.errors.length === 0, `Runtime errors detected in Phase 2: ${JSON.stringify(report.errors)}`);
  await fs.writeFile(path.join(PHASE2_DIR, `phase2-${ONLY}-report.json`), JSON.stringify(report, null, 2));
  console.log(`Phase 2 verification (${ONLY}) PASSED!`);
  console.log(
    JSON.stringify(
      {
        pixelDiffs: report.pixelDiffs,
        boundaryChecks: report.boundaryAudit.length,
        overlayChecks: report.overlayChecks,
        keyboardChecks: report.keyboardChecks,
        statePreservation: report.statePreservation,
        errors: report.errors,
      },
      null,
      2
    )
  );
}

async function main() {
  const server = spawn(
    process.execPath,
    [path.join(WORKSPACE, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    {
      cwd: WORKSPACE,
      stdio: 'pipe',
    }
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    const executablePath = resolveExecutablePath();
    browser = await puppeteer.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    if (MODE === 'baseline') {
      await runBaseline(browser);
    } else if (MODE === 'baseline-phase2') {
      await runBaselinePhase2(browser);
    } else if (MODE === 'phase2') {
      await runPhase2Verification(browser);
    } else if (MODE === 'all') {
      await runPhase1Verification(browser);
      await runPhase2Verification(browser);
    } else {
      await runPhase1Verification(browser);
    }
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
