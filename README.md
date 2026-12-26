# AI Invoice & Kwitansi Generator

Aplikasi web full-stack ringan untuk membuat **Invoice** dan **Kwitansi** profesional dalam format A4 dari deskripsi bahasa Indonesia bebas (*natural language*). Dibangun dengan **React (Vite)**, **Tailwind CSS**, dan **Vercel Serverless Functions** terintegrasi **Gemini API**.

## Fitur Utama

- **AI Parsing Bahasa Natural (`/api/generate-invoice`)**  
  Ketik kalimat singkat (mis. *"Buatkan invoice jasa bikin landing page 750rb untuk Toko Berkah, DP 50%, jatuh tempo 3 hari lagi."*) atau klik tombol **contoh cepat** (*quick prompts*). Gemini API mengembalikan JSON terstruktur ketat (`docType`, `invoiceNumber`, `date`, `dueDate`, `clientName`, `items`, `discount`, `dpPercent`/`dpAmount`, `taxEnabled`, `paymentMethod`, `notes`).
- **Fallback Mode Demo Otomatis**  
  Jika dijalankan lokal tanpa `GEMINI_API_KEY`, endpoint otomatis memakai parser lokal sederhana dengan label jelas **Mode Demo (Fallback)** sehingga seluruh UI tetap dapat diuji.
- **Form Editor Manual & Kalkulasi Real-Time**  
  Edit seluruh hasil AI secara langsung: tambah/hapus baris item, atur qty/harga, diskon (persen atau nominal), PPN opsional (default 11%, dapat diubah), DP (persen atau nominal), tanda lunas, info pengirim/rekening bank, dan logo usaha opsional.
- **Live Preview A4 & Dual Template (Invoice / Kwitansi)**  
  Tampilan 2 kolom di desktop dan tab switch **Editor / Preview** di mobile. Kertas preview selalu berlatar putih bersih meski dalam **Dark Mode** agar akurat saat dicetak atau diekspor. Template **Kwitansi** dilengkapi kalimat **Terbilang** otomatis bahasa Indonesia.
- **Export Client-Side**  
  Unduh **PDF** (`jsPDF` + `jspdf-autotable`), **Excel (`.xlsx`)**, dan **CSV** (`xlsx`/SheetJS dengan proteksi formula injection), cetak langsung via browser, atau salin ringkasan siap kirim ke **WhatsApp/Email**.
- **Riwayat Lokal (`localStorage`)**  
  Simpan, cari, muat ulang, dan hapus riwayat dokumen. Profil pengirim dan preferensi tema juga tersimpan otomatis di browser.

## Struktur Proyek

```text
├── api/
│   ├── _lib/
│   │   ├── demoParser.js        # Parser fallback bahasa Indonesia tanpa API key
│   │   └── schema.js            # Skema Gemini JSON & sanitasi/validasi ketat
│   └── generate-invoice.js      # Vercel Serverless Function (POST /api/generate-invoice)
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── AiPromptPanel.jsx    # Input AI, quick prompts, status badge
│   │   ├── DocumentPreview.jsx  # Live preview A4 Invoice & Kwitansi
│   │   ├── ExportToolbar.jsx    # PDF, Excel, CSV, Print, Salin WA, Simpan
│   │   ├── Header.jsx           # Header, riwayat, toggle Dark/Light
│   │   ├── HistoryDrawer.jsx    # Panel riwayat localStorage
│   │   ├── InvoiceEditor.jsx    # Form editor lengkap
│   │   └── Toast.jsx            # Notifikasi toast
│   ├── utils/
│   │   ├── calculations.js      # Kalkulasi subtotal, diskon, PPN, DP, sisa tagihan
│   │   ├── defaults.js          # Quick prompts, default state, auto-numbering
│   │   ├── exporters.js         # Export PDF, Excel (.xlsx), CSV, teks WA
│   │   ├── formatters.js        # Rupiah, tanggal ID, terbilang()
│   │   └── storage.js           # Helper localStorage aman
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── vercel.json
└── vite.config.js               # Middleware lokal /api/generate-invoice untuk `npm run dev`
```

## Cara Instalasi & Menjalankan Lokal

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Siapkan environment variable (opsional untuk AI live):**
   Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   Lalu isi `GEMINI_API_KEY` dengan API key dari [Google AI Studio](https://aistudio.google.com/apikey):
   ```env
   GEMINI_API_KEY=AIza...
   ```
   > **Catatan Keamanan:** Jangan pernah menambahkan prefix `VITE_` pada `GEMINI_API_KEY`. API key hanya dibaca di sisi server. Jika `.env` belum diisi, aplikasi tetap berjalan lancar menggunakan **Mode Demo (Fallback)**.

3. **Jalankan server development:**
   ```bash
   npm run dev
   ```
   Endpoint `/api/generate-invoice` otomatis dilayani oleh middleware lokal Vite sehingga tidak perlu menjalankan `vercel dev` terlebih dahulu.

## Langkah Deploy ke Vercel

1. **Push repositori ke GitHub/GitLab/Bitbucket** (pastikan file `.env` tidak ikut ter-commit—sudah diabaikan di `.gitignore`).
2. **Import proyek di Vercel Dashboard:**
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Konfigurasi routing `/api/*` dan SPA fallback sudah ditangani oleh `vercel.json`.
3. **Tambahkan Environment Variable di Vercel:**
   - Buka **Project Settings → Environment Variables**.
   - Tambahkan key: `GEMINI_API_KEY` dengan value API key Gemini Anda.
   - *(Opsional)* Tambahkan `GEMINI_MODEL` jika ingin mengganti model default (`gemini-flash-lite-latest`, dengan fallback otomatis ke `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, dan `gemini-3.5-flash`).
   - Pilih environment: **Production**, **Preview**, dan **Development**, lalu klik **Save**.
4. **Deploy / Redeploy** agar Environment Variable aktif di serverless function `/api/generate-invoice`.
