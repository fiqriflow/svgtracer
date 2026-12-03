# Jurnal Perubahan — SVG Tracer

Format: tanggal — jenis (fitur/fix/docs) — file — catatan.

## 2026-11-30 — Baseline
- docs — `jurnal.md` dibuat; `README.md` jadi acuan struktur
- Status awal (dari svg.zip):
  - Stack: Next.js 15, React 19, Tailwind 3, TypeScript, sharp, potrace, @visioncortex/vtracer
  - API: `POST /api/trace` (Node, maxDuration 60s, batas file 4,2 MB)
  - Mode: warna (engine `smooth` / `detail` / auto via `flatness`) dan hitam-putih (Potrace)
  - Pipeline `smooth`: quantize -> denoise -> shapes (snap elips) -> curvefit -> simplify -> objects (grup `<g>` z-index)
  - Klien: resize otomatis ke 1600 px / 3,5 MB sebelum upload

## 2026-11-30 — Menu utama: Tracer / Haluskan
- jenis: fitur
- file: `app/page.tsx` (jadi menu), `app/tracer/page.tsx` (baru, isi halaman lama), `app/haluskan/page.tsx` (baru, iframe), `public/haluskan.html` (baru, dari svg-haluskan.html), `README.md`, `jurnal.md`
- catatan: halaman awal `/` sekarang pilih alat; Tracer pindah ke `/tracer`; Haluskan di `/haluskan`; tombol "← Menu" di kedua alat
- README: diupdate ya

## 2026-11-30 — Haluskan: auto sederhanakan node
- jenis: fitur
- file: `public/haluskan.html`, `README.md`, `jurnal.md`
- catatan: centang "Auto sederhanakan node" (default aktif) + slider "Toleransi bentuk (‰)"; tiap kurva dicari toleransi RDP terbesar yang deviasinya <= batas (binary search, 9 iterasi). Slider manual "Sederhanakan node" disembunyikan saat auto aktif. Tes noisy circle: 99 → 21 → 8 node (tol 0,5 / 3 / 10 ‰)
- README: diupdate ya

## 2026-11-30 — Fix: cache iframe Haluskan
- jenis: fix
- file: `app/haluskan/page.tsx`, `jurnal.md`
- catatan: iframe pakai `/haluskan.html?v=2` agar browser tidak memakai versi lama (fitur auto node tidak muncul). Naikkan angka `v` tiap haluskan.html berubah
- README: tidak berubah

## 2026-11-30 — Haluskan: tombol "Pisah jadi shape tunggal"
- jenis: fitur
- file: `public/haluskan.html`, `app/haluskan/page.tsx` (cache `v=3`), `jurnal.md`
- catatan: tombol baru di samping "Pisahkan per shape"; memecah SEMUA subpath (lubang ikut jadi shape sendiri), tanpa menempelkan lubang ke induknya. Tombol lama tetap mengikuti centang "Lubang tetap menempel"
- README: tidak berubah

## 2026-12-03 — Tracer: finishing satu proses
- jenis: fitur
- file: `lib/split.ts` (baru), `lib/layered.ts`, `lib/trace.ts`, `app/api/trace/route.ts`, `components/Tracer.tsx`, `README.md`, `jurnal.md`
- catatan: satu klik tracing -> sederhanakan node (`simplifyTag`, toleransi `nodeTol` ‰ diagonal, default 1,5) -> kontur mulus (curvefit + taubin) -> pisah per shape tunggal (`splitPathTag`). Default `finish=true`. Opsi `keepHoles` (default true): lubang menempel ke induknya supaya tampilan identik; kalau dimatikan lubang jadi shape sendiri dan tampilan bisa berubah (hole terisi warna induk). Tes gambar noisy: 165 -> 143 node, 6 -> 16 path, selisih render 64 px; toleransi 4‰ -> 112 node. Elips/lingkaran hasil snap tetap `<circle>/<ellipse>/<rect>`
- README: diupdate ya

## 2026-12-03 — Patokan pohon natal: bersihkan bercak & bulan sabit di bola
- jenis: fix
- file: `lib/split.ts`, `lib/layered.ts`, `app/api/trace/route.ts`, `patokan/pohon-natal.png` (baru), `patokan/pohon-natal.svg` (baru), `README.md`, `jurnal.md`
- catatan: PNG pohon natal dari user dijadikan patokan kualitas (disimpan 1600 px, sama seperti yang dikirim klien). Temuan & perbaikan: (1) bulan sabit gelap di tepi bola hiasan = lubang lapisan bawah (hasil sederhanakan kurva) tidak pas dengan `<circle>` hasil snap -> `dropCoveredHoles` membuang lubang yang tertutup circle/ellipse di atasnya (hanya jika circle digambar sesudah path, pusat & luas hampir sama); (2) bercak/sliver sisa bayangan gradasi -> `splitD(minThick)` membuang subpath tipis (< 0,35% sisi gambar) dan bercak kecil agak tebal (< 2,5x itu dan luas < 150x kuadratnya); route mengirim `sliver`. Hasil patokan: 9 path, 298 node (sebelum: 26 path / 398 node dengan bercak). Selisih bentuk tampak nol di bola; masih ada: tonjolan kecil di sudut kanan-bawah batang, takik di ujung kiri tingkat tengah, dan lidah gelap tipis di batas tingkat (lapisan dasar yang menyelip "under")
- README: diupdate ya

## Template entri berikutnya
### YYYY-MM-DD — judul
- jenis: fitur | fix | docs
- file: `path/file`
- catatan: ...
- README: diupdate ya/tidak
