// Laporan WhatsApp berkala untuk kejadian baru di QuizB, LPPAI, dan Maktab.
// Database sumber hanya dibaca; posisi terakhir dan antrean disimpan di data/notify.db.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const BATCH = 500;
// Sisakan 5 menit sebelum jendela 24 jam WhatsApp tertutup.
const WINDOW_SECONDS = 24 * 3600 - 300;
// Satu laporan dipecah paling banyak menjadi tiga pesan.
const PART_LIMIT = 3800;
const MAX_PARTS = 3;
const KEEP_SECONDS = 7 * 86400;

export function clean(value, limit = 200) {
  const text = String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return '-';
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

// Urutan baris tabel laporan: [sumber, label tabel (maks. 16 huruf), judul rincian].
const CATEGORIES = [
  ['quizb.user', 'QuizB user', 'QuizB: user baru'],
  ['quizb.question', 'QuizB soal', 'QuizB: soal baru'],
  ['quizb.attempt', 'QuizB kuis', 'QuizB: aktivitas kuis'],
  ['lppai.login', 'LPPAI login', 'LPPAI: login baru'],
  ['lppai.cbt_rpl', 'LPPAI CBT RPL', 'LPPAI: CBT Tutorial RPL'],
  ['lppai.cbt_pretes', 'LPPAI CBT pretes', 'LPPAI: CBT Pretes'],
  ['maktab.message', 'Maktab pesan', 'Maktab: pesan kepada admin'],
  ['maktab.search', 'Maktab cari', 'Maktab: pencarian'],
  ['maktab.ask', 'Maktab tanya AI', 'Maktab: tanya AI'],
  ['maktab.user', 'Maktab user', 'Maktab: user baru'],
];

const item = (row, text, n = 1) => ({ ip: clean(row.ip, 45), text, n });
const each = format => rows => rows.map(format).filter(Boolean);

function formatQuestions(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.quiz_id}|${row.ip || ''}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  // Impor massal menjadi satu baris per kuis.
  return [...groups.values()].map(group => item(group[0],
    `${clean(group[0].title, 60)}: ${group.length} soal, mis. "${clean(group[0].question_text, 60)}"`, group.length));
}

const lppaiAttempt = (db, table) => ({
  type: 'mysql',
  max: `SELECT JSON_OBJECT('id', COALESCE(MAX(id), 0)) FROM ${db}.${table}`,
  // Tabel CBT tidak menyimpan IP; dipakai IP login berhasil terakhir milik peserta.
  rows: after => `SELECT JSON_OBJECT('id', a.id, 'name', u.nama_lengkap, 'nim', u.nim,
      'ip', (SELECT g.ip_address FROM ${db}.user_login_logs g
        WHERE g.user_id = a.user_id AND g.status = 'success' ORDER BY g.id DESC LIMIT 1))
    FROM ${db}.${table} a LEFT JOIN ${db}.users u ON u.id = a.user_id
    WHERE a.id > ${after} ORDER BY a.id LIMIT ${BATCH}`,
  format: each(row => item(row, `${clean(row.name, 60)} (${clean(row.nim, 30)})`)),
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
    // IP QuizB dicatat aplikasi QuizB pada tabel notify_event_ips.
    const ip = (entity, alias) => `LEFT JOIN ${q}.notify_event_ips i ON i.entity = '${entity}' AND i.entity_id = ${alias}.id`;
    sources['quizb.user'] = {
      type: 'mysql',
      max: max('users'),
      rows: after => `SELECT JSON_OBJECT('id', u.id, 'name', u.name, 'email', u.email, 'ip', i.ip)
        FROM ${q}.users u ${ip('user', 'u')} WHERE u.id > ${after} ORDER BY u.id LIMIT ${BATCH}`,
      format: each(row => item(row, `${clean(row.name, 60)} (${clean(row.email, 60)})`)),
    };
    sources['quizb.question'] = {
      type: 'mysql',
      max: max('questions'),
      rows: after => `SELECT JSON_OBJECT('id', s.id, 'quiz_id', s.quiz_id, 'title', z.title, 'question_text', s.question_text, 'ip', i.ip)
        FROM ${q}.questions s LEFT JOIN ${q}.quizzes z ON z.id = s.quiz_id ${ip('question', 's')}
        WHERE s.id > ${after} ORDER BY s.id LIMIT ${BATCH}`,
      format: formatQuestions,
    };
    sources['quizb.attempt'] = {
      type: 'mysql',
      max: max('attempts'),
      rows: after => `SELECT JSON_OBJECT('id', a.id, 'name', COALESCE(u.name, a.player_name), 'title', z.title,
          'score', a.score, 'total', a.total_points, 'ip', i.ip)
        FROM ${q}.attempts a LEFT JOIN ${q}.users u ON u.id = a.user_id LEFT JOIN ${q}.quizzes z ON z.id = a.quiz_id
        ${ip('attempt', 'a')} WHERE a.id > ${after} ORDER BY a.id LIMIT ${BATCH}`,
      format: each(row => item(row,
        `${clean(row.name || 'Tamu', 40)}, ${clean(row.title, 50)}, nilai ${row.score ?? '-'}`)),
    };
  }
  if (lppaiDb) {
    const l = lppaiDb;
    sources['lppai.login'] = {
      type: 'mysql',
      max: `SELECT JSON_OBJECT('id', COALESCE(MAX(id), 0)) FROM ${l}.user_login_logs`,
      rows: after => `SELECT JSON_OBJECT('id', id, 'name', nama_lengkap, 'username', username, 'role', role,
          'status', status, 'ip', ip_address)
        FROM ${l}.user_login_logs WHERE id > ${after} ORDER BY id LIMIT ${BATCH}`,
      format: each(row => row.status === 'success'
        && item(row, `${clean(row.name || row.username, 50)} (${clean(row.role, 20)})`)),
    };
    sources['lppai.cbt_rpl'] = lppaiAttempt(l, 'tutorial_rpl_cbt_attempts');
    sources['lppai.cbt_pretes'] = lppaiAttempt(l, 'pretes_cbt_attempts');
  }
  if (maktabDb) {
    sources['maktab.message'] = sqlite('visitor_messages', after => `SELECT m.id, m.sender, m.body, m.attachment_name, t.name, t.ip
      FROM visitor_messages m LEFT JOIN visitor_message_threads t ON t.id = m.thread_id
      WHERE m.id > ${after} ORDER BY m.id`,
    each(row => row.sender === 'visitor' && item(row,
      `${clean(row.name || 'Pengunjung', 40)}: ${clean(row.body, 200)}${row.attachment_name ? ` [lampiran ${clean(row.attachment_name, 40)}]` : ''}`)));
    sources['maktab.search'] = sqlite('search_logs', after =>
      `SELECT id, query, result_count, ip FROM search_logs WHERE id > ${after} ORDER BY id`,
    each(row => item(row, `${clean(row.query, 60)} [${row.result_count ?? '-'}]`)));
    sources['maktab.ask'] = sqlite('ask_logs', after =>
      `SELECT id, question, ip FROM ask_logs WHERE id > ${after} ORDER BY id`,
    each(row => item(row, clean(row.question, 100))));
    sources['maktab.user'] = sqlite('users', after =>
      `SELECT u.id, u.name, u.email, COALESCE(
        (SELECT s.ip FROM search_logs s WHERE s.user_id = u.id AND s.ip IS NOT NULL ORDER BY s.id DESC LIMIT 1),
        (SELECT a.ip FROM ask_logs a WHERE a.user_id = u.id AND a.ip IS NOT NULL ORDER BY a.id DESC LIMIT 1)) AS ip
      FROM users u WHERE u.id > ${after} ORDER BY u.id`,
    each(row => item(row, `${clean(row.name, 60)} (${clean(row.email, 60)})`)));
  }
  return sources;
}

const wibTime = seconds => new Date((seconds + 7 * 3600) * 1000).toISOString().slice(11, 16).replace(':', '.');

function reportTable(events) {
  const row = (label, total, ips) => `${label.padEnd(16)}${String(total).padStart(5)}${String(ips).padStart(4)}`;
  let sum = 0;
  const body = CATEGORIES.map(([key, label]) => {
    const own = events.filter(event => event.source === key);
    const total = own.reduce((value, event) => value + event.n, 0);
    sum += total;
    return row(label, total, new Set(own.map(event => event.ip).filter(ip => ip !== '-')).size);
  });
  const rule = '-'.repeat(25);
  return ['```', row('Kejadian', 'Jml', 'IP'), rule, ...body, rule, row('Total', sum, ''), '```'].join('\n');
}

// Rincian dikelompokkan per kategori lalu per IP, paling banyak tiga kejadian per baris.
function detailLines(events) {
  const result = [];
  for (const [key, , title] of CATEGORIES) {
    const byIp = new Map();
    for (const event of events.filter(event => event.source === key)) {
      if (!byIp.has(event.ip)) byIp.set(event.ip, []);
      byIp.get(event.ip).push(event);
    }
    for (const [ip, group] of byIp) {
      for (let start = 0; start < group.length; start += 3) {
        const chunk = group.slice(start, start + 3);
        result.push({ title: `*${title}*`, text: `• IP ${ip}: ${chunk.map(event => event.text).join('; ')}`, events: chunk });
      }
    }
  }
  return result;
}

export function buildReport(events, from, to) {
  const parts = [];
  let part = { text: `*Laporan ${wibTime(from)}–${wibTime(to)} WIB*\n${reportTable(events)}`, ids: [], title: '' };
  let omitted = 0;
  const skipped = [];
  for (const line of detailLines(events)) {
    const ids = line.events.map(event => event.id);
    let addition = `${line.title === part.title ? '' : `\n\n${line.title}`}\n${line.text}`;
    if (!omitted && part.text.length + addition.length > PART_LIMIT && parts.length < MAX_PARTS - 1) {
      parts.push(part);
      part = { text: '*Lanjutan laporan*', ids: [], title: '' };
      addition = `\n\n${line.title}\n${line.text}`;
    }
    if (omitted || part.text.length + addition.length > PART_LIMIT) {
      omitted += line.events.reduce((value, event) => value + event.n, 0);
      skipped.push(...ids);
      continue;
    }
    part.text += addition;
    part.title = line.title;
    part.ids.push(...ids);
  }
  if (omitted) part.text += `\n\n(+${omitted} kejadian lain tidak dirinci)`;
  part.ids.push(...skipped);
  parts.push(part);
  return parts.map(({ text, ids }) => ({ text, ids }));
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
  intervalSeconds = 300, delayMs = 2000, log = console,
}) {
  const state = new DatabaseSync(statePath);
  state.exec(`
    DROP TABLE IF EXISTS outbox;
    CREATE TABLE IF NOT EXISTS watermarks (source TEXT PRIMARY KEY, last_id INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, ip TEXT NOT NULL, text TEXT NOT NULL,
      n INTEGER NOT NULL, created_at INTEGER NOT NULL, sent_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_events_pending ON events (sent_at, id);
  `);
  const getMark = state.prepare('SELECT last_id FROM watermarks WHERE source = ?');
  const setMark = state.prepare(`INSERT INTO watermarks (source, last_id) VALUES (?, ?)
    ON CONFLICT(source) DO UPDATE SET last_id = excluded.last_id`);
  const enqueue = state.prepare('INSERT INTO events (source, ip, text, n, created_at) VALUES (?, ?, ?, ?, ?)');
  const markSent = state.prepare('UPDATE events SET sent_at = ? WHERE id = ?');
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
      for (const event of source.format(rows)) enqueue.run(key, event.ip, event.text, event.n, now());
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

  async function flush() {
    const pending = state.prepare('SELECT id, source, ip, text, n, created_at FROM events WHERE sent_at IS NULL ORDER BY id').all();
    if (!pending.length) return 0;
    const inbound = lastInbound();
    if (!inbound || now() - inbound >= WINDOW_SECONDS) {
      if (!held) log.warn('[Notifier] Jendela 24 jam tertutup; laporan ditahan sampai nomor tujuan mengirim pesan.');
      held = true;
      return 0;
    }
    held = false;
    let sent = 0;
    for (const part of buildReport(pending, pending[0].created_at - intervalSeconds, now())) {
      try {
        if (sent && delayMs) await new Promise(resolve => setTimeout(resolve, delayMs));
        await send(part.text);
      } catch (error) {
        log.error(`[Notifier] Gagal mengirim: ${error.message}`);
        break;
      }
      transaction(() => { for (const id of part.ids) markSent.run(now(), id); });
      sent += 1;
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
      state.prepare('DELETE FROM events WHERE sent_at < ?').run(now() - KEEP_SECONDS);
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
    intervalSeconds: Math.max(60, Number(env.NOTIFY_INTERVAL_SECONDS) || 300),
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
    intervalSeconds: config.intervalSeconds,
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
      log.log(`OK    ${key}: id terakhir ${maxId}, ${rows.length} baris contoh, ${source.format(rows).length} kejadian, ${source.format(rows).filter(event => event.ip !== '-').length} ber-IP`);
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
