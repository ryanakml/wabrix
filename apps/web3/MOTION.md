# MOTION.md — Frame-by-Frame Scroll & Entrance Choreography Specification

Dokumen ini menerjemahkan hasil analisis frame-by-frame (`00:00.000` – `00:29.950`, 300 sampel pada interval `100ms` / 10fps dari video referensi `700x438` @ ~35.39fps) ke dalam parameter teknis siap kode menggunakan **`motion/react`**.

---

## 1. Global Motion Architecture & Primitives

### 1.1 Timing, Easing & Spring Tokens
Seluruh pergerakan pada halaman menggunakan kombinasi kurva cubic-bezier yang tenang dan spring physics beredam tinggi (over-damped / critically-damped) agar terasa editorial dan presisi:

```ts
// src/data/motionTokens.ts
export const EASE = {
  /** Kurva standar Steep untuk transisi UI, tombol, dan reveal */
  standard: [0.4, 0, 0.2, 1] as const,
  /** Kurva keluar halus untuk word-by-word serif reveal & panel entrance */
  editorialOut: [0.22, 1, 0.36, 1] as const,
  /** Kurva morphing ketika kartu mengumpul (docking) ke dalam main stage */
  stageMorph: [0.32, 0.72, 0, 1] as const,
};

export const SPRING = {
  /** Spring untuk kartu mengambang yang berkumpul ke dashboard stage */
  cardDock: { type: 'spring' as const, stiffness: 140, damping: 22, mass: 0.9 },
  /** Spring halus untuk kursor "AF" dan floating chat bubbles */
  cursorFloat: { type: 'spring' as const, stiffness: 180, damping: 24, mass: 0.7 },
  /** Spring responsif untuk micro-interactions & tab indicator */
  micro: { type: 'spring' as const, stiffness: 320, damping: 28, mass: 0.6 },
};
```

### 1.2 Signature Pattern: Word-by-Word Serif Blur Reveal
Hampir seluruh headline serif (`Signifier` / `Newsreader`) di sepanjang video muncul kata demi kata (staggered word reveal) dengan kombinasi `opacity`, `y`, dan `filter: blur()`.

- **Initial state (per kata):** `{ opacity: 0, y: 14, filter: 'blur(8px)' }`
- **Animate / InView state (per kata):** `{ opacity: 1, y: 0, filter: 'blur(0px)' }`
- **Transition (per kata):** `{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }`
- **Container Stagger:** `staggerChildren: 0.065` (hero: `0.07`, chapter headings: `0.055`)
- **Viewport Trigger:** `viewport={{ once: true, amount: 0.35 }}`

```tsx
// Reusable WordReveal variants (motion/react)
export const wordContainerVariants = (stagger = 0.065, delayChildren = 0) => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: stagger,
      delayChildren,
    },
  },
});

export const wordItemVariants = {
  hidden: {
    opacity: 0,
    y: 14,
    filter: 'blur(8px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};
```

---

## 2. Urutan Section (Section Sequence & Timeline Overview)

| Urutan | Timestamp Video | Section ID / Nama | Tema Canvas | Pola Utama Animasi |
| :--- | :--- | :--- | :--- | :--- |
| **0** | `00:00.0` – `00:29.9` | **Fixed Navigation Bar** | Glass `rgba(255,255,255,0.78)` / Dark adaptif | Persistent fixed top (`64px`), `backdrop-filter: blur(15.6px)`, transisi warna `0.5s` |
| **1** | `00:00.0` – `00:07.0` | **Hero & Interactive Scroll Stage** | Light Pastel Atmosphere (`#ffffff` + lavender/peach/yellow glow) | Word reveal headline → 4 kartu floating (`Region`, `Activation`, `Registrations`, `Ask anything`) berkumpul (docking) ke dalam frame aplikasi Codify → AI chat morphing |
| **2** | `00:07.0` – `00:07.8` | **Trusted By Logo Strip** | Light Canvas (`#ffffff`) | Fade-up subtle (`y: 16 -> 0`, `opacity: 0 -> 1`) dengan stagger per logo `0.04s` |
| **3** | `00:07.5` – `00:10.3` | **Concept Framing ("A new kind of analytics platform")** | Light Canvas + 1 Peach Card (`#fbe1d1`) + 2 Pale Cards (`#fafafb`) | Word reveal headline → 3 kartu konsep masuk staggered dari bawah (`y: 36 -> 0`), kartu pertama (Peach) memiliki tinggi lebih besar (emphasized) |
| **4** | `00:10.3` – `00:13.3` | **Product Demonstration ("Engage everyone")** | Light Stage (`#ffffff` + soft green/yellow ambient glow) | Split layout: kiri feature selector (`AI`, `Explore`, `Reports`, `Drill down`, `Targets`, `Maps`), kanan workspace UI ("How can I help?") dengan typing prompt otomatis |
| **5** | `00:13.1` – `00:15.8` | **Social Proof Band ("I have never seen BI adoption...")** | Powder-Blue Proof (`#d3e3fc`) | Word-by-word serif quote reveal di kiri + foto monokrom (`scale: 0.96 -> 1`) di kanan + tab selector logo (`voi.`, `JUNI`, `bounce`, `ONCE UPON`) dengan active underline |
| **6** | `00:15.6` – `00:19.6` | **Technical Foundation ("Ship metrics, not dashboards")** | Dark Charcoal Canvas (`#121212`) + Violet Glow (`#15101e` / `#4d2f87`) | Transisi kontras tinggi ke panggung gelap → word reveal putih → diagram arsitektur semantik bercahaya ungu di kanan → 4 kolom kapabilitas di bawah (`Fine-grained permissions`, `Smart caching`, `dbt + Cube integrations`, `BI tools`) |
| **7** | `00:19.4` – `00:23.8` | **Participation & Conversation Stage ("Unlock deep analysis")** | Deeper Pale Gray Band (`#f2f2f3`) + Lavender Halo | Word reveal → Main AI Analysis Window di tengah → 3 floating user question bubbles (`Mary`, `Josephine`, `Carl`) muncul parallax berurutan di tepi kiri & kanan → diikuti 3 kartu benefit (`Answers you can trust`, `Generate reports`, `Support teams where they work`) |
| **8** | `00:23.7` – `00:26.4` | **Illustrated Closing Invitation ("Get started for free")** | Light Canvas (`#ffffff`) | 2 kolom: kiri word reveal headline + subcopy + CTA (`Get started`, `Book a demo`), kanan ilustrasi SVG garis pintu terbuka (Threshold illustration) dengan efek pintu membuka halus |
| **9** | `00:26.0` – `00:29.9` | **Directory Footer** | Cool Gray Band (`#f7f7f8`) | 5 kolom direktori (`Symbol`, `Explore`, `Resources`, `Company`, `Contact`) + metadata bar bawah |

---

## 3. Spesifikasi Frame-by-Frame & Parameter Teknis per Section

### Section 0: Fixed Navigation Bar (`00:00.0` – `00:29.9`)
- **Observasi Visual:**
  - Sudah tampil penuh sejak `00:00.000 (f0)`.
  - Kiri: Ikon simbol Steep + wordmark. Tengah: `Product`, `Resources`, `Customers`, `Pricing`. Kanan: `Book a demo` (ghost text) + `Get started` (capsule hitam `height: 32px`, `bg: #17191c`, teks putih).
  - Tetap sticky (`position: fixed; top: 0`) melewati seluruh section terang maupun gelap.
- **Parameter `motion/react` & CSS:**
  - `initial={{ y: -12, opacity: 0 }}` → `animate={{ y: 0, opacity: 1 }}` dengan `transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}`.
  - Hover link navigasi: `transition: color 0.15s cubic-bezier(0.4, 0, 0.2, 1)`.
  - Hover tombol `Get started`: `whileHover={{ opacity: 0.9, scale: 1.01 }}`, `whileTap={{ opacity: 0.8, scale: 0.98 }}`.

---

### Section 1: Hero & Interactive Scroll Stage (`00:00.0` – `00:07.0`)

Section pertama adalah sekuens koreografi multi-tahap paling kompleks di dalam video, terbagi menjadi **3 fase utama**:

#### Fase 1A — Hero Entrance (`00:00.0` – `00:01.2` / `f0` – `f12`)
1. **Background Pastel Atmosphere & Floating Cards (`00:00.0` – `00:00.2`):**
   - Latar belakang radial gradient pastel (lavender di kiri-tengah, peach/coral di kanan-bawah, pale yellow di bawah) sudah hadir secara lembut.
   - Pill badge atas (`"New in Steep: Tables reimagined ->"`) hadir di tengah atas (`y: 0, opacity: 1`).
   - **4 Floating UI Fragments** mengelilingi teks utama:
     - **Kiri Atas (`Region` table card):** muncul pada `00:00.100 (f1)` dari `{ opacity: 0, x: -24, y: 12, scale: 0.95 }` → `{ opacity: 1, x: 0, y: 0, scale: 1 }` pada `00:00.200 (f2)`.
     - **Kiri Bawah (`Activation` line chart `46.2%` + badge avatar hijau `JB`):** sudah terlihat di `f0`, settle penuh di `f2`.
     - **Kanan Tengah (`Registrations` donut chart `75%` / `2.4k`):** masuk dari kanan pada `00:00.100 (f1)` (`{ opacity: 0, x: 24, scale: 0.95 }` → `{ opacity: 1, x: 0, scale: 1 }`).
     - **Kanan Bawah (`Ask anything...` prompt box + kursor avatar biru `AF`):** settle di bawah tengah-kanan, dengan kursor `AF` melayang di tepi bawah input.

2. **Headline Word-by-Word Reveal (`00:00.0` – `00:00.7` / `f0` – `f7`):**
   - Teks: **"AI analytics for faster insights and *zero chaos*"** (`zero chaos` memakai italic serif).
   - Urutan kemunculan per frame (`100ms` per frame):
     - `00:00.000 (f0)`: `"AI"` (`opacity: 0.45 -> 1`, `blur(6px) -> 0`)
     - `00:00.100 (f1)`: `"analytics"` muncul (`y: 12 -> 0`, `opacity: 0.5 -> 1`)
     - `00:00.200 (f2)`: `"for"` jelas, `"faster"` mulai fade-in (`opacity: 0.25`, `blur(8px)`)
     - `00:00.300 (f3)`: `"faster"` jelas; baris kedua `"insights"` mulai muncul (`opacity: 0.35`, `y: 14`)
     - `00:00.400 (f4)`: `"insights"` jelas, `"and"` muncul (`opacity: 0.45`)
     - `00:00.500 (f5)`: `"and"` jelas, `"zero"` (italic) mulai muncul (`opacity: 0.4`)
     - `00:00.600 (f6)`: `"zero"` jelas, `"chaos"` (italic) mulai muncul (`opacity: 0.45`)
     - `00:00.700 (f7)`: Seluruh headline `"AI analytics for faster insights and zero chaos"` tajam (`opacity: 1, y: 0, filter: blur(0px)`).

3. **Subheadline & CTA Capsules Reveal (`00:00.3` – `00:01.0` / `f3` – `f10`):**
   - Subheadline: *"Steep is an AI analytics platform built on governed metrics that powers analysis, reporting and company-wide engagement."*
     - Mulai fade-in di `00:00.300 (f3)` dengan `opacity: 0.2, y: 12, filter: 'blur(6px)'` dan tajam penuh di `00:00.600 (f6)`.
   - CTA Row (`Get started` pill hitam `44px` + `Book a demo` ghost link):
     - Mulai muncul di `00:00.800 (f8)` (`opacity: 0.35, y: 10, scale: 0.96`), solid penuh di `00:01.000 (f10)` (`opacity: 1, y: 0, scale: 1`).
   - Hold / Settled state dari `00:01.000 (f10)` hingga `00:02.500 (f25)`.

#### Fase 1B — Scroll-Driven Hero Dismissal & Card Convergence / Docking (`00:02.6` – `00:04.2` / `f26` – `f42`)
Saat pengguna melakukan scroll pada container sticky (`height: 260vh`):
1. **Headline Dismissal (`00:02.6` – `00:02.8` / `f26` – `f28`):**
   - Headline `"AI analytics for faster insights and zero chaos"` fade-out cepat ke atas:
     - `opacity: 1 -> 0`, `y: 0 -> -28`, `scale: 1 -> 0.96`, `filter: 'blur(0px)' -> 'blur(6px)'` dalam durasi `~250ms` (atau scroll progress `0.05 -> 0.18`).
   - Subheadline, pill `"New in Steep"`, dan tombol `Get started / Book a demo` bertahan sebentar di tengah (`f27` – `f33`), lalu ikut bergerak naik dan mengecil (`scale: 1 -> 0.88`, `opacity: 1 -> 0`, `y: 0 -> -80`) antara `00:03.400 (f34)` hingga `00:04.000 (f40)`.

2. **Floating Fragments Converge into Dashboard Grid (`00:03.2` – `00:04.2` / `f32` – `f42`):**
   - Keempat kartu yang tadinya tersebar di tepi layar bergerak masuk ke tengah dan menyatu ke dalam kerangka aplikasi **Codify Home Dashboard** (`max-width: 1080px`, `border-radius: 16px`, `background: #ffffff`, `box-shadow: 0 25px 50px -12px rgba(0,0,0,0.15)`):
     - **Kartu `Region` (kiri atas) + Bar Chart `New users 3 503` (`+6.2%`):**
       - Pada `00:03.300 (f33)`, panel bar chart biru `"New users 3 503"` bergeser masuk dari sisi kiri (`x: -140 -> 0`) menyatu di sebelah kiri kartu `Region`, lalu keduanya bergerak ke kanan-bawah menuju slot baris tengah dashboard (`x: -180 -> 0, y: -40 -> 45`).
     - **Kartu `Registrations 75% / 2.4k` (kanan):**
       - Bergeser dari tepi kanan luar (`x: 120, y: 10`) masuk ke slot kanan baris tengah dashboard (`x: 0, y: 45`) tepat di sebelah kartu `Region`.
     - **Kartu `Activation 46.2%` + badge `JB` (kiri bawah):**
       - Bergeser dari pojok kiri bawah (`x: -140, y: 40`) masuk ke slot kiri baris bawah dashboard, sementara dua kartu metrik tambahan (`Activation 46.2%` tengah & `MAU 567k` kanan) fade-in di sebelahnya pada `00:04.000 (f40)`.
     - **Kotak Input `Ask anything...` + Kursor `AF` (kanan bawah → tengah atas dashboard):**
       - Melayang naik secara diagonal dari bawah-kanan (`x: 70, y: 150`) menuju bagian atas-tengah di dalam frame aplikasi (`x: 0, y: -75`) tepat di bawah sapaan `"Good morning Alex! 👋"`.
     - **App Shell Chrome (Sidebar kiri `Codify`, header `< Home`, list `Recent chats` di kanan atas):**
       - Fade-in (`opacity: 0 -> 1`, `scale: 0.96 -> 1`) membungkus kartu-kartu tersebut antara `00:03.800 (f38)` dan `00:04.200 (f42)`.

#### Fase 1C — In-App Typing Prompt & AI Analysis View Transition (`00:04.0` – `00:06.8` / `f40` – `f68`)
1. **Live Prompt Typing & Cursor Click (`00:04.0` – `00:04.7` / `f40` – `f47`):**
   - Di dalam input box aplikasi, teks diketik secara progresif:
     - `f39`: `"What's..."`
     - `f40`: `"What's the impa..."`
     - `f41`: `"What's the impact on subs..."`
     - `f42`: `"What's the impact on subscriptions fr..."`
     - `f43`: `"What's the impact on subscriptions from the big..."`
     - `f44`: `"What's the impact on subscriptions from the big launch this..."`
     - `f45` (`00:04.500`): `"What's the impact on subscriptions from the big launch this month?"`
   - Kursor `AF` bergerak sedikit ke kanan menuju tombol submit hitam bulat (`↑`), menekan tombol pada `00:04.600 (f46)` (`scale: 0.9`), lalu kursor `AF` fade-out (`opacity: 1 -> 0`) pada `00:04.700 (f47)`.

2. **Dashboard-to-AI Chat Morph (`00:04.7` – `00:05.5` / `f47` – `f55`):**
   - Kotak pertanyaan `"What's the impact on subscriptions from the big launch this month?"` bergeser ke kanan-atas menjadi user chat bubble (`x: 0 -> 95, y: 0 -> -24, background: #f2f2f3`).
   - Baris kartu dashboard (`New users`, `Region`, `Registrations`, `Activation`, `MAU`) fade-out ke bawah (`opacity: 1 -> 0, y: 0 -> 24, filter: 'blur(4px)'`) antara `f47` dan `f50`.
   - Sebagai gantinya, panel **AI Reasoning & Response** muncul secara bertahap dari atas ke bawah (`staggerChildren: 0.12`):
     - `00:04.900 (f49)`: Header `"Reasoning >"` + kartu chart **`Subscription trend`** (dual line chart biru & ungu) fade-in (`opacity: 0 -> 1, y: 20 -> 0`).
     - `00:05.000 (f50)`: Blok **`High-level impact`** (*"Net new subscribers jumped from 1,962 -> 3,609 (+83.9% MoM)..."*) muncul di bawah chart.
     - `00:05.100 (f51)` – `00:05.500 (f55)`: Blok **`Key findings`** (3 bullet poin dengan inline metric pills berwarna biru/ungu) serta follow-up input box (`"Which channels are new customers coming from?"`) settle dengan tajam.
   - Tampilan hasil analisis AI ini bertahan dan ikut ter-scroll ke atas dari `00:05.600 (f56)` hingga `00:07.300 (f73)`.

```tsx
// Contoh Struktur Scroll Transform untuk Hero Card Docking (motion/react)
const { scrollYProgress } = useScroll({
  target: heroStageRef,
  offset: ['start start', 'end end'],
});

// Headline exit (0.05 -> 0.18)
const headlineOpacity = useTransform(scrollYProgress, [0.05, 0.18], [1, 0]);
const headlineY = useTransform(scrollYProgress, [0.05, 0.18], [0, -32]);

// Prompt box docking dari pojok kanan-bawah ke atas tengah app shell (0.18 -> 0.42)
const promptX = useTransform(scrollYProgress, [0.18, 0.42], [110, 0]);
const promptY = useTransform(scrollYProgress, [0.18, 0.42], [160, -76]);
```

---

### Section 2: Trusted By Logo Strip (`00:07.0` – `00:07.8` / `f70` – `f78`)
- **Observasi Visual:**
  - Muncul tepat di bawah frame aplikasi saat scroll berlanjut (`f69` – `f75`).
  - Label kecil di tengah: `"Trusted by teams at"` (`14px`, `#777b86`).
  - Baris 7 logo monokrom hitam/abu tua: `Monta`, `bounce`, `HAIRBURST`, `alloy`, `Voyado`, `JUNI`, `instabox` (dengan fade mask tipis di tepi kiri dan kanan).
- **Parameter `motion/react`:**
  - Container: `initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.4 }}`
  - Variants:
    - Label: `{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] } } }`
    - Logo items (`staggerChildren: 0.04`): `{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } } }`

---

### Section 3: Concept Framing — "A new kind of analytics platform" (`00:07.5` – `00:10.3` / `f75` – `f103`)
- **Observasi Visual:**
  1. **Centered Serif Proposition (`00:07.5` – `00:08.1` / `f75` – `f81`):**
     - Teks 2 baris: **"A new kind of / analytics platform"** (`Signifier 64px/1.3`, tracking `-0.015em`).
     - Word-by-word reveal saat masuk viewport:
       - `00:07.500 (f75)`: `"A"` mulai muncul (`opacity: 0.35, y: 14, blur(6px)`)
       - `00:07.600 (f76)`: `"A new"` jelas, `"kind"` fade-in (`opacity: 0.3`)
       - `00:07.700 (f77)`: `"A new kind"` jelas, `"of"` fade-in (`opacity: 0.35`)
       - `00:07.800 (f78)`: `"A new kind of"` jelas, baris kedua `"analytics"` fade-in (`opacity: 0.4`)
       - `00:07.900 (f79)`: `"analytics"` jelas, `"platform"` fade-in (`opacity: 0.45`)
       - `00:08.100 (f81)`: Seluruh judul tajam (`opacity: 1, y: 0, blur(0px)`).
  2. **Three Outline-Illustrated Concept Cards (`00:07.5` – `00:08.3` / `f75` – `f83`):**
     - 3 kolom kartu (`border-radius: 24px`, `padding: 32px`):
       - **Kartu 1 (Kiri — Emphasized Peach Card):** `background: #fbe1d1`, `color: #5d2a1a`. Judul: `"Built on metrics"`. Ilustrasi garis coklat tua: balok-balok modular isometrik / kerucut. Copy bawah: *"No more dashboards. With Steep, data teams ship governed metrics that power all your analysis and reporting."* **Ukuran kartu ini lebih tinggi (~15% lebih besar ke atas dan bawah)** dibanding 2 kartu di sebelahnya.
       - **Kartu 2 (Tengah — Pale Card):** `background: #fafafb`, `color: #17191c`. Judul: `"Powered by AI"`. Ilustrasi garis halus: 3 blok kubus/modul AI dengan bintang kecil.
       - **Kartu 3 (Kanan — Pale Card):** `background: #fafafb`, `color: #17191c`. Judul: `"Designed for engagement"`. Ilustrasi garis halus: pesawat kertas / anak panah perspektif dengan bintang 4 sudut.
     - Ketiga kartu naik dengan efek staggered (`staggerChildren: 0.1`):
       - `initial={{ opacity: 0, y: 32, scale: 0.98 }}` → `whileInView={{ opacity: 1, y: 0, scale: 1 }}`
       - `transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}`
     - **Micro-interaction kartu:** Hover pada kartu konsep memberikan `y: -4` dan rotasi/translasi halus (`rotate: -1.5deg -> 0deg`, `scale: 1.03`) pada SVG ilustrasi di tengahnya (`transition={{ type: 'spring', stiffness: 260, damping: 20 }}`).

---

### Section 4: Product Demonstration — "Engage everyone" (`00:10.3` – `00:13.3` / `f103` – `f133`)
- **Observasi Visual:**
  1. **Header Block (Kiri Atas, `00:10.3` – `00:10.8` / `f103` – `f108`):**
     - Eyebrow kecil: `"Product"` (`16px`, `#777b86`).
     - Headline (`Signifier 64px`): **"Engage everyone"** — muncul per kata:
       - `00:10.300 (f103)`: `"Engage"` (`opacity: 0.65`), `"everyone"` (`opacity: 0.2, blur(8px)`)
       - `00:10.500 (f105)`: `"Engage everyone"` tajam penuh.
     - Subheadline (`Sohne 22px`, `#777b86`): *"AI-powered workflows that unlocks deep analysis and reporting for all users."* fade-in dari `f104` ke `f107` (`opacity: 0 -> 1, y: 12 -> 0`).
     - Ghost capsule button: `"Learn more ->"` (`background: rgba(23,25,28,0.05)`, `height: 36px`, `border-radius: 9999px`) fade-in pada `f106` – `f108`.
  2. **Split Interactive Stage (`00:10.7` – `00:12.8` / `f107` – `f128`):**
     - **Kolom Kiri (1/4 lebar — Vertical Feature Selector):**
       - Item aktif di atas: **`AI`** diikuti deskripsi *"Ask complex questions and get deep, reliable insights. All powered by governed metrics."* serta progress line horizontal tipis di bawahnya.
       - Daftar tab di bawahnya (dipisahkan hairline border tipis): `Explore`, `Reports`, `Drill down`, `Targets`, `Maps`.
     - **Kolom Kanan (3/4 lebar — Large Interface Window dengan Ambient Glow Hijau/Kuning Lembut di Belakangnya):**
       - Pada `00:10.700 (f107)` – `00:11.100 (f111)`: Frame aplikasi putih masuk (`opacity: 0 -> 1, y: 28 -> 0, scale: 0.98 -> 1, duration: 0.6s`).
       - Pada `00:11.000 (f110)` – `00:11.300 (f113)`: Di dalam canvas utama aplikasi, heading serif `"How can I help?"` beserta 2 kartu suggested prompt dan input box bawah muncul secara staggered (`opacity: 0 -> 1, y: 10 -> 0`).
       - Pada `00:12.100 (f121)` – `00:12.800 (f128)`: Animasi pengetikan otomatis berjalan di dalam prompt box bawah (`"How was our marketing performing last month?"`), sementara tombol submit hitam di kanan bawah input menyala siap kirim.

---

### Section 5: Social Proof Band — Powder-Blue Human Proof (`00:13.1` – `00:15.8` / `f131` – `f158`)
- **Observasi Visual:**
  - Full-width band berwarna **Powder Blue (`#d3e3fc`)** dengan teks ink (`#17191c`).
  1. **Word-by-Word Quote Reveal (Kolom Kiri, `00:13.3` – `00:14.2` / `f133` – `f142`):**
     - Eyebrow kecil: `"Customer story"` (`16px`, `#5a6578`).
     - Kutipan (`Signifier 44px/1.3`, tracking `-0.015em`): **`“I have never seen BI adoption like this in my career.”`**
     - Urutan reveal per frame:
       - `00:13.300 (f133)`: `"“I have"` (`opacity: 0.5, blur(6px)`)
       - `00:13.400 (f134)`: `"“I have never"`
       - `00:13.500 (f135)`: `"“I have never seen BI"`
       - `00:13.600 (f136)`: `"adoption"` mulai muncul (`opacity: 0.45, y: 10`)
       - `00:13.700 (f137)`: `"adoption"` jelas, baris ke-2 `"like"` muncul (`opacity: 0.4`)
       - `00:13.800 (f138)`: `"like this"`
       - `00:13.900 (f139)`: `"like this in"`
       - `00:14.000 (f140)`: `"like this in my"` + `"career.”"` mulai muncul (`opacity: 0.35`)
       - `00:14.100 (f141)` – `00:14.200 (f142)`: Kutipan lengkap tajam 100%.
     - Subcopy (`"Why Voi switched from Tableau to Steep"`) + tombol `"Read the story ->"` (filled ink capsule `#17191c`, teks putih) & `"All stories"` muncul di `00:13.500` – `00:13.900`.
  2. **Monochrome Photograph (Kolom Kanan) & Logo Selector (Bawah):**
     - Foto persegi hitam-putih (`border-radius: 16px`, dua orang mengendarai skuter Voi di jalan berpohon) masuk dengan `initial={{ opacity: 0, scale: 0.96, y: 20 }}` → `whileInView={{ opacity: 1, scale: 1, y: 0 }}` (`duration: 0.7s, ease: [0.22, 1, 0.36, 1]`).
     - Baris 4 logo di kiri bawah (`voi.`, `JUNI`, `bounce`, `ONCE UPON`): logo aktif (`voi.`) memiliki garis bawah hitam tipis (`height: 1.5px`, `background: #17191c`) yang dapat dianimasikan menggunakan `layoutId="proofActiveUnderline"`.

---

### Section 6: Technical Foundation — Dark Chapter ("Ship metrics, not dashboards") (`00:15.6` – `00:19.6` / `f156` – `f196`)
- **Observasi Visual:**
  - Transisi tegas ke panggung gelap **Charcoal Canvas (`#121212`)** dengan teks soft white (`#e7e7e7`).
  1. **Word-by-Word Dark Headline Reveal (`00:15.8` – `00:16.4` / `f158` – `f164`):**
     - Eyebrow: `"Semantic platform"` (`16px`, `#898989`).
     - Headline (`Signifier 64px/1.3`, `#e7e7e7`): **"Ship metrics, / not dashboards"**
     - Urutan reveal per frame:
       - `00:15.800 (f158)`: `"Ship"` (`opacity: 0.35, blur(8px)`)
       - `00:15.900 (f159)`: `"Ship"` jelas, `"metrics,"` (`opacity: 0.5`)
       - `00:16.000 (f160)`: `"Ship metrics,"` jelas, baris ke-2 `"not"` (`opacity: 0.45`)
       - `00:16.100 (f161)`: `"not"` jelas, `"dashboards"` (`opacity: 0.45, blur(6px)`)
       - `00:16.200 (f162)`: `"Ship metrics, not dashboards"` tajam penuh.
     - Subheadline (`#898989`): *"A complete semantic platform to govern and publish all your metrics. No more repeating yourself."* + ghost button `"Learn more ->"` (`background: rgba(255,255,255,0.06)`) settle pada `00:16.300 (f163)`.
  2. **Semantic Architecture Stage (`00:16.3` – `00:18.9` / `f163` – `f189`):**
     - **Kiri (1/4 lebar):** Accordion/selector daftar fitur:
       - **`Semantic platform`** (aktif, dengan deskripsi *"Define metrics, dimensions, entities and power all of your analysis and reporting with governed building blocks."*)
       - `Steep API`, `Metrics catalog`, `Define in code`, `Manage in app`.
     - **Kanan (3/4 lebar — Dark Glass Architecture Diagram dengan Violet/Magenta Atmospheric Underglow):**
       - Panel gelap (`background: #1a1a1a`, `border: 1px solid rgba(255,255,255,0.06)`, `border-radius: 24px`) dengan pendaran cahaya ungu/magenta (`radial-gradient` `#6d28d9` / `#a855f7` `blur(60px)`) di bagian bawah-tengah.
       - Diagram 3 kolom yang terhubung garis konektor halus:
         1. Kiri (Data Sources): 5 pill node (`BigQuery`, `Databricks`, `Snowflake`, `Redshift`, `Postgres`).
         2. Tengah (Core Engine): Kotak besar **`Steep Semantic platform`** berisi node **`Semantic model`** dan 3 sub-node di bawahnya (`Context`, `Caching`, `Control`).
         3. Kanan (Consumption Layer): Kotak **`Steep`** berisi daftar output (`Chat`, `Explore`, `Reports`, `API`, `Integrations`, `Agents`).
       - Animasi masuk diagram: `initial={{ opacity: 0, y: 28, scale: 0.98 }}` → `whileInView={{ opacity: 1, y: 0, scale: 1 }}` (`duration: 0.75s, ease: [0.22, 1, 0.36, 1]`), diikuti pulse cahaya violet lembut (`opacity: [0.65, 0.9, 0.65]` loop `4s`).
  3. **Lower 4-Column Capability Row (`00:19.0` – `00:19.6` / `f190` – `f196`):**
     - Saat scroll turun di bagian bawah section gelap, 4 item kapabilitas muncul secara **staggered dari kiri ke kanan** (`staggerChildren: 0.08`):
       - `00:19.000 (f190)`: Kolom 1 **`Fine-grained permissions`** (*"Control who can access metrics and row-level data."*) muncul (`opacity: 0 -> 1, y: 16 -> 0`).
       - `00:19.100 (f191)`: Kolom 2 **`Smart caching`** (*"Offload your data warehouse, instant responses for users."*) muncul.
       - `00:19.200 (f192)` – `00:19.300 (f193)`: Kolom 3 **`dbt + Cube integrations`** muncul.
       - `00:19.400 (f194)`: Kolom 4 **`BI tools`** muncul dan keempat kolom tampil lengkap.

---

### Section 7: Participation & Conversation Stage ("Unlock deep analysis") (`00:19.4` – `00:23.8` / `f194` – `f238`)
- **Observasi Visual:**
  - Latar belakang berpindah ke **Deeper Pale Gray (`#f2f2f3`)** dengan pendaran lavender sangat lembut di sekitar jendela aplikasi utama.
  1. **Word-by-Word Headline Reveal (`00:19.4` – `00:19.8` / `f194` – `f198`):**
     - Eyebrow: `"Steep AI"` (`16px`, `#777b86`).
     - Headline (`Signifier 64px/1.3`, `#17191c`): **"Unlock deep analysis"**
       - `00:19.400 (f194)`: `"Unlock"` jelas, `"deep"` (`opacity: 0.3, blur(6px)`)
       - `00:19.500 (f195)`: `"Unlock deep"` jelas, `"analysis"` (`opacity: 0.4, blur(6px)`)
       - `00:19.600 (f196)`: `"Unlock deep analysis"` tajam penuh.
     - Subheadline: *"Steep AI goes beyond simple answers to deliver deep, comprehensive analysis grounded in your semantic model."* + tombol `"Learn more ->"` fade-in pada `f196` – `f200`.
  2. **Central AI Analysis Window & Floating User Question Bubbles (`00:19.7` – `00:22.8` / `f197` – `f228`):**
     - **Jendela Utama (Tengah, `max-width: 780px`):** Menampilkan thread analisis `"Revenue vs last year"` dengan pertanyaan *"Why were registrations up last month compared to the month before?"*, insight bullet `"1 — Organic is the biggest driver"`, dan line chart `"Registration trend"`.
     - **3 Floating User Bubbles (Overlapping Opposite Edges dengan Parallax & Staggered Pop-in):**
       - **Bubble 1 (Kiri Tengah — `Mary`, Founder):**
         - Muncul pada `00:19.700 (f197)` – `00:19.900 (f199)`: Pill badge avatar `"Mary Founder"` + kartu putih (`border-radius: 20px`, shadow lembut) berisi *"Are subscriptions growing in line with revenue expectations?"*.
         - Motion: `initial={{ opacity: 0, x: -24, y: 16, scale: 0.94 }}` → `whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}` (`duration: 0.55s, ease: [0.22, 1, 0.36, 1]`).
       - **Bubble 2 (Kanan Bawah — `Josephine`, Marketing):**
         - Muncul pada `00:20.000 (f200)` – `00:20.300 (f203)`: Pill badge avatar `"Josephine Marketing"` + kartu putih berisi *"Which campaigns drive the most Ad Conversions? Should we reallocate budget?"*.
         - Motion: `initial={{ opacity: 0, x: 24, y: 20, scale: 0.94 }}` → `whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}` (`delay: 0.18s, duration: 0.55s`).
       - **Bubble 3 (Kiri Bawah — `Carl`, Sales):**
         - Muncul saat scroll mencapai bagian bawah jendela (`00:22.200 (f222)` – `00:22.400 (f224)`): Pill badge `"Carl Sales"` + kartu putih berisi *"Analyze customer segments to understand what's performing the best and where we have potential to grow"*.
         - Motion: `initial={{ opacity: 0, x: -20, y: 24, scale: 0.94 }}` → `whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}` (`duration: 0.55s`).
  3. **3-Column Benefit Trio (`00:23.0` – `00:23.6` / `f230` – `f236`):**
     - Di bawah panggung percakapan, 3 kartu visual + teks muncul berurutan dari kiri ke kanan (`staggerChildren: 0.1`):
       - `00:23.000 (f230)`: Kartu 1 **`Answers you can trust`** (preview kartu `"Key metrics"` + `"What stands out"`) mulai fade-up (`opacity: 0 -> 1, y: 28 -> 0`).
       - `00:23.100 (f231)` – `00:23.200 (f232)`: Kartu 2 **`Generate reports`** (preview dokumen `"January performance review"`) fade-up.
       - `00:23.200 (f232)` – `00:23.400 (f234)`: Kartu 3 **`Support teams where they work`** (diagram integrasi ikon Slack, Teams, ChatGPT/Claude terhubung ke simbol Steep) fade-up dan ketiganya settle pada `00:23.500 (f235)`.

---

### Section 8: Illustrated Closing Invitation ("Get started for free") (`00:23.7` – `00:26.4` / `f237` – `f264`)
- **Observasi Visual:**
  - Latar belakang putih bersih (`#ffffff`), layout 2 kolom (`max-width: 1200px`, `padding: 128px 0 200px`).
  1. **Kolom Kiri — Word-by-Word Closing Call (`00:23.7` – `00:24.2` / `f237` – `f242`):**
     - Headline (`Signifier 64px/1.3`, `#17191c`): **"Get started for free"**
       - `00:23.700 (f237)`: `"Get"` (`opacity: 0.35, blur(6px)`)
       - `00:23.800 (f238)`: `"Get"` jelas, `"started"` (`opacity: 0.45`)
       - `00:23.900 (f239)`: `"Get started"` jelas, `"for"` (`opacity: 0.5`)
       - `00:24.000 (f240)`: `"Get started for"` jelas, `"free"` (`opacity: 0.45`)
       - `00:24.100 (f241)`: `"Get started for free"` tajam penuh.
     - Subcopy (`Sohne 20px/1.35`, `#777b86`): *"Try Steep for free with up to 3 users. Connect your database or explore in demo mode."* fade-in (`f239` – `f242`).
     - CTA Row (`Get started` ink capsule `44px` + `Book a demo ->` ghost link) solid penuh sejak `f240`.
  2. **Kolom Kanan — Threshold Open-Door Line Drawing (`00:23.8` – `00:24.5` / `f238` – `f245`):**
     - Ilustrasi garis hitam tipis (`1px stroke`) sebuah pintu yang terbuka di atas satu garis tanah horizontal dengan celah pintu gelap (`#17191c`) yang memperlihatkan titik-titik bintang kecil.
     - **Animasi Pintu Membuka (Door Swing & Starlight Reveal):**
       - Perhatikan perubahan lebar celah hitam pintu dari `f239` (`00:23.900`) hingga `f244` (`00:24.400`):
         - Pada `f239` – `f240`: Daun pintu masih hampir tertutup (celah hitam vertikal sangat tipis, `width: ~2px`).
         - Pada `f241` (`00:24.100`): Daun pintu berayun membuka (`rotateY` / transformasi titik poligon SVG), celah hitam melebar menjadi `~8px`.
         - Pada `f243` – `f244` (`00:24.300` – `00:24.400`): Pintu terbuka penuh (celah hitam `~18px` dengan titik-titik cahaya bintang kecil berkedip halus di dalamnya).
       - Implementasi di `motion/react`: Gunakan `<motion.polygon>` atau `<motion.g>` dengan `style={{ transformOrigin: 'right center' }}` atau animasi koordinat `points` SVG saat `whileInView` (`duration: 0.8s, ease: [0.22, 1, 0.36, 1]`).

---

### Section 9: Directory Footer (`00:26.0` – `00:29.9` / `f260` – `f299`)
- **Observasi Visual:**
  - Latar belakang **Cool Gray Band (`#f7f7f8`)** dengan `padding: 96px 0`.
  - 5 kolom (`max-width: 1200px`, `gap: 24px`):
    1. Simbol logo Steep di kiri atas + ikon sosial (`LinkedIn`, `YouTube`, `X`) di kiri bawah.
    2. **`Explore`**: `Overview`, `Explore & analyze`, `Semantic platform`, `Pricing`, `Download`, `Databases ->`, `Integrations ->`, `Demo mode ->`.
    3. **`Resources`**: `Help center ->`, `API reference ->`, `Blog`, `Product updates`, `Security`, `DPA`, `Terms of service`.
    4. **`Company`**: `About`, `Customer stories`, `Careers ->`.
    5. **`Contact`**: `hello@steep.app`, `Support`, `Contact sales ->`, `Book a demo`, `LinkedIn ->`, `YouTube ->`, `X (Twitter) ->`.
  - Baris bawah: `© Steep Analytics`, `Stockholm, Sweden`, `Cookie Settings`.
- **Parameter `motion/react`:**
  - Reveal tenang saat masuk viewport: `initial={{ opacity: 0, y: 16 }}` → `whileInView={{ opacity: 1, y: 0 }}` (`duration: 0.5s, ease: [0.4, 0, 0.2, 1]`).
  - Hover link footer: `text-decoration: underline`, `text-underline-offset: 4px`, panah diagonal (`↗`) bergeser `x: 1.5, y: -1.5` (`duration: 0.15s`).

---

## 4. Micro-Interactions & Component States Summary

| Komponen | Trigger | Properti Animasi (`motion/react`) | Durasi / Physics |
| :--- | :--- | :--- | :--- |
| **Primary Capsule Button** (`44px` & `32px`) | `whileHover` / `whileTap` | `whileHover={{ opacity: 0.9, scale: 1.01 }}`<br>`whileTap={{ opacity: 0.8, scale: 0.98 }}` | `duration: 0.2, ease: [0.4, 0, 0.2, 1]` |
| **Ghost Button (`Learn more ->`)** | `whileHover` | Background `rgba(..., 0.05)` → `rgba(..., 0.10)`; ikon panah kanan `x: 0 -> 3` | `duration: 0.2, ease: [0.4, 0, 0.2, 1]` |
| **Nav Links** | `whileHover` | Opacity/Color shift + background pill halus untuk active route | `duration: 0.15, ease: [0.4, 0, 0.2, 1]` |
| **Concept Cards (`Built on metrics`, dll.)** | `whileHover` | Card `y: -4`; SVG line illustration `scale: 1.03, rotate: -1deg` | `SPRING.micro` (`stiffness: 320, damping: 28`) |
| **Feature Selector Tabs** (`Engage everyone` & `Semantic platform`) | `onClick` / Auto-cycle | Active progress bar fill (`scaleX: 0 -> 1`, `originX: 0`) + crossfade panel kanan (`opacity: 0 -> 1, y: 8 -> 0`) | Progress: `duration: 4.5, ease: 'linear'`; Panel: `duration: 0.35, ease: [0.4, 0, 0.2, 1]` |
| **Customer Proof Logo Tabs** (`voi.`, `JUNI`, dll.) | `onClick` | Active underline slide dengan `layoutId="proofUnderline"` + quote word reveal ulang | `SPRING.micro` (`stiffness: 320, damping: 28`) |
| **Threshold Open Door SVG** | `whileInView` | Door leaf swings open (aperture width `2px -> 18px`), starlight dots twinkle (`opacity: [0.3, 1, 0.3]`) | Door: `duration: 0.85, ease: [0.22, 1, 0.36, 1]`; Stars: `duration: 2.4, repeat: Infinity` |
| **Reduced Motion (`prefers-reduced-motion`)** | `useReducedMotion()` | Matikan `y`, `x`, `scale`, dan `blur` pada scroll/word reveal; gunakan crossfade `opacity` murni (`duration: 0.2s`) | `duration: 0.2` |
