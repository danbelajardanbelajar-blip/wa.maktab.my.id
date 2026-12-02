
## [2026-12-02 19:56:52 +07:00] — Cegah pencarian cadangan saat Tanya AI sibuk

Waktu pencatatan: **2026-12-02 19:56:52 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `d5e4ac6`; baris sesudah mengacu pada isi staged commit ini.

Verifikasi: Pemeriksaan sintaks dan diff lulus. Tujuh simulasi fallback mencakup timeout, 429, 503 non-JSON, HTTP 200 dengan 504 dalam payload, DATABASE_BUSY, keberhasilan, dan fallback yang sah.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-02-19-56-52-928afc.json](docs/change-audit/2026-12-02-19-56-52-928afc.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-02 19:55:42 +07:00 | `src/server.js` | 610–610 | 610–613 | async function queryMaktabahAI(query) { | modified |
| 2026-12-02 19:55:42 +07:00 | `src/server.js` | 613–613 | 616–616 | async function queryMaktabahAI(query) { | modified |
| 2026-12-02 19:55:42 +07:00 | `src/server.js` | 782–783 | 785–787 | async function resolveAutoReplyText(rule, { name, waId, body }) { | modified |

## [2026-12-02 22:32:48 +07:00] — Pisahkan percakapan WhatsApp dari buku kontak

Waktu pencatatan: **2026-12-02 22:32:48 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `97f1517`; baris sesudah mengacu pada isi staged commit ini.

Verifikasi: Sintaks JS server dan HTML, git diff --check, integrasi HTTP SQLite sementara dan simulasi frontend lulus. Diuji impor, autentikasi, pencarian Unicode dan nomor, masuk/keluar, pesan terlambat, tanda baca literal, pesan pertama, unread, dan kompatibilitas Penjadwal.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-02-22-32-48-87c775.json](docs/change-audit/2026-12-02-22-32-48-87c775.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 39–41 | 39–43 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 44–44 | 46–46 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 49–50 | — | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 134–134 | 134–134 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 212–212 | 212–213 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | — | 215–215 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | — | 228–229 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 285–285 | 289–289 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 287–287 | 291–291 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 324–324 | 328–328 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 327–336 | — | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 361–362 | 355–358 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 364–365 | 360–362 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 368–368 | 365–366 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 370–370 | 368–370 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 373–373 | 373–373 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 389–392 | 389–407 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 394–394 | 409–412 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | — | 421–421 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 404–412 | 423–424 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 433–433 | 445–445 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 441–441 | 453–453 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | — | 461–507 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | — | 512–512 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 454–456 | 514–521 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 458–458 | 523–523 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 460–473 | 525–528 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | — | 554–556 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 514–514 | 572–572 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:31:30 +07:00 | `public/index.html` | 689–689 | 747–747 | state, el, apiHeaders, h, apiFetch, res, formatTime, d | modified |
| 2026-12-02 22:30:35 +07:00 | `src/db.js` | — | 119–137 | const stmtListContacts = db.prepare(` | modified |
| 2026-12-02 22:30:35 +07:00 | `src/db.js` | — | 309–316 | export function listContacts() { | modified |
| 2026-12-02 22:30:35 +07:00 | `src/server.js` | — | 22–22 | import { | modified |
| 2026-12-02 22:30:35 +07:00 | `src/server.js` | — | 30–30 | import { | modified |
| 2026-12-02 22:30:35 +07:00 | `src/server.js` | 260–261 | 262–270 | app.get('/api/events', requireAuth, (req, res) => { | modified |
