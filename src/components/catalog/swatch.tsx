import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

type SwatchProps = { colorHex?: string; swatchSrc?: string; className?: string };

/** Muestra circular decorativa. El nombre del color siempre lo aporta el texto que la acompaña. */
function Swatch({ colorHex, swatchSrc, className }: SwatchProps) {
  const style: CSSProperties = swatchSrc
    ? { backgroundImage: `url(${JSON.stringify(swatchSrc)})`, backgroundColor: colorHex }
    : { backgroundColor: colorHex ?? "transparent" };
  return <span aria-hidden="true" style={style} className={cn("block rounded-full border border-foreground/15 bg-cover bg-center", className)} />;
}

export { Swatch };
