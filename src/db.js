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
    is_active INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
    error TEXT,
    created_at INTEGER NOT NULL,
    sent_at INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_scheduled_pending ON scheduled_messages (status, scheduled_at);

  CREATE TABLE IF NOT EXISTS auto_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    match_type TEXT NOT NULL DEFAULT 'contains' CHECK (match_type IN ('exact', 'contains', 'starts_with', 'regex', 'fallback')),
    keyword TEXT NOT NULL DEFAULT '',
    action_type TEXT NOT NULL DEFAULT 'static',
    reply_text TEXT NOT NULL DEFAULT '',
    priority INTEGER NOT NULL DEFAULT 10,
    cooldown_minutes INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    hit_count INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS auto_reply_logs (
    rule_id INTEGER NOT NULL,
    wa_id TEXT NOT NULL,
    last_replied_at INTEGER NOT NULL,
    PRIMARY KEY (rule_id, wa_id)
  );

  CREATE TABLE IF NOT EXISTS search_sessions (
    wa_id TEXT PRIMARY KEY,
    action_type TEXT NOT NULL,
    query TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

const msgCols = db.prepare('PRAGMA table_info(messages)').all();
if (!msgCols.some((c) => c.name === 'kirim_message_id')) {
  db.exec(`ALTER TABLE messages ADD COLUMN kirim_message_id TEXT`);
}
if (!msgCols.some((c) => c.name === 'media_url')) {
  db.exec(`ALTER TABLE messages ADD COLUMN media_url TEXT`);
}
if (!msgCols.some((c) => c.name === 'media_mime')) {
  db.exec(`ALTER TABLE messages ADD COLUMN media_mime TEXT`);
}
if (!msgCols.some((c) => c.name === 'media_filename')) {
  db.exec(`ALTER TABLE messages ADD COLUMN media_filename TEXT`);
}
db.exec(`CREATE INDEX IF NOT EXISTS idx_messages_kirim_id ON messages (kirim_message_id)`);

const schedCols = db.prepare('PRAGMA table_info(scheduled_messages)').all();
if (!schedCols.some((c) => c.name === 'repeat_type')) {
  db.exec(`ALTER TABLE scheduled_messages ADD COLUMN repeat_type TEXT NOT NULL DEFAULT 'none'`);
}
if (!schedCols.some((c) => c.name === 'is_active')) {
  db.exec(`ALTER TABLE scheduled_messages ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1`);
}

const arCols = db.prepare('PRAGMA table_info(auto_replies)').all();
if (!arCols.some((c) => c.name === 'action_type')) {
  db.exec(`ALTER TABLE auto_replies ADD COLUMN action_type TEXT NOT NULL DEFAULT 'static'`);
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
  INSERT INTO messages (wa_message_id, kirim_message_id, wa_id, direction, type, body, status, timestamp, raw_json, media_url, media_mime, media_filename)
  VALUES (@waMessageId, @kirimMessageId, @waId, @direction, @type, @body, @status, @timestamp, @rawJson, @mediaUrl, @mediaMime, @mediaFilename)
  ON CONFLICT(wa_message_id) DO NOTHING
`);

const stmtFindMessageByAnyId = db.prepare(`
  SELECT id, wa_message_id, kirim_message_id, wa_id, status
  FROM messages
  WHERE wa_message_id = @id OR kirim_message_id = @id
  LIMIT 1
`);

const stmtUpdateStatusById = db.prepare(`
  UPDATE messages SET status = @status WHERE id = @id
`);

const stmtLinkProviderId = db.prepare(`
  UPDATE messages
  SET wa_message_id = COALESCE(NULLIF(@providerId, ''), wa_message_id),
      kirim_message_id = @kirimId,
      status = @status
  WHERE id = @id
`);

const stmtListContacts = db.prepare(`
  SELECT wa_id, name, last_message, last_timestamp, unread_count
  FROM contacts
  ORDER BY last_timestamp DESC
`);

const stmtListConversations = db.prepare(`
  SELECT c.wa_id, c.name, m.body AS last_message, m.timestamp AS last_timestamp, c.unread_count
  FROM contacts c
  JOIN messages m ON m.id = (
    SELECT id FROM messages WHERE wa_id = c.wa_id ORDER BY timestamp DESC, id DESC LIMIT 1
  )
  ORDER BY m.timestamp DESC, m.id DESC
`);

const contactSearchKey = value => value.normalize('NFKC').toLowerCase();
db.function('contact_search_key', { deterministic: true }, contactSearchKey);
const stmtSearchContacts = db.prepare(`
  SELECT wa_id, name FROM contacts
  WHERE @query = '' OR instr(contact_search_key(coalesce(name, '')), @query) > 0
    OR (@phone <> '' AND instr(wa_id, @phone) > 0)
  ORDER BY wa_id = @phone DESC, coalesce(nullif(name, ''), wa_id) COLLATE NOCASE, wa_id
  LIMIT 25
`);

const stmtGetMessages = db.prepare(`
  SELECT id, wa_message_id, kirim_message_id, wa_id, direction, type, body, status, timestamp, media_url, media_mime, media_filename
  FROM messages
  WHERE wa_id = @waId AND (@beforeId IS NULL OR (timestamp, id) < (@beforeTimestamp, @beforeId))
  ORDER BY timestamp DESC, id DESC
  LIMIT @limit
`);

const stmtGetMessageById = db.prepare(`
  SELECT id, wa_message_id, kirim_message_id, wa_id, direction, type, body, status, timestamp, media_url, media_mime, media_filename
  FROM messages
  WHERE id = ?
`);

const stmtGetLatestUnreadInbound = db.prepare(`
  SELECT wa_message_id
  FROM messages
  WHERE wa_id = @waId AND direction = 'in' AND id <= @throughId AND status != 'read' AND wa_message_id IS NOT NULL
  ORDER BY timestamp DESC, id DESC
  LIMIT 1
`);

const stmtMarkInboundMessagesRead = db.prepare(`
  UPDATE messages
  SET status = 'read'
  WHERE wa_id = @waId AND direction = 'in' AND id <= @throughId AND status != 'read'
`);

const stmtMarkRead = db.prepare(`
  UPDATE contacts SET unread_count = min(unread_count, (
    SELECT count(*) FROM messages WHERE wa_id = @waId AND direction = 'in' AND id > @throughId
  )) WHERE wa_id = @waId
`);

const stmtCreateSchedule = db.prepare(`
  INSERT INTO scheduled_messages (wa_id, body, scheduled_at, repeat_type, status, created_at)
  VALUES (@waId, @body, @scheduledAt, @repeatType, 'pending', @createdAt)
`);

const stmtListSchedules = db.prepare(`
  SELECT id, wa_id, body, scheduled_at, repeat_type, is_active, status, error, created_at, sent_at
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
  WHERE status = 'pending' AND is_active = 1 AND scheduled_at <= ?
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

const stmtToggleSchedule = db.prepare(`
  UPDATE scheduled_messages SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?
`);

const stmtListAutoReplies = db.prepare(`
  SELECT id, name, match_type, keyword, action_type, reply_text, priority, cooldown_minutes, is_active, hit_count, created_at
  FROM auto_replies
  ORDER BY CASE WHEN match_type = 'fallback' THEN 1 ELSE 0 END, priority ASC, id ASC
`);

const stmtListActiveAutoReplies = db.prepare(`
  SELECT id, name, match_type, keyword, action_type, reply_text, priority, cooldown_minutes
  FROM auto_replies
  WHERE is_active = 1
  ORDER BY CASE WHEN match_type = 'fallback' THEN 1 ELSE 0 END, priority ASC, id ASC
`);

const stmtCreateAutoReply = db.prepare(`
  INSERT INTO auto_replies (name, match_type, keyword, action_type, reply_text, priority, cooldown_minutes, is_active, created_at)
  VALUES (@name, @matchType, @keyword, @actionType, @replyText, @priority, @cooldownMinutes, @isActive, @createdAt)
`);

const stmtUpdateAutoReply = db.prepare(`
  UPDATE auto_replies
  SET name = @name, match_type = @matchType, keyword = @keyword, action_type = @actionType,
      reply_text = @replyText, priority = @priority, cooldown_minutes = @cooldownMinutes, is_active = @isActive
  WHERE id = @id
`);

const stmtToggleAutoReply = db.prepare(`
  UPDATE auto_replies SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?
`);

const stmtDeleteAutoReply = db.prepare(`
  DELETE FROM auto_replies WHERE id = ?
`);

const stmtGetCooldown = db.prepare(`
  SELECT last_replied_at FROM auto_reply_logs WHERE rule_id = ? AND wa_id = ?
`);

const stmtRecordAutoReplyHit = db.prepare(`
  UPDATE auto_replies SET hit_count = hit_count + 1 WHERE id = ?
`);

const stmtUpsertAutoReplyLog = db.prepare(`
  INSERT INTO auto_reply_logs (rule_id, wa_id, last_replied_at)
  VALUES (@ruleId, @waId, @nowSec)
  ON CONFLICT(rule_id, wa_id) DO UPDATE SET last_replied_at = @nowSec
`);

const stmtUpsertSearchSession = db.prepare(`
  INSERT INTO search_sessions (wa_id, action_type, query, updated_at)
  VALUES (@waId, @actionType, @query, @updatedAt)
  ON CONFLICT(wa_id) DO UPDATE SET
    action_type = @actionType,
    query = @query,
    updated_at = @updatedAt
`);

const stmtGetSearchSession = db.prepare(`
  SELECT wa_id, action_type, query, updated_at FROM search_sessions WHERE wa_id = ?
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
  kirimMessageId = null,
  waId,
  direction,
  type = 'text',
  body = '',
  status = 'sent',
  timestamp,
  rawJson = null,
  mediaUrl = null,
  mediaMime = null,
  mediaFilename = null,
}) {
  const result = stmtInsertMessage.run({
    waMessageId: waMessageId || null,
    kirimMessageId: kirimMessageId || null,
    waId,
    direction,
    type,
    body,
    status,
    timestamp,
    rawJson: rawJson ? JSON.stringify(rawJson) : null,
    mediaUrl: mediaUrl || null,
    mediaMime: mediaMime || null,
    mediaFilename: mediaFilename || null,
  });
  return result.changes > 0 ? Number(result.lastInsertRowid) : null;
}

const STATUS_RANK = {
  queued: 1,
  pending: 1,
  sent: 2,
  delivered: 3,
  read: 4,
};

export function updateMessageStatus(waMessageId, status) {
  if (!waMessageId || !status) return null;
  const row = stmtFindMessageByAnyId.get({ id: waMessageId });
  if (!row) return null;
  const currentRank = STATUS_RANK[row.status] || 0;
  const nextRank = STATUS_RANK[status] || 0;
  if (status === 'failed') {
    if (currentRank >= STATUS_RANK.delivered) return null;
  } else if (nextRank > 0 && currentRank > nextRank) {
    return null;
  }
  if (row.status === status) return null;
  stmtUpdateStatusById.run({ id: row.id, status });
  return {
    wa_message_id: row.wa_message_id,
    kirim_message_id: row.kirim_message_id,
    wa_id: row.wa_id,
    status,
  };
}

export function linkProviderMessageId(kirimId, providerId, status = 'sent') {
  if (!kirimId) return null;
  const row = stmtFindMessageByAnyId.get({ id: kirimId });
  if (!row) return null;
  const currentRank = STATUS_RANK[row.status] || 0;
  const nextRank = STATUS_RANK[status] || 0;
  const finalStatus = (nextRank > 0 && currentRank > nextRank) ? row.status : (status || row.status);
  const nextWaId = providerId || row.wa_message_id;
  stmtLinkProviderId.run({
    id: row.id,
    providerId: providerId || null,
    kirimId,
    status: finalStatus,
  });
  return {
    wa_message_id: nextWaId,
    kirim_message_id: kirimId,
    wa_id: row.wa_id,
    status: finalStatus,
  };
}

export function getLastInboundTimestamp(waId) {
  return db.prepare("SELECT MAX(timestamp) AS ts FROM messages WHERE wa_id = ? AND direction = 'in'").get(waId)?.ts || 0;
}

export function listContacts() {
  return stmtListContacts.all();
}

export function listConversations() {
  return stmtListConversations.all();
}

export function searchContacts(query, phone) {
  return stmtSearchContacts.all({ query: contactSearchKey(query), phone });
}

export function getMessages(waId, before) {
  const limit = 50;
  const rows = stmtGetMessages.all({ waId, beforeId: before?.id ?? null, beforeTimestamp: before?.timestamp ?? null, limit: limit + 1 });
  const oldest = rows[limit - 1];
  return {
    messages: rows.slice(0, limit).reverse(),
    nextCursor: rows.length > limit ? `${oldest.timestamp}:${oldest.id}` : null,
  };
}

export function getMessageById(id) {
  return stmtGetMessageById.get(id) || null;
}

export function markAsRead(waId, throughId) {
  stmtMarkRead.run({ waId, throughId });
}

export function markInboundReadAndGetLatestWamid(waId, throughId) {
  const latest = stmtGetLatestUnreadInbound.get({ waId, throughId });
  stmtMarkInboundMessagesRead.run({ waId, throughId });
  return latest?.wa_message_id || null;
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
    is_active: 1,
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

export function toggleSchedule(id) {
  const res = stmtToggleSchedule.run(id);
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

export function listAutoReplies() {
  return stmtListAutoReplies.all();
}

export function listActiveAutoReplies() {
  return stmtListActiveAutoReplies.all();
}

export function createAutoReply({
  name,
  matchType = 'contains',
  keyword = '',
  actionType = 'static',
  replyText = '',
  priority = 10,
  cooldownMinutes = 0,
  isActive = true,
}) {
  const createdAt = Math.floor(Date.now() / 1000);
  const res = stmtCreateAutoReply.run({
    name,
    matchType,
    keyword,
    actionType,
    replyText,
    priority: Number(priority) || 10,
    cooldownMinutes: Math.max(0, Number(cooldownMinutes) || 0),
    isActive: isActive ? 1 : 0,
    createdAt,
  });
  return {
    id: Number(res.lastInsertRowid),
    name,
    match_type: matchType,
    keyword,
    action_type: actionType,
    reply_text: replyText,
    priority: Number(priority) || 10,
    cooldown_minutes: Math.max(0, Number(cooldownMinutes) || 0),
    is_active: isActive ? 1 : 0,
    hit_count: 0,
    created_at: createdAt,
  };
}

export function updateAutoReply(
  id,
  { name, matchType = 'contains', keyword = '', actionType = 'static', replyText = '', priority = 10, cooldownMinutes = 0, isActive = true }
) {
  const res = stmtUpdateAutoReply.run({
    id,
    name,
    matchType,
    keyword,
    actionType,
    replyText,
    priority: Number(priority) || 10,
    cooldownMinutes: Math.max(0, Number(cooldownMinutes) || 0),
    isActive: isActive ? 1 : 0,
  });
  return res.changes > 0;
}

export function toggleAutoReply(id) {
  const res = stmtToggleAutoReply.run(id);
  return res.changes > 0;
}

export function deleteAutoReply(id) {
  const res = stmtDeleteAutoReply.run(id);
  return res.changes > 0;
}

export function canTriggerAutoReply(ruleId, waId, cooldownMinutes) {
  if (!cooldownMinutes || cooldownMinutes <= 0) return true;
  const row = stmtGetCooldown.get(ruleId, waId);
  if (!row) return true;
  const nowSec = Math.floor(Date.now() / 1000);
  return nowSec - row.last_replied_at >= cooldownMinutes * 60;
}

export function recordAutoReplyHit(ruleId, waId) {
  const nowSec = Math.floor(Date.now() / 1000);
  stmtRecordAutoReplyHit.run(ruleId);
  stmtUpsertAutoReplyLog.run({ ruleId, waId, nowSec });
}

export function saveSearchSession({ waId, actionType, query }) {
  stmtUpsertSearchSession.run({
    waId,
    actionType,
    query,
    updatedAt: Math.floor(Date.now() / 1000),
  });
}

export function getSearchSession(waId) {
  const row = stmtGetSearchSession.get(waId);
  if (!row) return null;
  // Sesi berlaku 24 jam
  if (Math.floor(Date.now() / 1000) - row.updated_at > 86400) return null;
  return row;
}
