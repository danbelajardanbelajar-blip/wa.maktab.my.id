import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Kirim } from '@kirimdev/sdk';
import { verifyWebhookSignature } from '@kirimdev/sdk/webhooks';
import {
  cancelSchedule,
  canTriggerAutoReply,
  createAutoReply,
  createSchedule,
  deleteAutoReply,
  deleteSchedule,
  getDueSchedules,
  getLastInboundTimestamp,
  getMessageById,
  getMessages,
  getSearchSession,
  importContacts,
  insertMessage,
  linkProviderMessageId,
  listActiveAutoReplies,
  listAutoReplies,
  listContacts,
  listConversations,
  listSchedules,
  markAsRead,
  markInboundReadAndGetLatestWamid,
  markScheduleFailed,
  markScheduleSent,
  recordAutoReplyHit,
  rescheduleNext,
  saveSearchSession,
  searchContacts,
  toggleAutoReply,
  toggleSchedule,
  updateAutoReply,
  updateMessageStatus,
  updateSchedule,
  upsertContact,
} from './db.js';
import { MAX_LENGTH, MIN_LENGTH, createPasswordStore } from './dashboard-password.js';
import { createSessionStore } from './dashboard-sessions.js';
import { readConfig, startNotifier } from './notifier.js';
import { CATEGORIES, SITES, createSettingsStore, defaultSettings, mergeSettings } from './report-settings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
app.set('trust proxy', 'loopback');

const KIRIM_API_KEY = process.env.KIRIM_API_KEY || '';
const KIRIM_PHONE_NUMBER_ID = process.env.KIRIM_PHONE_NUMBER_ID || '';
const KIRIM_WEBHOOK_SECRET = process.env.KIRIM_WEBHOOK_SECRET || '';
const APP_PASSWORD = process.env.APP_PASSWORD || '';

const isKirimConfigured =
  Boolean(KIRIM_API_KEY && !KIRIM_API_KEY.includes('xxx')) &&
  Boolean(KIRIM_PHONE_NUMBER_ID);

const kirim = isKirimConfigured ? new Kirim({ apiKey: KIRIM_API_KEY }) : null;
const uploadsDir = path.resolve(process.cwd(), 'data', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// --- SSE clients for real-time UI updates ---
const sseClients = new Set();

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    res.write(payload);
  }
}

setInterval(() => {
  for (const res of sseClients) {
    res.write(': ping\n\n');
  }
}, 25000).unref();

// --- Helper: extract readable text from Meta WhatsApp message object ---
function extractMessageBody(msg) {
  if (!msg) return '';
  switch (msg.type) {
    case 'text':
      return msg.text?.body || '';
    case 'image':
      return msg.image?.caption ? `[Gambar] ${msg.image.caption}` : '[Gambar]';
    case 'video':
      return msg.video?.caption ? `[Video] ${msg.video.caption}` : '[Video]';
    case 'audio':
      return '[Pesan Suara]';
    case 'document':
      return `[Dokumen] ${msg.document?.filename || ''}`.trim();
    case 'location':
      return `[Lokasi] ${msg.location?.name || `${msg.location?.latitude}, ${msg.location?.longitude}`}`;
    case 'button':
      return msg.button?.text || '[Button]';
    case 'interactive':
      return (
        msg.interactive?.button_reply?.title ||
        msg.interactive?.list_reply?.title ||
        '[Interactive]'
      );
    case 'reaction':
      return `[Reaksi] ${msg.reaction?.emoji || ''}`;
    default:
      return `[${msg.type || 'pesan'}]`;
  }
}

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  return digits;
}

const sessionCookie = 'wa_dashboard_session';
const loginAttempts = new Map();
const passwords = createPasswordStore(path.resolve('data', 'dashboard-password.json'), APP_PASSWORD);
const sessions = createSessionStore(path.resolve('data', 'dashboard-sessions.json'), passwords);

function sameOrigin(req) {
  return !req.headers.origin || req.headers.origin === `${req.protocol}://${req.get('host')}`;
}

function sessionToken(req) {
  return /(?:^|;\s*)wa_dashboard_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
}

// Membatasi tebakan password per IP; dihitung sebelum diperiksa agar permintaan serentak ikut terbatas.
function allowPasswordAttempt(req, res) {
  const now = Date.now();
  for (const [ip, attempt] of loginAttempts) if (attempt.resetAt <= now) loginAttempts.delete(ip);
  const attempt = loginAttempts.get(req.ip) || { count: 0, resetAt: now + 60000 };
  if (attempt.count >= 10 || (!loginAttempts.has(req.ip) && loginAttempts.size >= 4096)) {
    res.set('Retry-After', '60').status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi dalam satu menit.' });
    return false;
  }
  attempt.count++;
  loginAttempts.set(req.ip, attempt);
  return true;
}

function requireAuth(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (!passwords.configured()) return res.status(503).json({ error: 'Akses dashboard belum dikonfigurasi.' });
  if (!['GET', 'HEAD'].includes(req.method) && !sameOrigin(req)) return res.sendStatus(403);
  const session = sessions.get(sessionToken(req));
  if (!session) return res.status(401).json({ error: 'Masuk ke dashboard untuk melanjutkan.' });
  req.dashboardSession = session;
  return next();
}

// --- 1. Webhook endpoint (MUST use raw body BEFORE express.json) ---
app.post(
  '/api/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : '';
    let payload;

    const hasRealSecret =
      KIRIM_WEBHOOK_SECRET && !KIRIM_WEBHOOK_SECRET.includes('xxx');

    if (hasRealSecret) {
      try {
        const sigHeader = req.headers['x-kirim-signature'];
        await verifyWebhookSignature({
          rawBody,
          signatureHeader: typeof sigHeader === 'string' ? sigHeader : null,
          secrets: [KIRIM_WEBHOOK_SECRET],
          toleranceSeconds: 300,
        });
      } catch (err) {
        console.error('[Webhook] Signature verification failed:', err.message);
        return res.status(401).json({ error: 'Invalid webhook signature' });
      }
    } else {
      console.warn('[Webhook] KIRIM_WEBHOOK_SECRET belum diset; verifikasi signature dilewati.');
    }

    try {
      payload = JSON.parse(rawBody || '{}');
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }

    // Handle Kirimdev native event envelope (e.g. message.sent)
    if (payload?.type === 'message.sent' && payload?.data?.message?.id) {
      const m = payload.data.message;
      const updated = linkProviderMessageId(m.id, m.provider_id || null, m.status || 'sent');
      if (updated) {
        broadcast('message:status', {
          wa_message_id: updated.wa_message_id,
          kirim_message_id: updated.kirim_message_id,
          wa_id: updated.wa_id,
          status: updated.status,
        });
      }
    }

    // Handle Meta Cloud API envelope (X-Kirim-Source: meta)
    const entries = Array.isArray(payload.entry) ? payload.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change.value || {};
        const contactsMap = new Map();

        for (const c of value.contacts || []) {
          if (c.wa_id) {
            contactsMap.set(c.wa_id, c.profile?.name || '');
          }
        }

        // Incoming messages
        for (const msg of value.messages || []) {
          const waId = normalizePhone(msg.from);
          const timestamp = Number(msg.timestamp || Math.floor(Date.now() / 1000));
          const body = extractMessageBody(msg);
          const name = contactsMap.get(msg.from) || contactsMap.get(waId) || '';

          const mediaMime = msg.image?.mime_type || msg.document?.mime_type || msg.video?.mime_type || msg.audio?.mime_type || null;
          const mediaFilename = msg.document?.filename || null;

          const inserted = insertMessage({
            waMessageId: msg.id,
            waId,
            direction: 'in',
            type: msg.type || 'text',
            body,
            status: 'received',
            timestamp,
            rawJson: msg,
            mediaMime,
            mediaFilename,
          });

          if (inserted) {
            upsertContact({
              waId,
              name,
              lastMessage: body,
              timestamp,
              incrementUnread: true,
            });

            broadcast('message:new', {
              id: inserted,
              wa_id: waId,
              name,
              wa_message_id: msg.id,
              direction: 'in',
              type: msg.type || 'text',
              body,
              status: 'received',
              timestamp,
              media_mime: mediaMime,
              media_filename: mediaFilename,
            });

            // Jalankan auto-reply secara asinkron agar webhook tetap cepat merespons 200 OK
            void tryAutoReply({ waId, name, body });
          }
        }

        // Outgoing message status updates (sent -> delivered -> read)
        for (const st of value.statuses || []) {
          if (st.id && st.status) {
            const updated = updateMessageStatus(st.id, st.status);
            if (updated) {
              broadcast('message:status', {
                wa_message_id: updated.wa_message_id,
                kirim_message_id: updated.kirim_message_id,
                wa_id: normalizePhone(st.recipient_id) || updated.wa_id,
                status: updated.status,
              });
            }
          }
        }
      }
    }

    return res.status(200).json({ ok: true });
  }
);

// --- Standard JSON parser & static frontend ---
app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- Public outbound media endpoint (for WhatsApp Cloud API to fetch uploaded media) ---
app.get('/media/outbound/:filename', (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return res.sendStatus(400);
  }
  const filePath = path.join(uploadsDir, filename);
  if (!fs.existsSync(filePath)) {
    return res.sendStatus(404);
  }
  return res.sendFile(filePath);
});

app.post('/api/auth/session', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!passwords.configured()) return res.status(503).json({ error: 'Akses dashboard belum dikonfigurasi.' });
  if (!sameOrigin(req)) return res.sendStatus(403);
  if (!allowPasswordAttempt(req, res)) return undefined;
  try {
    if (!await passwords.verify(req.body?.password)) return res.status(401).json({ error: 'Password salah.' });
  } catch (err) {
    console.error('[Auth] Gagal memeriksa password:', err.message);
    return res.status(500).json({ error: 'Belum bisa masuk. Coba lagi.' });
  }
  loginAttempts.delete(req.ip);
  sessions.destroy(sessionToken(req));
  const { token, lifetime } = sessions.create(req.body?.remember === true);
  res.cookie(sessionCookie, token, { httpOnly: true, secure: req.secure, sameSite: 'strict', maxAge: lifetime });
  return res.json({ ok: true });
});

app.delete('/api/auth/session', requireAuth, (req, res) => {
  sessions.destroy(sessionToken(req));
  res.clearCookie(sessionCookie, { httpOnly: true, secure: req.secure, sameSite: 'strict' });
  return res.sendStatus(204);
});

// 400 dipakai untuk password lama yang salah; 401 berarti sesi berakhir.
app.post('/api/auth/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < MIN_LENGTH || newPassword.length > MAX_LENGTH) {
    return res.status(400).json({ error: `Password baru harus ${MIN_LENGTH} sampai ${MAX_LENGTH} karakter.` });
  }
  if (newPassword === currentPassword) return res.status(400).json({ error: 'Password baru harus berbeda dari yang lama.' });
  if (!allowPasswordAttempt(req, res)) return undefined;
  try {
    if (!await passwords.verify(currentPassword)) return res.status(400).json({ error: 'Password saat ini salah.' });
    await passwords.set(newPassword);
  } catch (err) {
    console.error('[Auth] Gagal mengganti password:', err.message);
    return res.status(500).json({ error: 'Password gagal disimpan.' });
  }
  loginAttempts.delete(req.ip);
  // Perangkat lain harus masuk ulang dengan password baru.
  sessions.keepOnly(sessionToken(req));
  return res.json({ ok: true });
});

app.get('/password', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'password.html'));
});

app.get('/scheduler', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'scheduler.html'));
});

app.get('/autoreply', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'autoreply.html'));
});

app.get('/report', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'report.html'));
});

// --- Pengaturan Laporan WhatsApp ---
const notifyConfig = readConfig();
const reportSettings = createSettingsStore(path.resolve('data', 'report-settings.json'), defaultSettings(notifyConfig));
let notifier = null;

app.get('/api/report', requireAuth, (_req, res) => {
  res.json({
    settings: reportSettings.get(),
    categories: CATEGORIES.map(([key, , title]) => ({ key, label: title })),
    sites: SITES.map(([key, label]) => ({ key, label })),
    recipient: notifyConfig.to,
    status: notifier ? { running: true, ...notifier.status() } : { running: false },
  });
});

app.put('/api/report', requireAuth, async (req, res) => {
  try {
    mergeSettings(reportSettings.get(), req.body);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  try {
    const settings = await (notifier ? notifier.update(req.body) : reportSettings.save(req.body));
    return res.json({ settings });
  } catch (err) {
    console.error('[Laporan] Gagal menyimpan:', err.message);
    return res.status(500).json({ error: 'Pengaturan gagal disimpan.' });
  }
});

app.post('/api/report/preview', requireAuth, async (_req, res) => {
  if (!notifier) return res.status(409).json({ error: 'Pengirim laporan tidak berjalan di server ini.' });
  try {
    return res.json({ parts: await notifier.preview() });
  } catch (err) {
    console.error('[Laporan] Gagal membuat pratinjau:', err.message);
    return res.status(500).json({ error: 'Pratinjau gagal dibuat.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    kirimConfigured: isKirimConfigured,
    authRequired: true,
  });
});

app.get('/api/events', requireAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write('retry: 3000\n\n');

  sseClients.add(res);
  const session = req.dashboardSession;
  session.streams.add(res);
  // Batas atas mengikuti nilai terbesar yang diterima setTimeout (sekitar 24 hari).
  const expiry = setTimeout(() => res.end(), Math.min(2147483647, Math.max(1, session.expiresAt - Date.now())));
  expiry.unref();
  res.on('close', () => {
    clearTimeout(expiry);
    session.streams.delete(res);
    sseClients.delete(res);
  });
});

app.get('/api/conversations', requireAuth, (_req, res) => {
  res.json({ conversations: listConversations() });
});

app.get('/api/contacts', requireAuth, (req, res) => {
  if (typeof req.query.q !== 'string') return res.json({ contacts: listContacts() });
  const query = req.query.q.trim().slice(0, 120);
  const phone = /^[+\d\s().-]+$/.test(query) ? normalizePhone(query) : '';
  res.json({ contacts: searchContacts(query, phone) });
});

app.post('/api/contacts/import', requireAuth, (req, res) => {
  const rawList = Array.isArray(req.body?.contacts) ? req.body.contacts : [];
  if (rawList.length === 0) {
    return res.status(400).json({ error: 'Daftar kontak kosong' });
  }

  const normalized = [];
  const seen = new Set();
  for (const item of rawList) {
    const waId = normalizePhone(item?.phone || item?.wa_id);
    if (!waId || waId.length < 8 || seen.has(waId)) continue;
    seen.add(waId);
    normalized.push({
      waId,
      name: String(item?.name || '').trim().slice(0, 120),
    });
  }

  const imported = importContacts(normalized);
  return res.json({ ok: true, imported });
});

app.get('/api/messages/:waId', requireAuth, (req, res) => {
  const waId = normalizePhone(req.params.waId);
  let before;
  if (req.query.before !== undefined) {
    const parts = typeof req.query.before === 'string' && /^(\d+):(\d+)$/.exec(req.query.before);
    if (!parts || !Number.isSafeInteger(Number(parts[1])) || !Number.isSafeInteger(Number(parts[2])) || Number(parts[2]) < 1) {
      return res.status(400).json({ error: 'Penunjuk halaman pesan tidak valid.' });
    }
    before = { timestamp: Number(parts[1]), id: Number(parts[2]) };
  }
  return res.json(getMessages(waId, before));
});

app.post('/api/messages/:waId/read', requireAuth, (req, res) => {
  const waId = normalizePhone(req.params.waId);
  const throughId = req.body?.throughId;
  if (!waId || !Number.isSafeInteger(throughId) || throughId < 1) return res.status(400).json({ error: 'Batas pesan tidak valid.' });
  markAsRead(waId, throughId);
  const latestWamid = markInboundReadAndGetLatestWamid(waId, throughId);
  if (kirim && latestWamid && !latestWamid.startsWith('local_')) {
    const phone = kirim.phoneNumbers(KIRIM_PHONE_NUMBER_ID);
    void phone.messages.markAsRead(latestWamid).catch((err) => {
      console.error('[Read Receipt] Error:', err?.message || err);
    });
  }
  return res.sendStatus(204);
});

app.get('/api/messages/:id/media', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: 'ID pesan tidak valid.' });
  }
  const msg = getMessageById(id);
  if (!msg) {
    return res.status(404).json({ error: 'Pesan tidak ditemukan.' });
  }
  if (msg.media_url) {
    if (msg.media_url.startsWith('/media/outbound/')) {
      const filename = path.basename(msg.media_url);
      const filePath = path.join(uploadsDir, filename);
      if (fs.existsSync(filePath)) return res.sendFile(filePath);
    }
    if (/^https?:\/\//i.test(msg.media_url)) {
      return res.redirect(msg.media_url);
    }
  }
  const remoteId = msg.kirim_message_id || msg.wa_message_id;
  if (!kirim || !remoteId || remoteId.startsWith('local_')) {
    return res.status(404).json({ error: 'Media tidak tersedia.' });
  }
  try {
    const phone = kirim.phoneNumbers(KIRIM_PHONE_NUMBER_ID);
    const media = await phone.messages.media(remoteId);
    if (!media?.url) return res.status(404).json({ error: 'URL media tidak ditemukan.' });
    return res.redirect(media.url);
  } catch (err) {
    console.error('[Media Proxy] Error:', err?.message || err);
    return res.status(502).json({ error: 'Gagal mengambil media.' });
  }
});

async function sendWhatsAppText(to, text) {
  if (!kirim) {
    throw new Error('KIRIM_API_KEY atau KIRIM_PHONE_NUMBER_ID belum dikonfigurasi di .env');
  }
  const phone = kirim.phoneNumbers(KIRIM_PHONE_NUMBER_ID);
  const result = await phone.messages.send({
    messaging_product: 'whatsapp',
    to: `+${to}`,
    type: 'text',
    text: { body: text },
  });

  const kirimMessageId = result?.id || null;
  const waMessageId = result?.message_id || kirimMessageId || `local_${Date.now()}`;
  const status = result?.status || 'sent';
  const timestamp = Math.floor(Date.now() / 1000);

  const id = insertMessage({
    waMessageId,
    kirimMessageId,
    waId: to,
    direction: 'out',
    type: 'text',
    body: text,
    status,
    timestamp,
    rawJson: result,
  });

  upsertContact({
    waId: to,
    lastMessage: text,
    timestamp,
    incrementUnread: false,
  });

  const payload = {
    id,
    wa_id: to,
    wa_message_id: waMessageId,
    kirim_message_id: kirimMessageId,
    direction: 'out',
    type: 'text',
    body: text,
    status,
    timestamp,
  };
  broadcast('message:new', payload);
  return payload;
}

const IMAGE_MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const BLOCKED_DOC_EXT = new Set([
  '.html', '.htm', '.js', '.mjs', '.cjs', '.svg', '.exe', '.bat', '.cmd', '.sh', '.php', '.ps1', '.vbs',
]);

function sanitizeFilename(name, fallback = 'file') {
  const base = path.basename(String(name || '')).replace(/[^\w.\- ]+/g, '_').trim();
  return base || fallback;
}

function getPublicBaseUrl(req) {
  const configured = String(process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  return `${req.protocol}://${req.get('host')}`;
}

async function sendWhatsAppMedia({ to, type, link, caption = '', filename = '', mimeType = null, localMediaUrl = null }) {
  if (!kirim) {
    throw new Error('KIRIM_API_KEY atau KIRIM_PHONE_NUMBER_ID belum dikonfigurasi di .env');
  }
  const phone = kirim.phoneNumbers(KIRIM_PHONE_NUMBER_ID);
  const cleanCaption = String(caption || '').trim();
  const cleanFilename = sanitizeFilename(filename, type === 'image' ? 'image.jpg' : 'document');

  const sendPayload = type === 'image'
    ? {
        messaging_product: 'whatsapp',
        to: `+${to}`,
        type: 'image',
        image: {
          link,
          ...(cleanCaption ? { caption: cleanCaption } : {}),
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: `+${to}`,
        type: 'document',
        document: {
          link,
          filename: cleanFilename,
          ...(cleanCaption ? { caption: cleanCaption } : {}),
        },
      };

  const result = await phone.messages.send(sendPayload);
  const kirimMessageId = result?.id || null;
  const waMessageId = result?.message_id || kirimMessageId || `local_${Date.now()}`;
  const status = result?.status || 'sent';
  const timestamp = Math.floor(Date.now() / 1000);

  const body = type === 'image'
    ? (cleanCaption ? `[Gambar] ${cleanCaption}` : '[Gambar]')
    : (cleanCaption ? `[Dokumen] ${cleanFilename} - ${cleanCaption}` : `[Dokumen] ${cleanFilename}`);

  const storedMediaUrl = localMediaUrl || link;
  const id = insertMessage({
    waMessageId,
    kirimMessageId,
    waId: to,
    direction: 'out',
    type,
    body,
    status,
    timestamp,
    rawJson: result,
    mediaUrl: storedMediaUrl,
    mediaMime: mimeType,
    mediaFilename: cleanFilename,
  });

  upsertContact({
    waId: to,
    lastMessage: body,
    timestamp,
    incrementUnread: false,
  });

  const payload = {
    id,
    wa_id: to,
    wa_message_id: waMessageId,
    kirim_message_id: kirimMessageId,
    direction: 'out',
    type,
    body,
    status,
    timestamp,
    media_url: storedMediaUrl,
    media_mime: mimeType,
    media_filename: cleanFilename,
  };
  broadcast('message:new', payload);
  return payload;
}

app.post('/api/messages/send-media', requireAuth, async (req, res) => {
  const to = normalizePhone(req.body?.to);
  const type = req.body?.type;
  const caption = String(req.body?.caption || '').trim().slice(0, 1024);
  const rawUrl = String(req.body?.url || '').trim();
  const dataBase64 = String(req.body?.dataBase64 || '').trim();
  const mimeType = String(req.body?.mimeType || '').toLowerCase().split(';')[0].trim();
  const rawFilename = String(req.body?.filename || '').trim();

  if (!to) {
    return res.status(400).json({ error: 'Nomor tujuan wajib diisi.' });
  }
  if (type !== 'image' && type !== 'document') {
    return res.status(400).json({ error: 'Tipe media harus image atau document.' });
  }
  if (!kirim) {
    return res.status(503).json({
      error: 'KIRIM_API_KEY atau KIRIM_PHONE_NUMBER_ID belum dikonfigurasi di .env',
    });
  }

  let link = '';
  let localMediaUrl = null;
  let finalFilename = sanitizeFilename(rawFilename, type === 'image' ? 'image.jpg' : 'document');

  if (dataBase64) {
    const cleanedB64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanedB64, 'base64');
    if (!buffer.length) {
      return res.status(400).json({ error: 'File kosong atau tidak valid.' });
    }
    const maxBytes = type === 'image' ? 5 * 1024 * 1024 : 16 * 1024 * 1024;
    if (buffer.length > maxBytes) {
      return res.status(400).json({
        error: type === 'image' ? 'Ukuran foto maksimal 5 MB.' : 'Ukuran dokumen maksimal 16 MB.',
      });
    }

    let ext = path.extname(finalFilename).toLowerCase();
    if (type === 'image') {
      const mimeExt = IMAGE_MIME_EXT[mimeType];
      if (!mimeExt && !['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
        return res.status(400).json({ error: 'Format foto harus JPG, PNG, atau WEBP.' });
      }
      ext = mimeExt || ext;
      if (!path.extname(finalFilename)) finalFilename += ext;
    } else {
      if (BLOCKED_DOC_EXT.has(ext)) {
        return res.status(400).json({ error: 'Jenis file dokumen ini tidak diizinkan.' });
      }
      if (!ext) ext = '.bin';
    }

    const storedName = `${crypto.randomUUID()}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, storedName), buffer);
    localMediaUrl = `/media/outbound/${storedName}`;
    link = `${getPublicBaseUrl(req)}${localMediaUrl}`;
  } else if (rawUrl) {
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).json({ error: 'URL media tidak valid.' });
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return res.status(400).json({ error: 'URL media harus menggunakan http atau https.' });
    }
    link = parsed.toString();
  } else {
    return res.status(400).json({ error: 'Pilih file atau masukkan URL media terlebih dahulu.' });
  }

  try {
    const payload = await sendWhatsAppMedia({
      to,
      type,
      link,
      caption,
      filename: finalFilename,
      mimeType: mimeType || null,
      localMediaUrl,
    });
    return res.json({ ok: true, message: payload });
  } catch (err) {
    console.error('[Send Media] Error:', err);
    return res.status(500).json({
      error: err?.message || 'Gagal mengirim media via Kirimdev',
    });
  }
});

app.post('/api/messages/send', requireAuth, async (req, res) => {
  const to = normalizePhone(req.body?.to);
  const text = String(req.body?.text || '').trim();

  if (!to || !text) {
    return res.status(400).json({ error: 'Nomor tujuan dan pesan wajib diisi' });
  }
  if (!kirim) {
    return res.status(503).json({
      error: 'KIRIM_API_KEY atau KIRIM_PHONE_NUMBER_ID belum dikonfigurasi di .env',
    });
  }

  try {
    const payload = await sendWhatsAppText(to, text);
    return res.json({ ok: true, message: payload });
  } catch (err) {
    console.error('[Send Message] Error:', err);
    return res.status(500).json({
      error: err?.message || 'Gagal mengirim pesan via Kirimdev',
    });
  }
});

// --- Message Scheduler API ---
app.get('/api/schedules', requireAuth, (req, res) => {
  res.json(listSchedules({ page: req.query.page, limit: req.query.limit }));
});

const VALID_REPEAT_TYPES = new Set(['none', 'hourly', 'daily', 'weekly', 'monthly']);

function computeNextSchedule(baseUnixSec, repeatType) {
  const nowSec = Math.floor(Date.now() / 1000);
  const d = new Date(baseUnixSec * 1000);
  const advance = () => {
    if (repeatType === 'hourly') d.setHours(d.getHours() + 1);
    else if (repeatType === 'daily') d.setDate(d.getDate() + 1);
    else if (repeatType === 'weekly') d.setDate(d.getDate() + 7);
    else if (repeatType === 'monthly') d.setMonth(d.getMonth() + 1);
  };
  advance();
  // Jika server sempat mati, majukan hingga jadwal berikutnya berada di masa depan
  while (Math.floor(d.getTime() / 1000) <= nowSec) {
    advance();
  }
  return Math.floor(d.getTime() / 1000);
}

function parseScheduleInput(body) {
  const to = normalizePhone(body?.to);
  const text = String(body?.text || '').trim();
  const scheduledAt = Number(body?.scheduledAt);
  const repeatType = String(body?.repeatType || 'none');

  if (!to || !text) return { error: 'Nomor tujuan dan pesan wajib diisi' };
  if (!Number.isFinite(scheduledAt) || scheduledAt <= 0) return { error: 'Waktu jadwal tidak valid' };
  if (!VALID_REPEAT_TYPES.has(repeatType)) return { error: 'Tipe ripitasi tidak valid' };
  return { to, text, scheduledAt, repeatType };
}

app.post('/api/schedules', requireAuth, (req, res) => {
  const parsed = parseScheduleInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const schedule = createSchedule({
    waId: parsed.to,
    body: parsed.text,
    scheduledAt: parsed.scheduledAt,
    repeatType: parsed.repeatType,
  });
  broadcast('schedule:updated', schedule);
  return res.status(201).json({ ok: true, schedule });
});

app.put('/api/schedules/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID jadwal tidak valid' });
  }
  const parsed = parseScheduleInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const updated = updateSchedule(id, {
    waId: parsed.to,
    body: parsed.text,
    scheduledAt: parsed.scheduledAt,
    repeatType: parsed.repeatType,
  });
  if (!updated) {
    return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
  }
  broadcast('schedule:updated', { id, status: 'pending' });
  return res.json({ ok: true });
});

app.post('/api/schedules/:id/cancel', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID jadwal tidak valid' });
  }
  const cancelled = cancelSchedule(id);
  if (!cancelled) {
    return res.status(404).json({ error: 'Jadwal tidak ditemukan atau sudah diproses' });
  }
  broadcast('schedule:updated', { id, status: 'cancelled' });
  return res.json({ ok: true });
});

app.patch('/api/schedules/:id/toggle', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID jadwal tidak valid' });
  }
  const ok = toggleSchedule(id);
  if (!ok) {
    return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
  }
  broadcast('schedule:updated', { id });
  return res.json({ ok: true });
});

app.delete('/api/schedules/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID jadwal tidak valid' });
  }
  const deleted = deleteSchedule(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
  }
  broadcast('schedule:updated', { id, deleted: true });
  return res.json({ ok: true });
});

let isProcessingSchedules = false;
async function processScheduledMessages() {
  if (isProcessingSchedules || !kirim) return;
  isProcessingSchedules = true;
  try {
    const due = getDueSchedules();
    for (const item of due) {
      try {
        await sendWhatsAppText(item.wa_id, item.body);
        if (item.repeat_type && item.repeat_type !== 'none') {
          const nextScheduledAt = computeNextSchedule(item.scheduled_at, item.repeat_type);
          rescheduleNext(item.id, nextScheduledAt);
          broadcast('schedule:updated', {
            id: item.id,
            status: 'pending',
            scheduled_at: nextScheduledAt,
          });
        } else {
          markScheduleSent(item.id);
          broadcast('schedule:updated', { id: item.id, status: 'sent' });
        }
      } catch (err) {
        console.error(`[Scheduler] Gagal kirim jadwal #${item.id}:`, err.message);
        markScheduleFailed(item.id, err.message);
        broadcast('schedule:updated', { id: item.id, status: 'failed', error: err.message });
      }
    }
  } finally {
    isProcessingSchedules = false;
  }
}

setInterval(processScheduledMessages, 10000).unref();

// --- Auto-Reply Engine & API ---
const MAKTABAH_API_URL = (process.env.MAKTABAH_API_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const VALID_MATCH_TYPES = new Set(['exact', 'contains', 'starts_with', 'regex', 'fallback']);
const VALID_ACTION_TYPES = new Set(['static', 'maktabah_ai', 'maktabah_search', 'maktabah_title', 'maktabah_pdf']);

function matchAutoReplyRule(rules, text) {
  const normalized = String(text || '').trim().toLowerCase();
  if (!normalized) return null;

  for (const rule of rules) {
    if (rule.match_type === 'fallback') {
      return rule;
    }
    const rawKw = String(rule.keyword || '').trim();
    if (!rawKw) continue;

    if (rule.match_type === 'regex') {
      try {
        const re = new RegExp(rawKw, 'i');
        if (re.test(text)) return rule;
      } catch {
        continue;
      }
      continue;
    }

    const keywords = rawKw
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    for (const kw of keywords) {
      if (rule.match_type === 'exact' && normalized === kw) return rule;
      if (rule.match_type === 'contains' && normalized.includes(kw)) return rule;
      if (rule.match_type === 'starts_with' && normalized.startsWith(kw)) return rule;
    }
  }
  return null;
}

function extractQueryForRule(rule, text) {
  const raw = String(text || '').trim();
  if (rule.match_type === 'starts_with') {
    const lower = raw.toLowerCase();
    const keywords = String(rule.keyword || '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    for (const kw of keywords) {
      if (lower.startsWith(kw)) {
        const stripped = raw.slice(kw.length).replace(/^[\s:,-]+/, '').trim();
        return stripped || raw;
      }
    }
  }
  return raw;
}

function createConcurrencyLimiter(maxConcurrent, maxQueue) {
  let active = 0;
  const queue = [];

  const next = () => {
    if (active >= maxConcurrent || queue.length === 0) return;
    const { fn, resolve, reject } = queue.shift();
    active++;
    Promise.resolve()
      .then(fn)
      .then(resolve, reject)
      .finally(() => {
        active--;
        next();
      });
  };

  return {
    run(fn) {
      if (active >= maxConcurrent && queue.length >= maxQueue) {
        const err = new Error('Antrean sedang penuh');
        err.code = 'QUEUE_FULL';
        return Promise.reject(err);
      }
      return new Promise((resolve, reject) => {
        queue.push({ fn, resolve, reject });
        next();
      });
    },
  };
}

const aiLimiter = createConcurrencyLimiter(1, 8);
const searchLimiter = createConcurrencyLimiter(2, 16);

const STOPWORDS_ID = new Set([
  'apa', 'apakah', 'bagaimana', 'bagaimanakah', 'mengapa', 'kenapa', 'siapa', 'kapan', 'dimana',
  'hukum', 'hukumnya', 'tentang', 'mengenai', 'adalah', 'yang', 'di', 'ke', 'dari', 'pada',
  'untuk', 'bagi', 'dengan', 'atau', 'dan', 'jika', 'kalau', 'bila', 'ketika', 'saat',
  'tolong', 'jelaskan', 'sebutkan', 'terangkan', 'maksud', 'pengertian', 'dalil', 'dalilnya',
]);

function extractShortKeywords(text) {
  const words = String(text || '')
    .replace(/[?!.,:;"'()\[\]]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOPWORDS_ID.has(w.toLowerCase()));
  return (words.length ? words : String(text || '').trim().split(/\s+/)).slice(0, 4).join(' ');
}

async function queryMaktabahAI(query) {
  return aiLimiter.run(async () => {
    const res = await fetch(`${MAKTABAH_API_URL}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: query }),
      signal: AbortSignal.timeout(60000),
    });
    const data = await res.json().catch(error => {
      error.status = res.status;
      throw error;
    });
    if (!res.ok || data?.status === 'error') {
      const err = new Error(data?.message || `Maktabah AI error (${res.status})`);
      err.status = res.ok && Number.isInteger(data?.httpStatus) ? data.httpStatus : res.status;
      err.code = data?.code;
      throw err;
    }
    let out = String(data?.answer || '').trim();
    const refs = Array.isArray(data?.references) ? data.references.slice(0, 5) : [];
    if (refs.length > 0) {
      out += '\n\n📚 *Sumber Kitab (maktab.my.id):*';
      refs.forEach((r, idx) => {
        const title = r.title || `Kitab #${r.bkid || ''}`;
        const loc = [r.juz ? `Juz ${r.juz}` : '', r.page ? `Hal. ${r.page}` : ''].filter(Boolean).join(', ');
        const link = r.bkid
          ? `https://maktab.my.id/#/read/${r.bkid}${r.pageId != null ? `/${r.pageId}` : ''}`
          : '';
        out += `\n${idx + 1}. ${title}${loc ? ` (${loc})` : ''}${link ? `\n   🔗 ${link}` : ''}`;
      });
    }
    return out;
  });
}

function formatPaginationFooter(page, total, limit = 5) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (page < totalPages) {
    return `\n📄 Halaman ${page}/${totalPages} — ketik angka *${page + 1}* (atau angka halaman lain) untuk lanjut.`;
  }
  return `\n📄 Halaman ${page}/${totalPages} (halaman terakhir).`;
}

async function queryMaktabahSearch(query, page = 1) {
  return searchLimiter.run(async () => {
    const limit = 5;
    const url = `${MAKTABAH_API_URL}/api/search?q=${encodeURIComponent(query)}&limit=${limit}&page=${page}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || `Maktabah Search error (${res.status})`);
    }
    const results = Array.isArray(data?.results) ? data.results : [];
    if (results.length === 0) return '';

    const total = Number(data.total || results.length);
    const startNum = (page - 1) * limit;
    const lines = [`🔍 *Hasil Pencarian "${query}"* (${total} temuan):`];
    results.forEach((r, idx) => {
      const snippet = String(r.snippet || '')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 140);
      const link = r.book_id
        ? `https://maktab.my.id/#/read/${r.book_id}${r.page_id != null ? `/${r.page_id}` : ''}`
        : '';
      lines.push(
        `\n*${startNum + idx + 1}. ${r.book_name || 'Kitab'}* (Juz ${r.part || 1}, Hal. ${r.page || r.page_id})\n${snippet}...${link ? `\n🔗 ${link}` : ''}`
      );
    });
    lines.push(formatPaginationFooter(page, total, limit));
    lines.push(`Selengkapnya: https://maktab.my.id/?q=${encodeURIComponent(query)}`);
    return lines.join('\n');
  });
}

async function queryMaktabahTitles(query, page = 1) {
  return searchLimiter.run(async () => {
    const limit = 5;
    const url = `${MAKTABAH_API_URL}/api/search_titles?q=${encodeURIComponent(query)}&limit=${limit}&page=${page}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || `Maktabah Title Search error (${res.status})`);
    }
    const items = Array.isArray(data?.data) ? data.data : [];
    if (items.length === 0) return '';

    const total = Number(data.total || items.length);
    const startNum = (page - 1) * limit;
    const lines = [`📚 *Hasil Judul Kitab "${query}"* (${total} kitab):`];
    items.forEach((b, idx) => {
      const meta = [b.author_name, b.category_name].filter(Boolean).join(' • ');
      const link = b.bkid ? `https://maktab.my.id/#/read/${b.bkid}` : '';
      lines.push(
        `\n*${startNum + idx + 1}. ${b.bk || 'Kitab'}*${meta ? `\n${meta}` : ''}${link ? `\n🔗 ${link}` : ''}`
      );
    });
    lines.push(formatPaginationFooter(page, total, limit));
    return lines.join('\n');
  });
}

async function queryMaktabahPdf(query, page = 1) {
  const limit = 5;
  const [schRes, arcRes] = await Promise.allSettled([
    fetch(`${MAKTABAH_API_URL}/api/search_scholarium?q=${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(15000),
    }).then((r) => (r.ok ? r.json() : null)),
    fetch(`${MAKTABAH_API_URL}/api/search_archive?q=${encodeURIComponent(query)}&page=${page}`, {
      signal: AbortSignal.timeout(15000),
    }).then((r) => (r.ok ? r.json() : null)),
  ]);

  const combined = [];
  if (page === 1) {
    const schData = schRes.status === 'fulfilled' ? schRes.value : null;
    const schItems = Array.isArray(schData?.results)
      ? schData.results
      : Array.isArray(schData)
        ? schData
        : [];
    for (const s of schItems) {
      if (s?.link) {
        combined.push({
          title: s.name || s.title || 'PDF Scholarium',
          source: 'Scholarium',
          meta: '',
          link: s.link,
        });
      }
    }
  }

  const arcData = arcRes.status === 'fulfilled' ? arcRes.value : null;
  const arcDocs = Array.isArray(arcData?.response?.docs) ? arcData.response.docs : [];
  for (const d of arcDocs) {
    if (d?.identifier) {
      const creator = Array.isArray(d.creator) ? d.creator.join(', ') : d.creator || '';
      const year = d.date ? String(d.date).slice(0, 4) : '';
      combined.push({
        title: d.title || d.identifier,
        source: 'Archive.org',
        meta: [creator, year].filter(Boolean).join(' • '),
        link: `https://archive.org/details/${d.identifier}`,
      });
    }
  }

  const offset = (page - 1) * limit;
  const pageItems = combined.length > limit ? combined.slice(offset, offset + limit) : (page === 1 ? combined.slice(0, limit) : combined.slice(offset, offset + limit));
  if (pageItems.length === 0) return '';

  const totalFound = arcData?.response?.numFound || combined.length;
  const lines = [`📄 *Hasil Pencarian PDF "${query}"* (${totalFound} temuan):`];
  pageItems.forEach((p, idx) => {
    lines.push(
      `\n*${offset + idx + 1}. ${p.title}* [${p.source}]${p.meta ? `\n${p.meta}` : ''}\n🔗 ${p.link}`
    );
  });
  lines.push(formatPaginationFooter(page, totalFound, limit));
  return lines.join('\n');
}

function renderReplyTemplate(template, { name, waId }) {
  return String(template || '')
    .replace(/\{name\}/gi, name || 'Kak')
    .replace(/\{phone\}/gi, `+${waId}`);
}

async function resolveAutoReplyText(rule, { name, waId, body }) {
  const action = rule.action_type || 'static';
  let resultText = '';
  if (action === 'maktabah_ai') {
    const q = extractQueryForRule(rule, body);
    try {
      const aiText = await queryMaktabahAI(q);
      resultText = aiText || renderReplyTemplate(rule.reply_text || 'Maaf, jawaban belum ditemukan di Maktabah.', { name, waId });
    } catch (aiErr) {
      const isBusyOrTimeout =
        aiErr.name === 'TimeoutError' ||
        aiErr.name === 'AbortError' ||
        ['QUEUE_FULL', 'DATABASE_BUSY', 'AI_SEARCH_TIMEOUT'].includes(aiErr.code) ||
        aiErr.status === 429 ||
        aiErr.status >= 500;
      if (isBusyOrTimeout) {
        console.warn('[AutoReply] Maktabah AI sibuk/timeout:', aiErr.message);
        resultText =
          'Maaf, layanan Tanya AI maktab.my.id sedang sibuk atau melewati batas waktu. Silakan coba beberapa saat lagi, atau gunakan perintah `cari <kata kunci singkat>`.';
      } else {
        const shortQ = extractShortKeywords(q);
        console.warn('[AutoReply] Maktabah AI fallback ke Search:', aiErr.message, '| q:', shortQ);
        const searchText = shortQ ? await queryMaktabahSearch(shortQ, 1) : '';
        if (searchText && waId) saveSearchSession({ waId, actionType: 'maktabah_search', query: shortQ });
        resultText = searchText || renderReplyTemplate(rule.reply_text || 'Maaf, jawaban belum ditemukan di Maktabah.', { name, waId });
      }
    }
  } else if (action === 'maktabah_search') {
    const q = extractQueryForRule(rule, body);
    const searchText = await queryMaktabahSearch(q, 1);
    if (searchText && waId) saveSearchSession({ waId, actionType: 'maktabah_search', query: q });
    resultText = searchText || renderReplyTemplate(rule.reply_text || `Tidak ditemukan hasil untuk "${q}" di maktab.my.id.`, { name, waId });
  } else if (action === 'maktabah_title') {
    const q = extractQueryForRule(rule, body);
    const titleText = await queryMaktabahTitles(q, 1);
    if (titleText && waId) saveSearchSession({ waId, actionType: 'maktabah_title', query: q });
    resultText = titleText || renderReplyTemplate(rule.reply_text || `Tidak ditemukan judul kitab untuk "${q}" di maktab.my.id.`, { name, waId });
  } else if (action === 'maktabah_pdf') {
    const q = extractQueryForRule(rule, body);
    const pdfText = await queryMaktabahPdf(q, 1);
    if (pdfText && waId) saveSearchSession({ waId, actionType: 'maktabah_pdf', query: q });
    resultText = pdfText || renderReplyTemplate(rule.reply_text || `Tidak ditemukan file PDF untuk "${q}".`, { name, waId });
  } else {
    resultText = renderReplyTemplate(rule.reply_text, { name, waId });
  }

  // Batas aman pesan teks WhatsApp Cloud API adalah 4096 karakter
  if (resultText.length > 3900) {
    resultText = resultText.slice(0, 3900) + '\n\n...(selengkapnya di https://maktab.my.id)';
  }
  return resultText;
}

async function resolveNumericPagination(waId, body) {
  const trimmed = String(body || '').trim();
  if (!/^\d{1,3}$/.test(trimmed)) return null;
  const page = Number(trimmed);
  if (page < 1) return null;

  const session = getSearchSession(waId);
  if (!session) return null;

  let text = '';
  if (session.action_type === 'maktabah_search') {
    text = await queryMaktabahSearch(session.query, page);
  } else if (session.action_type === 'maktabah_title') {
    text = await queryMaktabahTitles(session.query, page);
  } else if (session.action_type === 'maktabah_pdf') {
    text = await queryMaktabahPdf(session.query, page);
  } else {
    return null;
  }

  return {
    session,
    replyText: text || `Tidak ada hasil lagi untuk "${session.query}" pada halaman ${page}.`,
  };
}

async function tryAutoReply({ waId, name, body }) {
  if (!kirim || !body) return;
  try {
    let replyText = '';
    let matchedRule = null;

    try {
      const paged = await resolveNumericPagination(waId, body);
      if (paged) {
        replyText = paged.replyText;
      } else {
        const rules = listActiveAutoReplies();
        matchedRule = matchAutoReplyRule(rules, body);
        if (!matchedRule) return;
        if (!canTriggerAutoReply(matchedRule.id, waId, matchedRule.cooldown_minutes)) return;
        replyText = await resolveAutoReplyText(matchedRule, { name, waId, body });
      }
    } catch (lookupErr) {
      console.error('[AutoReply] Lookup Error:', lookupErr.message);
      replyText =
        'Maaf, layanan maktab.my.id sedang sibuk atau lambat merespons. Silakan coba beberapa saat lagi, atau kunjungi https://maktab.my.id';
    }

    if (!replyText) return;
    await sendWhatsAppText(waId, replyText);
    if (matchedRule) {
      recordAutoReplyHit(matchedRule.id, waId);
      broadcast('autoreply:updated', { id: matchedRule.id });
    }
  } catch (err) {
    console.error('[AutoReply] Error:', err.message);
  }
}

function parseAutoReplyInput(body) {
  const name = String(body?.name || '').trim();
  const matchType = String(body?.matchType || 'contains');
  const actionType = String(body?.actionType || 'static');
  const keyword = String(body?.keyword || '').trim();
  const replyText = String(body?.replyText || '').trim();
  const priority = Number(body?.priority ?? 10);
  const cooldownMinutes = Number(body?.cooldownMinutes ?? 0);
  const isActive = body?.isActive !== false;

  if (!name) return { error: 'Nama rule wajib diisi' };
  if (!VALID_MATCH_TYPES.has(matchType)) return { error: 'Tipe pencocokan tidak valid' };
  if (!VALID_ACTION_TYPES.has(actionType)) return { error: 'Tipe aksi balasan tidak valid' };
  if (actionType === 'static' && !replyText) return { error: 'Isi balasan wajib diisi untuk balasan teks statis' };
  if (matchType !== 'fallback' && !keyword) {
    return { error: 'Kata kunci wajib diisi (kecuali tipe Fallback)' };
  }
  if (matchType === 'regex') {
    try {
      new RegExp(keyword, 'i');
    } catch {
      return { error: 'Pola Regex tidak valid' };
    }
  }
  return { name, matchType, actionType, keyword, replyText, priority, cooldownMinutes, isActive };
}

app.get('/api/autoreplies', requireAuth, (_req, res) => {
  res.json({ rules: listAutoReplies() });
});

app.post('/api/autoreplies', requireAuth, (req, res) => {
  const parsed = parseAutoReplyInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const rule = createAutoReply(parsed);
  broadcast('autoreply:updated', rule);
  return res.status(201).json({ ok: true, rule });
});

app.put('/api/autoreplies/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID rule tidak valid' });
  const parsed = parseAutoReplyInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const updated = updateAutoReply(id, parsed);
  if (!updated) return res.status(404).json({ error: 'Rule tidak ditemukan' });
  broadcast('autoreply:updated', { id });
  return res.json({ ok: true });
});

app.patch('/api/autoreplies/:id/toggle', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID rule tidak valid' });
  const ok = toggleAutoReply(id);
  if (!ok) return res.status(404).json({ error: 'Rule tidak ditemukan' });
  broadcast('autoreply:updated', { id });
  return res.json({ ok: true });
});

app.delete('/api/autoreplies/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID rule tidak valid' });
  const ok = deleteAutoReply(id);
  if (!ok) return res.status(404).json({ error: 'Rule tidak ditemukan' });
  broadcast('autoreply:updated', { id, deleted: true });
  return res.json({ ok: true });
});

app.post('/api/autoreplies/test', requireAuth, async (req, res) => {
  const text = String(req.body?.text || '').trim();
  const name = String(req.body?.name || 'Budi').trim();
  const waId = '6281234567890';
  if (!text) return res.status(400).json({ error: 'Pesan simulasi wajib diisi' });

  try {
    const paged = await resolveNumericPagination(waId, text);
    if (paged) {
      return res.json({
        matched: { name: `Paginasi (${paged.session.query})`, match_type: 'pagination', action_type: paged.session.action_type },
        previewReply: paged.replyText,
      });
    }

    const rules = listActiveAutoReplies();
    const matched = matchAutoReplyRule(rules, text);
    if (!matched) return res.json({ matched: null, previewReply: null });

    const previewReply = await resolveAutoReplyText(matched, { name, waId, body: text });
    return res.json({ matched, previewReply });
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }
});

app.listen(PORT, process.env.HOST || '127.0.0.1', () => {
  console.log(`Web WA (wa.maktab.my.id) berjalan di http://localhost:${PORT}`);
  if (kirim) {
    notifier = startNotifier({ send: sendWhatsAppText, lastInbound: getLastInboundTimestamp, config: notifyConfig, store: reportSettings });
  }
});
