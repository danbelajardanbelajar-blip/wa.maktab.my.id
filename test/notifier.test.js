import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { buildReport, buildSources, createNotifier, createQuery } from '../src/notifier.js';
import { createSettingsStore, defaultSettings, mergeSettings } from '../src/report-settings.js';

function fixture(t, settings) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'wa-notify-'));
  const maktabDb = path.join(directory, 'maktab.db');
  const db = new DatabaseSync(maktabDb);
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT, role TEXT DEFAULT 'user');
    CREATE TABLE search_logs (id INTEGER PRIMARY KEY, query TEXT, mode TEXT, result_count INTEGER, ip TEXT, user_agent TEXT, user_id INTEGER);
    CREATE TABLE ask_logs (id INTEGER PRIMARY KEY, question TEXT, ip TEXT, user_agent TEXT, user_id INTEGER);
    CREATE TABLE visitor_message_threads (id INTEGER PRIMARY KEY, name TEXT, ip TEXT);
    CREATE TABLE visitor_messages (id INTEGER PRIMARY KEY, thread_id INTEGER, sender TEXT, body TEXT, attachment_name TEXT);
    INSERT INTO search_logs (query, mode, result_count) VALUES ('riwayat lama', 'text', 1);
  `);
  const clock = { value: 1_000_000 };
  const control = { inbound: 1_000_000, fail: false };
  const sent = [];
  const quiet = { warn() {}, error() {} };
  const notifier = createNotifier({
    statePath: path.join(directory, 'notify.db'),
    sources: buildSources({ maktabDb }),
    query: createQuery({ maktabDb }),
    settings,
    send: async body => { if (control.fail) throw new Error('API mati'); sent.push(body); },
    lastInbound: () => control.inbound,
    now: () => clock.value,
    delayMs: 0,
    log: quiet,
  });
  t.after(() => { notifier.close(); db.close(); rmSync(directory, { recursive: true, force: true }); });
  return { db, notifier, sent, clock, control };
}

test('riwayat tidak dikirim, kejadian baru menjadi satu laporan bertabel dan ber-IP', async t => {
  const { db, notifier, sent } = fixture(t);
  await notifier.tick();
  assert.equal(sent.length, 0);
  db.exec(`
    INSERT INTO visitor_message_threads (id, name, ip) VALUES (1, 'Budi', '10.0.0.1');
    INSERT INTO visitor_messages (thread_id, sender, body) VALUES (1, 'visitor', 'Halo admin'), (1, 'admin', 'Balasan');
    INSERT INTO search_logs (query, result_count, ip) VALUES ('shalat', 12, '10.0.0.2'), ('zakat', 3, '10.0.0.2');
    INSERT INTO ask_logs (question, ip) VALUES ('Hukum wudhu?', '10.0.0.3');
    INSERT INTO users (id, name, email) VALUES (1, 'Siti', 'siti@example.test'), (2, 'Rudi', 'rudi@example.test'), (3, 'Tono', 'tono@example.test');
    INSERT INTO search_logs (query, result_count, ip, user_id) VALUES ('fikih', 1, '10.0.0.4', 1);
    INSERT INTO ask_logs (question, ip, user_id) VALUES ('Apa itu zakat?', '10.0.0.5', 2);
  `);
  await notifier.tick();
  await notifier.tick();
  assert.equal(sent.length, 1);
  assert.match(sent[0], /Maktab cari +3 +2\r?\n/);
  assert.match(sent[0], /Total +9/);
  assert.match(sent[0], /IP 10\.0\.0\.1: Budi: Halo admin/);
  assert.match(sent[0], /IP 10\.0\.0\.2: shalat \[12\]; zakat \[3\]/);
  assert.match(sent[0], /IP 10\.0\.0\.4: Siti \(siti@example\.test\)/);
  assert.match(sent[0], /IP 10\.0\.0\.5: Rudi \(rudi@example\.test\)/);
  assert.match(sent[0], /IP -: Tono \(tono@example\.test\)/);
  assert.doesNotMatch(sent[0], /Balasan|riwayat lama/);
});

test('gagal kirim dicoba lagi tanpa menggandakan', async t => {
  const { db, notifier, sent, control } = fixture(t);
  await notifier.tick();
  db.exec("INSERT INTO ask_logs (question) VALUES ('satu'), ('dua')");
  control.fail = true;
  await notifier.tick();
  assert.equal(sent.length, 0);
  control.fail = false;
  await notifier.tick();
  await notifier.tick();
  assert.equal(sent.length, 1);
});

test('jendela tertutup menahan laporan lalu mengirim gabungannya', async t => {
  const { db, notifier, sent, clock, control } = fixture(t);
  await notifier.tick();
  control.inbound = clock.value - 90_000;
  db.exec("INSERT INTO ask_logs (question) VALUES ('satu'), ('dua')");
  await notifier.tick();
  clock.value += 4000;
  db.exec("INSERT INTO ask_logs (question) VALUES ('tiga')");
  await notifier.tick();
  assert.equal(sent.length, 0);
  control.inbound = clock.value;
  await notifier.tick();
  assert.equal(sent.length, 1);
  assert.match(sent[0], /Maktab tanya AI +3/);
});

test('kunjungan dibaca sejak posisi terakhir, bertahan saat log dirotasi', async t => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'wa-visit-'));
  const visitLog = path.join(directory, 'visits.log');
  const line = (site, ip, page) => `${JSON.stringify({ site, ip, path: page })}\n`;
  writeFileSync(visitLog, line('quizb', '10.9.9.9', '/lama'));
  const sent = [];
  const notifier = createNotifier({
    statePath: path.join(directory, 'notify.db'), sources: buildSources({ visitLog }),
    query: createQuery({}), send: async body => sent.push(body),
    lastInbound: () => 1000, now: () => 1000, delayMs: 0, log: { warn() {}, error() {} },
  });
  t.after(() => { notifier.close(); rmSync(directory, { recursive: true, force: true }); });
  await notifier.tick();
  appendFileSync(visitLog, `${line('quizb', '10.0.0.1', '/')}${line('quizb', '10.0.0.1', '/a')}rusak\n{"site":"maktab"`);
  await notifier.tick();
  assert.equal(sent.length, 1);
  assert.match(sent[0], /quizb\.my\.id +2 +1/);
  assert.match(sent[0], /IP 10\.0\.0\.1 \(2×\): \/, \/a/);
  assert.match(sent[0], /Total +0/);
  assert.doesNotMatch(sent[0], /lama/);
  appendFileSync(visitLog, ',"ip":"10.0.0.2","path":"/b"}\n');
  renameSync(visitLog, `${visitLog}.1`);
  writeFileSync(visitLog, line('lppai', '10.0.0.3', '/c'));
  await notifier.tick();
  await notifier.tick();
  assert.equal(sent.length, 2);
  assert.match(sent[1], /maktab\.my\.id +1 +1/);
  assert.match(sent[1], /lppai\.quizb +1 +1/);
});

test('aktivitas admin diabaikan, login admin hanya diringkas', async t => {
  const { db, notifier, sent } = fixture(t);
  await notifier.tick();
  db.exec(`
    INSERT INTO users (id, name, email, role) VALUES (1, 'Bos', 'bos@example.test', 'admin');
    INSERT INTO search_logs (query, result_count, ip, user_id) VALUES ('rahasia-admin', 1, '10.0.0.9', 1);
    INSERT INTO ask_logs (question, ip, user_id) VALUES ('tanya-admin', '10.0.0.9', 1);
  `);
  await notifier.tick();
  assert.equal(sent.length, 0);

  const sources = buildSources({ quizbDb: 'quizb', lppaiDb: 'lppai' });
  assert.equal(sources['quizb.user'].format([{ role: 'admin' }]).length, 0);
  assert.equal(sources['quizb.attempt'].format([{ is_admin: 1 }, { role: 'pengajar' }]).length, 1);
  assert.equal(sources['quizb.question'].format([{ quiz_id: 1, is_admin: 1 }]).length, 0);
  assert.equal(sources['lppai.cbt_rpl'].format([{ role: 'admin' }]).length, 0);
  const logins = sources['lppai.login'].format([
    { status: 'success', role: 'admin', ip: '10.1.1.1', name: 'Bos' },
    { status: 'success', role: 'mahasiswa', ip: '10.1.1.2', note: 'Login As oleh Admin (ID: 1)' },
    { status: 'success', role: 'dosen', ip: '10.1.1.3', name: 'Dosen' },
  ]);
  assert.deepEqual(logins.map(login => login.source), ['admin.lppai', undefined]);
  const [report] = buildReport(logins.map((login, id) => ({ id, source: 'lppai.login', ...login })), 0, 300);
  assert.match(report.text, /LPPAI login +1 +1/);
  assert.match(report.text, /Login admin LPPAI\*: IP 10\.1\.1\.1 \(1×\)/);
  assert.doesNotMatch(report.text, /Bos|10\.1\.1\.2/);
});

test('laporan besar dibatasi tiga pesan dan semua kejadian ditandai', () => {
  const events = Array.from({ length: 600 }, (_, i) => ({
    id: i + 1, source: 'maktab.search', ip: `10.0.${i % 250}.1`, text: 'x'.repeat(60), n: 1,
  }));
  const parts = buildReport(events, 0, 300);
  assert.equal(parts.length, 3);
  assert.ok(parts.every(part => part.text.length < 4096));
  assert.equal(new Set(parts.flatMap(part => part.ids)).size, 600);
  assert.match(parts[0].text, /Laporan 07\.00–07\.05 WIB/);
  assert.match(parts[2].text, /tidak dirinci/);
});

test('log sumber yang dikosongkan tidak menghentikan notifikasi', async t => {
  const { db, notifier, sent } = fixture(t);
  await notifier.tick();
  db.exec('DELETE FROM search_logs');
  await notifier.tick();
  db.exec("INSERT INTO search_logs (query, mode, result_count) VALUES ('baru', 'text', 0)");
  await notifier.tick();
  assert.equal(sent.length, 1);
});

test('soal digabung per kuis dan login gagal tidak dikirim', () => {
  const sources = buildSources({ quizbDb: 'quizb', lppaiDb: 'lppai' });
  const questions = sources['quizb.question'].format([
    { id: 1, quiz_id: 7, title: 'Fikih', question_text: '<p>A</p>' },
    { id: 2, quiz_id: 7, title: 'Fikih', question_text: 'B' },
    { id: 3, quiz_id: 8, title: 'Nahwu', question_text: 'C' },
  ]);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].n, 2);
  assert.match(questions[0].text, /Fikih: 2 soal, mis\. "A"/);
  assert.equal(sources['lppai.login'].format([{ id: 1, status: 'failed' }, { id: 2, status: 'success', name: 'Ali' }]).length, 1);
  assert.throws(() => buildSources({ quizbDb: 'a;drop' }));
});

test('penanya autoreply dilaporkan dengan nomor dan nama, bukan IP server', async t => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'wa-auto-'));
  const maktabDb = path.join(directory, 'maktab.db');
  const waDb = path.join(directory, 'wa.db');
  const maktab = new DatabaseSync(maktabDb);
  const wa = new DatabaseSync(waDb);
  maktab.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT, role TEXT);
    CREATE TABLE search_logs (id INTEGER PRIMARY KEY, query TEXT, result_count INTEGER, ip TEXT, user_agent TEXT, user_id INTEGER);
    CREATE TABLE ask_logs (id INTEGER PRIMARY KEY, question TEXT, ip TEXT, user_agent TEXT, user_id INTEGER);
  `);
  wa.exec(`
    CREATE TABLE contacts (wa_id TEXT PRIMARY KEY, name TEXT);
    CREATE TABLE messages (id INTEGER PRIMARY KEY, wa_id TEXT, direction TEXT, body TEXT);
    CREATE TABLE auto_replies (keyword TEXT, match_type TEXT, action_type TEXT, is_active INTEGER);
    INSERT INTO auto_replies VALUES ('tanya', 'starts_with', 'maktabah_ai', 1),
      ('cari, cari pdf', 'starts_with', 'maktabah_search', 1), ('', 'fallback', 'static', 1);
    INSERT INTO contacts VALUES ('628111', 'Ahmad'), ('628222', ''), ('628999', 'Pemilik');
    INSERT INTO messages (wa_id, direction, body) VALUES ('628111', 'in', 'cari riwayat lama');
  `);
  const config = { waDb, maktabDb, to: '628999' };
  const options = { ...defaultSettings(), includeOwnNumber: false };
  const sent = [];
  const sources = Object.fromEntries(Object.entries(buildSources(config))
    .filter(([key]) => ['maktab.search', 'maktab.ask', 'wa.autoreply'].includes(key)));
  const notifier = createNotifier({
    statePath: path.join(directory, 'notify.db'), sources, query: createQuery(config),
    send: async body => sent.push(body), lastInbound: () => 1000, now: () => 1000, delayMs: 0,
    settings: () => options,
    log: { warn() {}, error(message) { assert.fail(message); } },
  });
  t.after(() => { notifier.close(); maktab.close(); wa.close(); rmSync(directory, { recursive: true, force: true }); });
  await notifier.tick();
  wa.exec(`INSERT INTO messages (wa_id, direction, body) VALUES
    ('628111', 'in', 'Tanya hukum qunut'), ('628222', 'in', 'cari pdf fathul qorib'),
    ('628111', 'in', 'terima kasih'), ('628111', 'in', '2'),
    ('628111', 'out', 'cari balasan'), ('628999', 'in', 'cari uji pemilik')`);
  maktab.exec(`
    INSERT INTO ask_logs (question, ip, user_agent) VALUES ('hukum qunut', '127.0.0.1', 'node');
    INSERT INTO search_logs (query, result_count, ip, user_agent) VALUES
      ('dari autoreply', 1, '::ffff:127.0.0.1', 'node'), ('dari web', 4, '10.0.0.2', 'Mozilla/5.0');
  `);
  await notifier.tick();
  assert.equal(sent.length, 1);
  assert.match(sent[0], /WA autoreply +2 +2/);
  assert.match(sent[0], /Total +3/);
  assert.match(sent[0], /• 628111 \(Ahmad\): Tanya hukum qunut/);
  assert.match(sent[0], /• 628222: cari pdf fathul qorib/);
  assert.match(sent[0], /• IP 10\.0\.0\.2: dari web \[4\]/);
  assert.doesNotMatch(sent[0], /127\.0\.0\.1|dari autoreply|terima kasih|balasan|pemilik|riwayat lama/);
});

test('pengaturan memilih kategori, admin, rincian, dan pratinjau tidak mengirim', async t => {
  const options = defaultSettings();
  const { db, notifier, sent } = fixture(t, () => options);
  await notifier.tick();
  options.categories['maktab.ask'] = false;
  db.exec("INSERT INTO ask_logs (question) VALUES ('saat-mati')");
  await notifier.tick();
  assert.equal(sent.length, 0);
  options.categories['maktab.ask'] = true;
  options.categories['quizb.user'] = false;
  options.includeAdmin = true;
  options.detail = false;
  db.exec(`INSERT INTO users (id, name, email, role) VALUES (1, 'Bos', 'bos@example.test', 'admin');
    INSERT INTO ask_logs (question, user_id) VALUES ('tanya-admin', 1)`);
  const [preview] = await notifier.preview();
  assert.equal(sent.length, 0);
  assert.match(preview, /Maktab tanya AI +1/);
  assert.doesNotMatch(preview, /QuizB user|tanya-admin|saat-mati/);
  await notifier.tick();
  assert.equal(sent.length, 1);
  assert.deepEqual(await notifier.preview(), []);
});

test('laporan yang dimatikan membuang antrean tanpa mengirim', async t => {
  const options = defaultSettings();
  const { db, notifier, sent, control } = fixture(t, () => options);
  await notifier.tick();
  control.fail = true;
  db.exec("INSERT INTO ask_logs (question) VALUES ('tertunda')");
  await notifier.tick();
  options.enabled = false;
  control.fail = false;
  await notifier.tick();
  options.enabled = true;
  await notifier.tick();
  assert.equal(sent.length, 0);
  assert.equal(notifier.status().pending, 0);
});

test('pengaturan tersimpan dan masukan keliru ditolak', t => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'wa-settings-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'report-settings.json');
  const base = defaultSettings({ intervalSeconds: 600 });
  createSettingsStore(file, base).save({ intervalMinutes: 15, visits: { quizb: false }, asing: 1 });
  const saved = createSettingsStore(file, base).get();
  assert.equal(saved.intervalMinutes, 15);
  assert.deepEqual(saved.visits, { quizb: false, maktab: true, lppai: true });
  assert.equal('asing' in saved, false);
  for (const bad of [{ intervalMinutes: 0 }, { intervalMinutes: 2.5 }, { detail: 'ya' }, { categories: [] }, null]) {
    assert.throws(() => mergeSettings(base, bad));
  }
});
