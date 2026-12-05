// Laporan WhatsApp berkala untuk kejadian baru di QuizB, LPPAI, dan Maktab.
// Database sumber hanya dibaca; posisi terakhir dan antrean disimpan di data/notify.db.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, SITES, createSettingsStore, defaultSettings } from './report-settings.js';

const BATCH = 500;
// Sisakan 5 menit sebelum jendela 24 jam WhatsApp tertutup.
const WINDOW_SECONDS = 24 * 3600 - 300;
// Satu laporan dipecah paling banyak menjadi tiga pesan.
const PART_LIMIT = 3800;
const MAX_PARTS = 3;
const KEEP_SECONDS = 7 * 86400;
const LOG_CHUNK = 4 * 1024 * 1024;

export function clean(value, limit = 200) {
  const text = String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return '-';
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

const item = (row, text, n = 1) => ({ ip: clean(row.ip, 45), text, n });
const isAdmin = row => row.role === 'admin' || Number(row.is_admin) === 1;
const DEFAULTS = defaultSettings();
// Kejadian dari akun atau sesi admin hanya dilaporkan bila diminta di pengaturan.
const hidden = (row, options) => !options.includeAdmin && isAdmin(row);
const each = format => (rows, options = DEFAULTS) => rows.map(row => format(row, options)).filter(Boolean);
// Panggilan autoreply WA ke maktab.my.id datang dari server ini sendiri; penanyanya dilaporkan lewat wa.autoreply.
const LOCAL_IPS = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
const isAutoReplyCall = row => row.user_agent === 'node' && LOCAL_IPS.includes(row.ip);

function formatQuestions(rows, options = DEFAULTS) {
  const groups = new Map();
  for (const row of rows.filter(row => !hidden(row, options))) {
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
      'role', u.role, 'ip', (SELECT g.ip_address FROM ${db}.user_login_logs g
        WHERE g.user_id = a.user_id AND g.status = 'success' ORDER BY g.id DESC LIMIT 1))
    FROM ${db}.${table} a LEFT JOIN ${db}.users u ON u.id = a.user_id
    WHERE a.id > ${after} ORDER BY a.id LIMIT ${BATCH}`,
  format: each((row, options) => !hidden(row, options) && item(row, `${clean(row.name, 60)} (${clean(row.nim, 30)})`)),
});

const sqlite = (table, select, format, db) => ({
  type: 'sqlite',
  db,
  max: `SELECT COALESCE(MAX(id), 0) AS id FROM ${table}`,
  rows: after => `${select(after)} LIMIT ${BATCH}`,
  format,
});

// Penanya autoreply dikenali dari nomor HP (dan nama kontak), bukan IP.
function autoReplySource(waDb, ownNumber) {
  return sqlite('messages', after => `SELECT m.id, m.wa_id, m.body, c.name,
      (SELECT group_concat(keyword) FROM auto_replies
        WHERE is_active = 1 AND match_type = 'starts_with' AND action_type LIKE 'maktabah%') AS keywords
    FROM messages m LEFT JOIN contacts c ON c.wa_id = m.wa_id
    WHERE m.id > ${after} AND m.direction = 'in' ORDER BY m.id`,
  each((row, options) => {
    const body = String(row.body || '').trim().toLowerCase();
    const asked = String(row.keywords || '').split(',')
      .map(keyword => keyword.trim().toLowerCase()).some(keyword => keyword && body.startsWith(keyword));
    if (!asked || (!options.includeOwnNumber && row.wa_id === ownNumber)) return false;
    const name = clean(row.name, 40);
    return { ip: name === '-' ? row.wa_id : `${row.wa_id} (${name})`, text: clean(row.body, 100), n: 1 };
  }), waDb);
}

// Diperkecil karena nomor inode (terutama di Windows) dapat melampaui bilangan bulat aman.
const fileId = stat => stat.ino % 2147483647;

function formatVisits(rows) {
  return rows.filter(row => SITES.some(([site]) => site === row.site))
    .map(row => ({ ...item(row, clean(row.path, 60)), source: `visit.${row.site}` }));
}

// Membaca baris lengkap sejak posisi terakhir; mengembalikan posisi baru.
function readLines(file, offset) {
  const handle = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(handle).size;
    const buffer = Buffer.alloc(Math.min(Math.max(size - offset, 0), LOG_CHUNK));
    const length = fs.readSync(handle, buffer, 0, buffer.length, offset);
    const end = buffer.subarray(0, length).lastIndexOf(10) + 1;
    const rows = [];
    for (const line of buffer.toString('utf8', 0, end).split('\n')) {
      try { if (line) rows.push(JSON.parse(line)); } catch { /* Baris rusak dilewati. */ }
    }
    return { rows, offset: offset + end };
  } finally {
    fs.closeSync(handle);
  }
}

export function buildSources({ quizbDb, lppaiDb, maktabDb, waDb, to, visitLog }) {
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
      rows: after => `SELECT JSON_OBJECT('id', u.id, 'name', u.name, 'email', u.email, 'role', u.role, 'is_admin', i.is_admin, 'ip', i.ip)
        FROM ${q}.users u ${ip('user', 'u')} WHERE u.id > ${after} ORDER BY u.id LIMIT ${BATCH}`,
      format: each((row, options) => !hidden(row, options) && item(row, `${clean(row.name, 60)} (${clean(row.email, 60)})`)),
    };
    sources['quizb.question'] = {
      type: 'mysql',
      max: max('questions'),
      rows: after => `SELECT JSON_OBJECT('id', s.id, 'quiz_id', s.quiz_id, 'title', z.title, 'question_text', s.question_text, 'is_admin', i.is_admin, 'ip', i.ip)
        FROM ${q}.questions s LEFT JOIN ${q}.quizzes z ON z.id = s.quiz_id ${ip('question', 's')}
        WHERE s.id > ${after} ORDER BY s.id LIMIT ${BATCH}`,
      format: formatQuestions,
    };
    sources['quizb.attempt'] = {
      type: 'mysql',
      max: max('attempts'),
      rows: after => `SELECT JSON_OBJECT('id', a.id, 'name', COALESCE(u.name, a.player_name), 'title', z.title,
          'score', a.score, 'total', a.total_points, 'role', u.role, 'is_admin', i.is_admin, 'ip', i.ip)
        FROM ${q}.attempts a LEFT JOIN ${q}.users u ON u.id = a.user_id LEFT JOIN ${q}.quizzes z ON z.id = a.quiz_id
        ${ip('attempt', 'a')} WHERE a.id > ${after} ORDER BY a.id LIMIT ${BATCH}`,
      format: each((row, options) => !hidden(row, options) && item(row,
        `${clean(row.name || 'Tamu', 40)}, ${clean(row.title, 50)}, nilai ${row.score ?? '-'}`)),
    };
  }
  if (lppaiDb) {
    const l = lppaiDb;
    sources['lppai.login'] = {
      type: 'mysql',
      max: `SELECT JSON_OBJECT('id', COALESCE(MAX(id), 0)) FROM ${l}.user_login_logs`,
      rows: after => `SELECT JSON_OBJECT('id', id, 'name', nama_lengkap, 'username', username, 'role', role,
          'status', status, 'note', keterangan, 'ip', ip_address)
        FROM ${l}.user_login_logs WHERE id > ${after} ORDER BY id LIMIT ${BATCH}`,
      format: each((row, options) => {
        // "Login As" adalah aktivitas admin; tanpa opsi admin, login admin hanya diringkas.
        if (row.status !== 'success' || (!options.includeAdmin && String(row.note || '').startsWith('Login As oleh Admin'))) return false;
        const event = item(row, `${clean(row.name || row.username, 50)} (${clean(row.role, 20)})`);
        return hidden(row, options) ? { ...event, source: 'admin.lppai' } : event;
      }),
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
      `SELECT s.id, s.query, s.result_count, s.ip, s.user_agent, u.role FROM search_logs s LEFT JOIN users u ON u.id = s.user_id
      WHERE s.id > ${after} ORDER BY s.id`,
    each((row, options) => !hidden(row, options) && !isAutoReplyCall(row) && item(row, `${clean(row.query, 60)} [${row.result_count ?? '-'}]`)));
    sources['maktab.ask'] = sqlite('ask_logs', after =>
      `SELECT a.id, a.question, a.ip, a.user_agent, u.role FROM ask_logs a LEFT JOIN users u ON u.id = a.user_id
      WHERE a.id > ${after} ORDER BY a.id`,
    each((row, options) => !hidden(row, options) && !isAutoReplyCall(row) && item(row, clean(row.question, 100))));
    sources['maktab.user'] = sqlite('users', after =>
      `SELECT u.id, u.name, u.email, u.role, COALESCE(
        (SELECT s.ip FROM search_logs s WHERE s.user_id = u.id AND s.ip IS NOT NULL ORDER BY s.id DESC LIMIT 1),
        (SELECT a.ip FROM ask_logs a WHERE a.user_id = u.id AND a.ip IS NOT NULL ORDER BY a.id DESC LIMIT 1)) AS ip
      FROM users u WHERE u.id > ${after} ORDER BY u.id`,
    each((row, options) => !hidden(row, options) && item(row, `${clean(row.name, 60)} (${clean(row.email, 60)})`)));
  }
  if (waDb) sources['wa.autoreply'] = autoReplySource(waDb, to);
  if (visitLog) sources.visit = { type: 'log', path: visitLog, format: formatVisits };
  return sources;
}

const wibTime = seconds => new Date((seconds + 7 * 3600) * 1000).toISOString().slice(11, 16).replace(':', '.');

function visitSection(visits, settings) {
  if (!visits.length) return '';
  const row = (label, total, ips) => `${label.padEnd(16)}${String(total).padStart(5)}${String(ips).padStart(4)}`;
  const top = [];
  const table = SITES.filter(([site]) => settings.visits[site]).map(([site, label]) => {
    const own = visits.filter(visit => visit.source === `visit.${site}`);
    const byIp = new Map();
    for (const visit of own) {
      if (!byIp.has(visit.ip)) byIp.set(visit.ip, []);
      byIp.get(visit.ip).push(visit.text);
    }
    const busiest = [...byIp].sort((a, b) => b[1].length - a[1].length).slice(0, 5);
    if (settings.detail && busiest.length) top.push(`*Pengunjung teratas ${label}*`,
      ...busiest.map(([ip, paths]) => `• IP ${ip} (${paths.length}×): ${[...new Set(paths)].slice(0, 2).join(', ')}`));
    return row(label, own.length, byIp.size);
  });
  return ['', '```', row('Kunjungan', 'Hit', 'IP'), '-'.repeat(25), ...table, '```', ...top].join('\n');
}

function adminSection(logins) {
  if (!logins.length) return '';
  const byIp = new Map();
  for (const login of logins) byIp.set(login.ip, (byIp.get(login.ip) || 0) + 1);
  const list = [...byIp].slice(0, 10).map(([ip, total]) => `IP ${ip} (${total}×)`);
  return `\n*Login admin LPPAI*: ${list.join(', ')}${byIp.size > 10 ? `, +${byIp.size - 10} IP lain` : ''}`;
}

function reportTable(events, settings) {
  const row = (label, total, ips) => `${label.padEnd(16)}${String(total).padStart(5)}${String(ips).padStart(4)}`;
  let sum = 0;
  const body = CATEGORIES.filter(([key]) => settings.categories[key]).map(([key, label]) => {
    const own = events.filter(event => event.source === key);
    const total = own.reduce((value, event) => value + event.n, 0);
    sum += total;
    return row(label, total, new Set(own.map(event => event.ip).filter(ip => ip !== '-')).size);
  });
  if (!body.length) return '';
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
    const prefix = key.startsWith('wa.') ? '' : 'IP ';
    for (const [ip, group] of byIp) {
      for (let start = 0; start < group.length; start += 3) {
        const chunk = group.slice(start, start + 3);
        result.push({ title: `*${title}*`, text: `• ${prefix}${ip}: ${chunk.map(event => event.text).join('; ')}`, events: chunk });
      }
    }
  }
  return result;
}

export function buildReport(all, from, to, settings = DEFAULTS) {
  const visits = all.filter(event => event.source.startsWith('visit.'));
  const logins = all.filter(event => event.source.startsWith('admin.'));
  const events = all.filter(event => !/^(visit|admin)\./.test(event.source));
  const parts = [];
  const table = reportTable(events, settings);
  const head = `*Laporan ${wibTime(from)}–${wibTime(to)} WIB*${table && `\n${table}`}${visitSection(visits, settings)}${adminSection(logins)}`;
  if (!settings.detail) return [{ text: head, ids: all.map(event => event.id) }];
  let part = { text: head, ids: [...visits, ...logins].map(event => event.id), title: '' };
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
      const db = new DatabaseSync(source.db || maktabDb, { readOnly: true });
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
  now = () => Math.floor(Date.now() / 1000), settings = () => DEFAULTS,
  intervalSeconds, delayMs = 2000, log = console,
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

  const wanted = (source, options) => {
    if (!options.enabled) return false;
    if (source === 'admin.lppai') return options.adminLogins;
    if (source.startsWith('visit.')) return options.visits[source.slice(6)] === true;
    return options.categories[source] !== false;
  };
  // Posisi sumber tetap maju walau kategorinya dimatikan, agar data lama tidak membanjir saat dinyalakan lagi.
  const store = (key, source, rows) => {
    const options = settings();
    for (const event of source.format(rows, options)) {
      const name = event.source || key;
      if (wanted(name, options)) enqueue.run(name, event.ip, event.text, event.n, now());
    }
  };
  const reportParts = pending => {
    const options = settings();
    const period = intervalSeconds ?? options.intervalMinutes * 60;
    return buildReport(pending, pending[0].created_at - period, now(), options);
  };
  const pendingEvents = () => state.prepare('SELECT id, source, ip, text, n, created_at FROM events WHERE sent_at IS NULL ORDER BY id').all();

  function collectLog(key, source) {
    const stat = fs.statSync(source.path);
    let offset = getMark.get(key)?.last_id;
    const inode = getMark.get(`${key}.inode`)?.last_id;
    let rows = [];
    if (offset === undefined) {
      offset = stat.size;
    } else {
      if (inode !== fileId(stat)) {
        // Log baru dirotasi: habiskan dulu sisa berkas lama.
        const old = `${source.path}.1`;
        if (fs.existsSync(old) && fileId(fs.statSync(old)) === inode) rows = readLines(old, offset).rows;
        offset = 0;
      } else if (stat.size < offset) {
        offset = 0;
      }
      const next = readLines(source.path, offset);
      rows = rows.concat(next.rows);
      offset = next.offset;
    }
    transaction(() => {
      store(key, source, rows);
      setMark.run(key, offset);
      setMark.run(`${key}.inode`, fileId(stat));
    });
  }

  async function collectOne(key, source) {
    if (source.type === 'log') return collectLog(key, source);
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
      store(key, source, rows);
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
    const options = settings();
    const drop = state.prepare('DELETE FROM events WHERE id = ?');
    const pending = pendingEvents().filter(event => wanted(event.source, options) || (drop.run(event.id), false));
    if (!pending.length) return 0;
    const inbound = lastInbound();
    if (!inbound || now() - inbound >= WINDOW_SECONDS) {
      if (!held) log.warn('[Notifier] Jendela 24 jam tertutup; laporan ditahan sampai nomor tujuan mengirim pesan.');
      held = true;
      return 0;
    }
    held = false;
    let sent = 0;
    for (const part of reportParts(pending)) {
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

  // Pengambilan data, pratinjau, dan penyimpanan pengaturan dijalankan bergiliran.
  let chain = Promise.resolve();
  const exclusive = work => {
    const result = chain.then(work);
    chain = result.catch(() => {});
    return result;
  };

  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await exclusive(async () => {
        await collect();
        await flush();
        state.prepare('DELETE FROM events WHERE sent_at < ?').run(now() - KEEP_SECONDS);
      });
    } catch (error) {
      log.error(`[Notifier] ${error.message}`);
    } finally {
      running = false;
    }
  }

  // Isi laporan berikutnya tanpa mengirim atau menandai apa pun sebagai terkirim.
  const preview = () => exclusive(async () => {
    await collect();
    const options = settings();
    const pending = pendingEvents().filter(event => wanted(event.source, options));
    return pending.length ? reportParts(pending).map(part => part.text) : [];
  });

  // Data yang sudah masuk dibaca dengan pengaturan lama sebelum pengaturan baru berlaku.
  const apply = change => exclusive(async () => {
    await collect();
    return change();
  });

  const status = () => {
    const inbound = lastInbound();
    return {
      pending: state.prepare('SELECT COUNT(*) AS total FROM events WHERE sent_at IS NULL').get().total,
      lastSentAt: state.prepare('SELECT MAX(sent_at) AS ts FROM events').get().ts || 0,
      windowOpen: Boolean(inbound) && now() - inbound < WINDOW_SECONDS,
    };
  };

  return { collect, flush, tick, preview, apply, status, close: () => state.close() };
}

export function readConfig(env = process.env) {
  return {
    enabled: env.NOTIFY_ENABLED === '1',
    to: String(env.NOTIFY_TO || '').replace(/\D/g, ''),
    quizbDb: env.NOTIFY_QUIZB_DB || '',
    lppaiDb: env.NOTIFY_LPPAI_DB || '',
    maktabDb: env.NOTIFY_MAKTAB_DB || '',
    waDb: path.resolve('data', 'wa.db'),
    mysqlBin: env.NOTIFY_MYSQL_BIN || 'mysql',
    mysqlDefaults: env.NOTIFY_MYSQL_DEFAULTS || '',
    visitLog: env.NOTIFY_VISIT_LOG || '',
    intervalSeconds: Math.max(60, Number(env.NOTIFY_INTERVAL_SECONDS) || 300),
  };
}

export function startNotifier({ send, lastInbound, config = readConfig(), store }) {
  if (!config.enabled) return null;
  if (!config.to) {
    console.error('[Notifier] NOTIFY_TO belum diisi; notifikasi tidak dijalankan.');
    return null;
  }
  fs.mkdirSync(path.resolve('data'), { recursive: true });
  const settingsStore = store || createSettingsStore(path.resolve('data', 'report-settings.json'), defaultSettings(config));
  const notifier = createNotifier({
    statePath: path.resolve('data', 'notify.db'),
    sources: buildSources(config),
    query: createQuery(config),
    send: text => send(config.to, text),
    lastInbound: () => lastInbound(config.to),
    settings: settingsStore.get,
  });
  let timer;
  let lastRun = 0;
  // Jadwal dihitung dari putaran terakhir sehingga perubahan selang langsung berlaku.
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(run, Math.max(1000, lastRun + settingsStore.get().intervalMinutes * 60000 - Date.now()));
  };
  const run = async () => {
    lastRun = Date.now();
    await notifier.tick();
    schedule();
  };
  run();
  console.log(`[Notifier] Aktif, memeriksa tiap ${settingsStore.get().intervalMinutes} menit.`);
  return {
    preview: notifier.preview,
    status: notifier.status,
    async update(input) {
      const saved = await notifier.apply(() => settingsStore.save(input));
      schedule();
      return saved;
    },
  };
}

// Uji kering: baca tiap sumber tanpa menulis posisi, tanpa mengirim, tanpa mencetak isi data.
export async function checkSources(config = readConfig(), log = console) {
  const query = createQuery(config);
  let failed = 0;
  for (const [key, source] of Object.entries(buildSources(config))) {
    try {
      if (source.type === 'log') {
        const { size } = fs.statSync(source.path);
        const events = source.format(readLines(source.path, Math.max(0, size - 65536)).rows);
        log.log(`OK    ${key}: log terbaca, ${events.length} kunjungan terbaru`);
        continue;
      }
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
