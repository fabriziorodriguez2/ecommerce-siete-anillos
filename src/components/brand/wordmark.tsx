import Link from "next/link";

import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
  href?: string;
};

function Wordmark({ className, href = "/" }: WordmarkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center font-display text-[1.75rem] font-semibold leading-none tracking-[-0.035em] text-dark",
        className,
      )}
      aria-label="Siete Anillos, inicio"
    >
      Siete Anillos<span className="ml-1 text-champagne" aria-hidden="true">·</span>
    </Link>
  );
}

export { Wordmark };
