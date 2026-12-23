"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";

import { JewelryArt, jewelryKind } from "@/components/brand/jewelry-art";
import { QuantitySelector } from "@/components/catalog/quantity-selector";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveCartLine, useCart, type CartLine, type CartLineIssue } from "@/modules/cart";
import { formatUyu, sumMinor, type Product } from "@/modules/catalog";
import { createOrderRequestAction } from "@/modules/orders/actions";
import { continuationStore } from "@/modules/orders/continuation-store";
import type { OrderContinuation, OrderRequestActionState } from "@/modules/orders/types";

const initialState: OrderRequestActionState = {};
const subscribeNever = () => () => undefined;

const issueText: Record<CartLineIssue, { message: string; link?: string }> = {
  "not-published": { message: "Esta pieza ya no está publicada." },
  "choose-options": { message: "Las opciones de esta pieza cambiaron.", link: "Elegir de nuevo" },
  "out-of-stock": { message: "Se agotó.", link: "Ver otras opciones" },
  "on-request": { message: "Ahora se coordina por consulta.", link: "Consultar" },
};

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
    <section className="border-y border-champagne py-8" aria-labelledby="request-ready-title">
      <p className="text-sm text-muted-foreground">Solicitud registrada</p>
      <h2 id="request-ready-title" className="text-title mt-1 break-words text-3xl">Referencia {request.publicNumber}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        Si WhatsApp no se abrió, podés volver a intentarlo o copiar el mensaje. El pedido queda confirmado recién cuando te respondemos.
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

function CartLineRow({ line, onQuantity, onRemove }: { line: CartLine; onQuantity: (quantity: number) => void; onRemove: () => void }) {
  const { image, issue } = line;
  const description = [line.name, ...line.options.map((option) => option.value)].join(", ");
  return (
    <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-border py-6 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-6">
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        {image ? <Image src={image.src} alt={image.alt} fill sizes="136px" className="object-cover" /> : (
          <span className="grid size-full place-items-center text-champagne"><JewelryArt kind={jewelryKind(`${line.categorySlug} ${line.name}`)} className="w-1/2" /></span>
        )}
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-4">
          <h2 className="min-w-0 break-words leading-6">
            {line.href ? <Link href={line.href} className="underline-offset-4 hover:underline">{line.name}</Link> : line.name}
          </h2>
          {issue ? null : <p className="shrink-0 tabular-nums">{formatUyu(line.totalMinor)}</p>}
        </div>
        {line.options.length ? (
          <dl className="mt-1.5 text-sm leading-6 text-muted-foreground">
            {line.options.map((option) => (
              <div key={option.name} className="flex gap-1.5"><dt>{option.name}:</dt><dd className="min-w-0 break-words text-foreground">{option.value}</dd></div>
            ))}
          </dl>
        ) : null}
        {issue ? (
          <p className="mt-2 text-sm text-destructive">
            {issueText[issue].message}{" "}
            {issueText[issue].link && line.href ? <Link href={line.href} className="underline underline-offset-4">{issueText[issue].link}</Link> : null}
          </p>
        ) : line.item.quantity > 1 ? <p className="mt-1.5 text-sm tabular-nums text-muted-foreground">{formatUyu(line.unitPriceMinor)} cada una</p> : null}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-4">
          {issue ? null : <QuantitySelector value={line.item.quantity} onChange={onQuantity} label={`Cantidad de ${description}`} />}
          <button type="button" onClick={onRemove} aria-label={`Eliminar ${description}`} className="link-underline min-h-11 px-1 text-sm text-muted-foreground">Eliminar</button>
        </div>
      </div>
    </li>
  );
}

function CustomerField({ name, label, help, error, ...input }: { name: string; label: string; help?: string; error?: string } & Omit<React.ComponentProps<"input">, "name">) {
  const id = `field-${name}`;
  const describedBy = [help ? `${id}-help` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} name={name} aria-invalid={Boolean(error)} aria-describedby={describedBy || undefined} required {...input} />
      {help ? <FieldDescription id={`${id}-help`}>{help}</FieldDescription> : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

function CartPageContent({ products, idempotencyKey }: { products: Product[]; idempotencyKey: string }) {
  const { items, updateQuantity, removeItem, clearCart } = useCart();
  // El carrito vive en el navegador: hasta hidratar no se sabe si está vacío y no hay que afirmarlo.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const storedRequest = useSyncExternalStore(continuationStore.subscribe, continuationStore.getSnapshot, continuationStore.getServerSnapshot);
  const [state, formAction, pending] = useActionState(createOrderRequestAction, initialState);
  const lastRequest = state.result ?? storedRequest;
  const lines = items.map((item) => resolveCartLine(item, products));
  const blocked = lines.some((line) => line.issue);
  const total = sumMinor(lines.filter((line) => !line.issue).map((line) => line.totalMinor));

  useEffect(() => {
    if (!state.result) return;
    continuationStore.save(state.result);
    clearCart();
    window.location.assign(state.result.whatsappUrl);
  }, [clearCart, state.result]);

  if (!hydrated) {
    return <div aria-busy="true" aria-label="Cargando carrito" className="grid gap-6"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="grid gap-8">
        {lastRequest ? <ContinuationCard request={lastRequest} /> : null}
        <EmptyState
          title="Tu carrito está vacío"
          description="Las piezas que agregues van a quedar guardadas acá, en este dispositivo."
          art={<JewelryArt kind="ring" className="w-24" />}
          action={<Button size="lg" asChild><Link href="/catalogo">Explorar catálogo</Link></Button>}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-10">
      {lastRequest ? <ContinuationCard request={lastRequest} /> : null}
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(21rem,1fr)] lg:items-start lg:gap-20">
        <div>
          <ul className="border-t border-foreground/25" aria-label="Piezas elegidas">
            {lines.map((line) => (
              <CartLineRow key={line.key} line={line} onQuantity={(quantity) => updateQuantity(line.key, quantity)} onRemove={() => removeItem(line.key)} />
            ))}
          </ul>
          <div className="mt-4 flex justify-between gap-4 text-sm">
            <Link href="/catalogo" className="link-underline inline-flex min-h-11 items-center">Seguir explorando</Link>
            <button type="button" onClick={clearCart} className="min-h-11 text-muted-foreground underline-offset-4 hover:underline">Vaciar carrito</button>
          </div>
        </div>

        <form action={formAction} className="min-w-0 bg-muted px-5 py-7 sm:p-8 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
          <h2 className="text-title text-3xl">Datos de la solicitud</h2>
          <div className="mt-6 grid gap-5">
            <CustomerField name="customerName" label="Nombre" autoComplete="name" maxLength={100} defaultValue={state.values?.customerName} error={state.fieldErrors?.customerName?.[0]} />
            <CustomerField name="customerPhone" label="Teléfono con código de país" type="tel" inputMode="tel" autoComplete="tel" placeholder="598…" maxLength={24} defaultValue={state.values?.customerPhone} error={state.fieldErrors?.customerPhone?.[0]} help="Lo usamos para responderte sobre este pedido." />
            <CustomerField name="customerAddress" label="Dirección de entrega" autoComplete="street-address" placeholder="Calle, número, apartamento y localidad" maxLength={240} defaultValue={state.values?.customerAddress} error={state.fieldErrors?.customerAddress?.[0]} />
          </div>
          <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
          <input type="hidden" name="items" value={JSON.stringify(items)} />
          <p className="mt-7 flex items-baseline justify-between border-t border-foreground/25 pt-5">
            <span>Total sin envío</span>
            <strong className="text-title text-3xl tabular-nums">{formatUyu(total)}</strong>
          </p>
          {blocked ? <p role="alert" className="mt-4 text-sm text-destructive">Revisá las piezas marcadas para poder continuar.</p> : null}
          {state.error ? <p role="alert" className="mt-4 border-l-2 border-destructive pl-3 text-sm text-destructive">{state.error}</p> : null}
          <Button className="mt-5 w-full" size="lg" type="submit" disabled={pending || blocked}><MessageCircle aria-hidden="true" /> {pending ? "Validando…" : "Continuar en WhatsApp"}</Button>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">Registramos tu solicitud y se abre WhatsApp con el resumen. No es una compra confirmada ni reserva las piezas hasta que te respondamos.</p>
        </form>
      </div>
    </div>
  );
}

export { CartPageContent };
