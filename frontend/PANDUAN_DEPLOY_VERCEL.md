# Panduan Deploy Website SMK Rifa Al Ghozali ke Vercel (Hybrid GAS API + Frontend Statis)

Versi ini memisahkan **Frontend** (di-hosting cepat di Vercel) dan **Backend API + Database** (tetap di Google Apps Script + Google Sheets + Google Drive). Versi Google Apps Script asli di folder utama tidak terganggu.

---

## Bagian 1 — Deploy Backend API di Google Apps Script

1. Buka [script.google.com](https://script.google.com) dan buat **Project baru**, beri nama misalnya: `API Website SMK Rifa Al Ghozali`.
2. Masukkan seluruh file dari folder `vercel-version/backend-gas/`:
   - **File `.gs`:** `Code`, `Config`, `Database`, `Auth`, `WebsiteService`, `ProfilService`, `ProgramService`, `BeritaService`, `GaleriService`, `FasilitasService`, `PPDBService`, `AdminService`, `UploadService`, `Utils`.
   - **Manifest:** Aktifkan *Tampilkan file manifes "appsscript.json"* di Setelan Project, lalu salin isi `vercel-version/backend-gas/appsscript.json`.
3. **Menghubungkan ke Database Google Sheets:**
   - **Jika ingin memakai Google Sheets yang SUDAH ADA dari versi sebelumnya:**
     1. Buka URL Spreadsheet lama Anda, salin **Spreadsheet ID**-nya (teks acak di antara `/d/` dan `/edit`).
     2. Di project Apps Script baru -> klik **Setelan Project (ikon roda gigi)** -> scroll ke **Properti Skrip (Script Properties)** -> tambahkan properti:
        - Properti: `SRG_SPREADSHEET_ID`
        - Nilai: *(tempel Spreadsheet ID lama Anda)*
     3. *(Opsional)* Jika sebelumnya sudah punya folder Drive media, salin juga `SRG_DRIVE_FOLDER_ID`.
     4. Jalankan fungsi `setupDatabase()` sekali di editor untuk mengotorisasi akses Google Sheets & Drive (data lama aman tidak terhapus).
   - **Jika ingin membuat database baru dari awal:**
     1. Jalankan fungsi **`setupDatabase()`** di `Database.gs`.
     2. Jalankan fungsi **`setupAdminAcakOtomatis()`** di `Auth.gs` lalu catat username & password dari *Execution Log*.
4. **Deploy Backend API sebagai Web App:**
   - Klik **Deploy -> New deployment -> Web app**.
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(Wajib `Anyone` agar frontend di Vercel bisa membaca data publik & mengirim PPDB/login via API).*
   - Klik **Deploy**, lalu **salin URL Web App** yang berakhiran `/exec`.

---

## Bagian 2 — Hubungkan Frontend ke URL Backend API

1. Buka file `vercel-version/frontend/js/config.js`.
2. Tempelkan URL `/exec` Anda ke dalam `GAS_API_URL`, contoh:
   ```javascript
   window.SRG_CONFIG = {
     GAS_API_URL: 'https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxx/exec'
   };
   ```
3. Simpan file `config.js`.

---

## Bagian 3 — Deploy Frontend ke Vercel

### Cara A: Via GitHub + Dashboard Vercel (Direkomendasikan)
1. Buat repository baru di [github.com](https://github.com) (misalnya `website-smk-rifa-al-ghozali`).
2. Upload **isi folder `vercel-version/frontend/`** ke repository tersebut (pastikan `index.html`, `admin.html`, `vercel.json`, `css/`, dan `js/` berada di root repo, atau atur *Root Directory* di Vercel ke `vercel-version/frontend` jika meng-upload seluruh folder).
3. Login ke [vercel.com](https://vercel.com) menggunakan akun GitHub Anda.
4. Klik **Add New... -> Project** -> pilih repository Anda -> klik **Import**.
5. Pada **Framework Preset**, biarkan `Other` (Static HTML/CSS/JS) dan *Build Command* kosong.
6. Klik **Deploy** dan tunggu ~15 detik hingga selesai.
7. Website Anda langsung online di `https://nama-project.vercel.app` dan halaman admin dapat dibuka di `https://nama-project.vercel.app/admin`!

### Cara B: Langsung via Vercel CLI (Tanpa GitHub)
1. Pastikan Node.js terpasang, buka terminal di dalam folder `vercel-version/frontend`.
2. Jalankan:
   ```bash
   npx vercel login
   npx vercel --prod
   ```
3. Ikuti petunjuk di terminal (pilih *Set up and deploy? Yes*, biarkan *Override settings? No*), lalu URL produksi `.vercel.app` akan langsung muncul.

---

## Bagian 4 — Menghubungkan Domain Sekolah (Opsional)
1. Di dashboard project Vercel, buka **Settings -> Domains**.
2. Masukkan domain resmi sekolah (misal `smkrifaalghozali.sch.id`).
3. Tambahkan DNS record (`A` / `CNAME`) sesuai instruksi Vercel di panel penyedia domain Anda. SSL HTTPS aktif otomatis.

---

## Catatan Pembaruan Kode di Masa Depan
- Jika mengubah tampilan (`index.html`, `admin.html`, `css/styles.css`, `js/*`): cukup push ke GitHub (atau jalankan `npx vercel --prod`) — Vercel otomatis rebuild dalam hitungan detik.
- Jika mengubah file `.gs` di `backend-gas`: simpan di Apps Script Editor lalu lakukan **Deploy -> Manage deployments -> Edit -> New version -> Deploy** (URL `/exec` tetap sama, jadi `config.js` tidak perlu diubah).
