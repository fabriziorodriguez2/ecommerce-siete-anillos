import Link from "next/link";

import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
  href?: string;
  /** Muestra el lema de marca “en cada detalle” debajo del nombre. */
  withTagline?: boolean;
  tone?: "dark" | "light";
};

function Wordmark({ className, href = "/", withTagline = false, tone = "dark" }: WordmarkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 flex-col items-center justify-center leading-none",
        tone === "dark" ? "text-dark" : "text-dark-foreground",
        className,
      )}
      aria-label="Siete Anillos, inicio"
    >
      <span className="whitespace-nowrap font-display text-[1.125rem] font-semibold uppercase tracking-[0.14em] max-[359px]:text-base max-[359px]:tracking-[0.1em] min-[400px]:text-[1.25rem] sm:text-[1.75rem] sm:tracking-[0.22em]">
        Siete Anillos
      </span>
      {withTagline ? (
        <span
          aria-hidden="true"
          className={cn(
            "mt-1.5 whitespace-nowrap font-display text-sm italic",
            tone === "dark" ? "text-muted-foreground" : "text-dark-foreground/60",
          )}
        >
          en cada detalle
        </span>
      ) : null}
    </Link>
  );
}

export { Wordmark };
