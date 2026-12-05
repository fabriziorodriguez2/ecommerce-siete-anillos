"use client";

import { useState } from "react";
import Link from "next/link";

import { QuantitySelector } from "@/components/catalog/quantity-selector";
import { Button } from "@/components/ui/button";
import { useCart } from "@/modules/cart";
import type { Product } from "@/modules/catalog";

type ProductPurchasePanelProps = {
  product: Product;
};

function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();
  const unavailable = product.availability === "out-of-stock";

  function handleAdd() {
    addItem(product.id, quantity);
    setAdded(true);
  }

  return (
    <div className="grid gap-6">
      <div>
        <p className="mb-2 text-sm font-semibold">Cantidad</p>
        <QuantitySelector value={quantity} onChange={setQuantity} />
      </div>

      <div className="grid gap-3">
        <Button size="lg" className="h-13 w-full" onClick={handleAdd} disabled={unavailable}>
          {unavailable ? "Agotado" : added ? "Agregado" : "Agregar al carrito"}
        </Button>
        <Button variant="outline" size="lg" className="h-13 w-full" asChild>
          <Link href="/carrito">Ver carrito</Link>
        </Button>
      </div>

      <p className="text-sm leading-6 text-muted-foreground">
        Agregar al carrito no reserva la pieza.
      </p>
      <p className="sr-only" aria-live="polite">{added ? "Agregado al carrito" : ""}</p>
    </div>
  );
}

export { ProductPurchasePanel };
