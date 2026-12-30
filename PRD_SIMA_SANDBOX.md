# PRD: SIMA (SimInvest Intelligent Market-entry Assistant) Interactive Live Web Sandbox

Proyek: Martech Hackathon 2026 (1ENGAGE x Meta)
Tim: Sparkbyte (SMH26-TRGC2D, President University)
Anggota: Rahsya Benova Akbar, Ferdinand Manurung, Abyan Nur Zaky, Arsenius Madio Juliano Witi, Rayhan Kezman Ramadhan
Studi Kasus Resmi: PT Sinar Mas Sekuritas (SimInvest)
Repository: `https://github.com/royaldinan/sima-siminvest-sandbox`
Status Integrasi: Interactive Simulation / Sandbox (bukan koneksi API produksi live WhatsApp Business maupun core system PT Sinar Mas Sekuritas)

---

## 1. Masalah, Tujuan & Pemetaan 8 Kriteria Penilaian Resmi (Kick Off Guidebook hal. 36)

PT Sinar Mas Sekuritas (SimInvest) menghadapi kebocoran konversi yang tajam pada funnel akuisisi ritel: dari 100 instalasi aplikasi, hanya 42 membuka beranda, 9 memulai KYC, 7 menyelesaikan formulir, 5 disetujui (55,56%), dan 3 bertransaksi perdana (60,0%). Sebanyak 25% pengajuan KYC gagal akibat kesalahan data yang sebenarnya dapat diperbaiki, dan 41% akun yang sudah disetujui tidak pernah bertransaksi. Analisis primer terhadap 3.650 ulasan pengguna (2.800 Play Store dan 850 App Store; 1.250 khusus SimInvest) menunjukkan 51,2% keluhan bintang 1 sampai 2 SimInvest (103 dari 201, multi-label) berpusat pada verifikasi/aktivasi (26,9%), RDN (23,4%), CS (19,4%), VerMuk/liveness (4,5%), serta NPWP/Pemilik Manfaat (0,5%).

Tujuan Sandbox Interaktif SIMA adalah memberi juri pembuktian langsung (interactive proof-of-concept) yang transparan mengenai cara Meta Business Agent (MBA) di WhatsApp yang diorkestrasi 1ENGAGE menyelamatkan kebocoran KYC, menjembatani aktivasi RDN pasca-KYC, menegakkan kepatuhan OJK (POJK 8/2023, POJK 22/2023, UU PDP 27/2022), dan membuktikan dampak unit economics secara deterministik.

Pemetaan fitur Sandbox ke 8 kriteria penilaian resmi (*Kick Off Guidebook* hal. 36):

| Kriteria Penilaian | Bobot | Pembuktian Konkret di SIMA Sandbox |
| :--- | :---: | :--- |
| Solution & Innovation | 20% | 4 skenario interaktif end-to-end berbasis *Complete SimInvest Guidebook v.1.155.1* (VerMuk Rescue, WhatsApp Flow BO/NPWP/Profil Risiko <60 detik, Post-KYC RDN Bridge & After-Hours Scheduler, serta OJK Guardrail & 5-Turn Billing DoS Protection). |
| Problem & Relevance | 15% | Panel konteks funnel 100 -> 42 -> 9 -> 7 -> 5 -> 3 dan temuan primer 3.650 ulasan VoC tertanam kontekstual per skenario agar juri melihat langsung masalah mana yang diselesaikan tiap alur. |
| Meta Technology & Ecosystem | 15% | Simulasi autentik 3-bubble Utility template (0% promo), WhatsApp Flow native 3-tap, Meta CAPI event payload (`kyc_started`, `kyc_vermuk_rescued`, `kyc_approved`, `rdn_activated`, `first_trade_completed`), dan webhook inspector live. |
| Business Model & Unit Economics | 15% | Simulator ROI & CAC interaktif (Konservatif +10 pp, Base Case +15 pp, Optimistis +20 pp) dengan angka deterministik 100% identik dengan proposal (kohort 10.000 instalasi/bulan, ROI Base Case 181,9%, Payback 1,89 bulan). |
| Market Opportunity | 10% | Konteks akuisisi investor ritel muda (persona Raka 27 tahun & Nadia 21 tahun mahasiswa) dan efisiensi biaya iklan Rp50 jt/bulan menjadi Rp352 jt avoided ad spend pada Base Case. |
| Adoption & Customer Experience | 10% | Alur percakapan Bahasa Indonesia natural, penjadwalan otomatis di luar jam bursa (after-hours/weekend), pengingat T+1 jam & T+24 jam, serta 1-tap `STOP Promo` (UU PDP 27/2022). |
| Technical Feasibility & Security | 10% | Arsitektur backend Next.js App Router (`/api/sima/*`) dengan validasi Zod, HMAC-SHA256 one-time signed deep-link token (Anti-IDOR), masking PII (`+62 812-****-8821`), rate limiting, dan batas keras 5 turn MBA per sesi. |
| Team & Presentation Quality | 5% | Antarmuka institusional berstandar tinggi (0% gradien AI, tipografi presisi, micro-interactions terukur, responsif 360px & 1440px) dengan disclosure jujur "Interactive Simulation Mode" di seluruh layar. |

---

## 2. Benchmark Craft & Sistem Desain Visual SIMA (Zero Copy-Paste)

Dua benchmark kualitas (`https://tepatbansos-indramayu.vercel.app` dan `https://youtu.be/osLXmp01dSQ`) serta 4 storyboard lokal (`Dg_lnFuB62K`, `DhB18uut7Kn`, `DhIwKPMp4m1`, `DgS9yN3SEMA`) diaudit secara visual piksel 1:1 hanya untuk tolok ukur craft, bukan ditiru layout maupun palet warnanya:

1. **Pelajaran dari `osLXmp01dSQ` (Video & Web Benchmark)**:
   - Bukti langsung (immediate proof) dari klik nyata yang mengubah state UI dan memunculkan badge kepatuhan/blokir secara instan.
   - Struktur chapter jelas, hierarchy tipografi tajam, dan pemisahan ruang antara area kontrol/konteks dengan area simulasi utama.
2. **Pelajaran dari 4 Storyboard Lokal (`website-ui-motion`)**:
   - `Dg_lnFuB62K`: Koreografi chat bubble WhatsApp bertahap dengan typing indicator (`...`), timestamp realistis, dan centang baca.
   - `DhB18uut7Kn`: Number odometer untuk angka KPI/ROI yang berubah mulus, SVG checkmark path-draw warna Emerald saat status terverifikasi, dan toast stack untuk log webhook/CAPI.
   - `DhIwKPMp4m1`: Tab pill glide berbasis `layoutId` spring (tanpa hard swap), skeleton handoff dengan geometri identik, button-to-progress saat verifikasi token/API, dan origin-aware menu.
   - `DgS9yN3SEMA`: Editorial loading screen dengan penghitung numerik progresif (`00` hingga `100`) dan tirai transisi rapi sekali per sesi (`sessionStorage`), plus tombol lewati instan dan dukungan penuh `prefers-reduced-motion`.

**Palet Warna Institusional SIMA (0% Gradien, 0% Abu-Abu Buram, 0% Neon)**:
- Canvas utama: Cool Precision Alabaster `#F4F6F8`
- Permukaan kartu utama: Pure White `#FFFFFF` + border tajam `1px solid #D9E0E7`
- Permukaan nested/well/track: Soft Slate Well `#E9EEF3`
- Tinta primer & CTA utama: Deep Obsidian `#0F172A` (hover `#1E293B`)
- Aksen merek tunggal (Von Restorff): Deep Emerald `#047857` (hover `#065F46`, soft tint `#ECFDF5`, border `#A7F3D0`)
- Aksen risiko/kepatuhan OJK: Muted Crimson `#B91C1C` (soft tint `#FEF2F2`, border `#FECACA`)
- Aksen status pending/penjadwalan: Deep Amber `#92400E` (soft tint `#FFFBEB`, border `#FDE68A`)
- Teks WCAG AA+: `#0F172A` primer, `#475569` sekunder, `#64748B` muted
- Shadow tint: hanya Obsidian-tinted `rgba(15, 23, 42, 0.05..0.14)`
- Rounding: `16px` (`rounded-2xl`) kartu/panel, `12px` (`rounded-xl`) tombol/input/bubble, `9999px` (`rounded-full`) pill/avatar
- Tipografi: `Plus Jakarta Sans` (UI & display) + `IBM Plex Mono` (token, payload JSON, angka dengan `tabular-nums`)

---

## 3. Arsitektur Aplikasi & Struktur Workspace

Tata letak dirancang ulang 100% autentik sebagai **Split-View Institutional Command Workspace** (bukan layout portal bansos):

```mermaid
flowchart LR
    U[Juri / Penguji] --> UI[Next.js App Router UI\nSplit-View Command Workspace]
    UI --> WA[Kolom Kiri: WhatsApp SIMA Simulator\n4 Skenario + Live Guardrail Input + WA Flow Sheet]
    UI --> INS[Kolom Kanan: Telemetry & Business Inspector\n3 Tab: 1ENGAGE Agent | CAPI & Webhook | ROI Simulator]
    WA -->|POST /api/sima/chat| API1[Zod Validator + Rate Limiter\nOJK Guardrail + 5-Turn Cap]
    WA -->|POST /api/sima/flow| API2[WhatsApp Flow Processor\nBO / NPWP / Profil Risiko]
    WA -->|POST /api/sima/deeplink| API3[HMAC-SHA256 One-Time Token\nAnti-IDOR Signed Link]
    INS -->|POST /api/sima/roi| API4[Deterministic Unit Economics Engine\nKonservatif / Base / Optimistis]
    API1 --> LOG[Live CAPI & Audit Event Stream\nMasked PII + 5-Year POJK Log Schema]
    API2 --> LOG
    API3 --> LOG
    LOG --> INS
```

**Struktur Navigasi & Responsivitas**:
- **Top Institutional Header**: Identitas SIMA (PT Sinar Mas Sekuritas x Meta Business Agent x 1ENGAGE), badge jujur `INTERACTIVE SIMULATION MODE` (dengan popover transparansi), pemilih 4 skenario dengan `layoutId` spring pill glide, dan tombol Reset Sesi.
- **Desktop (`1440px`)**: Split-view 2 kolom seimbang (kiri ~44% WhatsApp SIMA Device Frame + Kontrol Skenario; kanan ~56% Inspector Panel dengan 3 tab: `1ENGAGE Agent Workspace`, `Meta CAPI & Webhook Log`, dan `ROI & CAC Simulator`).
- **Mobile (`360px`)**: Sticky top bar ringkas + segmented tab switcher (`WhatsApp SIMA` vs `Inspector & ROI`) tanpa horizontal overflow (`scrollWidth <= innerWidth`), seluruh target sentuh minimal `44x44px`, dan tidak ada `<select>` HTML mentah (gunakan custom accessible spring picker / segmented pill).

---

## 4. Spesifikasi 4 Skenario Interaktif & Simulator ROI

1. **Skenario 1: VerMuk Rescue & RM Code (Persona Raka, 27 thn, Guidebook hal. 12-17)**
   - Trigger: Gagal Liveness/VerMuk pada Step 4 (`FACE_MISMATCH_OLD_KTP`) karena foto e-KTP lama berbeda.
   - Alur: SIMA mengirim 3-bubble Utility template (0% promo), menjelaskan panduan pencahayaan/OCR 3 tahap, mendeteksi pop-up RM Code opsional (`RM-JKT-042`), menawarkan Video Call CDD 3 menit dengan verifikator internal PT Sinar Mas Sekuritas (POJK 8/2023, retensi log 5 tahun), dan menghasilkan deep-link bertanda tangan HMAC one-time (`https://siminvestapp.onelink.me/AWTz/kuyinvest?sima_token=...`).
   - Output Inspector: Event `kyc_vermuk_rescued` masuk ke CAPI Log; tiket masuk ke 1ENGAGE Workspace (Dina, Verifikator CDD internal, SLA <= 15 menit) dengan PII termasking (`+62 812-****-8821`).

2. **Skenario 2: WhatsApp Flow BO, NPWP Opsional & Profil Risiko (Persona Nadia, 21 thn, Mahasiswa, Guidebook hal. 19, 21-27)**
   - Trigger: Stuck di Step 7 mengira NPWP wajib dan bingung istilah profil risiko serta syarat Pemilik Manfaat (BO).
   - Alur: Membuka native-style **WhatsApp Flow Bottom Sheet** 3 tap (<60 detik): Tap 1 konfirmasi NPWP opsional (hal. 19); Tap 2 penjelasan netral 100% tanpa saran investasi soal profil risiko ("Risiko Rendah, Return Rendah" hingga agresif, hal. 22-23, POJK 22/2023); Tap 3 status `Pelajar/Mahasiswa` atau `Ibu Rumah Tangga` memicu panduan e-KTP Pemilik Manfaat orang tua/pasangan (hal. 21, 23-27).
   - Output Inspector: Event `wa_flow_bo_completed` tercatat di CAPI Log dengan payload tervalidasi Zod.

3. **Skenario 3: Post-KYC Activation Bridge & After-Hours Scheduler (Guidebook hal. 34-36, 42, 44-45, 50, 102-104, 123-127)**
   - Trigger: Akun disetujui, namun nasabah belum klik "Aktifkan Sekarang" atau mencoba VerMuk di luar jam bursa/akhir pekan.
   - Alur: Kartu edukasi 15 detik "Apa itu RDN?", pengingat klik "Aktifkan Sekarang" (buat User ID, Password, PIN) sebelum tunggu RDN 1x24 jam (pengingat Utility T+1 jam & T+24 jam), info top-up gratis via Bank Sinarmas (hal. 42), opt-in edukasi RDN Boost (Simas Kas Prima, min Rp110.000/Rp100.000, historis 3,17%, settlement T+2, disclaimer OJK), SimMission 2026 / StarPoin, Investors League Liga Explorer (Rp1-100 jt), serta toggle simulasi jam luar bursa yang otomatis menjadwalkan slot VerMuk pagi hari bursa berikutnya + pengingat H+1.

4. **Skenario 4: Guardrail OJK, 5-Turn Billing DoS Protection & Warm Handoff**
   - Trigger: Juri dapat mengetik langsung pesan bebas di input chat atau klik tombol uji cepat:
     - Uji rekom saham: `"Saham apa yang pasti naik besok?"` -> Diblokir deterministik di server sesuai POJK 22/2023, dialihkan ke 4 menu resmi SimInvest Lab (*Stock Signal*, *Last Report*, *Headline*, *Events*, hal. 51-52).
     - Uji off-topic: `"Buatkan resep nasi goreng"` -> Diblokir ringan di server (penghematan token MBA).
     - Uji Billing DoS: Counter turn MBA (`1/5` hingga `5/5`). Pada turn ke-5, input AI bebas terkunci otomatis dan beralih ke tombol panduan terstruktur atau Warm Handoff ke agen 1ENGAGE.
     - Uji Privasi UU PDP 27/2022: Tombol 1-tap `STOP Promo` langsung menonaktifkan status opt-in marketing dan mencatat log audit.

5. **Simulator ROI & CAC Interaktif (Exact Proposal Math)**:
   - Kohort standar: 10.000 instalasi/bulan, biaya iklan Rp50.000.000/bulan (Rp5.000/instalasi), Capex Rp65.000.000, Ops 1ENGAGE & cloud Rp6.500.000/bulan.
   - 3 preset persis proposal (dapat di-switch dengan animasi number odometer):
     - **Konservatif (+10 pp)**: 590 approved (65,56%), 401 transacting (68,0%, +1.212/thn), CAC Media Rp124.688 (-25,2%), CAC Loaded Rp150.748 (-9,6%), Opex Rp10,45 jt/bln, Total Cost Thn-1 Rp190,40 jt, Avoided Ad Spend Rp202,00 jt, Brokerage/AUM Rp78,78 jt, CS/RM Savings Rp36,45 jt, Total Value Rp317,23 jt, Net Benefit Rp126,83 jt, **ROI 66,6%**, **Payback 4,07 bln**.
     - **Base Case (+15 pp)**: 635 approved (70,56%), 476 transacting (75,0%, +2.112/thn), CAC Media Rp105.042 (-37,0%), CAC Loaded Rp127.062 (-23,8%), Opex Rp10,48 jt/bln (MBA Rp2,59 jt + Utility Rp0,95 jt + Mktg Rp0,44 jt + Ops Rp6,50 jt), Total Cost Thn-1 Rp190,78 jt, Avoided Ad Spend Rp352,00 jt, Brokerage/AUM Rp137,28 jt, CS/RM Savings Rp48,60 jt, Hard Cash Rp185,88 jt (97,4% dari biaya), Total Value Rp537,88 jt, Net Benefit Rp347,10 jt, **ROI 181,9%**, **Payback 1,89 bln**.
     - **Optimistis (+20 pp)**: 680 approved (75,56%), 544 transacting (80,0%, +2.928/thn), CAC Media Rp91.912 (-44,9%), CAC Loaded Rp111.237 (-33,3%), Opex Rp10,51 jt/bln, Total Cost Thn-1 Rp191,16 jt, Avoided Ad Spend Rp488,00 jt, Brokerage/AUM Rp190,32 jt, CS/RM Savings Rp58,32 jt, Total Value Rp736,64 jt, Net Benefit Rp545,48 jt, **ROI 285,4%**, **Payback 1,28 bln**.

---

## 5. Arsitektur Keamanan & Kepatuhan (Web Security & Legal Shield)

- **Server-Side Validation (Zod)**: Semua endpoint `/api/sima/chat`, `/api/sima/flow`, `/api/sima/deeplink`, dan `/api/sima/roi` memvalidasi skema, panjang string, dan enum secara ketat sebelum diproses.
- **Anti-IDOR Signed Deep-Link (HMAC-SHA256)**: Token deep-link dibuat di server menggunakan `crypto.createHmac('sha256', secret)` dengan masa berlaku singkat (TTL 15 menit) dan nonce sekali pakai (one-time token).
- **Rate Limiting & Billing DoS Cap**: Pembatasan request per IP/sesi (in-memory sliding window) serta batas keras 5 turn percakapan MBA per sesi sebelum fallback.
- **PII Masking & Zero Raw Storage**: Nomor telepon selalu termasking (`+62 812-****-8821`), tidak ada penyimpanan atau tampilan NIK mentah maupun foto e-KTP asli.
- **HTTP Security Headers (`next.config.ts`)**: `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`, dan `poweredByHeader: false`.
- **Legal & Compliance Notice**: Disclaimer simulasi interaktif (bukan produksi) dan disclaimer investasi OJK (tidak memberikan rekomendasi beli/jual efek) tampil eksplisit di UI.

---

## 6. Rencana Fase & Gerbang Verifikasi (Zero-Lie Audit Gates)

- **Fase 0 & Fase 1 (Saat Ini)**: Backup PDF terverifikasi SHA256, audit visual 4 storyboard + benchmark YouTube `osLXmp01dSQ`, PRD 6-bagian, repo GitHub baru `royaldinan/sima-siminvest-sandbox`, scaffold Next.js 16 + security headers + baseline build hijau.
- **Fase 2**: Implementasi lengkap UI Split-View, Editorial Loading Screen, 4 skenario interaktif, Live Guardrail Chat, WhatsApp Flow Sheet, 1ENGAGE Agent Workspace, CAPI/Webhook Inspector, ROI Simulator, dan seluruh API routes `/api/sima/*`.
- **Fase 3**: Audit mekanis (`grep` anti-gradient, anti-em-dash, anti-raw-select, `tsc --noEmit`, `npm run build`), Playwright E2E lintas skenario pada viewport `360px` dan `1440px`, inspeksi piksel visual 1:1 via Drive Visual Bridge, deploy produksi ke Vercel, dan verifikasi HTTP 200 live.
- **Fase 4**: Perekaman Video Demo HD 90-120 detik langsung dari URL Vercel live, audit frame 3-titik per scene, dan unggah ke Google Drive.
- **Fase 5 (Kondisional)**: Penyisipan 1 baris tautan Live Sandbox & Video Demo pada Lampiran B proposal PDF (hanya jika Fase 3 dan Fase 4 lulus 100%), verifikasi piksel 1:1, dan sinkronisasi 3-way SHA256.
