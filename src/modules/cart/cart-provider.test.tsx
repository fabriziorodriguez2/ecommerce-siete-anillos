import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { ProductPurchasePanel } from "@/components/catalog/product-purchase-panel";
import { CartProvider, useCart } from "./cart-provider";
import { cartStore } from "./cart-store";
import { products } from "@/modules/catalog";

function CartCount() {
  const { itemCount } = useCart();
  return <output aria-label="Cantidad en carrito">{itemCount}</output>;
}

describe("CartProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    cartStore.resetForTests();
  });

  it("agrega al carrito la cantidad seleccionada", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <ProductPurchasePanel product={products[0]} />
        <CartCount />
      </CartProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Aumentar cantidad" }));
    await user.click(screen.getByRole("button", { name: "Agregar al carrito" }));

    expect(screen.getByLabelText("Cantidad en carrito")).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: "Agregado" })).toBeInTheDocument();
  });
});
