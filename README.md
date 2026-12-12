# RENZZ AI v2.0

Aplikasi personal finance offline-first (PWA). Data di IndexedDB `renzz-ai` (store `tx`, `debts`, `goals`, `meta`), skema tidak berubah dari versi sebelumnya.

## Struktur
- `index.html` – shell, sprite ikon SVG lokal, navigasi bawah
- `style.css` – design system (token, komponen, nav, sheet, form, chat)
- `analytics.css` – komponen grafik
- `db.js` – IndexedDB (+ `putAll` transaksi atomik) · `engine.js` – perhitungan keuangan & AI lokal (tidak diubah rumusnya)
- `app.js` – state, router hash, sheet/modal, aksi data, backup/restore
- `ui.js` – Home, Transaksi, Lainnya, Utang, Target, Pengaturan
- `chat.js` – asisten AI (aturan lokal, bukan LLM) · `analytics.js` – Analitik
- `service-worker.js` (cache `renzz-v5`), `manifest.json`, ikon PNG/SVG

## Menjalankan
Sajikan lewat HTTPS atau localhost (mis. `python3 -m http.server`). Naikkan `V` di `service-worker.js` setiap mengubah file.
