import Image from "next/image";
import Link from "next/link";

import { JewelryArt, jewelryKind } from "@/components/brand/jewelry-art";
import { LinkPendingBar } from "@/components/catalog/link-pending-bar";
import { Swatch } from "@/components/catalog/swatch";
import { cn } from "@/lib/utils";
import { formatUyu, type CatalogItem } from "@/modules/catalog";

const MAX_SWATCHES = 5;
const imageSizes = "(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw";

function statusLabel(item: CatalogItem, highlightNew: boolean) {
  if (item.availability === "out-of-stock") return "Agotado";
  if (item.availability === "on-request") return "A consultar";
  return item.isNew && highlightNew ? "Nuevo" : null;
}

function ProductCard({ item, priority = false, highlightNew = true }: { item: CatalogItem; priority?: boolean; highlightNew?: boolean }) {
  const [cover, second] = item.images;
  const status = statusLabel(item, highlightNew);
  const soldOut = item.availability === "out-of-stock";

  return (
    <article className="group relative min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        {cover ? (
          <>
            <Image src={cover.src} alt="" fill priority={priority} sizes={imageSizes} className={cn("object-cover", soldOut && "opacity-60")} />
            {second && !soldOut ? <Image src={second.src} alt="" fill sizes={imageSizes} className="card-second-image object-cover" /> : null}
          </>
        ) : (
          <span className="grid size-full place-items-center text-champagne">
            <JewelryArt kind={jewelryKind(`${item.categorySlug} ${item.name}`)} className={cn("w-[46%]", soldOut && "opacity-60")} />
          </span>
        )}
        {status ? <span className="absolute left-0 top-0 bg-background px-2.5 py-1 text-xs text-foreground">{status}</span> : null}
      </div>
      <h3 className="mt-3 line-clamp-2 break-words text-sm leading-5 sm:text-[0.9375rem]">
        {/* El enlace cubre toda la tarjeta con un único nombre accesible. */}
        <Link href={`/productos/${item.slug}`} className="underline-offset-4 before:absolute before:inset-0 before:z-10 group-hover:underline group-hover:decoration-champagne">
          {item.name}
          <LinkPendingBar />
        </Link>
      </h3>
      <p className="mt-1 text-sm tabular-nums text-muted-foreground">
        {item.priceVaries ? "Desde " : null}
        {formatUyu(item.priceMinor)}
        {item.compareAtPriceMinor ? <><span className="sr-only">, antes </span><s className="ml-2 opacity-80">{formatUyu(item.compareAtPriceMinor)}</s></> : null}
      </p>
      {item.colors.length > 1 ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="sr-only">Colores: {item.colors.map((color) => color.label).join(", ")}</span>
          {item.colors.slice(0, MAX_SWATCHES).map((color) => <Swatch key={color.label} {...color} className="size-3.5" />)}
          {item.colors.length > MAX_SWATCHES ? <span aria-hidden="true">+{item.colors.length - MAX_SWATCHES}</span> : null}
        </p>
      ) : null}
    </article>
  );
}

export { ProductCard };
