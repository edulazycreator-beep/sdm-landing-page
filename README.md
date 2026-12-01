# SDM — Smart Download Manager

SDM (Smart Download Manager) adalah aplikasi download manager Android native yang dibangun dengan **Kotlin**, **Jetpack Compose**, dan **Material 3**. Unduhan dipecah menjadi hingga **16 koneksi paralel tersegmentasi** agar transfer lebih cepat dan stabil, dilengkapi **pause/resume** dengan checkpoint yang tetap aman meski proses aplikasi dimatikan sistem. SDM juga memverifikasi integritas file dengan checksum **MD5, SHA-1, SHA-256, dan SHA-512**, menyediakan **scheduler dengan rule engine**, **browser terintegrasi** untuk menangkap tautan unduhan, **remux HLS ke MP4**, **file manager** bawaan, serta **insights** berisi statistik kecepatan dan riwayat unduhan.

Halaman ini adalah situs statis (landing page) untuk memperkenalkan fitur-fitur SDM.

[![Platform](https://img.shields.io/badge/platform-Android-3DDC84?logo=android&logoColor=white)](https://www.android.com/)
[![Bahasa](https://img.shields.io/badge/bahasa-Kotlin-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org/)
[![Lisensi](https://img.shields.io/badge/lisensi-MIT-blue)](LICENSE)

## Situs Live

https://edulazycreator-beep.github.io/sdm-landing-page/

## Menjalankan secara lokal

Situs ini murni HTML, CSS, dan JavaScript tanpa build step — **tidak membutuhkan Node.js maupun npm**.

**Opsi 1 — buka langsung:**

```bash
git clone https://github.com/edulazycreator-beep/sdm-landing-page.git
cd sdm-landing-page
```

Lalu buka `index.html` di browser.

**Opsi 2 — server lokal (disarankan, agar path relatif & aset berjalan sempurna):**

```bash
python3 -m http.server 8000
```

Buka http://localhost:8000 di browser.

## Struktur file

| File | Keterangan |
| --- | --- |
| `index.html` | Halaman utama landing page (markup semantik) |
| `styles.css` | Seluruh gaya tampilan, mobile-first & responsif |
| `script.js` | Interaksi ringan (navigasi, animasi saat scroll) |
| `robots.txt` | Aturan crawler untuk mesin pencari |
| `sitemap.xml` | Peta situs untuk SEO |
| `LICENSE` | Lisensi MIT |
| `og.png` | Gambar pratinjau Open Graph — **belum ada, akan ditambahkan** |

## Fitur utama

- **Segmented Download** — file dipecah menjadi beberapa segmen dan diunduh paralel hingga 16 koneksi.
- **Pause & Resume Aman** — progres disimpan sebagai checkpoint sehingga unduhan bisa dilanjutkan setelah aplikasi ditutup atau proses dimatikan.
- **Browser Terintegrasi** — jelajahi halaman dan tangkap tautan unduhan langsung di dalam aplikasi.
- **Scheduler & Smart Rules** — jadwalkan unduhan dengan rule engine (mis. hanya via Wi-Fi atau pada jam tertentu).
- **Speed Intelligence** — penyesuaian kecepatan dan jumlah koneksi secara adaptif berdasarkan kondisi jaringan.
- **Verifikasi Integritas** — cek checksum MD5, SHA-1, SHA-256, dan SHA-512 setelah unduhan selesai.
- **Video Stream** — remux stream HLS menjadi file MP4 yang bisa diputar offline.
- **File Manager** — kelola, pindahkan, dan buka file hasil unduhan tanpa aplikasi lain.
- **Insights & Diagnostik** — statistik kecepatan, riwayat unduhan, dan informasi diagnosa koneksi.

## Batasan

- Tidak melewati atau mendukung **DRM**.
- Stream HLS yang terproteksi (terenkripsi/berbayar) tidak didukung.
- Server yang tidak mendukung header `Range` akan otomatis turun ke **1 koneksi** (tanpa segmentasi).
- Hanya tersedia untuk **Android**.

## Kontribusi

Issue dan pull request terbuka untuk siapa saja. Untuk perubahan besar, sebaiknya buka issue terlebih dahulu agar arah perubahan bisa didiskusikan. Silakan jelaskan langkah reproduksi yang jelas saat melaporkan bug.

## Lisensi

Proyek ini dilisensikan di bawah **MIT License** — lihat berkas [LICENSE](LICENSE) untuk teks lengkapnya.

© 2026 edulazycreator-beep
