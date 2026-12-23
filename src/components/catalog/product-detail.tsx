"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";

import type { JewelryKind } from "@/components/brand/jewelry-art";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { QuantitySelector } from "@/components/catalog/quantity-selector";
import { OptionSelector, optionPrompt } from "@/components/catalog/variant-selector";
import { LengthGuide, isNecklaceLength } from "@/components/guides/length-guide";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { buildInquiryMessage, buildWhatsAppUrl, type InquiryReason } from "@/integrations/whatsapp/message";
import { cn } from "@/lib/utils";
import { useCart } from "@/modules/cart";
import {
  describeSelection,
  findVariant,
  formatUyu,
  imagesForSelection,
  initialSelection,
  missingOptions,
  offeredValues,
  priceForSelection,
  selectValue,
  type PriceRange,
  type Product,
  type VariantSelection,
} from "@/modules/catalog";

type ProductDetailProps = {
  product: Product;
  productUrl: string;
  whatsappPhone: string | null;
  artKind: JewelryKind;
  /** Anillo sin talles cargados como variante: igual se ofrece la guía y la consulta. */
  isRing: boolean;
  initialVariantId?: string;
  sizeGuide?: React.ReactNode;
  /** Migas de pan y acordeones, resueltos en el servidor. */
  header?: React.ReactNode;
  children?: React.ReactNode;
};

const inlineLink = "link-underline inline-flex min-h-11 cursor-pointer items-center text-sm";

function Price({ price, className }: { price: PriceRange; className?: string }) {
  return (
    <span className={cn("tabular-nums", className)}>
      {price.varies ? "Desde " : null}
      {formatUyu(price.fromMinor)}
      {price.compareAtMinor ? <><span className="sr-only">, precio anterior </span><s className="ml-3 text-[0.8em] text-muted-foreground">{formatUyu(price.compareAtMinor)}</s></> : null}
    </span>
  );
}

function ProductDetail({ product, productUrl, whatsappPhone, artKind, isRing, initialVariantId, sizeGuide, header, children }: ProductDetailProps) {
  const [selection, setSelection] = useState<VariantSelection>(() => initialSelection(product, initialVariantId));
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const { addItem } = useCart();
  const sectionRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLDivElement>(null);
  const sizeGuideRef = useRef<HTMLDialogElement>(null);
  const lengthGuideRef = useRef<HTMLDialogElement>(null);

  const variant = findVariant(product, selection);
  const missing = missingOptions(product, selection);
  const price = priceForSelection(product, selection);
  const images = imagesForSelection(product, selection);
  const status = variant?.status ?? product.availability;
  const pendingChoice = product.hasVariants && !variant && product.availability !== "out-of-stock";
  const lengthOption = product.options.find((option) => option.kind === "LENGTH" && offeredValues(product, option).some((value) => isNecklaceLength(value.label)));

  // La barra móvil acompaña mientras el botón principal no está a la vista y la ficha sí.
  useEffect(() => {
    const [section, action] = [sectionRef.current, actionRef.current];
    if (!section || !action || !("IntersectionObserver" in window)) return;
    const visible = new Map<Element, boolean>([[section, true], [action, false]]);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
      setStickyVisible(Boolean(visible.get(section)) && !visible.get(action));
    });
    observer.observe(section);
    observer.observe(action);
    return () => observer.disconnect();
  }, []);

  function handleSelect(optionId: string, valueId: string) {
    const next = selectValue(product, selection, optionId, valueId);
    const nextVariant = findVariant(product, next);
    setSelection(next);
    setAdded(false);
    if (!missingOptions(product, next).length) setShowMissing(false);
    const url = new URL(window.location.href);
    if (nextVariant) url.searchParams.set("variante", nextVariant.id);
    else url.searchParams.delete("variante");
    window.history.replaceState(null, "", url);
  }

  function inquiryUrl(reason: InquiryReason, excludedOptionId?: string) {
    if (!whatsappPhone || !product.inquiryEnabled) return null;
    const options = describeSelection(
      { ...product, options: product.options.filter((option) => option.id !== excludedOptionId) },
      selection,
    );
    const url = variant ? `${productUrl}?variante=${variant.id}` : productUrl;
    return buildWhatsAppUrl(whatsappPhone, buildInquiryMessage({ reason, productName: product.name, customMessage: product.inquiryMessage, options, url }));
  }

  function handlePrimary() {
    if (pendingChoice) {
      setShowMissing(true);
      const target = sectionRef.current?.querySelector<HTMLElement>(`[data-option="${missing[0].id}"]`);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
      target?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
      return;
    }
    addItem(product.id, quantity, variant?.id);
    setAdded(true);
  }

  function inquiryLink(reason: InquiryReason, question: string, excludedOptionId?: string) {
    const url = inquiryUrl(reason, excludedOptionId);
    return url ? (
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        {question} <a href={url} target="_blank" rel="noreferrer" className={cn(inlineLink, "text-foreground")}>Consultanos</a>
      </p>
    ) : null;
  }

  const onRequestUrl = status === "on-request" && !pendingChoice ? inquiryUrl("on-request") : null;
  const soldOut = status === "out-of-stock" && !pendingChoice;
  const soldOutUrl = soldOut ? inquiryUrl("out-of-stock") : null;
  const sizeGuideButton = sizeGuide ? (
    <button type="button" className={inlineLink} onClick={() => sizeGuideRef.current?.showModal()}>Guía de talles</button>
  ) : null;

  function primaryAction(sticky: boolean) {
    const className = sticky ? "min-w-0 flex-1 px-4" : "w-full";
    if (onRequestUrl) {
      return <Button size="lg" className={className} asChild><a href={onRequestUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Consultar por WhatsApp</a></Button>;
    }
    if (soldOut || (status === "on-request" && !pendingChoice)) {
      return <Button size="lg" className={className} disabled>{soldOut ? "Agotado" : "Disponible a consultar"}</Button>;
    }
    return <Button size="lg" className={className} onClick={handlePrimary}>{pendingChoice ? optionPrompt(missing[0]) : "Agregar al carrito"}</Button>;
  }

  return (
    <div ref={sectionRef} className="grid min-w-0 gap-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(21rem,1fr)] lg:gap-16 xl:gap-24">
      <ProductGallery images={images} productName={product.name} artKind={artKind} />

      <div className="min-w-0 md:sticky md:top-[calc(var(--header-height)+2rem)] md:self-start">
        {header}
        <h1 className="text-title break-words text-[clamp(2.1rem,7.5vw,3.25rem)]">{product.name}</h1>
        <p className="mt-3 text-lg" aria-live="polite" aria-atomic="true" data-testid="product-price"><Price price={price} /></p>

        <div className="mt-8 grid gap-8">
          {product.options.map((option) => (
            <OptionSelector
              key={option.id}
              product={product}
              option={option}
              selection={selection}
              onSelect={handleSelect}
              invalid={showMissing && missing[0]?.id === option.id}
              guide={option.kind === "RING_SIZE" ? sizeGuideButton : option.id === lengthOption?.id ? (
                <button type="button" className={inlineLink} onClick={() => lengthGuideRef.current?.showModal()}>Ver guía de largos</button>
              ) : null}
            >
              {option.kind === "RING_SIZE" ? inquiryLink("size", "¿No encontrás tu medida?", option.id) : null}
              {option.kind === "LENGTH" ? inquiryLink("length", "¿Buscás otro largo?", option.id) : null}
            </OptionSelector>
          ))}

          {isRing && !product.options.some((option) => option.kind === "RING_SIZE") ? (
            <div>
              {sizeGuideButton}
              {inquiryLink("size", "¿No encontrás tu medida?")}
            </div>
          ) : null}

          {status === "available" || pendingChoice ? (
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm">Cantidad</span>
              <QuantitySelector value={quantity} onChange={(value) => { setQuantity(value); setAdded(false); }} />
            </div>
          ) : null}

          <div ref={actionRef}>
            {primaryAction(false)}
            <div aria-live="polite">
              {added ? (
                <p className="added-notice mt-3 flex items-center justify-between gap-4 border-t border-champagne pt-1 text-sm">
                  Agregado al carrito
                  <Link href="/carrito" className={inlineLink}>Ver carrito</Link>
                </p>
              ) : null}
            </div>
            {soldOutUrl ? (
              <Button variant="outline" size="lg" className="mt-3 w-full" asChild><a href={soldOutUrl} target="_blank" rel="noreferrer">Consultar reposición</a></Button>
            ) : null}
            {!added && !soldOut && !onRequestUrl ? (
              <p className="mt-3 text-xs leading-5 text-muted-foreground">Coordinás el pago y la entrega por WhatsApp. Agregar al carrito no reserva la pieza.</p>
            ) : null}
          </div>
        </div>

        <div className="mt-10 border-t border-border">{children}</div>
        {inquiryLink("general", "¿Tenés una duda sobre esta pieza?")}
      </div>

      <div
        inert={!stickyVisible}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 lg:hidden",
          stickyVisible ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex items-center gap-4">
          <div className="min-w-0 max-w-[42%]">
            <p className="truncate text-xs text-muted-foreground">{variant ? describeSelection(product, selection).map((item) => item.value).join(" · ") : product.name}</p>
            <p className="whitespace-nowrap text-sm"><Price price={{ ...price, compareAtMinor: undefined }} /></p>
          </div>
          {added ? <Button size="lg" className="min-w-0 flex-1 px-4" asChild><Link href="/carrito">Ver carrito</Link></Button> : primaryAction(true)}
        </div>
      </div>

      {sizeGuide ? <Sheet ref={sizeGuideRef} title="Guía de talles">{sizeGuide}</Sheet> : null}
      {lengthOption ? (
        <Sheet ref={lengthGuideRef} title="Guía de largos">
          <LengthGuide lengths={offeredValues(product, lengthOption).map((value) => value.label)} selected={lengthOption.values.find((value) => value.id === selection[lengthOption.id])?.label} />
        </Sheet>
      ) : null}
    </div>
  );
}

export { ProductDetail };
