# Courtix — All-in-One Sports Court Management (MVP)

Platform *All-in-One Sports Court Management* berbasis kemitraan (*partnership-based*) dan kecerdasan buatan (AI) multi-platform untuk integrasi operasional *venue*, pemesanan lapangan lintas cabang olahraga, kasir (POS), serta penyelenggaraan *event* olahraga.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

## Akun Demo (Quick Login Switcher)

Seluruh akun demo menggunakan kata sandi: `courtix123`

| Role | Email | Akses |
| :--- | :--- | :--- |
| **Pemain (`PLAYER`)** | `pemain@courtix.id` | Katalog lintas venue, booking, event olahraga, dan tiket saya |
| **Pemilik Venue (`VENUE_OWNER`)** | `owner@courtix.id` | Dashboard mitra penuh (Jadwal & POS, AI Insights, Keuangan & Settlement, Event Mitra) |
| **Staf Kasir (`CASHIER`)** | `kasir@courtix.id` | Dashboard operasional terbatas (Jadwal & POS saja; akses Keuangan diblokir RBAC) |
