// Pengaturan laporan yang diubah dari halaman /report, disimpan sebagai JSON di data/.
import fs from 'node:fs';
import path from 'node:path';

// Urutan baris tabel laporan: [sumber, label tabel (maks. 16 huruf), judul rincian].
export const CATEGORIES = [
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
  ['wa.autoreply', 'WA autoreply', 'WA: pertanyaan autoreply'],
];
export const SITES = [['quizb', 'quizb.my.id'], ['maktab', 'maktab.my.id'], ['lppai', 'lppai.quizb']];

const allOn = list => Object.fromEntries(list.map(([key]) => [key, true]));

export function defaultSettings({ intervalSeconds = 300 } = {}) {
  return {
    enabled: true,
    intervalMinutes: Math.min(1440, Math.max(1, Math.round(intervalSeconds / 60))),
    categories: allOn(CATEGORIES),
    visits: allOn(SITES),
    includeAdmin: false,
    adminLogins: true,
    includeOwnNumber: true,
    detail: true,
  };
}

// Menggabungkan masukan dengan nilai dasar; kunci tak dikenal dibuang, tipe salah ditolak.
export function mergeSettings(base, input) {
  const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
  if (!isObject(input)) throw new Error('Pengaturan tidak valid.');
  const flag = (value, fallback, name) => {
    if (value === undefined) return fallback;
    if (typeof value !== 'boolean') throw new Error(`Nilai ${name} harus ya atau tidak.`);
    return value;
  };
  const flags = (value, fallback, name) => {
    if (value === undefined) return { ...fallback };
    if (!isObject(value)) throw new Error(`Pilihan ${name} tidak valid.`);
    return Object.fromEntries(Object.keys(fallback).map(key => [key, flag(value[key], fallback[key], key)]));
  };
  const minutes = input.intervalMinutes ?? base.intervalMinutes;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    throw new Error('Selang waktu harus bilangan bulat 1 sampai 1440 menit.');
  }
  return {
    enabled: flag(input.enabled, base.enabled, 'enabled'),
    intervalMinutes: minutes,
    categories: flags(input.categories, base.categories, 'kategori'),
    visits: flags(input.visits, base.visits, 'kunjungan'),
    includeAdmin: flag(input.includeAdmin, base.includeAdmin, 'includeAdmin'),
    adminLogins: flag(input.adminLogins, base.adminLogins, 'adminLogins'),
    includeOwnNumber: flag(input.includeOwnNumber, base.includeOwnNumber, 'includeOwnNumber'),
    detail: flag(input.detail, base.detail, 'detail'),
  };
}

export function createSettingsStore(file, base = defaultSettings(), log = console) {
  let current = base;
  try {
    current = mergeSettings(base, JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch (error) {
    if (error.code !== 'ENOENT') log.error(`[Laporan] Pengaturan tidak terbaca, memakai bawaan: ${error.message}`);
  }
  return {
    get: () => current,
    save(input) {
      const next = mergeSettings(current, input);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(next, null, 2));
      fs.renameSync(`${file}.tmp`, file);
      current = next;
      return next;
    },
  };
}
