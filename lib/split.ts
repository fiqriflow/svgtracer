/**
 * Pisahkan satu <path> compound (banyak subpath) jadi shape tunggal, tanpa DOM.
 * Hanya mengerti path absolut M/L/C/Z (format keluaran curvefit.ts & simplify.ts);
 * format lain dibiarkan apa adanya.
 */

type Pt = { x: number; y: number };
type Sub = { d: string; pts: Pt[]; a: number; par: Sub | null; dp: number };

const TOKEN = /([MLCZmlcz])|(-?\d*\.?\d+(?:e[-+]?\d+)?)/gi;

/** d -> subpath mentah (teks + titik sampel); null bila ada perintah yang tidak dikenal */
function parseSubs(d: string): Sub[] | null {
  const subs: Sub[] = [];
  let cur: { d: string; pts: Pt[] } | null = null;
  let cmd = "";
  let nums: number[] = [];
  let pos: Pt = { x: 0, y: 0 };
  let start: Pt = pos;
  const flush = () => {
    if (cur && cur.pts.length > 2) subs.push({ d: cur.d, pts: cur.pts, a: 0, par: null, dp: 0 });
    cur = null;
  };
  const need = (c: string) => (c === "M" || c === "L" ? 2 : c === "C" ? 6 : 0);
  const fmt = (n: number) => String(Math.round(n * 100) / 100);
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(d))) {
    if (m[1]) {
      const c = m[1];
      if (c !== "M" && c !== "L" && c !== "C" && c !== "Z" && c !== "z") return null;
      if (c === "Z" || c === "z") {
        if (cur) {
          cur.d += "z";
          pos = start;
          flush();
        }
        cmd = "";
      } else cmd = c;
      nums = [];
      continue;
    }
    if (!cmd) return null;
    nums.push(parseFloat(m[2]));
    if (nums.length < need(cmd)) continue;
    if (cmd === "M") {
      flush();
      pos = start = { x: nums[0], y: nums[1] };
      cur = { d: `M${fmt(pos.x)} ${fmt(pos.y)}`, pts: [pos] };
      cmd = "L"; // koordinat setelah M = garis
    } else if (cmd === "L") {
      if (!cur) return null;
      const p = { x: nums[0], y: nums[1] };
      cur.d += `L${fmt(p.x)} ${fmt(p.y)}`;
      cur.pts.push(p);
      pos = p;
    } else {
      if (!cur) return null;
      const [x1, y1, x2, y2, x3, y3] = nums;
      cur.d += `C${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)} ${fmt(x3)} ${fmt(y3)}`;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const u = 1 - t;
        cur.pts.push({
          x: u * u * u * pos.x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          y: u * u * u * pos.y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        });
      }
      pos = { x: x3, y: y3 };
    }
    nums = [];
  }
  flush();
  return subs;
}

const pip = (p: Pt, poly: Pt[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
};

const area = (p: Pt[]) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s / 2);
};

/** Daftar d per shape; keepHoles = lubang menempel ke shape induknya */
export function splitD(d: string, keepHoles: boolean): string[] | null {
  const subs = parseSubs(d);
  if (!subs || subs.length < 2) return null;
  if (!keepHoles) return subs.map((s) => s.d);
  subs.forEach((s) => (s.a = area(s.pts)));
  subs.forEach((o) => {
    let best = Infinity;
    for (const c of subs) {
      if (c !== o && c.a > o.a && c.a < best && pip(o.pts[0], c.pts)) {
        best = c.a;
        o.par = c;
      }
    }
  });
  const depth = (o: Sub): number => (o.par ? 1 + depth(o.par) : 0);
  subs.forEach((o) => (o.dp = depth(o)));
  const out = subs
    .filter((o) => o.dp % 2 === 0)
    .map((o) => [o.d, ...subs.filter((h) => h.dp % 2 === 1 && h.par === o).map((h) => h.d)].join(""));
  return out.length > 1 ? out : null;
}

/** <path d="..." .../> -> satu atau beberapa tag path (atribut lain disalin) */
export function splitPathTag(tag: string, keepHoles: boolean): string {
  const m = tag.match(/ d="([^"]*)"/);
  if (!m) return tag;
  const parts = splitD(m[1], keepHoles);
  if (!parts) return tag;
  return parts.map((d) => tag.replace(m[0], ` d="${d}"`)).join("");
}
