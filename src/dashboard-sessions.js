// Sesi dashboard. Sesi biasa hanya di memori; sesi "ingat saya" juga disimpan di data/
// sehingga bertahan saat layanan di-restart. Yang disimpan hanya hash token.
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const SESSION_LIFETIME = 12 * 60 * 60 * 1000;
export const REMEMBER_LIFETIME = 30 * 24 * 60 * 60 * 1000;
const MAX_REMEMBERED = 20;
const digest = token => createHash('sha256').update(token).digest('hex');

export function createSessionStore(file, passwords, log = console) {
  const active = new Map();
  let remembered = new Map();
  try {
    remembered = new Map(Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))));
  } catch (error) {
    if (error.code !== 'ENOENT') log.error(`[Auth] Sesi tersimpan tidak terbaca, diabaikan: ${error.message}`);
  }

  function persist() {
    const now = Date.now();
    const kept = [...remembered].filter(([, saved]) => saved?.expiresAt > now)
      .sort((a, b) => b[1].expiresAt - a[1].expiresAt).slice(0, MAX_REMEMBERED);
    remembered = new Map(kept);
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(Object.fromEntries(remembered)), { mode: 0o600 });
      fs.renameSync(`${file}.tmp`, file);
    } catch (error) {
      log.error(`[Auth] Sesi gagal disimpan: ${error.message}`);
    }
  }

  function end(token) {
    for (const stream of active.get(token)?.streams || []) stream.end();
    active.delete(token);
  }

  // Cap terikat pada password yang berlaku: bila password berubah, sesi tersimpan gugur.
  const remember = (token, expiresAt) => remembered.set(digest(token), { expiresAt, stamp: passwords.stamp(token) });

  return {
    get(token) {
      if (!token) return null;
      const session = active.get(token);
      if (session) return session.expiresAt > Date.now() ? session : null;
      const saved = remembered.get(digest(token));
      if (!saved || saved.expiresAt <= Date.now() || saved.stamp !== passwords.stamp(token)) return null;
      const restored = { expiresAt: saved.expiresAt, streams: new Set(), remember: true };
      active.set(token, restored);
      return restored;
    },
    create(keep) {
      for (const [token, session] of active) if (session.expiresAt <= Date.now()) end(token);
      const token = randomBytes(32).toString('hex');
      const lifetime = keep ? REMEMBER_LIFETIME : SESSION_LIFETIME;
      const expiresAt = Date.now() + lifetime;
      active.set(token, { expiresAt, streams: new Set(), remember: keep });
      if (keep) {
        remember(token, expiresAt);
        persist();
      }
      return { token, lifetime };
    },
    destroy(token) {
      if (!token) return;
      end(token);
      if (remembered.delete(digest(token))) persist();
    },
    // Dipakai setelah password diganti: hanya sesi pengganti password yang dipertahankan.
    keepOnly(token) {
      for (const other of [...active.keys()]) if (other !== token) end(other);
      const session = active.get(token);
      remembered = new Map();
      if (session?.remember) remember(token, session.expiresAt);
      persist();
    },
  };
}
