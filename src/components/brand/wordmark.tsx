import Image from "next/image";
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
        "inline-flex min-h-11 items-center gap-2.5 font-display text-xl font-semibold leading-none tracking-[-0.035em] text-dark sm:text-2xl",
        className,
      )}
      aria-label="Siete Anillos, inicio"
    >
      <Image
        src="/images/brand/siete-anillos-emblem-round.png"
        width={44}
        height={44}
        sizes="44px"
        alt=""
        className="size-11 shrink-0 rounded-full"
      />
      <span>Siete Anillos<span className="ml-1 text-champagne" aria-hidden="true">·</span></span>
    </Link>
  );
}

export { Wordmark };
