import Link from "next/link";

function AnnouncementBar({ text, href }: { text: string; href?: string }) {
  const className = "flex min-h-9 items-center justify-center bg-dark px-4 py-2 text-center text-xs tracking-[0.02em] text-dark-foreground";
  if (!href) return <p className={className}>{text}</p>;
  return (
    <Link href={href} className={`${className} min-h-11 underline-offset-4 hover:underline focus-visible:outline-offset-[-4px] focus-visible:outline-champagne-soft`}>
      {text}
    </Link>
  );
}

export { AnnouncementBar };
