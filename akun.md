# Daftar Akun & Panduan Autentikasi `phxserv-cloud`

Dokumen ini merangkum akun bawaan, mekanisme login, pembuatan akun client/tenant, serta konfigurasi keamanan pada **PhoeniXServ Cloud (`phxserv-cloud` v1.1.3)**.

---

## 1. Akun Bawaan (Seed / Development)

Saat `data/phxserv-cloud-state.json` dibuat pertama kali oleh `createSeedCloudState()` (`src/core/store.ts`), dua akun berikut otomatis tersedia:

| Peran (`role`) | ID User | Username | Email | Password Bawaan | Tenant ID | Dashboard |
| --- | --- | --- | --- | --- | --- | --- |
| `admin` (Root Admin) | `usr_admin` | `rootadmin` *(atau `CLOUD_ADMIN_USER`)* | `admin@phxserv.local` | `phxcloud123` *(atau `CLOUD_ADMIN_PASS`)* | — | `/admin` |
| `client` (Demo Client) | `usr_demo_client` | `client1` | `client1@example.com` | `client123` | `ten_demo` | `/client` |

> **Catatan `.env.example` vs `install.sh` / `store.ts`:**
> - Pada `scripts/install.sh` dan fallback kode `src/core/store.ts`, default `CLOUD_ADMIN_USER` adalah `rootadmin` dan `CLOUD_ADMIN_PASS` adalah `phxcloud123`.
> - Pada `.env.example`, `CLOUD_ADMIN_PASS` berisi placeholder `change-this-root-password` agar segera diganti sebelum inisialisasi produksi.

---

## 2. Cara Kerja Variabel `.env` & File State

Variabel lingkungan yang memengaruhi akun & sesi:

- `CLOUD_ADMIN_USER`: Username admin awal saat seed pertama (default: `rootadmin`).
- `CLOUD_ADMIN_PASS`: Password admin awal saat seed pertama (default: `phxcloud123`).
- `CLOUD_SESSION_SECRET`: Secret penandatangan cookie sesi HMAC-SHA256 (bila kosong, fallback ke `CLOUD_ADMIN_PASS`, lalu `'phx-cloud-dev-secret'`).
- `PHOENIXSERV_API_URL`, `PHOENIXSERV_API_KEY`, `CLOUD_LICENSE_KEY`, `CLOUD_NODE_UUID`: Kredensial & identitas node untuk integrasi PhoeniXServ Portal.

> **Penting:** `CLOUD_ADMIN_USER` dan `CLOUD_ADMIN_PASS` hanya dibaca saat file state (`data/phxserv-cloud-state.json`) **belum ada**. Jika file state sudah terbentuk, mengubah `.env` tidak menimpa data user yang sudah tersimpan di JSON state hingga state di-reset atau diperbarui.

---

## 3. Alur Login, Sesi & Endpoint Autentikasi

- **Halaman Login:** `GET /login`
- **Proses Login:** `POST /api/auth/login` dengan body JSON `{ "username": "...", "password": "..." }`
  - Password diverifikasi menggunakan `scrypt` (`scrypt:<salt>:<hash>`) dan `timingSafeEqual`.
  - Dilindungi rate limiter per IP (mengembalikan HTTP `429` jika terlalu banyak percobaan gagal).
  - Mengembalikan redirect target `/admin` (role `admin`) atau `/client` (role `client`).
- **Cookie Sesi:** `phx_cloud_session` (`HttpOnly`, `SameSite=Lax`, masa berlaku `24 jam` / `86400` detik, plus `Secure` saat HTTPS).
- **Cek Sesi Aktif:** `GET /api/auth/me`
- **Logout:** `POST /api/auth/logout`

---

## 4. Menambah & Mengelola Akun Client (`Tenant`)

Akun client baru dibuat oleh `admin` melalui modul billing (`src/modules/billing.ts`):

- **Buat Tenant + Akun Client:** `POST /api/billing/tenants` *(khusus role `admin`)*
  - Field wajib: `name`, `email`, `username`
  - Field opsional: `company`, `password` *(default `client123` jika dikosongkan)*, `planId` *(default paket pertama / `plan_starter`)*
  - Dibatasi kuota `portal.entitlement.maxTenants` (default paket `community`: maksimal `10` tenant).
- **Suspend / Aktifkan Ulang Tenant:**
  - `POST /api/billing/tenants/:id/suspend`
  - `POST /api/billing/tenants/:id/unsuspend`

---

## 5. Akun Layanan Tambahan di Dalam Panel

Selain akun login dashboard (`users`), panel juga menyimpan akun layanan terpisah per modul:

- **Akun FTP (`src/modules/hosting.ts`):** Dibuat dengan `username` dan `password` (disimpan dengan hash `scrypt`).
- **User Database (`src/modules/hosting.ts`):** Username default `<nama_db>_usr` jika tidak ditentukan manual.
- **Mailbox Email (`src/modules/dnsEmail.ts`):** Disimpan dengan hash `scrypt` (password default `mail12345` jika dikosongkan saat pembuatan).

---

## 6. Checklist Keamanan Sebelum Produksi

1. Set `CLOUD_ADMIN_USER`, `CLOUD_ADMIN_PASS` yang kuat, dan `CLOUD_SESSION_SECRET` acak (64 karakter) di `.env`.
2. Bila sebelumnya sudah pernah menjalankan mode dev/seed, hapus `data/phxserv-cloud-state.json` sebelum start produksi pertama agar admin dibuat ulang memakai kredensial `.env` baru.
3. Nonaktifkan atau hapus akun demo `client1` (`usr_demo_client`) beserta tenant `ten_demo`, serta selalu kirim `password` eksplisit (jangan pakai default) saat membuat tenant, FTP, atau mailbox baru.
