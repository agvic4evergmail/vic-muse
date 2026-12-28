# Panduan Auto-Update: Antigravity ➔ GitHub ➔ cPanel (`viccry.id/vic-muse`)

Alur otomatis yang sudah disiapkan:
1. Kamu (atau Antigravity) ubah kode di folder ini lalu jalankan **`npm run release`** (atau `git push origin main`).
2. **GitHub Actions** (`.github/workflows/release-to-cpanel.yml`) otomatis:
   - Build installer **macOS** (`.dmg` & `.zip`) di runner `macos-latest`.
   - Build installer **Windows** (`.exe` & portable `.zip`) di runner `windows-latest`.
   - Membuat `version.json` terbaru & menggabungkan `web-vic-muse/`.
   - **Auto-upload ke cPanel** (`viccry.id/vic-muse`) lewat FTP/FTPS.
   - Membuat **GitHub Release** otomatis saat memakai tag `v*`.
3. **Aplikasi VIC MUSE** yang sudah terinstall di laptop/PC user otomatis mengecek `https://viccry.id/vic-muse/version.json` saat dibuka dan menampilkan banner **Update Tersedia** jika ada versi lebih baru.

---

## Setup Sekali Saja (3 Menit)

### 1. Buat Repository di GitHub
Buat repo baru di GitHub (misalnya `vic-muse`, boleh Public atau Private), lalu hubungkan repo lokal ini:

```bash
git remote add origin https://github.com/USERNAME_KAMU/vic-muse.git
git push -u origin main
```

### 2. Isi 4 Secrets cPanel di GitHub
Buka repo GitHub kamu → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, lalu tambahkan:

| Nama Secret | Contoh Isi |
|---|---|
| `CPANEL_FTP_SERVER` | `ftp.viccry.id` (atau IP server cPanel) |
| `CPANEL_FTP_USERNAME` | username akun FTP cPanel (mis. `deploy@viccry.id` atau user cPanel utama) |
| `CPANEL_FTP_PASSWORD` | password akun FTP tersebut |
| `CPANEL_FTP_DIR` | `/public_html/vic-muse/` *(atau `/` jika akun FTP sudah diarahkan langsung ke folder `vic-muse`)* |

*(Opsional: tambahkan `CPANEL_FTP_PROTOCOL` = `ftp` jika server cPanel kamu tidak mendukung FTPS, default-nya `ftps` port `21`.)*

### 3. Cara Rilis Update Berikutnya (1 Perintah!)
Setiap kali ada update fitur baru dari Antigravity, cukup jalankan:

```bash
npm run release -- patch "Deskripsi singkat update"
```

Atau untuk naik versi minor (`1.0.0` → `1.1.0`):
```bash
npm run release -- minor "Tambah fitur baru"
```

Perintah tersebut otomatis menaikkan versi di `package.json`, membuat commit & tag `vX.Y.Z`, lalu push ke GitHub — sisanya (build Mac, build Windows, upload ke `viccry.id/vic-muse`, dan notifikasi update di aplikasi user) berjalan **100% otomatis**.
