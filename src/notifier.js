// Notifikasi instan WhatsApp untuk kejadian baru di QuizB, LPPAI, dan Maktab.
// Database sumber hanya dibaca; posisi terakhir dan antrean disimpan di data/notify.db.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const BATCH = 500;
// Sisakan 5 menit sebelum jendela 24 jam WhatsApp tertutup.
const WINDOW_SECONDS = 24 * 3600 - 300;
const MAX_AGE_SECONDS = 3600;
const KEEP_SECONDS = 7 * 86400;

export function clean(value, limit = 200) {
  const text = String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return '-';
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

const lines = (title, ...rows) => [`*${title}*`, ...rows].join('\n');
const each = format => rows => rows.map(format).filter(Boolean);

function formatQuestions(rows) {
  const quizzes = new Map();
  for (const row of rows) {
    if (!quizzes.has(row.quiz_id)) quizzes.set(row.quiz_id, []);
    quizzes.get(row.quiz_id).push(row);
  }
  // Impor massal menjadi satu pesan per kuis.
  return [...quizzes.values()].map(group => lines('QuizB: soal baru',
    `Kuis: ${clean(group[0].title)}`,
    `Jumlah: ${group.length}`,
    `Soal: ${clean(group[0].question_text)}`));
}

const lppaiAttempt = (db, table, label) => ({
  type: 'mysql',
  db: 'lppai',
  max: `SELECT JSON_OBJECT('id', COALESCE(MAX(id), 0)) FROM ${db}.${table}`,
  rows: after => `SELECT JSON_OBJECT('id', a.id, 'name', u.nama_lengkap, 'nim', u.nim)
    FROM ${db}.${table} a LEFT JOIN ${db}.users u ON u.id = a.user_id
    WHERE a.id > ${after} ORDER BY a.id LIMIT ${BATCH}`,
  format: each(row => lines(`LPPAI: mengerjakan CBT ${label}`,
    `Nama: ${clean(row.name)}`, `NIM: ${clean(row.nim)}`)),
});

const sqlite = (table, select, format) => ({
  type: 'sqlite',
  max: `SELECT COALESCE(MAX(id), 0) AS id FROM ${table}`,
  rows: after => `${select(after)} LIMIT ${BATCH}`,
  format,
});

export function buildSources({ quizbDb, lppaiDb, maktabDb }) {
  const sources = {};
  for (const name of [quizbDb, lppaiDb]) {
    if (name && !/^\w+$/.test(name)) throw new Error(`Nama database tidak valid: ${name}`);
  }
  if (quizbDb) {
    const q = quizbDb;
    const max = table => `SELECT JSON_OBJECT('id', COALESCE(MAX(id), 0)) FROM ${q}.${table}`;
    sources['quizb.user'] = {
      type: 'mysql',
      max: max('users'),
      rows: after => `SELECT JSON_OBJECT('id', id, 'name', name, 'email', email)
        FROM ${q}.users WHERE id > ${after} ORDER BY id LIMIT ${BATCH}`,
      format: each(row => lines('QuizB: user baru',
        `Nama: ${clean(row.name)}`, `Email: ${clean(row.email)}`)),
    };
    sources['quizb.question'] = {
      type: 'mysql',
      max: max('questions'),
      rows: after => `SELECT JSON_OBJECT('id', s.id, 'quiz_id', s.quiz_id, 'title', z.title, 'question_text', s.question_text)
        FROM ${q}.questions s LEFT JOIN ${q}.quizzes z ON z.id = s.quiz_id
        WHERE s.id > ${after} ORDER BY s.id LIMIT ${BATCH}`,
      format: formatQuestions,
    };
    sources['quizb.attempt'] = {
      type: 'mysql',
      max: max('attempts'),
      rows: after => `SELECT JSON_OBJECT('id', a.id, 'name', COALESCE(u.name, a.player_name), 'title', z.title,
          'score', a.score, 'total', a.total_points)
        FROM ${q}.attempts a LEFT JOIN ${q}.users u ON u.id = a.user_id LEFT JOIN ${q}.quizzes z ON z.id = a.quiz_id
        WHERE a.id > ${after} ORDER BY a.id LIMIT ${BATCH}`,
      format: each(row => lines('QuizB: aktivitas kuis',
        `Nama: ${clean(row.name || 'Tamu')}`, `Kuis: ${clean(row.title)}`,
        `Nilai: ${row.score ?? '-'} / ${row.total ?? '-'}`)),
    };
  }
  if (lppaiDb) {
    const l = lppaiDb;
    sources['lppai.login'] = {
      type: 'mysql',
      max: `SELECT JSON_OBJECT('id', COALESCE(MAX(id), 0)) FROM ${l}.user_login_logs`,
      rows: after => `SELECT JSON_OBJECT('id', id, 'name', nama_lengkap, 'username', username, 'role', role,
          'device', device, 'status', status)
        FROM ${l}.user_login_logs WHERE id > ${after} ORDER BY id LIMIT ${BATCH}`,
      format: each(row => row.status === 'success' && lines('LPPAI: login baru',
        `Nama: ${clean(row.name || row.username)}`, `Peran: ${clean(row.role)}`,
        `Perangkat: ${clean(row.device)}`)),
    };
    sources['lppai.cbt_rpl'] = lppaiAttempt(l, 'tutorial_rpl_cbt_attempts', 'Tutorial RPL');
    sources['lppai.cbt_pretes'] = lppaiAttempt(l, 'pretes_cbt_attempts', 'Pretes');
  }
  if (maktabDb) {
    sources['maktab.message'] = sqlite('visitor_messages', after => `SELECT m.id, m.sender, m.body, m.attachment_name, t.name
      FROM visitor_messages m LEFT JOIN visitor_message_threads t ON t.id = m.thread_id
      WHERE m.id > ${after} ORDER BY m.id`,
    each(row => row.sender === 'visitor' && lines('Maktab: pesan kepada admin',
      `Dari: ${clean(row.name || 'Pengunjung')}`, `Pesan: ${clean(row.body, 500)}`,
      ...(row.attachment_name ? [`Lampiran: ${clean(row.attachment_name)}`] : []))));
    sources['maktab.search'] = sqlite('search_logs', after =>
      `SELECT id, query, mode, result_count FROM search_logs WHERE id > ${after} ORDER BY id`,
    each(row => lines('Maktab: pencarian',
      `Kata: ${clean(row.query)}`, `Jenis: ${clean(row.mode)}`, `Hasil: ${row.result_count ?? '-'}`)));
    sources['maktab.ask'] = sqlite('ask_logs', after =>
      `SELECT id, question FROM ask_logs WHERE id > ${after} ORDER BY id`,
    each(row => lines('Maktab: tanya AI', `Pertanyaan: ${clean(row.question, 500)}`)));
    sources['maktab.user'] = sqlite('users', after =>
      `SELECT id, name, email FROM users WHERE id > ${after} ORDER BY id`,
    each(row => lines('Maktab: user baru', `Nama: ${clean(row.name)}`, `Email: ${clean(row.email)}`)));
  }
  return sources;
}

export function createQuery({ mysqlBin = 'mysql', mysqlDefaults, maktabDb }) {
  return (source, sql) => {
    if (source.type === 'sqlite') {
      const db = new DatabaseSync(maktabDb, { readOnly: true });
      try {
        db.exec('PRAGMA busy_timeout = 2000');
        return Promise.resolve(db.prepare(sql).all());
      } finally {
        db.close();
      }
    }
    // --defaults-extra-file harus menjadi argumen pertama klien mysql.
    const args = [...(mysqlDefaults ? [`--defaults-extra-file=${mysqlDefaults}`] : []),
      '--batch', '--raw', '--skip-column-names', '--default-character-set=utf8mb4', '-e', sql];
    return new Promise((resolve, reject) => {
      execFile(mysqlBin, args, { timeout: 20000, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
        if (error) return reject(new Error(String(stderr || error.message).trim()));
        try {
          resolve(stdout.split('\n').filter(Boolean).map(line => JSON.parse(line)));
        } catch (parseError) {
          reject(parseError);
        }
      });
    });
  };
}

export function createNotifier({
  statePath, sources, query, send, lastInbound,
  now = () => Math.floor(Date.now() / 1000),
  perCycle = 15, delayMs = 2000, log = console,
}) {
  const state = new DatabaseSync(statePath);
  state.exec(`
    CREATE TABLE IF NOT EXISTS watermarks (source TEXT PRIMARY KEY, last_id INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, body TEXT NOT NULL,
      counts TEXT, created_at INTEGER NOT NULL, sent_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox (sent_at, id);
  `);
  const getMark = state.prepare('SELECT last_id FROM watermarks WHERE source = ?');
  const setMark = state.prepare(`INSERT INTO watermarks (source, last_id) VALUES (?, ?)
    ON CONFLICT(source) DO UPDATE SET last_id = excluded.last_id`);
  const enqueue = state.prepare('INSERT INTO outbox (source, body, counts, created_at) VALUES (?, ?, ?, ?)');
  const markSent = state.prepare('UPDATE outbox SET sent_at = ? WHERE id = ?');
  let held = false;

  function transaction(work) {
    state.exec('BEGIN IMMEDIATE');
    try {
      work();
      state.exec('COMMIT');
    } catch (error) {
      state.exec('ROLLBACK');
      throw error;
    }
  }

  async function collectOne(key, source) {
    const maxId = Number((await query(source, source.max))[0]?.id || 0);
    const mark = getMark.get(key)?.last_id;
    // Pertama kali (atau log sumber dikosongkan): mulai dari data terbaru, riwayat tidak dikirim.
    if (mark === undefined || maxId < mark) {
      setMark.run(key, maxId);
      return;
    }
    if (maxId === mark) return;
    const rows = await query(source, source.rows(Number(mark)));
    if (!rows.length) return;
    transaction(() => {
      for (const body of source.format(rows)) enqueue.run(key, body, null, now());
      setMark.run(key, Number(rows[rows.length - 1].id));
    });
  }

  async function collect() {
    for (const [key, source] of Object.entries(sources)) {
      try {
        await collectOne(key, source);
      } catch (error) {
        log.error(`[Notifier] ${key}: ${error.message}`);
      }
    }
  }

  // Antrean lama diringkas agar tidak membanjiri chat setelah jendela terbuka lagi.
  function collapseStale() {
    const stale = state.prepare('SELECT id, source, counts FROM outbox WHERE sent_at IS NULL AND created_at < ?')
      .all(now() - MAX_AGE_SECONDS);
    if (!stale.length) return;
    const previous = state.prepare("SELECT id, source, counts FROM outbox WHERE sent_at IS NULL AND source = 'summary'").all();
    const rows = new Map([...stale, ...previous].map(row => [row.id, row]));
    const counts = {};
    for (const row of rows.values()) {
      const part = row.counts ? JSON.parse(row.counts) : { [row.source]: 1 };
      for (const [key, value] of Object.entries(part)) counts[key] = (counts[key] || 0) + value;
    }
    transaction(() => {
      for (const id of rows.keys()) markSent.run(now(), id);
      enqueue.run('summary', lines('Notifikasi tertunda (diringkas)',
        ...Object.entries(counts).map(([key, value]) => `${key}: ${value}`)), JSON.stringify(counts), now());
    });
  }

  async function flush() {
    collapseStale();
    const inbound = lastInbound();
    if (!inbound || now() - inbound >= WINDOW_SECONDS) {
      if (!held) log.warn('[Notifier] Jendela 24 jam tertutup; notifikasi ditahan sampai nomor tujuan mengirim pesan.');
      held = true;
      return 0;
    }
    held = false;
    const pending = state.prepare('SELECT id, body FROM outbox WHERE sent_at IS NULL ORDER BY id LIMIT ?').all(perCycle);
    let sent = 0;
    for (const row of pending) {
      try {
        await send(row.body);
      } catch (error) {
        log.error(`[Notifier] Gagal mengirim: ${error.message}`);
        break;
      }
      markSent.run(now(), row.id);
      sent += 1;
      if (delayMs) await new Promise(resolve => setTimeout(resolve, delayMs));
    }
    return sent;
  }

  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await collect();
      await flush();
      state.prepare('DELETE FROM outbox WHERE sent_at < ?').run(now() - KEEP_SECONDS);
    } catch (error) {
      log.error(`[Notifier] ${error.message}`);
    } finally {
      running = false;
    }
  }

  return { collect, flush, tick, close: () => state.close() };
}

export function readConfig(env = process.env) {
  return {
    enabled: env.NOTIFY_ENABLED === '1',
    to: String(env.NOTIFY_TO || '').replace(/\D/g, ''),
    quizbDb: env.NOTIFY_QUIZB_DB || '',
    lppaiDb: env.NOTIFY_LPPAI_DB || '',
    maktabDb: env.NOTIFY_MAKTAB_DB || '',
    mysqlBin: env.NOTIFY_MYSQL_BIN || 'mysql',
    mysqlDefaults: env.NOTIFY_MYSQL_DEFAULTS || '',
    intervalSeconds: Math.max(10, Number(env.NOTIFY_INTERVAL_SECONDS) || 30),
  };
}

export function startNotifier({ send, lastInbound, config = readConfig() }) {
  if (!config.enabled) return null;
  if (!config.to) {
    console.error('[Notifier] NOTIFY_TO belum diisi; notifikasi tidak dijalankan.');
    return null;
  }
  fs.mkdirSync(path.resolve('data'), { recursive: true });
  const notifier = createNotifier({
    statePath: path.resolve('data', 'notify.db'),
    sources: buildSources(config),
    query: createQuery(config),
    send: text => send(config.to, text),
    lastInbound: () => lastInbound(config.to),
  });
  notifier.tick();
  setInterval(() => notifier.tick(), config.intervalSeconds * 1000);
  console.log(`[Notifier] Aktif, memeriksa tiap ${config.intervalSeconds} detik.`);
  return notifier;
}

// Uji kering: baca tiap sumber tanpa menulis posisi, tanpa mengirim, tanpa mencetak isi data.
export async function checkSources(config = readConfig(), log = console) {
  const query = createQuery(config);
  let failed = 0;
  for (const [key, source] of Object.entries(buildSources(config))) {
    try {
      const maxId = Number((await query(source, source.max))[0]?.id || 0);
      const rows = maxId ? await query(source, source.rows(Math.max(0, maxId - 5))) : [];
      log.log(`OK    ${key}: id terakhir ${maxId}, ${rows.length} baris contoh, ${source.format(rows).length} pesan`);
    } catch (error) {
      failed += 1;
      log.log(`GAGAL ${key}: ${error.message}`);
    }
  }
  return failed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--check')) {
  await import('dotenv/config');
  process.exitCode = (await checkSources()) ? 1 : 0;
}
