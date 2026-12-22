import Link from "next/link";

export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/logo.png"
      alt="Assan Appointment logo"
      width={size}
      height={size}
      className="shrink-0 object-contain"
    />
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-[#0F3D91] dark:text-white">
        Assan <span className="text-brand-teal">Appointment</span>
      </span>
    </Link>
  );
}
