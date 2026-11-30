import Link from "next/link";

export const metadata = { title: "Haluskan — SVG Tools" };

export default function HaluskanPage() {
  return (
    <main className="flex h-screen flex-col">
      <div className="border-b border-line bg-panel px-4 py-2">
        <Link href="/" className="text-sm text-mute hover:text-ink">
          ← Menu
        </Link>
      </div>
      <iframe src="/haluskan.html?v=3" title="SVG Haluskan" className="w-full flex-1 border-0" />
    </main>
  );
}
