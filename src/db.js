import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new DatabaseSync(path.join(dataDir, 'wa.db'));

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS contacts (
    wa_id TEXT PRIMARY KEY,
    name TEXT,
    last_message TEXT,
    last_timestamp INTEGER NOT NULL DEFAULT 0,
    unread_count INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wa_message_id TEXT UNIQUE,
    wa_id TEXT NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
    type TEXT NOT NULL DEFAULT 'text',
    body TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'sent',
    timestamp INTEGER NOT NULL,
    raw_json TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_messages_wa_id_ts ON messages (wa_id, timestamp);

  CREATE TABLE IF NOT EXISTS scheduled_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wa_id TEXT NOT NULL,
    body TEXT NOT NULL,
    scheduled_at INTEGER NOT NULL,
    repeat_type TEXT NOT NULL DEFAULT 'none',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
    error TEXT,
    created_at INTEGER NOT NULL,
    sent_at INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_scheduled_pending ON scheduled_messages (status, scheduled_at);
`);

const schedCols = db.prepare('PRAGMA table_info(scheduled_messages)').all();
if (!schedCols.some((c) => c.name === 'repeat_type')) {
  db.exec(`ALTER TABLE scheduled_messages ADD COLUMN repeat_type TEXT NOT NULL DEFAULT 'none'`);
}

const stmtUpsertContact = db.prepare(`
  INSERT INTO contacts (wa_id, name, last_message, last_timestamp, unread_count)
  VALUES (@waId, @name, @lastMessage, @timestamp, @unreadDelta)
  ON CONFLICT(wa_id) DO UPDATE SET
    name = COALESCE(NULLIF(@name, ''), contacts.name),
    last_message = @lastMessage,
    last_timestamp = MAX(contacts.last_timestamp, @timestamp),
    unread_count = CASE
      WHEN @unreadDelta > 0 THEN contacts.unread_count + @unreadDelta
      ELSE contacts.unread_count
    END
`);

const stmtInsertMessage = db.prepare(`
  INSERT INTO messages (wa_message_id, wa_id, direction, type, body, status, timestamp, raw_json)
  VALUES (@waMessageId, @waId, @direction, @type, @body, @status, @timestamp, @rawJson)
  ON CONFLICT(wa_message_id) DO NOTHING
`);

const stmtUpdateStatus = db.prepare(`
  UPDATE messages SET status = @status WHERE wa_message_id = @waMessageId
`);

const stmtListContacts = db.prepare(`
  SELECT wa_id, name, last_message, last_timestamp, unread_count
  FROM contacts
  ORDER BY last_timestamp DESC
`);

const stmtGetMessages = db.prepare(`
  SELECT id, wa_message_id, wa_id, direction, type, body, status, timestamp
  FROM messages
  WHERE wa_id = ?
  ORDER BY timestamp ASC, id ASC
  LIMIT ?
`);

const stmtMarkRead = db.prepare(`
  UPDATE contacts SET unread_count = 0 WHERE wa_id = ?
`);

const stmtCreateSchedule = db.prepare(`
  INSERT INTO scheduled_messages (wa_id, body, scheduled_at, repeat_type, status, created_at)
  VALUES (@waId, @body, @scheduledAt, @repeatType, 'pending', @createdAt)
`);

const stmtListSchedules = db.prepare(`
  SELECT id, wa_id, body, scheduled_at, repeat_type, status, error, created_at, sent_at
  FROM scheduled_messages
  ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, scheduled_at ASC, id DESC
  LIMIT @limit OFFSET @offset
`);

const stmtCountSchedules = db.prepare(`
  SELECT COUNT(*) AS total FROM scheduled_messages
`);

const stmtGetDueSchedules = db.prepare(`
  SELECT id, wa_id, body, scheduled_at, repeat_type
  FROM scheduled_messages
  WHERE status = 'pending' AND scheduled_at <= ?
  ORDER BY scheduled_at ASC
`);

const stmtMarkScheduleSent = db.prepare(`
  UPDATE scheduled_messages SET status = 'sent', sent_at = @sentAt, error = NULL WHERE id = @id
`);

const stmtRescheduleNext = db.prepare(`
  UPDATE scheduled_messages SET scheduled_at = @nextScheduledAt, sent_at = @sentAt, error = NULL WHERE id = @id
`);

const stmtMarkScheduleFailed = db.prepare(`
  UPDATE scheduled_messages SET status = 'failed', error = @error WHERE id = @id
`);

const stmtCancelSchedule = db.prepare(`
  UPDATE scheduled_messages SET status = 'cancelled' WHERE id = ? AND status = 'pending'
`);

const stmtUpdateSchedule = db.prepare(`
  UPDATE scheduled_messages
  SET wa_id = @waId, body = @body, scheduled_at = @scheduledAt, repeat_type = @repeatType, status = 'pending', error = NULL
  WHERE id = @id
`);

const stmtDeleteSchedule = db.prepare(`
  DELETE FROM scheduled_messages WHERE id = ?
`);

const stmtImportContact = db.prepare(`
  INSERT INTO contacts (wa_id, name, last_message, last_timestamp, unread_count)
  VALUES (@waId, @name, '', 0, 0)
  ON CONFLICT(wa_id) DO UPDATE SET
    name = COALESCE(NULLIF(@name, ''), contacts.name)
`);

export function upsertContact({ waId, name = '', lastMessage = '', timestamp, incrementUnread = false }) {
  stmtUpsertContact.run({
    waId,
    name: name || '',
    lastMessage,
    timestamp,
    unreadDelta: incrementUnread ? 1 : 0,
  });
}

export function insertMessage({
  waMessageId,
  waId,
  direction,
  type = 'text',
  body = '',
  status = 'sent',
  timestamp,
  rawJson = null,
}) {
  const result = stmtInsertMessage.run({
    waMessageId: waMessageId || null,
    waId,
    direction,
    type,
    body,
    status,
    timestamp,
    rawJson: rawJson ? JSON.stringify(rawJson) : null,
  });
  return result.changes > 0;
}

export function updateMessageStatus(waMessageId, status) {
  if (!waMessageId || !status) return false;
  const result = stmtUpdateStatus.run({ waMessageId, status });
  return result.changes > 0;
}

export function listContacts() {
  return stmtListContacts.all();
}

export function getMessages(waId, limit = 200) {
  return stmtGetMessages.all(waId, limit);
}

export function markAsRead(waId) {
  stmtMarkRead.run(waId);
}

export function createSchedule({ waId, body, scheduledAt, repeatType = 'none' }) {
  const createdAt = Math.floor(Date.now() / 1000);
  const res = stmtCreateSchedule.run({ waId, body, scheduledAt, repeatType, createdAt });
  return {
    id: Number(res.lastInsertRowid),
    wa_id: waId,
    body,
    scheduled_at: scheduledAt,
    repeat_type: repeatType,
    status: 'pending',
    error: null,
    created_at: createdAt,
    sent_at: null,
  };
}

export function listSchedules({ page = 1, limit = 10 } = {}) {
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10));
  const safePage = Math.max(1, Number(page) || 1);
  const total = Number(stmtCountSchedules.get()?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const offset = (clampedPage - 1) * safeLimit;
  const schedules = stmtListSchedules.all({ limit: safeLimit, offset });
  return { schedules, total, page: clampedPage, limit: safeLimit, totalPages };
}

export function getDueSchedules(nowSec = Math.floor(Date.now() / 1000)) {
  return stmtGetDueSchedules.all(nowSec);
}

export function markScheduleSent(id) {
  stmtMarkScheduleSent.run({ id, sentAt: Math.floor(Date.now() / 1000) });
}

export function rescheduleNext(id, nextScheduledAt) {
  stmtRescheduleNext.run({
    id,
    nextScheduledAt,
    sentAt: Math.floor(Date.now() / 1000),
  });
}

export function markScheduleFailed(id, error) {
  stmtMarkScheduleFailed.run({ id, error: String(error || 'Unknown error') });
}

export function cancelSchedule(id) {
  const res = stmtCancelSchedule.run(id);
  return res.changes > 0;
}

export function updateSchedule(id, { waId, body, scheduledAt, repeatType = 'none' }) {
  const res = stmtUpdateSchedule.run({ id, waId, body, scheduledAt, repeatType });
  return res.changes > 0;
}

export function deleteSchedule(id) {
  const res = stmtDeleteSchedule.run(id);
  return res.changes > 0;
}

export function importContacts(items) {
  let imported = 0;
  db.exec('BEGIN');
  try {
    for (const item of items) {
      if (!item.waId) continue;
      stmtImportContact.run({ waId: item.waId, name: item.name || '' });
      imported++;
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return imported;
}
