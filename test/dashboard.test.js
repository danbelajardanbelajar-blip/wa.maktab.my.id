import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

async function startServer(t, password, shared) {
  const directory = shared || await mkdtemp(path.join(os.tmpdir(), 'wa-dashboard-'));
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, [path.resolve('src/server.js')], {
    cwd: directory,
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), APP_PASSWORD: password,
      KIRIM_API_KEY: '', KIRIM_PHONE_NUMBER_ID: '', KIRIM_WEBHOOK_SECRET: '' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit');
      child.kill();
      await stopped;
    }
    if (!shared) await rm(directory, { recursive: true, force: true, maxRetries: 3 });
  });
  const request = (route, options) => fetch(`http://127.0.0.1:${port}${route}`, options);
  for (let attempt = 0; attempt < 200; attempt++) {
    try { if ((await request('/api/health')).ok) return request; } catch { /* Wait for listen. */ }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error('Test server failed to start');
}

test('password is required, credentials stay out of URLs, and logout closes the session', async t => {
  const password = 'fixture-password';
  const request = await startServer(t, password);
  for (const route of ['/api/conversations', '/api/contacts?q=', '/api/events', '/api/schedules', '/api/autoreplies']) {
    const denied = await request(route);
    assert.equal(denied.status, 401, route);
    assert.equal(denied.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await request('/api/events?password=' + password)).status, 401);
  assert.equal((await request('/api/messages/send', { method: 'POST' })).status, 401);
  const login = (value, headers = {}) => request('/api/auth/session', {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ password: value }),
  });
  assert.equal((await login('wrong')).status, 401);
  assert.equal((await login(password, { origin: 'https://other.invalid' })).status, 403);
  const session = await login(password, { 'x-forwarded-proto': 'https' });
  assert.equal(session.status, 200);
  const cookie = session.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Strict/);
  const headers = { cookie: cookie.split(';')[0] };
  assert.equal((await request('/api/conversations', { headers })).status, 200);
  assert.equal((await request('/api/messages/send', { method: 'POST', headers: { ...headers, origin: 'https://other.invalid' } })).status, 403);
  const events = await request('/api/events', { headers });
  assert.equal(events.status, 200);
  const stream = events.body.getReader();
  assert.equal((await stream.read()).done, false);
  assert.equal((await request('/api/auth/session', { method: 'DELETE', headers })).status, 204);
  assert.equal((await stream.read()).done, true);
  assert.equal((await request('/api/conversations', { headers })).status, 401);
});

test('report settings require a session, reject bad input, and persist', async t => {
  const password = 'fixture-report';
  const request = await startServer(t, password);
  assert.equal((await request('/api/report')).status, 401);
  assert.equal((await request('/api/report', { method: 'PUT' })).status, 401);
  const json = { 'content-type': 'application/json' };
  const login = await request('/api/auth/session', { method: 'POST', headers: json, body: JSON.stringify({ password }) });
  const headers = { ...json, cookie: login.headers.get('set-cookie').split(';')[0] };
  const put = (body, extra = {}) => request('/api/report', { method: 'PUT', headers: { ...headers, ...extra }, body: JSON.stringify(body) });
  assert.equal((await put({ intervalMinutes: 0 })).status, 400);
  assert.equal((await put({ intervalMinutes: 7 }, { origin: 'https://other.invalid' })).status, 403);
  assert.equal((await put({ intervalMinutes: 7, includeAdmin: true })).status, 200);
  const data = await (await request('/api/report', { headers })).json();
  assert.equal(data.settings.intervalMinutes, 7);
  assert.equal(data.settings.includeAdmin, true);
  assert.equal(data.status.running, false);
  assert.equal((await request('/api/report/preview', { method: 'POST', headers })).status, 409);
  assert.equal((await request('/report')).status, 200);
});

test('changing the password needs the current one, ends other sessions, and survives a restart', async t => {
  const password = 'fixture-old-password';
  const replacement = 'fixture-new-password';
  const directory = await mkdtemp(path.join(os.tmpdir(), 'wa-password-'));
  const json = { 'content-type': 'application/json' };
  let request = await startServer(t, password, directory);
  const login = value => request('/api/auth/session', { method: 'POST', headers: json, body: JSON.stringify({ password: value }) });
  const cookie = async value => ({ ...json, cookie: (await login(value)).headers.get('set-cookie').split(';')[0] });
  const mine = await cookie(password);
  const other = await cookie(password);
  const change = (headers, body) => request('/api/auth/password', { method: 'POST', headers, body: JSON.stringify(body) });
  const valid = { currentPassword: password, newPassword: replacement };
  assert.equal((await change(json, valid)).status, 401);
  assert.equal((await change({ ...mine, origin: 'https://other.invalid' }, valid)).status, 403);
  assert.equal((await change(mine, { currentPassword: 'wrong', newPassword: replacement })).status, 400);
  assert.equal((await change(mine, { currentPassword: password, newPassword: 'short' })).status, 400);
  assert.equal((await change(mine, valid)).status, 200);
  assert.equal((await request('/api/conversations', { headers: mine })).status, 200);
  assert.equal((await request('/api/conversations', { headers: other })).status, 401);
  assert.equal((await login(password)).status, 401);
  assert.equal((await login(replacement)).status, 200);
  const stored = await readFile(path.join(directory, 'data', 'dashboard-password.json'), 'utf8');
  assert.equal(stored.includes(replacement), false);
  request = await startServer(t, password, directory);
  assert.equal((await login(password)).status, 401);
  assert.equal((await login(replacement)).status, 200);
  await writeFile(path.join(directory, 'data', 'dashboard-password.json'), 'rusak');
  request = await startServer(t, password, directory);
  assert.equal((await login(password)).status, 503);
  // Hook didaftarkan terakhir agar berjalan setelah semua server uji dihentikan.
  t.after(() => rm(directory, { recursive: true, force: true, maxRetries: 3 }));
});

test('remembered sessions survive a restart and end on logout or password change', async t => {
  const password = 'fixture-remember';
  const directory = await mkdtemp(path.join(os.tmpdir(), 'wa-remember-'));
  const json = { 'content-type': 'application/json' };
  let request = await startServer(t, password, directory);
  const login = async (remember, value = password) => {
    const response = await request('/api/auth/session', { method: 'POST', headers: json, body: JSON.stringify({ password: value, remember }) });
    const cookie = response.headers.get('set-cookie');
    return { cookie, headers: { ...json, cookie: cookie.split(';')[0] } };
  };
  const brief = await login(false);
  const kept = await login(true);
  const leaving = await login(true);
  assert.match(brief.cookie, /Max-Age=43200;/);
  assert.match(kept.cookie, /Max-Age=2592000;/);
  assert.equal((await request('/api/auth/session', { method: 'DELETE', headers: leaving.headers })).status, 204);
  const stored = await readFile(path.join(directory, 'data', 'dashboard-sessions.json'), 'utf8');
  assert.equal(stored.includes(kept.headers.cookie.split('=')[1]), false);
  request = await startServer(t, password, directory);
  const status = async (session, route = '/api/conversations') => (await request(route, { headers: session.headers })).status;
  assert.equal(await status(kept), 200);
  assert.equal(await status(brief), 401);
  assert.equal(await status(leaving), 401);
  const stream = await request('/api/events', { headers: kept.headers });
  const reader = stream.body.getReader();
  await reader.read();
  const early = await Promise.race([reader.read(), new Promise(resolve => setTimeout(() => resolve('terbuka'), 200))]);
  assert.equal(early, 'terbuka');
  await reader.cancel();
  // Password di .env yang diganti menggugurkan sesi tersimpan.
  request = await startServer(t, 'fixture-other-env', directory);
  assert.equal(await status(kept), 401);
  request = await startServer(t, password, directory);
  const other = await login(true);
  const changed = await request('/api/auth/password', { method: 'POST', headers: kept.headers,
    body: JSON.stringify({ currentPassword: password, newPassword: 'fixture-remember-new' }) });
  assert.equal(changed.status, 200);
  request = await startServer(t, password, directory);
  assert.equal(await status(kept), 200);
  assert.equal(await status(other), 401);
  // Hook didaftarkan terakhir agar berjalan setelah semua server uji dihentikan.
  t.after(() => rm(directory, { recursive: true, force: true, maxRetries: 3 }));
});

test('missing password configuration fails closed without disabling the webhook', async t => {
  const request = await startServer(t, '');
  assert.equal((await request('/api/conversations')).status, 503);
  assert.equal((await request('/api/auth/session', { method: 'POST' })).status, 503);
  assert.equal((await request('/api/webhook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 200);
});

test('history starts with the latest page and marking read keeps newer arrivals unread', async t => {
  const password = 'fixture-history';
  const request = await startServer(t, password);
  const json = { 'content-type': 'application/json' };
  const login = await request('/api/auth/session', { method: 'POST', headers: json, body: JSON.stringify({ password }) });
  const headers = { ...json, cookie: login.headers.get('set-cookie').split(';')[0] };
  const phone = '628111111111';
  const inbound = (start, end) => request('/api/webhook', {
    method: 'POST', headers: json,
    body: JSON.stringify({ entry: [{ changes: [{ value: { messages: Array.from({ length: end - start + 1 }, (_, offset) => ({
      id: 'fixture-' + (start + offset), from: phone, type: 'text', timestamp: '1000', text: { body: 'fixture' },
    })) } }] }] }),
  });
  assert.equal((await inbound(1, 205)).status, 200);
  const route = '/api/messages/' + phone;
  const history = await (await request(route, { headers })).json();
  assert.equal(history.messages.length, 50);
  assert.equal(history.messages[0].wa_message_id, 'fixture-156');
  assert.equal(history.messages.at(-1).wa_message_id, 'fixture-205');
  const older = await (await request(route + '?before=' + encodeURIComponent(history.nextCursor), { headers })).json();
  assert.equal(older.messages[0].wa_message_id, 'fixture-106');
  assert.equal(older.messages.at(-1).wa_message_id, 'fixture-155');
  assert.equal((await request(route + '?before=invalid', { headers })).status, 400);
  const unread = async () => (await (await request('/api/conversations', { headers })).json()).conversations[0].unread_count;
  assert.equal(await unread(), 205);
  assert.equal((await inbound(206, 206)).status, 200);
  const marked = await request(route + '/read', {
    method: 'POST', headers, body: JSON.stringify({ throughId: history.messages.at(-1).id }),
  });
  assert.equal(marked.status, 204);
  assert.equal(await unread(), 1);
});

test('schedules can be toggled active and inactive without deletion', async t => {
  const password = 'fixture-schedule-toggle';
  const request = await startServer(t, password);
  const json = { 'content-type': 'application/json' };
  const login = await request('/api/auth/session', { method: 'POST', headers: json, body: JSON.stringify({ password }) });
  const headers = { ...json, cookie: login.headers.get('set-cookie').split(';')[0] };

  const created = await (await request('/api/schedules', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      to: '6281234567890',
      text: 'Pesan terjadwal',
      scheduledAt: Math.floor(Date.now() / 1000) + 3600,
      repeatType: 'daily',
    }),
  })).json();
  assert.equal(created.ok, true);
  const id = created.schedule.id;
  assert.equal(created.schedule.is_active, 1);

  assert.equal((await request('/api/schedules/0/toggle', { method: 'PATCH', headers })).status, 400);
  assert.equal((await request('/api/schedules/99999/toggle', { method: 'PATCH', headers })).status, 404);

  const offRes = await request(`/api/schedules/${id}/toggle`, { method: 'PATCH', headers });
  assert.equal(offRes.status, 200);
  const listAfterOff = await (await request('/api/schedules', { headers })).json();
  assert.equal(listAfterOff.schedules.find(s => s.id === id).is_active, 0);

  const onRes = await request(`/api/schedules/${id}/toggle`, { method: 'PATCH', headers });
  assert.equal(onRes.status, 200);
  const listAfterOn = await (await request('/api/schedules', { headers })).json();
  assert.equal(listAfterOn.schedules.find(s => s.id === id).is_active, 1);
});
