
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

## [2026-12-02 23:57:57 +07:00] — Perbaiki draf, pengiriman, dan sinkronisasi inbox

Waktu pencatatan: **2026-12-02 23:57:57 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `9cbee71`; baris sesudah mengacu pada isi staged commit ini.

Verifikasi: Enam uji integrasi lulus, mencakup draf per penerima, submit ganda, pindah layar, pemulihan koneksi, status gagal muat, histori 205 pesan dan cursor baca. Pemeriksaan sintaks dan git diff --check lulus.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-02-23-57-57-9c9cba.json](docs/change-audit/2026-12-02-23-57-57-9c9cba.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 16–16 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 21–21 | 22–22 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 23–23 | 24–24 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 37–37 | 38–38 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 39–39 | 40–40 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 53–53 | 54–54 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 57–57 | 58–58 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 60–60 | 61–61 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 65–65 | 66–66 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 137–137 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 141–145 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 141–143 | 148–148 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 182–186 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 188–193 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 197–197 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 208–208 | 225–225 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 237–243 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 284–288 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 316–316 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 290–290 | 320–320 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 294–294 | 324–324 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 329–329 | 359–360 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 348–348 | 379–381 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 353–358 | 386–512 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 362–362 | 516–516 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 365–369 | 519–527 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 372–373 | 530–530 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 376–384 | 533–533 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 386–398 | 535–536 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 402–404 | 540–546 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 408–408 | 550–550 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 412–418 | 554–559 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 561–561 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 421–428 | 563–574 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 579–580 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 434–439 | — | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 442–443 | 584–592 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 446–446 | — | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 598–598 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 451–453 | 600–607 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 455–455 | 609–618 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 526–539 | 689–694 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 541–544 | 696–696 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 546–555 | 698–704 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 557–558 | 706–707 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | 560–561 | 709–709 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:56:48 +07:00 | `public/index.html` | — | 711–732 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:54:51 +07:00 | `src/db.js` | 141–143 | 141–143 | const stmtGetMessages = db.prepare(` | modified |
| 2026-12-02 23:54:51 +07:00 | `src/db.js` | 147–147 | 147–149 | const stmtMarkRead = db.prepare(` | modified |
| 2026-12-02 23:54:51 +07:00 | `src/db.js` | 296–296 | 298–298 | export function insertMessage({ | modified |
| 2026-12-02 23:54:51 +07:00 | `src/db.js` | 317–318 | 319–326 | export function searchContacts(query, phone) { | modified |
| 2026-12-02 23:54:51 +07:00 | `src/db.js` | 321–322 | 329–330 | export function getMessages(waId, limit = 200) { | modified |
| 2026-12-02 23:54:51 +07:00 | `src/server.js` | — | 210–210 | app.post( | modified |
| 2026-12-02 23:54:51 +07:00 | `src/server.js` | 353–354 | 354–370 | app.get('/api/messages/:waId', requireAuth, (req, res) => { | modified |
| 2026-12-02 23:54:51 +07:00 | `src/server.js` | 372–372 | 388–388 | async function sendWhatsAppText(to, text) { | modified |
| 2026-12-02 23:54:51 +07:00 | `src/server.js` | — | 407–407 | async function sendWhatsAppText(to, text) { | modified |
| 2026-12-02 23:57:06 +07:00 | `test/dashboard.test.js` | — | 77–109 | test('missing password configuration fails closed without disabling the webhook' | modified |
| 2026-12-02 23:57:41 +07:00 | `test/inbox.test.js` | — | 1–102 | source, a, b, fixture, elements, calls, sends, streams | added |

## [2026-12-03 00:00:47 +07:00] — Kirim CSS lokal dan perbaiki aksesibilitas inbox

Waktu pencatatan: **2026-12-03 00:00:47 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `2ae8dc0`; baris sesudah mengacu pada isi staged commit ini.

Verifikasi: Build Tailwind 3.4.17 lulus. CSS lokal, breakpoint desktop, safe area, dan sintaks inline diverifikasi. Enam pengujian backend/frontend lulus serta git diff --check lulus. Audit tampilan browser fisik belum dilakukan.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-03-00-00-47-a30c9d.json](docs/change-audit/2026-12-03-00-00-47-a30c9d.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 14–68 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 83–120 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 134–161 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 168–180 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 205–217 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 256–313 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 378–391 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 528–580 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 617–631 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 678–690 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 774–865 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 893–902 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 912–925 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 965–995 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1005–1034 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1087–1093 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1100–1285 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1319–1339 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1364–1440 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1590–1599 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1609–1767 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1777–1783 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1806–1812 | module/file | modified |
| 2026-12-02 23:59:34 +07:00 | `package-lock.json` | — | 1830–1845 | module/file | modified |
| 2026-12-03 00:00:18 +07:00 | `package.json` | 9–9 | 9–10 | module/file | modified |
| 2026-12-03 00:00:18 +07:00 | `package.json` | — | 16–18 | module/file | modified |
| 2026-12-03 00:00:20 +07:00 | `public/inbox.css` | — | 1–1 | module/file | added |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 5–5 | 5–5 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 7–17 | 7–7 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 19–19 | 9–9 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 29–29 | 19–19 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 31–31 | 21–21 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 48–48 | 38–38 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 67–67 | 57–57 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 78–78 | 68–68 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 100–100 | 90–90 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 126–126 | 116–116 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 130–130 | 120–120 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | — | 132–132 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 176–176 | 167–167 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 201–201 | 192–192 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 211–211 | 202–202 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 308–311 | 299–304 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 342–342 | 335–335 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | — | 529–529 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 629–629 | 623–623 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | — | 627–627 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 655–655 | 650–650 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 679–679 | — | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 685–685 | 679–679 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 843–843 | 837–839 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 846–846 | 842–842 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | — | 846–846 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 854–854 | 851–854 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 861–861 | 861–867 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | — | 897–897 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 897–897 | 904–904 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | 899–899 | 906–912 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-03 00:00:01 +07:00 | `public/index.html` | — | 918–936 | state, el, formatTime, d, escapeHtml, statusTick, renderConversations, q | modified |
| 2026-12-02 23:59:22 +07:00 | `src/inbox.css` | — | 1–21 | module/file | added |

## [2026-12-04 21:43:23 +07:00] — Tambah notifikasi WhatsApp instan dari QuizB, LPPAI, dan Maktab

Waktu pencatatan: **2026-12-04 21:43:23 +07:00**. Waktu pada tabel adalah modifikasi terakhir file, bukan rekonstruksi setiap edit. Baris sebelum mengacu pada commit `ec384e6`; baris sesudah mengacu pada isi staged commit ini.

Alasan: mengirim satu pesan per kejadian baru ke nomor `NOTIFY_TO`; database sumber hanya dibaca, nonaktif sebelum `NOTIFY_ENABLED=1`.

Verifikasi: Sintaks JavaScript lulus. Seluruh 11 pengujian lulus pada pengulangan; putaran pertama satu uji dashboard lama gagal karena batas waktu start server. git diff --check lulus. Belum diaktifkan atau diuji kirim di server.

Audit terstruktur beserta hash isi staged dan diff: [2026-12-04-21-43-23-903049.json](docs/change-audit/2026-12-04-21-43-23-903049.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-04 21:42:43 +07:00 | `.env.example` | — | 14–23 | konfigurasi NOTIFY_* | modified |
| 2026-12-04 21:42:42 +07:00 | `src/db.js` | — | 307–310 | getLastInboundTimestamp | modified |
| 2026-12-04 21:42:42 +07:00 | `src/notifier.js` | — | 1–328 | buildSources, createQuery, createNotifier, startNotifier, checkSources | added |
| 2026-12-04 21:42:43 +07:00 | `src/server.js` | — | 16–16 | import dan app.listen: startNotifier | modified |
| 2026-12-04 21:42:43 +07:00 | `src/server.js` | — | 39–39 | import dan app.listen: startNotifier | modified |
| 2026-12-04 21:42:43 +07:00 | `src/server.js` | — | 1066–1066 | import dan app.listen: startNotifier | modified |
| 2026-12-04 21:42:42 +07:00 | `test/notifier.test.js` | — | 1–110 | pengujian notifikasi | added |

## [2026-12-04 21:52:04 +07:00] — Aktifkan notifikasi instan di server

Perubahan operasional di VPS pada kode `e9b17c6`; tidak ada file kode yang berubah.

- Akun MariaDB `ubuntu@localhost` (autentikasi unix_socket, tanpa password) dengan SELECT per kolom pada tabel sumber `quic1934_upgrade` dan `quic1934_lppai`.
- Variabel `NOTIFY_*` ditambahkan ke `.env` server; salinan sebelumnya di `/home/ubuntu/vps-backups/`. Layanan `wa-maktab` di-restart.
- Verifikasi: 10 sumber terbaca; layanan aktif; 2 notifikasi pencarian pertama berstatus `sent`. Penerimaan di ponsel belum dikonfirmasi.
- Mematikan: ubah `NOTIFY_ENABLED=0`, lalu `sudo systemctl restart wa-maktab`.

## [2026-12-04 22:12:53 +07:00] — Ubah notifikasi menjadi laporan 5 menit bertabel dan ber-IP

Waktu pencatatan: **2026-12-04 22:12:53 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `9a9cb92`.

Alasan: lalu lintas pesan per kejadian terlalu tinggi. Kini satu laporan tiap 300 detik (maksimal tiga pesan bila panjang), dengan tabel jumlah dan IP unik serta rincian ber-IP. IP QuizB berasal dari tabel `notify_event_ips` (commit QUIZB-EVENT-IP di up.quizb.my.id); IP CBT LPPAI memakai login berhasil terakhir; IP user baru Maktab memakai kunjungan terakhir. Tabel `outbox` lama dihapus.

Verifikasi: Sintaks JavaScript dan 12 pengujian lulus; git diff --check lulus. Pemasangan di server diverifikasi terpisah.

Audit: [2026-12-04-22-12-53-e10282.json](docs/change-audit/2026-12-04-22-12-53-e10282.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-04 22:11:55 +07:00 | `.env.example` | 15–15 | 15–15 | NOTIFY_INTERVAL_SECONDS | modified |
| 2026-12-04 22:11:55 +07:00 | `.env.example` | 23–23 | 23–23 | NOTIFY_INTERVAL_SECONDS | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 1–1 | 1–1 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 12–12 | 12–14 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 21–21 | 23–37 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 25–25 | 41–41 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 27–28 | 43–45 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 30–34 | 47–49 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 37–37 | 52–52 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 39–39 | — | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 41–41 | 55–58 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 44–45 | 61–61 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | — | 79–80 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 66–69 | 84–86 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 74–75 | 91–92 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 83–83 | 100–100 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 85–88 | 102–104 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 97–97 | 113–113 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 99–101 | 115–116 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 103–104 | 118–119 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 107–107 | 122–122 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 110–112 | 125–126 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 114–116 | 128–129 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 118–119 | 131–132 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 121–122 | 134–136 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | — | 141–202 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 157–157 | 233–233 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | — | 237–237 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 162–164 | 239–241 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 166–166 | 243–243 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 171–172 | 248–249 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 198–198 | 275–275 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 213–231 | — | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 233–233 | 291–292 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 236–236 | 295–295 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 241–241 | — | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 243–243 | 301–301 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 245–245 | 303–304 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 250–250 | 309–309 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 252–252 | — | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 264–264 | 322–322 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 284–284 | 342–342 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | — | 359–359 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `src/notifier.js` | 316–316 | 375–375 | buildSources, reportTable, detailLines, buildReport, createNotifier, readConfig, checkSources | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 7–7 | 7–7 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 15–17 | 15–18 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 39–39 | 40–40 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 44–44 | 45–45 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 46–48 | 47–50 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 52–54 | 54–60 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 67–67 | 73–73 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 70–70 | 76–76 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 77–77 | — | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 80–81 | — | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 86–86 | 89–101 | pengujian laporan | modified |
| 2026-12-04 22:11:55 +07:00 | `test/notifier.test.js` | 107–107 | 122–123 | pengujian laporan | modified |

## [2026-12-04 22:21:27 +07:00] — Pasang laporan 5 menit di server

Perubahan operasional atas persetujuan pengguna; tidak ada file kode yang berubah.

- Tabel `quic1934_upgrade.notify_event_ips` dibuat; akun `ubuntu` diberi SELECT atas tabel itu dan kolom `user_id`, `ip_address` pada log login LPPAI.
- Server memakai wa.maktab `0722c47` dan QuizB `adcf134`; `NOTIFY_INTERVAL_SECONDS=300`; salinan `.env` di `/home/ubuntu/vps-backups/`.
- Verifikasi: lint PHP, tulis IP lewat akun database QuizB (di-rollback), halaman QuizB HTTP 200, dan laporan 22.14–22.19 WIB berstatus `sent` dengan 5 kejadian ber-IP.
- Keterbatasan: IP user baru Maktab selalu kosong karena `visit_logs` tidak mengisi `user_id`.

## [2026-12-04 22:22:51 +07:00] — Isi IP user baru Maktab dari log pencarian dan tanya AI

Waktu pencatatan: **2026-12-04 22:22:51 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `771af45`.

Alasan: visit_logs tidak mengisi user_id, sehingga IP user baru selalu kosong. Kini memakai search_logs lalu ask_logs milik user tersebut.

Verifikasi: Sintaks JavaScript dan 12 pengujian lulus; git diff --check lulus. Pemasangan di server diverifikasi terpisah.

Audit: [2026-12-04-22-22-51-44a107.json](docs/change-audit/2026-12-04-22-22-51-44a107.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-04 22:22:26 +07:00 | `src/notifier.js` | 134–134 | 134–136 | buildSources: maktab.user | modified |
| 2026-12-04 22:22:42 +07:00 | `test/notifier.test.js` | 15–17 | 15–16 | pengujian laporan | modified |
| 2026-12-04 22:22:42 +07:00 | `test/notifier.test.js` | 49–50 | 48–50 | pengujian laporan | modified |
| 2026-12-04 22:22:42 +07:00 | `test/notifier.test.js` | 55–56 | 55–56 | pengujian laporan | modified |
| 2026-12-04 22:22:42 +07:00 | `test/notifier.test.js` | — | 60–61 | pengujian laporan | modified |

## [2026-12-04 22:27:38 +07:00] — Tambah ringkasan kunjungan halaman ke laporan

Waktu pencatatan: **2026-12-04 22:27:38 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `5b767d3`.

Alasan: pengguna meminta data kunjungan quizb.my.id, maktab.my.id, dan lppai.quizb.my.id. nginx mencatat GET halaman HTML non-bot tanpa query string ke wa-visits.log; laporan menampilkan hit, IP unik, dan lima IP teratas per web.

Verifikasi: Sintaks JavaScript dan 13 pengujian lulus; git diff --check lulus. Konfigurasi nginx diuji saat pemasangan.

Audit: [2026-12-04-22-27-38-d2a075.json](docs/change-audit/2026-12-04-22-27-38-d2a075.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-04 22:27:19 +07:00 | `.env.example` | — | 21–22 | NOTIFY_VISIT_LOG | modified |
| 2026-12-04 22:27:19 +07:00 | `deploy/nginx-wa-visits.conf` | — | 1–30 | log kunjungan | added |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 16–17 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | 71–71 | 73–99 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 168–168 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 174–192 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | 177–177 | 225–227 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | 179–179 | 229–230 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 316–346 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 348–348 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | 277–277 | 360–360 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 427–427 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:29 +07:00 | `src/notifier.js` | — | 459–464 | formatVisits, readLines, visitSection, buildReport, collectLog, checkSources | modified |
| 2026-12-04 22:27:19 +07:00 | `test/notifier.test.js` | 2–2 | 2–2 | pengujian kunjungan | modified |
| 2026-12-04 22:27:19 +07:00 | `test/notifier.test.js` | — | 94–123 | pengujian kunjungan | modified |

## [2026-12-04 22:33:59 +07:00] — Pasang pencatat kunjungan di server

Perubahan operasional atas persetujuan pengguna; tidak ada file kode yang berubah sejak `1815499`.

- `deploy/nginx-wa-visits.conf` dipasang sebagai `/etc/nginx/conf.d/wa-visits.conf`; `nginx -t` lulus lalu nginx di-reload.
- `NOTIFY_VISIT_LOG=/var/log/nginx/wa-visits.log` ditambahkan ke `.env`; `wa-maktab` di-restart.
- Verifikasi: tiga web HTTP 200, query string uji tidak tercatat, laporan 22.28–22.33 WIB berstatus `sent` dan memuat tabel kunjungan. Pembacaan setelah rotasi log harian belum teramati di server.
- Melepas: hapus berkas conf.d tersebut, reload nginx, dan kosongkan `NOTIFY_VISIT_LOG`.

## [2026-12-04 22:44:09 +07:00] — Abaikan aktivitas admin pada laporan

Waktu pencatatan: **2026-12-04 22:44:09 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `d34daa3`.

Alasan: pengguna meminta aktivitas dan kunjungan admin diabaikan. Login admin LPPAI tetap diringkas satu baris berisi IP demi keamanan; Login As diabaikan; nginx melewati cookie wa_skip dan maktabah_admin_session.

Verifikasi: Sintaks JavaScript dan 14 pengujian lulus; git diff --check lulus. nginx diuji saat pemasangan.

Audit: [2026-12-04-22-44-09-4edb7f.json](docs/change-audit/2026-12-04-22-44-09-4edb7f.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-04 22:43:24 +07:00 | `deploy/nginx-wa-visits.conf` | 25–25 | 25–26 | map wa_visit | modified |
| 2026-12-04 22:43:24 +07:00 | `deploy/nginx-wa-visits.conf` | 27–27 | 28–28 | map wa_visit | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | — | 40–41 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 44–44 | 46–46 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 59–59 | 61–61 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 63–63 | 65–65 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 112–112 | 114–114 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 114–114 | 116–116 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 119–119 | 121–121 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 128–128 | 130–130 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 131–131 | 133–133 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 141–141 | 143–143 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 143–144 | 145–150 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 156–157 | 162–164 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 159–160 | 166–168 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 162–162 | 170–170 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 166–166 | 174–174 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | — | 201–208 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 227–227 | 243–244 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `src/notifier.js` | 229–230 | 246–247 | isAdmin, buildSources, adminSection, buildReport | modified |
| 2026-12-04 22:43:24 +07:00 | `test/notifier.test.js` | 14–14 | 14–14 | pengujian admin | modified |
| 2026-12-04 22:43:24 +07:00 | `test/notifier.test.js` | — | 124–151 | pengujian admin | modified |

## [2026-12-04 22:45:03 +07:00] — Pasang penyaringan admin di server

Perubahan operasional atas persetujuan pengguna.

- Kolom `notify_event_ips.is_admin` ditambahkan; akun `ubuntu` diberi SELECT atas kolom itu, `role` pada kedua tabel users, dan `keterangan` pada log login LPPAI.
- Server: QuizB `cf3617e`, LPPAI `a695fbc`, wa.maktab `8ef5ad8`; konfigurasi nginx diperbarui (salinan lama `/home/ubuntu/vps-backups/wa-visits.conf.bak`).
- Verifikasi: uji PHP lulus di server; 11 sumber terbaca; enam kunjungan bercookie admin tidak menambah log, satu kunjungan biasa menambah satu baris; QuizB dan LPPAI menghapus cookie `wa_skip` untuk non-admin.
- Belum teramati: pemasangan cookie pada sesi admin sungguhan.

## [2026-12-04 22:52:40 +07:00] — Kecualikan IP server dari hitungan kunjungan

Waktu pencatatan: **2026-12-04 22:52:40 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `b5371b6`.

Alasan: uji coba dari server muncul sebagai pengunjung teratas di laporan.

Verifikasi: git diff --check lulus; tidak ada kode JavaScript berubah. nginx diuji saat pemasangan.

Audit: [2026-12-04-22-52-40-fc6a32.json](docs/change-audit/2026-12-04-22-52-40-fc6a32.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-04 22:52:40 +07:00 | `deploy/nginx-wa-visits.conf` | — | 25–31 | map wa_server dan wa_visit | modified |
| 2026-12-04 22:52:40 +07:00 | `deploy/nginx-wa-visits.conf` | 26–26 | 33–33 | map wa_server dan wa_visit | modified |

## [2026-12-06 00:20:51 +07:00] — Laporkan penanya autoreply dengan nomor HP

Waktu pencatatan: **2026-12-06 00:20:51 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `8cc1c44`.

Alasan: pertanyaan lewat autoreply tercatat di maktab sebagai IP server. Kini penanya autoreply (kata kunci maktabah) dilaporkan dengan nomor dan nama kontak dari `data/wa.db`; panggilan localhost ber-user-agent `node` dibuang dari pencarian dan tanya AI Maktab; nomor `NOTIFY_TO` dikecualikan. Web dan APK tetap ber-IP.

Verifikasi: Sintaks JavaScript dan 15 pengujian lulus di lokal (satu uji dashboard gagal start server pada putaran pertama, lulus saat diulang); git diff --check lulus. Pemasangan di server diverifikasi terpisah.

Audit: [2026-12-06-00-20-51-df3e3c.json](docs/change-audit/2026-12-06-00-20-51-df3e3c.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 37–37 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 44–46 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 68–68 | 72–72 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 74–74 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 80–96 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 101–101 | 123–123 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 162–162 | 184–184 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 164–164 | 186–186 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 166–166 | 188–188 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 168–168 | 190–190 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 198–198 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 254–254 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 234–234 | 258–258 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | 276–276 | 300–300 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `src/notifier.js` | — | 466–466 | sumber wa.autoreply dan filter localhost | modified |
| 2026-12-06 00:20:01 +07:00 | `test/notifier.test.js` | 15–16 | 15–16 | pengujian autoreply | modified |
| 2026-12-06 00:20:01 +07:00 | `test/notifier.test.js` | — | 187–236 | pengujian autoreply | modified |

## [2026-12-06 00:21:28 +07:00] — Pasang pelaporan penanya autoreply di server

Perubahan operasional atas persetujuan pengguna.

- Server: wa.maktab `194a11c` (sebelumnya `8cc1c44`); `wa-maktab` di-restart; tidak ada perubahan `.env`.
- Verifikasi: 9 pengujian notifier lulus di server; 12 sumber terbaca; layanan aktif; health HTTP 200; watermark `wa.autoreply` terbentuk. Uji baca pada pesan terbaru: 6 pesan masuk, 1 dikenali sebagai pertanyaan dan bernama.
- Belum teramati: laporan WhatsApp yang memuat bagian autoreply.
- Mengembalikan: `git revert 194a11c`, push, pull di server, lalu restart `wa-maktab`.

## [2026-12-06 00:34:29 +07:00] — Halaman pengaturan Laporan dan nomor penerima ikut dilaporkan

Waktu pencatatan: **2026-12-06 00:34:29 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `3bbf67f`.

Alasan: pengguna meminta selang, isi laporan, dan opsi admin dapat diatur dari dashboard; pertanyaan autoreply dari nomor penerima tidak muncul karena dikecualikan. Halaman `/report` menyimpan pengaturan ke `data/report-settings.json` dan berlaku tanpa restart; nomor penerima kini ikut dilaporkan secara bawaan.

Verifikasi: 19 pengujian lulus; halaman diperiksa di server uji lokal (masuk, simpan, pratinjau, lebar ponsel); git diff --check lulus. Pemasangan di server diverifikasi terpisah.

Audit: [2026-12-06-00-34-29-2d2fe2.json](docs/change-audit/2026-12-06-00-34-29-2d2fe2.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-06 00:33:53 +07:00 | `.env.example` | 15–15 | 15–16 | konfigurasi NOTIFY_* | modified |
| 2026-12-06 00:32:38 +07:00 | `public/autoreply.html` | — | 47–49 | navigasi Laporan | modified |
| 2026-12-06 00:32:38 +07:00 | `public/autoreply.html` | 205–205 | 208–208 | navigasi Laporan | modified |
| 2026-12-06 00:32:38 +07:00 | `public/autoreply.html` | — | 221–224 | navigasi Laporan | modified |
| 2026-12-06 00:32:37 +07:00 | `public/index.html` | — | 99–101 | navigasi Laporan | modified |
| 2026-12-06 00:32:37 +07:00 | `public/index.html` | 201–201 | 204–204 | navigasi Laporan | modified |
| 2026-12-06 00:32:37 +07:00 | `public/index.html` | — | 217–220 | navigasi Laporan | modified |
| 2026-12-06 00:32:38 +07:00 | `public/scheduler.html` | — | 96–98 | navigasi Laporan | modified |
| 2026-12-06 00:32:38 +07:00 | `public/scheduler.html` | 205–205 | 208–208 | navigasi Laporan | modified |
| 2026-12-06 00:32:38 +07:00 | `public/scheduler.html` | — | 221–224 | navigasi Laporan | modified |
| 2026-12-06 00:33:14 +07:00 | `public/inbox.css` | 1–1 | 1–1 | build Tailwind | modified |
| 2026-12-06 00:33:06 +07:00 | `public/report.html` | — | 1–266 | halaman pengaturan laporan | added |
| 2026-12-06 00:32:37 +07:00 | `src/report-settings.js` | — | 1–84 | defaultSettings, mergeSettings, createSettingsStore | added |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | — | 8–8 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 17–17 | — | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 25–39 | — | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 41–41 | — | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 43–43 | 27–30 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 48–48 | 35–35 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 50–50 | 37–37 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 69–69 | 56–56 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 87–87 | 74–74 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 91–91 | 78–78 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 138–138 | 125–125 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 155–155 | 142–142 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 167–169 | 154–156 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 171–171 | 158–158 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 186–186 | 173–173 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 190–190 | 177–177 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 196–196 | 183–183 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 205–205 | 192–192 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 209–209 | 196–196 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 217–217 | 204–204 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 232–232 | 219–219 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 235–235 | 222–222 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | — | 228–228 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 265–265 | 253–253 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 270–270 | 258–260 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 326–327 | 316–317 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 357–358 | 347–359 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | — | 361–366 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 382–382 | 389–389 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 401–401 | 408–408 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 417–417 | 424–426 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 427–427 | 436–436 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | — | 450–457 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 446–448 | 463–467 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 456–456 | 475–498 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 474–474 | 516–516 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | — | 523–523 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 487–487 | 530–530 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/notifier.js` | 489–492 | 532–554 | pengaturan laporan, pratinjau, jadwal | modified |
| 2026-12-06 00:32:37 +07:00 | `src/server.js` | 39–39 | 39–40 | /report dan /api/report | modified |
| 2026-12-06 00:32:37 +07:00 | `src/server.js` | — | 295–338 | /report dan /api/report | modified |
| 2026-12-06 00:32:37 +07:00 | `src/server.js` | 1066–1066 | 1111–1113 | /report dan /api/report | modified |
| 2026-12-06 00:32:38 +07:00 | `test/dashboard.test.js` | — | 71–90 | pengujian API laporan | modified |
| 2026-12-06 00:32:38 +07:00 | `test/notifier.test.js` | — | 8–8 | pengujian pengaturan | modified |
| 2026-12-06 00:32:38 +07:00 | `test/notifier.test.js` | 9–9 | 10–10 | pengujian pengaturan | modified |
| 2026-12-06 00:32:38 +07:00 | `test/notifier.test.js` | — | 30–30 | pengujian pengaturan | modified |
| 2026-12-06 00:32:38 +07:00 | `test/notifier.test.js` | — | 211–211 | pengujian pengaturan | modified |
| 2026-12-06 00:32:38 +07:00 | `test/notifier.test.js` | — | 218–218 | pengujian pengaturan | modified |
| 2026-12-06 00:32:38 +07:00 | `test/notifier.test.js` | — | 241–294 | pengujian pengaturan | modified |

## [2026-12-06 00:35:06 +07:00] — Pasang halaman pengaturan Laporan di server

Perubahan operasional atas persetujuan pengguna.

- Server: wa.maktab `9dadd02` (sebelumnya `3bbf67f`); `wa-maktab` di-restart; tidak ada perubahan `.env`.
- Verifikasi: 12 pengujian notifier lulus di server; 12 sumber terbaca; layanan aktif; `/report` HTTP 200 dan `/api/report` tanpa sesi 401.
- Belum teramati: penyimpanan pengaturan lewat sesi operator di server dan laporan yang memuat pertanyaan dari nomor penerima.
- Mengembalikan: `git revert 9dadd02`, push, pull di server, lalu restart `wa-maktab`.

## [2026-12-06 00:43:56 +07:00] — Halaman ganti password dashboard

Waktu pencatatan: **2026-12-06 00:43:56 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `301fd9e`.

Alasan: pengguna meminta password dapat diganti dari web. Halaman `/password` meminta password saat ini, menyimpan hash scrypt password baru di `data/dashboard-password.json` (menggantikan `APP_PASSWORD`), mengeluarkan sesi lain, dan membatasi percobaan. Berkas hash yang rusak mengunci dashboard. Pemulihan: hapus berkas itu lalu restart.

Verifikasi: 20 pengujian lulus; ganti password dicoba di server uji lokal; git diff --check lulus. Pemasangan di server diverifikasi terpisah.

Audit: [2026-12-06-00-43-56-f3be1f.json](docs/change-audit/2026-12-06-00-43-56-f3be1f.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-06 00:43:15 +07:00 | `.env.example` | — | 10–10 | APP_PASSWORD | modified |
| 2026-12-06 00:39:19 +07:00 | `public/autoreply.html` | — | 50–52 | navigasi Ganti Password | modified |
| 2026-12-06 00:39:19 +07:00 | `public/index.html` | — | 102–104 | navigasi Ganti Password | modified |
| 2026-12-06 00:39:19 +07:00 | `public/scheduler.html` | — | 99–101 | navigasi Ganti Password | modified |
| 2026-12-06 00:39:19 +07:00 | `public/report.html` | — | 49–51 | navigasi Ganti Password | modified |
| 2026-12-06 00:39:19 +07:00 | `public/report.html` | — | 67–67 | navigasi Ganti Password | modified |
| 2026-12-06 00:39:20 +07:00 | `public/password.html` | — | 1–170 | halaman ganti password | added |
| 2026-12-06 00:39:19 +07:00 | `src/dashboard-password.js` | — | 1–49 | createPasswordStore | added |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | 3–3 | 3–3 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | — | 39–39 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | 117–117 | 118–118 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | — | 128–141 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | 129–129 | 144–144 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | 253–253 | 268–268 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | 255–255 | 270–270 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | 257–267 | 272–277 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | — | 279–279 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:39:19 +07:00 | `src/server.js` | — | 298–327 | sesi, /api/auth/password, /password | modified |
| 2026-12-06 00:42:35 +07:00 | `test/dashboard.test.js` | 4–4 | 4–4 | pengujian ganti password | modified |
| 2026-12-06 00:42:35 +07:00 | `test/dashboard.test.js` | 10–11 | 10–11 | pengujian ganti password | modified |
| 2026-12-06 00:42:35 +07:00 | `test/dashboard.test.js` | 28–28 | 28–28 | pengujian ganti password | modified |
| 2026-12-06 00:42:35 +07:00 | `test/dashboard.test.js` | — | 91–123 | pengujian ganti password | modified |

## [2026-12-06 00:46:22 +07:00] — Pasang halaman ganti password di server

Perubahan operasional atas persetujuan pengguna.

- Server: wa.maktab `84d3144` (sebelumnya `301fd9e`); `wa-maktab` di-restart; tidak ada perubahan `.env`.
- Verifikasi: 17 pengujian notifier dan dashboard lulus di server; layanan aktif; `/password` HTTP 200; ganti password tanpa sesi 401.
- Password belum diganti; `APP_PASSWORD` di `.env` masih berlaku.
- Mengembalikan: hapus `data/dashboard-password.json` bila ada, `git revert 84d3144`, push, pull di server, lalu restart `wa-maktab`.

## [2026-12-06 04:34:53 +07:00] — Centang "Ingat saya di perangkat ini" pada login

Waktu pencatatan: **2026-12-06 04:34:53 +07:00**. Waktu pada tabel adalah modifikasi terakhir file. Baris sebelum mengacu pada commit `ee28f40`.

Alasan: pengguna meminta login dapat diingat. Jika dicentang, sesi berlaku 30 hari dan bertahan saat restart (hanya hash token disimpan di `data/dashboard-sessions.json`); keluar, ganti password, atau ubah `APP_PASSWORD` menggugurkannya. Tanpa centang tetap 12 jam. Batas tunggu server uji diperpanjang. Pemulihan: `git revert` commit ini, lalu restart `wa-maktab`.

Verifikasi: 21 pengujian lulus; login dengan centang dicoba di server uji lokal; git diff --check lulus. Pemasangan di server diverifikasi terpisah. Satu uji dashboard sempat gagal menyalakan server uji sebelum batas tunggunya diperpanjang.

Audit: [2026-12-06-04-34-53-098a2b.json](docs/change-audit/2026-12-06-04-34-53-098a2b.json).

| Modifikasi terakhir (WIB) | File | Baris sebelum | Baris sesudah | Bagian / simbol | Perubahan |
|---|---|---|---|---|---|
| 2026-12-06 00:58:13 +07:00 | `public/autoreply.html` | — | 19–22 | centang Ingat saya | modified |
| 2026-12-06 00:58:13 +07:00 | `public/index.html` | — | 20–23 | centang Ingat saya | modified |
| 2026-12-06 00:58:13 +07:00 | `public/password.html` | — | 19–22 | centang Ingat saya | modified |
| 2026-12-06 00:58:13 +07:00 | `public/report.html` | — | 19–22 | centang Ingat saya | modified |
| 2026-12-06 00:58:13 +07:00 | `public/scheduler.html` | — | 19–22 | centang Ingat saya | modified |
| 2026-12-06 00:58:13 +07:00 | `public/dashboard-auth.js` | 27–27 | 27–30 | login mengirim remember | modified |
| 2026-12-06 00:58:20 +07:00 | `public/inbox.css` | 1–1 | 1–1 | build Tailwind | modified |
| 2026-12-06 00:58:13 +07:00 | `src/dashboard-password.js` | 3–3 | 3–3 | createPasswordStore.stamp | modified |
| 2026-12-06 00:58:13 +07:00 | `src/dashboard-password.js` | — | 40–41 | createPasswordStore.stamp | modified |
| 2026-12-06 00:58:13 +07:00 | `src/dashboard-sessions.js` | — | 1–80 | createSessionStore | added |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 3–3 | — | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | — | 39–39 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 115–116 | — | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | — | 117–117 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 146–147 | 145–146 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 279–279 | — | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 281–287 | 279–281 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 292–293 | 286–286 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 315–320 | 308–308 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:13 +07:00 | `src/server.js` | 398–398 | 386–387 | sesi login, logout, ganti password, SSE | modified |
| 2026-12-06 00:58:40 +07:00 | `test/dashboard.test.js` | 31–31 | 31–31 | uji sesi tersimpan, batas tunggu server uji | modified |
| 2026-12-06 00:58:40 +07:00 | `test/dashboard.test.js` | — | 124–167 | uji sesi tersimpan, batas tunggu server uji | modified |

## [2026-12-06 04:36:41 +07:00] — Pasang centang "Ingat saya" di server

Perubahan operasional atas persetujuan pengguna.

- Server: wa.maktab `74e9d8a` (sebelumnya `ee28f40`); `wa-maktab` di-restart; tidak ada perubahan `.env`.
- Verifikasi: 18 pengujian notifier dan dashboard lulus di server; layanan aktif; `/api/health` HTTP 200; centang ada di kelima halaman; `/api/conversations` tanpa sesi 401.
- Belum teramati: login dengan centang memakai password operator di server.
- Mengembalikan: `git revert 74e9d8a`, push, pull di server, lalu restart `wa-maktab`.
