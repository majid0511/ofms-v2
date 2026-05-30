# OFMS v2 — Multi-Organization Finance Management System

Sistem manajemen keuangan multi-organisasi dengan notifikasi WhatsApp otomatis.

## Fitur Utama

- **Multi Organisasi** — satu user bisa bergabung ke banyak organisasi, switcher di sidebar
- **5 Level Role** — Owner → Admin → Bendahara → Anggota → Penonton
- **Notifikasi WhatsApp** — auto-notif via Fonnte/Wablas/WhaCenter saat ada transaksi, pembayaran, anggota baru
- **Reminder Jatuh Tempo** — scheduler harian H-3, H-1, H pukul 08:00
- **Transaksi** — pemasukan & pengeluaran dengan kategori, filter, export
- **Hutang & Piutang** — tracking cicilan, progress bar, riwayat pembayaran
- **Laporan** — chart bulanan, export Excel & PDF
- **Audit Log** — rekam semua aktivitas per organisasi
- **Super Admin** — kelola semua organisasi di platform

## Stack

| Layer      | Tech                                 |
|------------|--------------------------------------|
| Frontend   | React 18, Vite, Tailwind CSS, Recharts |
| Backend    | Node.js, Express                     |
| Database   | MySQL 8                              |
| Auth       | JWT + bcrypt                         |
| WA Gateway | Fonnte (recommended), Wablas, WhaCenter |

## Quick Start

### Docker (recommended)
```bash
docker-compose up -d
```
Akses: http://localhost:3000

### Manual

**Backend:**
```bash
cd backend
cp .env.example .env   # edit sesuai konfigurasi DB
npm install
node src/server.js
```

**Frontend:**
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

**Database:**
```bash
mysql -u root -p < database/schema.sql
```

## Default Login (Super Admin)
- Email: `superadmin@ofms.id`
- Password: `Admin@1234`

## Setup Notifikasi WhatsApp

1. Daftar di [fonnte.com](https://fonnte.com)
2. Sambungkan nomor WhatsApp (scan QR)
3. Salin API Token
4. Di OFMS → **Notif WhatsApp** → isi API key & nomor penerima
5. Klik **Kirim Tes** untuk verifikasi

## Role & Akses

| Fitur                  | Owner | Admin | Bendahara | Anggota | Penonton |
|------------------------|:-----:|:-----:|:---------:|:-------:|:--------:|
| Lihat dashboard        | ✓     | ✓     | ✓         | ✓       | ✓        |
| Input transaksi        | ✓     | ✓     | ✓         | -       | -        |
| Kelola hutang/piutang  | ✓     | ✓     | ✓         | -       | -        |
| Kelola kategori        | ✓     | ✓     | ✓         | -       | -        |
| Manajemen anggota      | ✓     | ✓     | -         | -       | -        |
| Pengaturan WA          | ✓     | ✓     | -         | -       | -        |
| Pengaturan organisasi  | ✓     | ✓     | -         | -       | -        |
| Hapus organisasi       | ✓     | -     | -         | -       | -        |
| Audit log              | ✓     | ✓     | -         | -       | -        |
