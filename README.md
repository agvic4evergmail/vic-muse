# VIC MUSE — Multi-Akun Muse AI + Monitor Urban VPN & Kinerja Device

Aplikasi desktop **VIC MUSE** berbasis Electron untuk login **10, 20, hingga puluhan akun Muse AI secara bersamaan** dalam satu aplikasi, lengkap dengan switcher **Mode Tab & Grid (2×2, 3×2, 4×2, 5×2)**, **Monitor Kinerja Laptop/PC (CPU, RAM, Proses & Estimasi Batas Device)**, dan **Monitor Urban VPN + VPN Guard**.

## Fitur Utama
- **Multi-Akun Dinamis (Default 10, Bisa Tambah Tanpa Batas)**:
  - Tombol **+ Tambah Akun** langsung di bar tab, atau tambah massal (**+1 / +5 / +10 Akun**) lewat **⚙ Pengaturan**.
  - Setiap akun memakai partisi sesi terisolasi (`persist:vic-muse-<id>`), sehingga cookies & login tidak pernah bentrok dan tetap tersimpan saat aplikasi ditutup.
- **Monitor Kinerja Device Real-Time**:
  - Menampilkan penggunaan **CPU sistem**, **RAM sistem (GB & %)**, **RAM khusus VIC MUSE**, jumlah proses aktif, dan **estimasi batas aman akun aktif** sesuai spesifikasi RAM device.
  - Indikator warna otomatis (**Hijau = Aman**, **Kuning = Mulai Berat**, **Merah = Mendekati Batas Device**).
  - Fitur **💤 Tidurkan Tab (Hemat RAM)** per-akun maupun massal untuk membebaskan RAM tab yang sedang idle **tanpa logout**.
- **Tab + Split-Screen Grid Switcher**:
  - Mode **Tab** (shortcut `Cmd/Ctrl + 1..9` & `Cmd/Ctrl + 0`) atau Mode **Grid 2×2, 3×2, 4×2, 5×2** dengan navigasi halaman otomatis.
- **Integrasi Urban VPN (Sistem)**:
  - Cek IP publik, negara, kota, ISP, dan proses Urban VPN secara otomatis.
  - Tombol pintas **Urban VPN** untuk membuka aplikasi Urban VPN yang terinstall di macOS/Windows + fitur **VPN Guard**.

---

## Menjalankan & Build untuk `viccry.id/vic-muse`

```bash
npm install
npm start
```

Build installer macOS & Windows:
```bash
npm run build:all
```

Hasil build tersedia di folder `dist/`:
- `VIC-MUSE-1.0.0-mac-arm64.dmg` & `.zip` (macOS)
- `VIC-MUSE-1.0.0-win-x64.zip` (Windows 64-bit portable — ekstrak lalu jalankan `VIC MUSE.exe`)
- Untuk membuat installer `.exe` NSIS langsung di PC Windows: `npm run build:win-nsis`

Upload isi folder `web-vic-muse/` ke `public_html/vic-muse/` dan taruh file hasil build ke `public_html/vic-muse/downloads/`.
