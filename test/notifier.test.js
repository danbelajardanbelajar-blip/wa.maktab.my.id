import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { buildSources, createNotifier, createQuery } from '../src/notifier.js';

function fixture(t) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'wa-notify-'));
  const maktabDb = path.join(directory, 'maktab.db');
  const db = new DatabaseSync(maktabDb);
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT);
    CREATE TABLE search_logs (id INTEGER PRIMARY KEY, query TEXT, mode TEXT, result_count INTEGER);
    CREATE TABLE ask_logs (id INTEGER PRIMARY KEY, question TEXT);
    CREATE TABLE visitor_message_threads (id INTEGER PRIMARY KEY, name TEXT);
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
    send: async body => { if (control.fail) throw new Error('API mati'); sent.push(body); },
    lastInbound: () => control.inbound,
    now: () => clock.value,
    delayMs: 0,
    log: quiet,
  });
  t.after(() => { notifier.close(); db.close(); rmSync(directory, { recursive: true, force: true }); });
  return { db, notifier, sent, clock, control };
}

test('riwayat tidak dikirim, data baru dikirim satu kali, balasan admin diabaikan', async t => {
  const { db, notifier, sent } = fixture(t);
  await notifier.tick();
  assert.equal(sent.length, 0);
  db.exec(`
    INSERT INTO visitor_message_threads (id, name) VALUES (1, 'Budi');
    INSERT INTO visitor_messages (thread_id, sender, body) VALUES (1, 'visitor', 'Halo admin'), (1, 'admin', 'Balasan');
    INSERT INTO search_logs (query, mode, result_count) VALUES ('shalat', 'text', 12);
    INSERT INTO ask_logs (question) VALUES ('Hukum wudhu?');
    INSERT INTO users (name, email) VALUES ('Siti', 'siti@example.test');
  `);
  await notifier.tick();
  await notifier.tick();
  assert.equal(sent.length, 4);
  assert.match(sent.join('\n'), /Halo admin[\s\S]*shalat[\s\S]*Hukum wudhu\?[\s\S]*siti@example\.test/);
  assert.doesNotMatch(sent.join('\n'), /Balasan|riwayat lama/);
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
  assert.equal(sent.length, 2);
});

test('jendela tertutup menahan pesan, antrean lama menjadi satu ringkasan', async t => {
  const { db, notifier, sent, clock, control } = fixture(t);
  await notifier.tick();
  control.inbound = clock.value - 90_000;
  db.exec("INSERT INTO ask_logs (question) VALUES ('satu'), ('dua')");
  await notifier.tick();
  clock.value += 4000;
  await notifier.tick();
  db.exec("INSERT INTO ask_logs (question) VALUES ('tiga')");
  await notifier.tick();
  clock.value += 4000;
  await notifier.tick();
  assert.equal(sent.length, 0);
  control.inbound = clock.value;
  await notifier.tick();
  assert.equal(sent.length, 1);
  assert.match(sent[0], /maktab\.ask: 3/);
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
  assert.match(questions[0], /Jumlah: 2\nSoal: A/);
  assert.equal(sources['lppai.login'].format([{ id: 1, status: 'failed' }, { id: 2, status: 'success', name: 'Ali' }]).length, 1);
  assert.throws(() => buildSources({ quizbDb: 'a;drop' }));
});
