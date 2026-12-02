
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

## [2026-12-02 23:52:34 +07:00] — Wajibkan sesi operator WA Maktab

Waktu pencatatan: **2026-12-02 23:52:34 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `b6de964`; baris sesudah mengacu pada isi staged commit ini.

Verifikasi: Sintaks JavaScript backend dan ketiga dashboard lulus. Dua uji integrasi lulus untuk akses anonim, password salah, cookie Secure/HttpOnly, Origin, live stream, logout, dan webhook. git diff --check lulus.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-02-23-52-34-a7d080.json](docs/change-audit/2026-12-02-23-52-34-a7d080.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-02 23:50:47 +07:00 | `.env.example` | — | 2–2 | PORT=3000 | modified |
| 2026-12-02 23:50:47 +07:00 | `.env.example` | 8–8 | 9–9 | KIRIM_WEBHOOK_SECRET=whsec_xxx | modified |
| 2026-12-02 23:51:21 +07:00 | `public/autoreply.html` | — | 224–224 | state, el, escapeHtml, matchBadge, labels, cls, actionBadge, syncKeywordVisibility | modified |
| 2026-12-02 23:51:21 +07:00 | `public/autoreply.html` | 226–226 | — | state, el, escapeHtml, matchBadge, labels, cls, actionBadge, syncKeywordVisibility | modified |
| 2026-12-02 23:51:21 +07:00 | `public/autoreply.html` | 262–278 | 262–268 | state, el, escapeHtml, matchBadge, labels, cls, actionBadge, syncKeywordVisibility | modified |
| 2026-12-02 23:51:21 +07:00 | `public/autoreply.html` | 471–472 | 461–461 | state, el, escapeHtml, matchBadge, labels, cls, actionBadge, syncKeywordVisibility | modified |
| 2026-12-02 23:51:21 +07:00 | `public/autoreply.html` | 586–598 | — | state, el, escapeHtml, matchBadge, labels, cls, actionBadge, syncKeywordVisibility | modified |
| 2026-12-02 23:51:20 +07:00 | `public/dashboard-auth.js` | — | 1–60 | createDashboardAuth, apiFetch, response, login, data, logout | added |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 25–25 | 25–26 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 27–27 | 28–28 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | — | 127–127 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | — | 212–212 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 217–217 | — | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 250–254 | 252–258 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 256–266 | 260–262 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 417–418 | 413–413 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:49 +07:00 | `public/index.html` | 567–579 | — | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:51:21 +07:00 | `public/scheduler.html` | — | 224–224 | state, el, escapeHtml, formatDateTime, scheduleBadge, map, labels, repeatBadge | modified |
| 2026-12-02 23:51:21 +07:00 | `public/scheduler.html` | 226–226 | — | state, el, escapeHtml, formatDateTime, scheduleBadge, map, labels, repeatBadge | modified |
| 2026-12-02 23:51:21 +07:00 | `public/scheduler.html` | 267–283 | 267–274 | state, el, escapeHtml, formatDateTime, scheduleBadge, map, labels, repeatBadge | modified |
| 2026-12-02 23:51:21 +07:00 | `public/scheduler.html` | 505–506 | 496–496 | state, el, escapeHtml, formatDateTime, scheduleBadge, map, labels, repeatBadge | modified |
| 2026-12-02 23:51:21 +07:00 | `public/scheduler.html` | 557–570 | — | state, el, escapeHtml, formatDateTime, scheduleBadge, map, labels, repeatBadge | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | — | 3–3 | import express from 'express'; | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | — | 42–42 | const PORT = Number(process.env.PORT \|\| 3000); | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | 108–108 | 110–123 | function normalizePhone(raw) { | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | 110–114 | 125–131 | function requireAuth(req, res, next) { | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | — | 249–282 | app.use(express.static(path.join(__dirname, '..', 'public'))); | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | 244–244 | 295–295 | app.get('/api/health', (_req, res) => { | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | 250–250 | — | app.get('/api/events', requireAuth, (req, res) => { | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | 257–257 | 307–313 | app.get('/api/events', requireAuth, (req, res) => { | modified |
| 2026-12-02 23:51:49 +07:00 | `src/server.js` | 989–989 | 1045–1045 | app.post('/api/autoreplies/test', requireAuth, async (req, res) => { | modified |
| 2026-12-02 23:52:20 +07:00 | `test/dashboard.test.js` | — | 1–76 | startServer, directory, probe, port, child, stopped, request, password | added |
