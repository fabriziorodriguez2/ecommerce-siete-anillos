"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { Check, Copy, MessageCircle, ShoppingBag, Trash2, TriangleAlert } from "lucide-react";

import { QuantitySelector } from "@/components/catalog/quantity-selector";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCart } from "@/modules/cart";
import { formatUyu, multiplyMinor, sumMinor, type Product } from "@/modules/catalog";
import { createOrderRequestAction } from "@/modules/orders/actions";
import { continuationStore } from "@/modules/orders/continuation-store";
import type { OrderContinuation, OrderRequestActionState } from "@/modules/orders/types";

const initialState: OrderRequestActionState = {};

function ContinuationCard({ request }: { request: OrderContinuation }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(request.message);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  }

  return (
    <section className="rounded-card border border-champagne/45 bg-champagne-soft/45 p-6 shadow-card sm:p-8" aria-labelledby="request-ready-title">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Solicitud registrada</p>
      <h2 id="request-ready-title" className="mt-3 break-words font-display text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Referencia {request.publicNumber}</h2>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
        Podés abrir WhatsApp nuevamente o copiar el mensaje. Esto no demuestra que el mensaje haya sido enviado ni confirma una compra.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild><a href={request.whatsappUrl}><MessageCircle aria-hidden="true" /> Abrir WhatsApp</a></Button>
        <Button type="button" variant="outline" onClick={copyMessage}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? "Copiado" : "Copiar mensaje"}</Button>
        <Button variant="ghost" asChild><Link href="/catalogo">Iniciar otra selección</Link></Button>
      </div>
      {copyError ? <p role="alert" className="mt-3 text-sm text-destructive">No pudimos copiar el mensaje. Podés abrir WhatsApp directamente.</p> : null}
    </section>
  );
}

function CartPageContent({ products, idempotencyKey }: { products: Product[]; idempotencyKey: string }) {
  const { items, updateQuantity, removeItem, clearCart } = useCart();
  const storedRequest = useSyncExternalStore(continuationStore.subscribe, continuationStore.getSnapshot, continuationStore.getServerSnapshot);
  const [state, formAction, pending] = useActionState(createOrderRequestAction, initialState);
  const lastRequest = state.result ?? storedRequest;
  const lines = items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    return product ? [{ item, product }] : [];
  });
  const staleItems = items.filter((item) => !products.some((product) => product.id === item.productId));
  const subtotal = sumMinor(lines.map(({ item, product }) => multiplyMinor(product.priceMinor, item.quantity)));

  useEffect(() => {
    if (!state.result) return;
    continuationStore.save(state.result);
    clearCart();
    window.location.assign(state.result.whatsappUrl);
  }, [clearCart, state.result]);

  if (items.length === 0) {
    return (
      <div className="grid gap-8">
        {lastRequest ? <ContinuationCard request={lastRequest} /> : null}
        <EmptyState
          title="Tu carrito está vacío"
          description="Explorá el catálogo y agregá piezas para iniciar una solicitud."
          icon={ShoppingBag}
          action={<Button asChild><Link href="/catalogo">Explorar catálogo</Link></Button>}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      {lastRequest ? <ContinuationCard request={lastRequest} /> : null}
      {staleItems.length ? (
        <div role="alert" className="flex gap-3 rounded-panel border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div><p className="font-bold">Hay {staleItems.length} producto(s) que ya no están publicados.</p><p className="mt-1">Eliminalos del carrito para continuar.</p>{staleItems.map((item) => <Button key={item.productId} type="button" variant="ghost" size="sm" className="mt-2 text-destructive" onClick={() => removeItem(item.productId)}>Eliminar producto no disponible</Button>)}</div>
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="grid gap-4">
          {lines.map(({ item, product }) => (
            <article key={product.id} className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-3 bg-surface/65 p-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-4">
              <Link href={`/productos/${product.slug}`} className="relative aspect-square overflow-hidden bg-muted">
                {product.images[0] ? <Image src={product.images[0].src} alt={product.images[0].alt} fill sizes="128px" className="object-cover" /> : <span className="grid size-full place-items-center text-xs text-muted-foreground">Sin imagen</span>}
              </Link>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold leading-6 tracking-[-0.025em] sm:text-2xl"><Link href={`/productos/${product.slug}`} className="line-clamp-2 block min-w-0 max-w-full break-words">{product.name}</Link></h2>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">{formatUyu(product.priceMinor)} c/u</p>
                <div className="mt-4 sm:hidden"><QuantitySelector value={item.quantity} onChange={(quantity) => updateQuantity(product.id, quantity)} label={`Cantidad de ${product.name}`} /></div>
              </div>
              <div className="col-span-2 flex items-center justify-between border-t border-border pt-3 sm:col-span-1 sm:grid sm:justify-items-end sm:gap-3 sm:border-0 sm:pt-0">
                <div className="hidden sm:block"><QuantitySelector value={item.quantity} onChange={(quantity) => updateQuantity(product.id, quantity)} label={`Cantidad de ${product.name}`} /></div>
                <p className="font-semibold tabular-nums">{formatUyu(multiplyMinor(product.priceMinor, item.quantity))}</p>
                <Button variant="ghost" size="sm" onClick={() => removeItem(product.id)} className="text-destructive hover:bg-destructive/5 hover:text-destructive"><Trash2 aria-hidden="true" /> Eliminar</Button>
              </div>
            </article>
          ))}
          <div><Button variant="ghost" onClick={clearCart} className="text-muted-foreground">Vaciar carrito</Button></div>
        </div>

        <form action={formAction} className="min-w-0 border border-border bg-surface p-4 shadow-card sm:p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">Datos de la solicitud</h2>
          <div className="mt-6 grid gap-5">
            <Field>
              <FieldLabel htmlFor="customer-name">Nombre</FieldLabel>
              <Input id="customer-name" name="customerName" autoComplete="name" maxLength={100} aria-invalid={Boolean(state.fieldErrors?.customerName)} aria-describedby={state.fieldErrors?.customerName ? "customer-name-error" : undefined} required />
              {state.fieldErrors?.customerName ? <p id="customer-name-error" className="text-sm text-destructive">{state.fieldErrors.customerName[0]}</p> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="customer-phone">Teléfono con código de país</FieldLabel>
              <Input id="customer-phone" name="customerPhone" type="tel" inputMode="tel" autoComplete="tel" placeholder="598…" maxLength={24} aria-invalid={Boolean(state.fieldErrors?.customerPhone)} aria-describedby={state.fieldErrors?.customerPhone ? "customer-phone-help customer-phone-error" : "customer-phone-help"} required />
              <FieldDescription id="customer-phone-help">Se usa para identificar y responder esta solicitud.</FieldDescription>
              {state.fieldErrors?.customerPhone ? <p id="customer-phone-error" className="text-sm text-destructive">{state.fieldErrors.customerPhone[0]}</p> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="customer-address">Dirección de entrega</FieldLabel>
              <Input id="customer-address" name="customerAddress" autoComplete="street-address" placeholder="Calle, número, apartamento y localidad" maxLength={240} aria-invalid={Boolean(state.fieldErrors?.customerAddress)} aria-describedby={state.fieldErrors?.customerAddress ? "customer-address-help customer-address-error" : "customer-address-help"} required />
              <FieldDescription id="customer-address-help">Se incluirá en el mensaje de WhatsApp junto con el resumen elegido.</FieldDescription>
              {state.fieldErrors?.customerAddress ? <p id="customer-address-error" className="text-sm text-destructive">{state.fieldErrors.customerAddress[0]}</p> : null}
            </Field>
          </div>
          <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
          <input type="hidden" name="items" value={JSON.stringify(items)} />
          <div className="mt-6 flex items-center justify-between bg-muted px-4 py-5"><span className="text-sm text-muted-foreground">Total estimado</span><strong className="text-lg tabular-nums">{formatUyu(subtotal)}</strong></div>
          <p className="mt-5 text-sm leading-6 text-muted-foreground">El servidor volverá a validar productos, precios y disponibilidad. Registrar la solicitud no reserva ni descuenta stock.</p>
          {state.error ? <p role="alert" className="mt-4 rounded-panel bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p> : null}
          <Button className="mt-6 w-full" size="lg" type="submit" disabled={pending || staleItems.length > 0}><MessageCircle aria-hidden="true" /> {pending ? "Validando…" : "Continuar en WhatsApp"}</Button>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Abrir WhatsApp no confirma que el mensaje haya sido enviado ni que exista una venta.</p>
          <Button className="mt-3 w-full" variant="outline" asChild><Link href="/catalogo">Seguir explorando</Link></Button>
        </form>
      </div>
    </div>
  );
}

export { CartPageContent };
