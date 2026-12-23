import Image from "next/image";
import Link from "next/link";

import { JewelryArt, jewelryKind } from "@/components/brand/jewelry-art";
import { cn } from "@/lib/utils";
import type { Collection } from "@/modules/catalog";

function CollectionList({ collections, titleAs: Title = "h2", className }: { collections: Collection[]; titleAs?: "h2" | "h3"; className?: string }) {
  return (
    <ul className={cn("grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:gap-x-6", collections.length > 2 && "lg:grid-cols-3", className)}>
      {collections.map((collection) => (
        <li key={collection.slug} className="group relative">
          <div className="relative aspect-[5/4] overflow-hidden bg-muted">
            {collection.image ? (
              <Image src={collection.image} alt="" fill sizes="(max-width: 640px) 100vw, 45vw" className="object-cover" />
            ) : (
              <span className="grid size-full place-items-center text-champagne"><JewelryArt kind={jewelryKind(collection.name)} className="w-1/4" /></span>
            )}
          </div>
          <Title className="text-title mt-4 text-2xl sm:text-3xl">
            <Link href={`/colecciones/${collection.slug}`} className="underline-offset-8 before:absolute before:inset-0 group-hover:underline group-hover:decoration-champagne group-hover:decoration-1">{collection.name}</Link>
          </Title>
          {collection.description ? <p className="mt-2 line-clamp-2 max-w-md text-sm leading-6 text-muted-foreground">{collection.description}</p> : null}
        </li>
      ))}
    </ul>
  );
}

export { CollectionList };
