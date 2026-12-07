import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const tempDir = await mkdtemp(path.join(os.tmpdir(), 'wa-media-status-'));
const previousCwd = process.cwd();
process.chdir(tempDir);

const db = await import('../src/db.js');

test('status tracking matches wa_message_id and kirim_message_id without downgrading', () => {
  const ts = Math.floor(Date.now() / 1000);
  const id1 = db.insertMessage({
    waMessageId: 'wamid.out1',
    kirimMessageId: 'msg_out1',
    waId: '628111111111',
    direction: 'out',
    type: 'text',
    body: 'halo',
    status: 'sent',
    timestamp: ts,
  });
  assert.ok(id1 > 0);

  const delivered = db.updateMessageStatus('msg_out1', 'delivered');
  assert.equal(delivered?.status, 'delivered');
  assert.equal(delivered?.wa_message_id, 'wamid.out1');

  const read = db.updateMessageStatus('wamid.out1', 'read');
  assert.equal(read?.status, 'read');

  // Out-of-order older status must not downgrade 'read'
  const downgraded = db.updateMessageStatus('wamid.out1', 'sent');
  assert.equal(downgraded, null);
  assert.equal(db.getMessageById(id1)?.status, 'read');
});

test('linkProviderMessageId links wamid from message.sent so Meta status updates match', () => {
  const ts = Math.floor(Date.now() / 1000);
  const id = db.insertMessage({
    waMessageId: 'msg_pending_1',
    kirimMessageId: 'msg_pending_1',
    waId: '628333333333',
    direction: 'out',
    type: 'text',
    body: 'cek',
    status: 'pending',
    timestamp: ts,
  });
  const linked = db.linkProviderMessageId('msg_pending_1', 'wamid.linked_1', 'sent');
  assert.equal(linked?.wa_message_id, 'wamid.linked_1');
  assert.equal(linked?.status, 'sent');

  const delivered = db.updateMessageStatus('wamid.linked_1', 'delivered');
  assert.equal(delivered?.status, 'delivered');
  const read = db.updateMessageStatus('wamid.linked_1', 'read');
  assert.equal(read?.status, 'read');
  assert.equal(db.getMessageById(id)?.wa_message_id, 'wamid.linked_1');
});

test('markInboundReadAndGetLatestWamid marks inbound messages read and returns latest wamid', () => {
  const ts = Math.floor(Date.now() / 1000);
  const waId = '628222222222';
  const m1 = db.insertMessage({
    waMessageId: 'wamid.in1',
    waId,
    direction: 'in',
    type: 'text',
    body: 'satu',
    status: 'received',
    timestamp: ts,
  });
  const m2 = db.insertMessage({
    waMessageId: 'wamid.in2',
    waId,
    direction: 'in',
    type: 'image',
    body: '[Gambar]',
    status: 'received',
    timestamp: ts + 1,
    mediaMime: 'image/jpeg',
  });
  assert.ok(m1 && m2);

  const latestWamid = db.markInboundReadAndGetLatestWamid(waId, m2);
  assert.equal(latestWamid, 'wamid.in2');
  assert.equal(db.getMessageById(m1)?.status, 'read');
  assert.equal(db.getMessageById(m2)?.status, 'read');

  // Calling again returns null because already read
  const second = db.markInboundReadAndGetLatestWamid(waId, m2);
  assert.equal(second, null);
});

test.after(async () => {
  process.chdir(previousCwd);
  await rm(tempDir, { recursive: true, force: true }).catch(() => {});
});
