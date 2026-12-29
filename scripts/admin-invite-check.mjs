const { PGlite } = createRequire(import.meta.url)('@electric-sql/pglite');
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const root = process.cwd().replaceAll('\\', '/');
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(
  'file:///' + root + '/node_modules/vite/dist/node/index.js'
);
const db = new PGlite();
const uid = '11111111-1111-4111-8111-111111111111';
await db.exec(`create role anon;create role authenticated;create schema auth;
create function auth.uid() returns uuid language sql as $$select '${uid}'::uuid$$;
create table auth.users(id uuid,email text,encrypted_password text,email_confirmed_at timestamptz,invited_at timestamptz,last_sign_in_at timestamptz,banned_until timestamptz);
create table orbid_profiles(id uuid,full_name text,is_admin boolean);
create table orbid_admin_role_assignments(user_id uuid,role text,created_at timestamptz,revoked_at timestamptz,granted_by uuid);
create table orbid_admin_audit(target_user_id uuid,action text,role text,created_at timestamptz default now());
insert into auth.users values('${uid}','admin@example.test',null,now(),now(),now());
insert into orbid_admin_role_assignments values('${uid}','super_admin',now());
insert into orbid_admin_audit values('${uid}','create_admin','super_admin');`);
const old = fs.readFileSync(
  root + '/supabase/migrations/202612250001_admin_roles.sql',
  'utf8',
);
await db.exec(
  'create role service_role;' +
    old.slice(
      old.indexOf('create or replace function public.orbid_legacy_is_admin'),
      old.indexOf('-- 3. Admin'),
    ),
);
await db.exec(
  fs.readFileSync(
    root + '/supabase/migrations/20261229000100_admin_invite_entry.sql',
    'utf8',
  ),
);
const rows = async (q) => (await db.query(q)).rows;
const accepted = async () =>
  (
    await rows(
      'select coalesce(max(i.created_at) <= max(a.invite_accepted_at),false) as invite_accepted from orbid_admin_role_assignments a join orbid_admin_audit i on i.target_user_id=a.user_id where a.user_id=auth.uid()',
    )
  )[0].invite_accepted;
assert.equal(await accepted(), false);
assert.equal(
  (await rows('select * from admin_list_role_assignments()')).length,
  0,
);
await db.exec(`insert into auth.users values('22222222-2222-4222-8222-222222222222','pending@example.test','fixture',now(),null,now()),('33333333-3333-4333-8333-333333333333','other@example.test','fixture',now(),null,now());
insert into orbid_admin_role_assignments(user_id,role,created_at) select id,'support_admin',now() from auth.users where id<>auth.uid();
insert into orbid_admin_audit select id,'promote_admin','support_admin',now() from auth.users where email='pending@example.test';`);
const server = await createServer({
  root,
  mode: 'test',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
      'https://fake.supabase.co',
    ),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': '"dummy"',
  },
  server: { host: '127.0.0.1', port: 5289 },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'msedge',
    headless: true,
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  let reads = 0,
    errors = [],
    updates = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  const user = {
    id: uid,
    email: 'admin@example.test',
    user_metadata: {},
    app_metadata: {},
    aud: 'authenticated',
    role: 'authenticated',
  };
  // Reproduce a valid invitation even when the entry RPC reports login.
  const token =
    'eyJhbGciOiJIUzI1NiJ9.' +
    Buffer.from(
      JSON.stringify({ sub: uid, exp: Math.floor(Date.now() / 1000) + 3600 }),
    ).toString('base64url') +
    '.YWJj';
  await page.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      name = url.pathname.split('/').pop();
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname !== 'fake.supabase.co') return route.abort();
    let json = [];
    if (name === 'user') {
      if (req.method() === 'PUT') {
        updates++;
        assert.equal(req.postDataJSON().password, 'SamplePass123!');
        await db.exec("update auth.users set encrypted_password='fixture'");
      }
      json = user;
    } else if (name === 'token')
      json = {
        user,
        access_token: token,
        refresh_token: 'fixture',
        expires_in: 3600,
        token_type: 'bearer',
      };
    else if (
      name === 'get_my_admin_roles' ||
      name === 'admin_list_role_assignments'
    )
      json = await rows('select * from ' + name + '()');
    else if (name === 'admin_invite_entry') {
      json = (
        await db.query('select admin_invite_entry($1) as state', [
          req.postDataJSON().p_action,
        ])
      ).rows[0].state;
      console.log('entry', json);
    } else if (name !== 'logout') reads++;
    await route.fulfill({ json });
  });
  const home = 'http://127.0.0.1:5289/',
    link =
      home +
      '#access_token=' +
      token +
      '&refresh_token=fixture&expires_in=3600&token_type=bearer&type=invite';
  const setup = () => page.locator('#setup-password').waitFor();
  try {
    await page.goto(home + '#error=access_denied&error_code=otp_expired');
    await page.getByRole('alert').filter({hasText:'expired'}).waitFor();
    await page.goto('about:blank');
    await db.exec("update auth.users set encrypted_password='preexisting-value' where id=auth.uid()");
    await page.goto(link);
    await setup();
    console.log('PASS valid invite takes priority over login response');
    await page.evaluate(() => (location.hash = '/overview'));
    await page.waitForURL('**/#/set-password');
    await page.reload();
    await setup();
    assert.equal(reads, 0);
    assert.equal(await accepted(), false);
    for (const id of ['password', 'confirm'])
      await page.fill('#setup-' + id, 'SamplePass123!');
    await page.click('button[type=submit]');
    await page.locator('aside').waitFor();
    assert.equal(await accepted(), true);
    console.log('PASS setup, reload, guard, dashboard');
    const list = async () => {
      await page.evaluate(() => (location.hash = '/admin-accounts'));
      await page
        .locator('tbody')
        .getByText('Invite accepted', { exact: true })
        .waitFor();
    };
    await list();
    assert.equal(
      await page.getByText('Invite accepted', { exact: true }).count(),
      1,
    );
    await page
      .locator('tr')
      .filter({ hasText: 'pending@example.test' })
      .getByText('Invite pending')
      .waitFor();
    assert.equal(
      await page
        .locator('tr')
        .filter({ hasText: 'other@example.test' })
        .getByText(/Invite accepted|Invite pending/)
        .count(),
      0,
    );
    console.log('PASS mixed invite badges');
    await db.exec(
      "insert into orbid_admin_audit values(auth.uid(),'promote_admin','super_admin')",
    );
    assert.equal(await accepted(), false);
    await page.goto('about:blank');
    user.user_metadata.invited_needs_password = true;
    await page.goto(link.replace('type=invite', 'type=recovery'));
    await setup();
    console.log('PASS resent setup link');
    user.user_metadata.invited_needs_password = false;
    await page.goto('about:blank');
    await page.goto(link.replace('type=invite', 'type=magiclink'));
    await page.waitForURL('**/#/login');
    assert.equal(await accepted(), false);
    await page.fill('#login-email', user.email);
    await page.fill('#login-password', 'SamplePass123!');
    await page.click('button[type=submit]');
    await page.locator('aside').waitFor();
    await list();
    assert.equal(await accepted(), true);
    assert.equal(updates, 1);
    assert.deepEqual(errors, []);
    console.log('PASS existing login and accepted badge');
  } catch (e) {
    console.log(errors, (await page.locator('body').innerText()).slice(0, 250));
    throw e;
  }
} finally {
  await browser?.close();
  await server.close();
  await db.close();
}
