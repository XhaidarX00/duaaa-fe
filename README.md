# Duaan Frontend (React + Vite)

Frontend web *mobile-first* & **Telegram Mini App** untuk **Duaan** — ruang kencan virtual untuk pasangan jarak jauh dengan 23 game interaktif, Voice Call WebRTC, Date Recap, dan Admin Panel.

## Tech Stack
- **React 18** + **Vite 5**
- **Tailwind CSS 3** + **Lucide React**
- **Telegram WebApp SDK** (`https://telegram.org/js/telegram-web-app.js`)
- **WebSocket** (`RoomSyncService`) + **WebRTC** (`VoiceCallService`)

## Fitur Utama
- **23 Game Interaktif:**
  - **7 Game Bawaan:** *How Well Do You Know Me*, *Honest Cards*, *Truth or Dare*, *Color Match*, *Love Match*, *IQ Duel*, dan *Escape Room*.
  - **16 Game Kuis & Tebak-tebakan (`dbgame`):** *Asah Otak*, *Cak Lontong*, *Family 100*, *Siapakah Aku*, *Susun Kata*, *Tebak Bendera*, *Tebak Bendera 2*, *Tebak Gambar*, *Tebak Kabupaten*, *Tebak Kalimat*, *Tebak Kata*, *Tebak Kimia*, *Tebak Lagu*, *Tebak Lirik*, *Tebak-tebakan*, dan *Teka-teki*.
- **Telegram Mini App First:** Auto-detect TMA vs desktop preview (`430px`), fullscreen (`Bot API 8.0+`), safe-area insets, `BackButton` native, `HapticFeedback`, serta `TelegramOnlyGate` jika dibuka di luar Telegram pada build produksi.
- **Real-time Room & Voice Call:** Sinkronisasi state game via WebSocket (dengan fallback `BroadcastChannel` saat tes 2 tab lokal tanpa backend) dan panggilan suara P2P WebRTC.
- **Date Recap & Riwayat Cloud:** Kartu rekap kencan (`recapCanvas`) yang dapat dikirim ke chat Telegram serta riwayat bermain yang tersinkronisasi ke PostgreSQL.
- **Admin Panel:** Kelola status aktif game dan bank soal langsung dari dalam aplikasi untuk user dengan `TELEGRAM_ADMIN_ID`.

## Environment Variables
Salin `.env.example` menjadi `.env` (jangan pernah commit `.env` ke Git):

| Variabel | Wajib (Prod) | Keterangan |
| --- | --- | --- |
| `VITE_API_URL` | Ya | URL REST API backend. Gunakan `/` untuk dev lokal (lewat Vite proxy) atau `https://<backend>.onrender.com` di Vercel. |
| `VITE_WS_URL` | Ya | URL WebSocket backend. Gunakan `/ws` untuk dev lokal atau `wss://<backend>.onrender.com/ws` di Vercel. Kosongkan untuk fallback `BroadcastChannel`. |
| `VITE_TG_BOT_USERNAME` | Ya | Username bot Telegram tanpa `@` untuk link undangan room (`https://t.me/<bot>?start=room_XXXXX`). |
| `VITE_TURN_URL` | Opsional | URL TURN server (mis. Metered.ca / Cloudflare) untuk koneksi WebRTC di jaringan 4G/NAT ketat. |
| `VITE_TURN_USERNAME` | Opsional | Username TURN server. |
| `VITE_TURN_CREDENTIAL` | Opsional | Password/credential TURN server. |
| `VITE_DEBUG_LOG` | Tidak | Set `true` untuk menampilkan log debug di console browser (default `false`). |

## Menjalankan Secara Lokal
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Pada mode `npm run dev`, [vite.config.js](./vite.config.js) otomatis mem-proxy `/api`, `/ws`, dan `/healthz` ke `http://localhost:8080`.

Build produksi:
```bash
npm run build
```

## Deploy ke Vercel
1. Buat project baru di Vercel dan arahkan ke repository ini.
2. Set **Root Directory** ke `frontend` (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. [vercel.json](./vercel.json) sudah dikonfigurasi untuk SPA rewrite (`/(.*)` → `/index.html`).
4. Tambahkan Environment Variables di Vercel (`VITE_API_URL`, `VITE_WS_URL`, `VITE_TG_BOT_USERNAME`, dan opsional `VITE_TURN_*` + `VITE_DEBUG_LOG=false`), lalu deploy.
5. Setelah mendapatkan domain `https://...vercel.app`, daftarkan URL tersebut di `ALLOWED_ORIGINS` & `MINI_APP_URL` backend Render serta di `@BotFather`.
