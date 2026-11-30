import Link from "next/link";

const MENU = [
  {
    href: "/tracer",
    title: "Tracer",
    desc: "Ubah PNG/JPG jadi SVG vektor otomatis.",
    tag: "PNG → SVG",
  },
  {
    href: "/haluskan",
    title: "Haluskan",
    desc: "Rapikan shape SVG yang kasar atau bergerigi, pisah per shape.",
    tag: "SVG → SVG",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-10 sm:px-6">
      <header className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">SVG Tools</h1>
        <p className="mt-1 text-sm text-mute">Pilih alat yang mau dipakai.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {MENU.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="group rounded-2xl border border-line bg-panel p-6 transition-colors hover:border-ink"
          >
            <span className="rounded-md bg-paper px-2 py-1 text-xs font-medium text-mute">{m.tag}</span>
            <h2 className="mt-4 text-xl font-semibold">{m.title}</h2>
            <p className="mt-1 text-sm text-mute">{m.desc}</p>
            <span className="mt-4 inline-block text-sm font-medium text-anchor">Buka →</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
