import { NextResponse } from "next/server";
import sharp from "sharp";
import { traceDetail } from "@/lib/detail";
import { traceBlackWhite, traceLayered } from "@/lib/layered";
import { flatness } from "@/lib/quantize";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4.2 * 1024 * 1024;
/** Sisi terpanjang target untuk tracing; gambar kecil di-upscale sampai sini (maks 2x) */
const TARGET_SIDE = 1400;
/** Gambar dianggap "flat bersih" bila 16 warna dominan mencakup porsi ini */
const FLAT_THRESHOLD = 0.88;

const clamp = (v: unknown, min: number, max: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof Blob)) return new NextResponse("File tidak ada.", { status: 400 });
    if (file.size > MAX_BYTES) return new NextResponse("File terlalu besar (maks sekitar 4 MB).", { status: 413 });

    let s: Record<string, unknown> = {};
    try {
      s = JSON.parse(String(form.get("settings") ?? "{}"));
    } catch {}

    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input).metadata();
    const long = Math.max(meta.width ?? 0, meta.height ?? 0);
    if (!long) return new NextResponse("Gambar tidak valid.", { status: 422 });

    const scale = Math.min(2, Math.max(1, TARGET_SIDE / long));
    const smooth = clamp(s.smooth, 0, 5, 1.5);
    const speckles = Math.round(clamp(s.speckles, 0, 60, 4));
    const colors = Math.round(clamp(s.colors, 2, 64, 24));
    // Toleransi penyederhanaan kurva (px upscale): makin tinggi "haluskan" makin sedikit simpul
    const fit = smooth > 0 ? (0.25 + 0.2 * smooth) * scale : 0;
    // Mode warna: toleransi lebih longgar (gabung kurva lebih panjang -> tanpa gelombang)
    const fitColor = smooth > 0 ? (0.8 + 0.2 * smooth) * scale : 0;

    // Finishing satu proses (default aktif): sederhanakan node tanpa ubah bentuk + pisah shape tunggal
    const finish = s.finish !== false;
    const keepHoles = s.keepHoles !== false;
    const nodeTol = clamp(s.nodeTol, 0.3, 10, 1.5); // ‰ diagonal
    const diagPx = Math.hypot(meta.width ?? 0, meta.height ?? 0) * scale;
    const finishFit = (nodeTol / 1000) * diagPx;
    // Bercak/sliver tipis (sisa bayangan gradasi, halo di tepi) dibuang; ketebalan ~0,35% sisi gambar
    const sliver = 0.0035 * Math.sqrt((meta.width ?? 0) * (meta.height ?? 0)) * scale;

    let svg: string;
    let engine: "smooth" | "detail" | "bw";
    if (s.mode === "bw") {
      engine = "bw";
      svg = await traceBlackWhite(input, {
        scale,
        blur: scale * (0.4 + 0.4 * smooth),
        turd: speckles * Math.round(scale * 2),
        opt: 0.4,
        fit: finish ? finishFit : fit,
        finish,
        keepHoles,
        threshold: Math.round(clamp(s.threshold, 20, 235, 128)),
      });
    } else {
      let useSmooth = s.engine === "smooth";
      if (s.engine !== "smooth" && s.engine !== "detail") {
        const px = await sharp(input).ensureAlpha().median(3).raw().toBuffer({ resolveWithObject: true });
        useSmooth = flatness(px.data, px.info.channels) >= FLAT_THRESHOLD;
      }
      if (useSmooth) {
        engine = "smooth";
        svg = await traceLayered(input, {
          scale,
          colors,
          // sigma blur dalam px gambar asli: slider "haluskan" 0-5 -> 0,3-1,4 px
          blur: 0.3 + 0.22 * smooth,
          turd: speckles * Math.round(scale * 2),
          // kurva Potrace: makin tinggi "haluskan" makin sedikit simpul & sudut makin lembut
          opt: 0.5 + 0.1 * smooth,
          alphaMax: 1 + 0.04 * smooth,
          fit: finish ? finishFit : fitColor,
          finish,
          keepHoles,
          sliver,
          // bentuk bulat/lonjong dijadikan lingkaran/elips sempurna (default aktif)
          snap: s.snap !== false,
          // susun per objek (badan, baju, rambut, ...) sebagai grup <g> berurutan z-index
          objects: s.layers !== false,
          denoise: true,
          mergeDist: 10,
          denoiseTol: 22,
          collar: 3,
          cleanArea: speckles * 8,
          closeSmooth: 2,
          tracer: "own",
          // toleransi & penghalusan kurva ikut skala (sumber beresolusi rendah punya anak tangga piksel lebih lebar)
          fitErr: scale * (0.1 + 0.7 * scale),
          corner: 50,
          curveSmooth: Math.round(8 + 4 * scale),
        });
      } else {
        engine = "detail";
        svg = await traceDetail(input, { scale, speckles, smooth, colors: Math.max(colors, 32) });
      }
    }

    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Engine": engine,
      },
    });
  } catch (e) {
    console.error(e);
    return new NextResponse("Gambar tidak bisa diproses. Coba file PNG lain.", { status: 422 });
  }
}
