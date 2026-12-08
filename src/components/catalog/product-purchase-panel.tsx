"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";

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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Button size="lg" onClick={handleAdd} disabled={unavailable}>
          {added ? <Check aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />}
          {added ? "Agregado" : "Agregar al carrito"}
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/carrito"><ShoppingBag aria-hidden="true" /> Ver carrito</Link>
        </Button>
      </div>

      <p className="text-sm leading-6 text-muted-foreground">
        El carrito no reserva stock. La solicitud se valida y registra al continuar desde el carrito.
      </p>
    </div>
  );
}

export { ProductPurchasePanel };
