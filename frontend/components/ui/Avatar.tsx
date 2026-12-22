import { initials } from "@/frontend/lib/format";

const PALETTE = [
  "bg-blue-100 text-blue-700",
  "bg-teal-100 text-teal-700",
  "bg-indigo-100 text-indigo-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
];

function paletteFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.36) };

  if (src) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        className="shrink-0 rounded-full object-cover"
        style={style}
      />
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${paletteFor(name)}`}
      style={style}
    >
      {initials(name)}
    </span>
  );
}
