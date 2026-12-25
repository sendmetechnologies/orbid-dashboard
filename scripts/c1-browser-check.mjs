import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire('C:/Users/DEVI/Desktop/Projects/orbid/package.json');
const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:5174';
const ROOT = process.cwd();
const EVIDENCE = path.join(ROOT, 'docs', 'evidence', 'C1');
fs.mkdirSync(EVIDENCE, { recursive: true });

const ROUTES = [
  ['overview', 'Dashboard overview'], ['platform-activity', 'Platform activity'],
  ['product-catalogue', 'Product catalogue'], ['product-approvals', 'Product approvals'], ['categories', 'Categories & subcategories'],
  ['vendor-directory', 'Vendor directory'], ['vendor-verification', 'Vendor verification'], ['vendor-complaints', 'Vendor complaints'], ['vendor-products', 'Vendor products'],
  ['customer-directory', 'Customer directory'], ['customer-profiles', 'Customer profiles'], ['customer-support', 'Customer support'], ['customer-activity', 'Customer activity'],
  ['orders', 'All orders'], ['order-queue', 'Order queue'], ['order-detail', 'Order detail'], ['returns', 'Returns & refunds'], ['disputes', 'Order disputes'],
  ['payments', 'Payments'], ['transactions', 'Transactions'], ['settlements', 'Settlements & commissions'], ['withdrawals', 'Withdrawal requests'], ['refunds', 'Refunds'], ['finance-reports', 'Financial reports'],
  ['deliveries', 'Deliveries'], ['shipment-tracking', 'Shipment tracking'], ['failed-deliveries', 'Failed deliveries'], ['delivery-charges', 'Delivery charges'], ['delivery-complaints', 'Delivery complaints'],
  ['chinese-approvals', 'Chinese seller approvals'], ['chinese-sellers', 'Chinese sellers'], ['chinese-withdrawals', 'Chinese withdrawal approvals'],
  ['coupons', 'Coupons'], ['campaigns', 'Campaigns'], ['banners', 'Homepage banners'], ['features', 'Featured products & vendors'], ['flash-sales', 'Flash sales'], ['notifications', 'Promotional notifications'], ['referrals', 'Referral programme'],
  ['reviews', 'Customer reviews'], ['reported-vendors', 'Reported vendors'], ['satisfaction', 'Customer satisfaction'],
  ['sales-report', 'Sales report'], ['product-performance', 'Best-selling products'], ['vendor-performance', 'Top-performing vendors'], ['customer-growth', 'Customer growth'], ['abandoned-carts', 'Abandoned carts'], ['revenue-commissions', 'Revenue & commissions'],
  ['homepage-content', 'Homepage content'], ['site-info', 'Site information'], ['faqs', 'FAQs & support details'], ['policies', 'Policies & terms'], ['admin-accounts', 'Admin accounts'], ['permissions', 'Role permissions'], ['payment-settings', 'Payment & delivery settings'],
];

const DUMMY_STRINGS = [
  'Adaeze Okonkwo', 'Lagos Loom House', 'Chinedu Electronics', '₦184,620,500', '12,480',
  'WD-901', 'SHP-601', 'PAY-8101', 'SUP-A418', 'Guangzhou Home Supplies', 'Shenzhen Digital Source',
];

const results = [];
const errors = [];
const pass = (name, detail = '') => { results.push(name); console.log(`PASS ${name}${detail ? ` — ${detail}` : ''}`); };

const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/DEVI/AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', (err) => errors.push(err.message));

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.login-card-minimal');
  if (await page.inputValue('#login-email') !== '') throw new Error('login email should start empty');
  if (await page.inputValue('#login-password') !== '') throw new Error('login password should start empty');
  await page.locator('#login-email').fill('ops@orbid.ng');
  await page.locator('#login-password').fill('orbid-preview');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForFunction(() => window.location.hash === '#/overview');
  await page.waitForSelector('h1:has-text("Dashboard overview")');
  pass('sign in opens preview session');

  for (const [route, heading] of ROUTES) {
    await page.evaluate((r) => { window.location.hash = `#/${r}`; }, route);
    await page.waitForTimeout(60);
    await page.waitForSelector(`h1:has-text("${heading}")`, { timeout: 8000 });
    const text = await page.locator('#main-content').innerText();
    for (const dummy of DUMMY_STRINGS) {
      if (text.includes(dummy)) throw new Error(`dummy record "${dummy}" still rendered on ${route}`);
    }
  }
  pass('all 55 pages render with no dummy records');

  for (const route of ['product-catalogue', 'orders', 'payments', 'customer-directory', 'withdrawals']) {
    await page.evaluate((r) => { window.location.hash = `#/${r}`; }, route);
    await page.waitForTimeout(140);
    const states = await page.locator('#main-content .empty-state, #main-content .notice').count();
    if (!states) throw new Error(`no honest empty/notice state on ${route}`);
  }
  pass('honest empty/unavailable states on representative pages');

  await page.evaluate(() => { window.location.hash = '#/coupons'; });
  await page.waitForTimeout(140);
  await page.getByRole('button', { name: /New coupon/ }).click();
  await page.waitForSelector('#coupon-form');
  await page.locator('#cp-code').fill('TEST123');
  await page.locator('.modal-foot').getByRole('button', { name: 'Create coupon' }).click();
  await page.waitForTimeout(350);
  const toast = await page.locator('.toast').first().innerText();
  if (!toast.includes('BE-121') || !toast.includes('not connected')) throw new Error(`expected BE-121 failure toast, got: ${toast}`);
  pass('mutation routes to named backend expectation', toast.replace(/\s+/g, ' ').slice(0, 90));
  await page.keyboard.press('Escape').catch(() => {});

  await page.evaluate(() => { window.location.hash = '#/order-detail?id=O-7781'; });
  await page.waitForTimeout(180);
  const detailText = await page.locator('#main-content').innerText();
  if (!/not available|BE-070|BE-071/i.test(detailText)) throw new Error('order detail unavailable state missing');
  pass('detail route shows honest unavailable state');

  await page.getByLabel('Preview role').selectOption('product_admin');
  await page.waitForTimeout(160);
  const productNav = await page.locator('.nav-item').count();
  if (productNav !== 3) throw new Error(`Product Admin should see 3 pages, got ${productNav}`);
  await page.evaluate(() => { window.location.hash = '#/payments'; });
  await page.waitForTimeout(160);
  await page.waitForSelector('h1:has-text("Payments is outside this role\'s scope")');
  pass('role scoping and denied route still work');

  await page.getByLabel('Preview role').selectOption('super_admin');
  await page.waitForTimeout(160);
  await page.evaluate(() => { window.location.hash = '#/overview'; });
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(EVIDENCE, 'c1-overview-empty.png'), fullPage: true });

  if (errors.length) throw new Error(`Browser errors: ${errors.join(' | ')}`);
  pass('console clean');
  console.log(`\nSUMMARY: ${results.length} passed, 0 failed. Evidence: ${EVIDENCE}`);
} catch (err) {
  console.error(`FAIL: ${err.message}`);
  if (errors.length) console.error(`Browser errors: ${errors.join(' | ')}`);
  await page.screenshot({ path: path.join(EVIDENCE, 'failure.png'), fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
