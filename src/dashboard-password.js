// Password dashboard: APP_PASSWORD di .env berlaku sampai diganti dari halaman /password,
// sesudah itu hanya hash scrypt di data/ yang dipakai. Hapus berkas itu untuk kembali ke .env.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

export const MIN_LENGTH = 10;
export const MAX_LENGTH = 128;
const derive = promisify(scrypt);
const sha256 = text => createHash('sha256').update(text).digest();

export function createPasswordStore(file, envPassword = '', log = console) {
  let record = null;
  let broken = false;
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    const salt = Buffer.from(saved.salt, 'hex');
    const hash = Buffer.from(saved.hash, 'hex');
    if (salt.length !== 16 || hash.length !== 64) throw new Error('isi berkas tidak lengkap');
    record = { salt, hash };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      // Berkas rusak tidak boleh menghidupkan kembali password lama dari .env.
      broken = true;
      log.error(`[Auth] Berkas password tidak terbaca, dashboard dikunci: ${error.message}`);
    }
  }

  return {
    configured: () => !broken && Boolean(record || envPassword),
    async verify(password) {
      if (broken || typeof password !== 'string' || password.length > 1024) return false;
      const used = record;
      if (!used) return Boolean(envPassword) && timingSafeEqual(sha256(password), sha256(envPassword));
      const matches = timingSafeEqual(await derive(password, used.salt, 64), used.hash);
      // Password yang diganti selagi diperiksa tidak lagi berlaku.
      return matches && used === record;
    },
    // Penanda password yang berlaku, dikunci dengan token sesi agar tidak bisa ditebak dari berkas sesi.
    stamp: token => (broken ? null : createHmac('sha256', token).update(record ? record.hash : envPassword).digest('hex')),
    async set(password) {
      const salt = randomBytes(16);
      const hash = await derive(password, salt, 64);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, JSON.stringify({ salt: salt.toString('hex'), hash: hash.toString('hex') }), { mode: 0o600 });
      fs.renameSync(`${file}.tmp`, file);
      record = { salt, hash };
    },
  };
}
