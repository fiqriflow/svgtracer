# SVG Tracer

Upload PNG/JPG -> SVG otomatis siap diunduh. Pemrosesan di API route `/api/trace` (Node).

Mode Warna punya 2 metode (otomatis memilih):
- Halus: tracing berlapis per warna + Potrace. Kontur sangat mulus, untuk logo/ikon/maskot flat bersih.
- Detail: VTracer. Untuk gambar berderau atau bergradasi halus.

Mode Hitam-putih: Potrace satu lapis (ikon satu warna).

Finishing satu proses (default aktif, Mode Warna metode Halus + Hitam-putih): tracing -> sederhanakan node tanpa mengubah bentuk -> kontur mulus (tanpa gelombang/gerigi) -> pisah tiap shape jadi path tunggal. Atur "Toleransi bentuk (‰)" dan "Lubang tetap menempel" di Pengaturan lanjutan.

Gambar besar otomatis dikecilkan di browser (batas body Vercel ~4,5 MB).

## Jalankan
npm install
npm run dev

Deploy: Vercel (Node runtime). `sharp`, `potrace`, `@visioncortex/vtracer` dimuat sebagai external package.

## Menu
- `/` — menu utama (pilih Tracer atau Haluskan)
- `/tracer` — PNG/JPG ke SVG
- `/haluskan` — rapikan SVG (halaman statis `public/haluskan.html`, dibuka via iframe)

### Haluskan: auto sederhanakan node
Aktif default. Atur "Toleransi bentuk (‰ diagonal)": kecil = mirip asli, besar = node paling sedikit. Matikan centang untuk slider manual.

## Struktur
- `app/page.tsx` — menu utama
- `app/tracer/page.tsx`, `app/haluskan/page.tsx` — halaman tiap alat
- `public/haluskan.html` — alat Haluskan (vanilla JS, mandiri)
- `app/api/trace/route.ts` — API tracing (pilih engine, atur parameter)
- `components/Tracer.tsx` — UI upload, slider, preview before/after
- `lib/trace.ts` — tipe, setting default, upload & fetch klien
- `lib/layered.ts` — pipeline warna "Halus" + hitam-putih
- `lib/{quantize,denoise,shapes,curvefit,simplify,objects}.ts` — palet, penghalus, snap elips, fit Bezier, simplifikasi path, grup objek
- `lib/split.ts` — pisah compound path jadi shape tunggal (string, tanpa DOM; lubang bisa menempel ke induknya)
- `lib/detail.ts` — engine "Detail" (VTracer)

## Patokan kualitas
`patokan/pohon-natal.png` = gambar acuan; `patokan/pohon-natal.svg` = hasil yang dianggap bagus (bola bersih tanpa bulan sabit, tanpa bercak bayangan, bentuk mulus). Bandingkan hasil baru dengan file ini setiap mengubah pipeline.

## Changelog
Lihat `jurnal.md`.
