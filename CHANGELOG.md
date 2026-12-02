
## [2026-12-02 19:56:52 +07:00] — Cegah pencarian cadangan saat Tanya AI sibuk

Waktu pencatatan: **2026-12-02 19:56:52 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `d5e4ac6`; baris sesudah mengacu pada isi staged commit ini.

Verifikasi: Pemeriksaan sintaks dan diff lulus. Tujuh simulasi fallback mencakup timeout, 429, 503 non-JSON, HTTP 200 dengan 504 dalam payload, DATABASE_BUSY, keberhasilan, dan fallback yang sah.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-02-19-56-52-928afc.json](docs/change-audit/2026-12-02-19-56-52-928afc.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-02 19:55:42 +07:00 | `src/server.js` | 610–610 | 610–613 | async function queryMaktabahAI(query) { | modified |
| 2026-12-02 19:55:42 +07:00 | `src/server.js` | 613–613 | 616–616 | async function queryMaktabahAI(query) { | modified |
| 2026-12-02 19:55:42 +07:00 | `src/server.js` | 782–783 | 785–787 | async function resolveAutoReplyText(rule, { name, waId, body }) { | modified |
