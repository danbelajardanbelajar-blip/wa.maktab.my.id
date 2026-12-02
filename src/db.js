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
`);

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
