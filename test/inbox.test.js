import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync('public/index.html', 'utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1].replace(/\binit\(\);\s*$/, '');
const a = '628111111111';
const b = '628222222222';

function fixture() {
  const elements = new Map();
  const calls = [];
  const sends = [];
  const streams = [];
  const window = { innerWidth: 390, location: { search: '' }, addEventListener() {} };
  let failInbox = false;
  const get = id => {
    if (elements.has(id)) return elements.get(id);
    const handlers = new Map();
    const classes = new Set();
    const element = { value: '', scrollTop: 0, scrollHeight: 900, clientHeight: 300,
      classList: { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value),
        toggle(value, force) { if (force) classes.add(value); else classes.delete(value); } },
      addEventListener: (key, fn) => handlers.set(key, fn), trigger: (key, event) => handlers.get(key)?.(event),
      focus() {}, querySelectorAll: () => [],
      requestSubmit() { this.trigger('submit', { preventDefault() {} }); },
    };
    elements.set(id, element);
    return element;
  };
  const request = async (route, options = {}) => {
    calls.push(route);
    if (route === '/api/messages/send') return new Promise(resolve => sends.push({ resolve, body: JSON.parse(options.body) }));
    if (route === '/api/conversations') return failInbox ? Response.json({}, { status: 503 }) : Response.json({ conversations: [] });
    if (route === '/api/health') return Response.json({ kirimConfigured: true });
    if (route.endsWith('/read')) return new Response(null, { status: 204 });
    if (route.startsWith('/api/messages/')) return Response.json({ messages: [], nextCursor: null });
    throw new Error(route);
  };
  const context = vm.createContext({ window, document: { getElementById: get, addEventListener() {} },
    fetch: request, createDashboardAuth: () => ({ apiFetch: request }), URLSearchParams, setTimeout, clearTimeout,
    EventSource: class {
      constructor() { this.listeners = new Map(); streams.push(this); }
      addEventListener(key, fn) { this.listeners.set(key, fn); }
      close() {}
      emit(key, data) { this.listeners.get(key)?.({ data: JSON.stringify(data) }); }
    },
  });
  new vm.Script(source).runInContext(context);
  return { get, calls, sends, streams, window, fail: () => { failInbox = true; },
    run: code => vm.runInContext(code, context) };
}

test('drafts stay with their recipient and concurrent submit is prevented per chat', async () => {
  const app = fixture();
  const input = app.get('messageInput');
  await app.run(`selectContact('${a}')`);
  input.value = 'Draft A'; input.trigger('input');
  await app.run(`selectContact('${b}')`);
  assert.equal(input.value, '');
  input.value = 'Draft B'; input.trigger('input');
  await app.run(`selectContact('${a}')`);
  assert.equal(input.value, 'Draft A');
  app.get('sendForm').requestSubmit();
  input.value = 'Draf baru A'; input.trigger('input');
  app.get('sendForm').requestSubmit();
  assert.equal(app.sends.length, 1);
  assert.deepEqual(app.sends[0].body, { to: a, text: 'Draft A' });
  await app.run(`selectContact('${b}')`);
  app.sends[0].resolve(Response.json({ error: 'unconfirmed' }, { status: 500 }));
  await setImmediate();
  assert.equal(input.value, 'Draft B');
  await app.run(`selectContact('${a}')`);
  assert.equal(input.value, 'Draf baru A');
  assert.match(app.get('sendStatus').textContent, /belum terkonfirmasi/);
});

test('reconnect refreshes active chat, preserves scroll, and desktop restores sidebar', async () => {
  const app = fixture();
  await app.run(`selectContact('${a}')`);
  assert.equal(app.get('sidebar').classList.contains('hidden'), true);
  app.window.innerWidth = 1440;
  app.run('syncLayout()');
  assert.equal(app.get('sidebar').classList.contains('hidden'), false);
  app.run('connectSSE()');
  app.get('messagesContainer').scrollTop = 20;
  app.streams[0].emit('open');
  await setImmediate();
  assert.equal(app.calls.filter(route => route === `/api/messages/${a}`).length, 2);
  app.streams[0].emit('message:new', { id: 1, wa_id: a, wa_message_id: 'new', timestamp: 100, direction: 'in', body: 'new' });
  assert.equal(app.get('messagesContainer').scrollTop, 20);
  assert.equal(app.get('jumpLatestBtn').hidden, false);
});

test('failed inbox load has an explicit retry state', async () => {
  const app = fixture();
  app.fail();
  await app.run('init()');
  assert.match(app.get('inboxStatusText').textContent, /gagal dimuat/);
  assert.equal(app.get('retryInboxBtn').hidden, false);
});
