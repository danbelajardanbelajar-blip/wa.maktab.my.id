import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Kirim } from '@kirimdev/sdk';
import { verifyWebhookSignature } from '@kirimdev/sdk/webhooks';
import {
  cancelSchedule,
  createSchedule,
  deleteSchedule,
  getDueSchedules,
  getMessages,
  importContacts,
  insertMessage,
  listContacts,
  listSchedules,
  markAsRead,
  markScheduleFailed,
  markScheduleSent,
  rescheduleNext,
  updateMessageStatus,
  updateSchedule,
  upsertContact,
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

const KIRIM_API_KEY = process.env.KIRIM_API_KEY || '';
const KIRIM_PHONE_NUMBER_ID = process.env.KIRIM_PHONE_NUMBER_ID || '';
const KIRIM_WEBHOOK_SECRET = process.env.KIRIM_WEBHOOK_SECRET || '';
const APP_PASSWORD = process.env.APP_PASSWORD || '';

const isKirimConfigured =
  Boolean(KIRIM_API_KEY && !KIRIM_API_KEY.includes('xxx')) &&
  Boolean(KIRIM_PHONE_NUMBER_ID);

const kirim = isKirimConfigured ? new Kirim({ apiKey: KIRIM_API_KEY }) : null;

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

// --- Optional auth middleware for dashboard API ---
function requireAuth(req, res, next) {
  if (!APP_PASSWORD) return next();
  const provided =
    req.headers['x-app-password'] || req.query.password || '';
  if (provided === APP_PASSWORD) return next();
  return res.status(401).json({ error: 'Password salah atau diperlukan' });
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

          const inserted = insertMessage({
            waMessageId: msg.id,
            waId,
            direction: 'in',
            type: msg.type || 'text',
            body,
            status: 'received',
            timestamp,
            rawJson: msg,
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
              wa_id: waId,
              name,
              wa_message_id: msg.id,
              direction: 'in',
              type: msg.type || 'text',
              body,
              status: 'received',
              timestamp,
            });
          }
        }

        // Outgoing message status updates (sent -> delivered -> read)
        for (const st of value.statuses || []) {
          if (st.id && st.status) {
            const updated = updateMessageStatus(st.id, st.status);
            if (updated) {
              broadcast('message:status', {
                wa_message_id: st.id,
                wa_id: normalizePhone(st.recipient_id),
                status: st.status,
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
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/scheduler', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'scheduler.html'));
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    kirimConfigured: isKirimConfigured,
    authRequired: Boolean(APP_PASSWORD),
  });
});

app.get('/api/events', requireAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write('retry: 3000\n\n');

  sseClients.add(res);
  req.on('close', () => {
    sseClients.delete(res);
  });
});

app.get('/api/contacts', requireAuth, (_req, res) => {
  res.json({ contacts: listContacts() });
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
  markAsRead(waId);
  res.json({ messages: getMessages(waId) });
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

  const waMessageId = result?.id || `local_${Date.now()}`;
  const timestamp = Math.floor(Date.now() / 1000);

  insertMessage({
    waMessageId,
    waId: to,
    direction: 'out',
    type: 'text',
    body: text,
    status: 'sent',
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
    wa_id: to,
    wa_message_id: waMessageId,
    direction: 'out',
    type: 'text',
    body: text,
    status: 'sent',
    timestamp,
  };
  broadcast('message:new', payload);
  return payload;
}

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

app.listen(PORT, () => {
  console.log(`Web WA (wa.maktab.my.id) berjalan di http://localhost:${PORT}`);
});
