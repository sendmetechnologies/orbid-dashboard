import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire('C:/Users/DEVI/Desktop/Projects/orbid/package.json');
const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:5174';
const ROOT = process.cwd();
const EVIDENCE = path.join(ROOT, 'docs', 'evidence', 'M1');
fs.mkdirSync(EVIDENCE, { recursive: true });

const ROUTES = [
  ['overview', 'Dashboard overview'],
  ['platform-activity', 'Platform activity'],
  ['product-catalogue', 'Product catalogue'],
  ['product-approvals', 'Product approvals'],
  ['categories', 'Categories & subcategories'],
  ['vendor-directory', 'Vendor directory'],
  ['vendor-verification', 'Vendor verification'],
  ['vendor-complaints', 'Vendor complaints'],
  ['vendor-products', 'Vendor products'],
  ['customer-directory', 'Customer directory'],
  ['customer-profiles', 'Customer profiles'],
  ['customer-support', 'Customer support'],
  ['customer-activity', 'Customer activity'],
  ['orders', 'All orders'],
  ['order-queue', 'Order queue'],
  ['order-detail', 'Order detail'],
  ['returns', 'Returns & refunds'],
  ['disputes', 'Order disputes'],
  ['payments', 'Payments'],
  ['transactions', 'Transactions'],
  ['settlements', 'Settlements & commissions'],
  ['withdrawals', 'Withdrawal requests'],
  ['refunds', 'Refunds'],
  ['finance-reports', 'Financial reports'],
  ['deliveries', 'Deliveries'],
  ['shipment-tracking', 'Shipment tracking'],
  ['failed-deliveries', 'Failed deliveries'],
  ['delivery-charges', 'Delivery charges'],
  ['delivery-complaints', 'Delivery complaints'],
  ['chinese-approvals', 'Chinese seller approvals'],
  ['chinese-sellers', 'Chinese sellers'],
  ['chinese-withdrawals', 'Chinese withdrawal approvals'],
  ['coupons', 'Coupons'],
  ['campaigns', 'Campaigns'],
  ['banners', 'Homepage banners'],
  ['features', 'Featured products & vendors'],
  ['flash-sales', 'Flash sales'],
  ['notifications', 'Promotional notifications'],
  ['referrals', 'Referral programme'],
  ['reviews', 'Customer reviews'],
  ['reported-vendors', 'Reported vendors'],
  ['satisfaction', 'Customer satisfaction'],
  ['sales-report', 'Sales report'],
  ['product-performance', 'Best-selling products'],
  ['vendor-performance', 'Top-performing vendors'],
  ['customer-growth', 'Customer growth'],
  ['abandoned-carts', 'Abandoned carts'],
  ['revenue-commissions', 'Revenue & commissions'],
  ['homepage-content', 'Homepage content'],
  ['site-info', 'Site information'],
  ['faqs', 'FAQs & support details'],
  ['policies', 'Policies & terms'],
  ['admin-accounts', 'Admin accounts'],
  ['permissions', 'Role permissions'],
  ['payment-settings', 'Payment & delivery settings'],
];

const results = [];
const errors = [];
function pass(name, detail = '') { results.push({ name, detail }); console.log(`PASS ${name}${detail ? ` — ${detail}` : ''}`); }

const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/DEVI/AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

async function shot(name, fullPage = true) {
  await page.screenshot({ path: path.join(EVIDENCE, name), fullPage });
}

async function go(route) {
  await page.evaluate((r) => { window.location.hash = `#/${r}`; }, route);
  await page.waitForTimeout(140);
}

async function expandAllGroups() {
  const toggles = page.locator('.nav-group-toggle');
  const count = await toggles.count();
  for (let i = 0; i < count; i += 1) {
    const toggle = toggles.nth(i);
    if ((await toggle.getAttribute('aria-expanded')) === 'false') {
      await toggle.click();
    }
  }
}

async function countNavItems() {
  await expandAllGroups();
  return page.locator('.nav-item').count();
}

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.login-card-minimal');
  const loginText = await page.locator('.login-page').innerText();
  const forbiddenLoginCopy = ['console', 'dashboard', 'operations', 'preview', 'dummy', 'marketplace', 'register', 'sign up', 'create account'];
  for (const word of forbiddenLoginCopy) {
    if (loginText.toLowerCase().includes(word)) throw new Error(`Login page contains forbidden copy: ${word}`);
  }
  if (!(await page.locator('img[alt="Orbid"]').count())) throw new Error('Orbid logo missing on login');
  if (await page.locator('.login-preview-box, .login-proof, .login-brand-foot, .login-legal').count()) throw new Error('Login contains non-form information blocks');
  if (await page.locator('a[href*="register"], a[href*="signup"]').count()) throw new Error('Registration link present on login');
  pass('minimal login page', 'only Orbid logo + login form');
  await shot('login-1280.png');

  await page.locator('#login-email').fill('ops@orbid.ng');
  await page.locator('#login-password').fill('orbid-preview');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForFunction(() => window.location.hash === '#/overview');
  await page.waitForSelector('h1:has-text("Dashboard overview")');
  pass('simulated sign-in', 'enters Dashboard overview');

  const groupCount = await page.locator('.nav-group').count();
  if (groupCount !== 12) throw new Error(`Expected 12 sidebar groups, got ${groupCount}`);
  const navCount = await countNavItems();
  if (navCount !== ROUTES.length) throw new Error(`Expected ${ROUTES.length} sidebar pages, got ${navCount}`);
  pass('sidebar page navigation', `${groupCount} groups, ${navCount} page buttons`);

  for (const [route, heading] of ROUTES) {
    await go(route);
    await page.waitForSelector(`h1:has-text("${heading}")`);
    const tabCount = await page.locator('[role="tab"], .tab').count();
    if (tabCount !== 0) throw new Error(`Inline tab controls found on ${route}`);
    const mainText = await page.locator('#main-content').innerText();
    if (!mainText.trim()) throw new Error(`${route} rendered empty content`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) throw new Error(`Horizontal overflow at 1280 on ${route}`);
  }
  pass('all sidebar pages render', `${ROUTES.length} routes, no tabs, no 1280px overflow`);

  for (const [route, file] of [
    ['overview', 'overview-1280.png'],
    ['product-catalogue', 'product-catalogue-1280.png'],
    ['vendor-directory', 'vendor-directory-1280.png'],
    ['customer-profiles', 'customer-profiles-1280.png'],
    ['orders', 'orders-1280.png'],
    ['withdrawals', 'withdrawals-1280.png'],
    ['chinese-withdrawals', 'chinese-withdrawals-1280.png'],
    ['admin-accounts', 'admin-accounts-1280.png'],
    ['sales-report', 'sales-report-1280.png'],
  ]) {
    await go(route);
    await shot(file);
  }

  await go('customer-directory');
  await page.locator('tbody tr', { hasText: 'U-9001' }).getByRole('button', { name: 'Open profile' }).click();
  await page.waitForSelector('h1:has-text("Adaeze Okonkwo")');
  if (await page.locator('.modal-layer').count()) throw new Error('Customer profile opened in a modal instead of a page');
  pass('customer profile page', 'directory button navigates to dedicated profile page');

  await go('orders');
  await page.locator('tbody tr', { hasText: 'ORD-7781' }).getByRole('button', { name: 'View ORD-7781' }).click();
  await page.waitForSelector('h1:has-text("ORD-7781")');
  if (await page.locator('.modal-layer').count()) throw new Error('Order detail opened in a modal instead of a page');
  pass('order detail page', 'orders button navigates to dedicated order detail page');

  await go('vendor-directory');
  await page.locator('tbody tr', { hasText: 'V-201' }).getByRole('button', { name: 'View products for Lagos Loom House' }).click();
  await page.waitForSelector('h1:has-text("Products by Lagos Loom House")');
  if (await page.locator('.modal-layer').count()) throw new Error('Vendor products opened in a modal instead of a page');
  pass('vendor products page', 'directory button navigates to dedicated vendor catalogue page');

  await go('deliveries');
  await page.locator('tbody tr', { hasText: 'SHP-601' }).getByRole('button', { name: 'Track SHP-601' }).click();
  await page.waitForSelector('h1:has-text("Shipment SHP-601")');
  if (await page.locator('.modal-layer').count()) throw new Error('Shipment tracking opened in a modal instead of a page');
  pass('shipment tracking page', 'deliveries button navigates to dedicated tracking page');

  await go('withdrawals');
  const wdRow = page.locator('tbody tr', { hasText: 'WD-901' });
  await wdRow.getByRole('button', { name: /Process & forward/ }).click();
  await page.waitForTimeout(150);
  if (!(await wdRow.locator('.badge', { hasText: 'forwarded' }).count())) throw new Error('WD-901 was not forwarded');
  pass('Chinese withdrawal operations step', 'WD-901 forwarded by Finance Admin');

  await page.getByLabel('Preview role').selectOption('chinese_manager');
  await page.waitForSelector('h1:has-text("Chinese seller approvals")');
  await go('chinese-withdrawals');
  await page.waitForSelector('h1:has-text("Chinese withdrawal approvals")');
  const cmRow = page.locator('tbody tr', { hasText: 'WD-901' });
  await cmRow.getByRole('button', { name: 'Approve' }).click();
  await page.waitForSelector('.modal');
  await page.locator('#cm-note').fill('Approved for payout in preview');
  await page.locator('.modal-foot').getByRole('button', { name: 'Approve withdrawal' }).click();
  await page.waitForTimeout(150);
  if (!(await cmRow.locator('.badge', { hasText: 'approved' }).count())) throw new Error('WD-901 not approved by Chinese Team Manager');
  pass('Chinese Team Manager approval', 'WD-901 approved with manager note');

  const chineseNav = await countNavItems();
  if (chineseNav !== 3) throw new Error(`Chinese Team Manager should see 3 pages, got ${chineseNav}`);
  await go('payments');
  await page.waitForSelector('h1:has-text("Payments is outside this role\'s scope")');
  pass('Chinese Team Manager scope', '3 pages; Payments denied');

  await page.getByLabel('Preview role').selectOption('product_admin');
  await page.waitForSelector('h1:has-text("Product catalogue")');
  const productNav = await countNavItems();
  if (productNav !== 3) throw new Error(`Product Admin should see 3 pages, got ${productNav}`);
  await go('payment-settings');
  await page.waitForSelector('h1:has-text("Payment & delivery settings is outside this role\'s scope")');
  pass('Product Admin scope', '3 product pages; settings denied');

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('h1:has-text("Payment & delivery settings is outside this role\'s scope")');
  if ((await page.evaluate(() => window.location.hash)) !== '#/payment-settings') throw new Error('Denied route reload changed URL or silently rerouted');
  pass('denied route reload consistency', '#/payment-settings stays 403 for Product Admin');

  await page.getByLabel('Preview role').selectOption('super_admin');
  await page.waitForTimeout(150);
  await go('overview');
  await page.waitForSelector('h1:has-text("Dashboard overview")');

  await page.setViewportSize({ width: 768, height: 900 });
  await page.waitForTimeout(120);
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) throw new Error('Horizontal overflow at 768 overview');
  await go('payments');
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) throw new Error('Horizontal overflow at 768 payments');
  await go('overview');
  await shot('overview-768.png');
  pass('768 viewport', 'no horizontal overflow');

  await page.setViewportSize({ width: 360, height: 780 });
  await page.waitForTimeout(120);
  for (const [route] of ROUTES) {
    await go(route);
    await page.waitForTimeout(60);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) throw new Error(`Horizontal overflow at 360 on ${route}`);
  }
  await go('overview');
  await shot('overview-360.png');
  await go('product-catalogue');
  await shot('product-catalogue-360.png');
  await go('withdrawals');
  await shot('withdrawals-360.png');
  pass('360 viewport', `no horizontal overflow across ${ROUTES.length} pages`);

  await go('overview');
  await page.locator('.mobile-menu').click();
  await page.waitForSelector('.sidebar.is-open');
  await page.waitForTimeout(350);
  const topElement = await page.evaluate(() => {
    const item = document.querySelector('.nav-item');
    const rect = item.getBoundingClientRect();
    const el = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return { tag: el?.tagName, inSidebar: Boolean(el?.closest('.sidebar')) };
  });
  if (!topElement.inSidebar) throw new Error(`Nav item is covered by another layer: ${JSON.stringify(topElement)}`);
  await shot('mobile-nav-360.png', false);

  const productGroupToggle = page.locator('.nav-group-toggle', { hasText: 'Products' });
  if ((await productGroupToggle.getAttribute('aria-expanded')) === 'false') {
    await productGroupToggle.click();
    await page.waitForTimeout(120);
  }
  await page.locator('.nav-item', { hasText: 'Product catalogue' }).click();
  await page.waitForFunction(() => window.location.hash === '#/product-catalogue');
  await page.waitForSelector('h1:has-text("Product catalogue")');
  await page.waitForTimeout(250);
  if (await page.locator('.sidebar.is-open').count()) throw new Error('Drawer stayed open after nav navigation');
  pass('mobile drawer navigation tap', 'group toggle + page button navigate at 360');

  await page.locator('.mobile-menu').click();
  await page.waitForSelector('.sidebar.is-open');
  await page.waitForTimeout(250);
  await page.locator('.sidebar-close').click();
  await page.waitForTimeout(250);
  if (await page.locator('.sidebar.is-open').count()) throw new Error('Close button did not close drawer');
  pass('mobile drawer close button', 'closes drawer');

  await page.locator('.mobile-menu').click();
  await page.waitForSelector('.sidebar.is-open');
  await page.waitForTimeout(250);
  await page.locator('.sidebar-scrim').click({ position: { x: 340, y: 400 } });
  await page.waitForTimeout(250);
  if (await page.locator('.sidebar.is-open').count()) throw new Error('Scrim tap did not close drawer');
  pass('mobile drawer scrim tap', 'closes drawer');

  await page.locator('.mobile-menu').click();
  await page.waitForSelector('.sidebar.is-open');
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  if (await page.locator('.sidebar.is-open').count()) throw new Error('Escape did not close drawer');
  pass('mobile drawer Escape', 'closes drawer');

  const page2 = await context.newPage();
  page2.on('console', (msg) => { if (msg.type() === 'error') errors.push(`mobile console: ${msg.text()}`); });
  page2.on('pageerror', (err) => errors.push(`mobile pageerror: ${err.message}`));
  await page2.setViewportSize({ width: 360, height: 780 });
  await page2.goto(BASE, { waitUntil: 'networkidle' });
  await page2.waitForSelector('.login-card-minimal');
  const mobileLoginText = await page2.locator('.login-page').innerText();
  for (const word of forbiddenLoginCopy) {
    if (mobileLoginText.toLowerCase().includes(word)) throw new Error(`Mobile login contains forbidden copy: ${word}`);
  }
  const loginOverflow = await page2.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (loginOverflow) throw new Error('Horizontal overflow at 360 login');
  await page2.screenshot({ path: path.join(EVIDENCE, 'login-360.png'), fullPage: true });
  await page2.locator('#login-email').fill('ops@orbid.ng');
  await page2.locator('#login-password').fill('orbid-preview');
  await page2.getByRole('button', { name: 'Sign in' }).click();
  await page2.waitForSelector('h1:has-text("Dashboard overview")');
  await page2.screenshot({ path: path.join(EVIDENCE, 'overview-mobile-360.png'), fullPage: true });
  await page2.close();
  pass('minimal login at 360', 'logo + form only, no overflow');

  const bodyText = await page.locator('body').innerText();
  if (bodyText.toLowerCase().includes('console')) throw new Error('UI copy still mentions console');
  pass('dashboard naming', 'no console copy in UI');

  const favicon = await page.evaluate(async () => {
    const res = await fetch('/brand/open-ring-favicon-32.png');
    return { status: res.status, type: res.headers.get('content-type') ?? '' };
  });
  if (favicon.status !== 200 || !favicon.type.includes('image/png')) throw new Error(`Favicon asset not served correctly: ${JSON.stringify(favicon)}`);
  pass('favicon asset', '32px PNG served');

  if (errors.length) throw new Error(`Browser errors: ${errors.join(' | ')}`);
  pass('console clean', 'no console errors or page errors');

  console.log(`\nSUMMARY: ${results.length} checks passed, 0 failed. Evidence: ${EVIDENCE}`);
} catch (err) {
  console.error(`FAIL: ${err.message}`);
  if (errors.length) console.error(`Browser errors: ${errors.join(' | ')}`);
  await page.screenshot({ path: path.join(EVIDENCE, 'failure.png'), fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
