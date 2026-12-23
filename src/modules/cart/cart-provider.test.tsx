import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProductDetail } from "@/components/catalog/product-detail";
import type { Product } from "@/modules/catalog";
import { makeProduct, makeRing } from "@/test/catalog-fixtures";
import { resolveCartLine } from "./cart-lines";
import { CartProvider, useCart } from "./cart-provider";
import { cartStore } from "./cart-store";

function CartCount() {
  const { itemCount } = useCart();
  return <output aria-label="Cantidad en carrito">{itemCount}</output>;
}

function renderProduct(product: Product) {
  return render(
    <CartProvider>
      <ProductDetail product={product} productUrl="https://tienda.test/productos/x" whatsappPhone="59899111222" artKind="ring" isRing />
      <CartCount />
    </CartProvider>,
  );
}

const price = () => screen.getByTestId("product-price");
// La barra móvil repite la acción principal; la primera es la de la ficha.
const action = (name: string | RegExp) => screen.getAllByRole("button", { name })[0];
const link = (name: string) => decodeURIComponent(screen.getAllByRole("link", { name })[0].getAttribute("href") ?? "");

describe("ficha de producto y carrito", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    cartStore.resetForTests();
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
  });

  it("agrega un producto simple con la cantidad elegida", async () => {
    const user = userEvent.setup();
    renderProduct(makeProduct());
    await user.click(screen.getByRole("button", { name: "Aumentar cantidad" }));
    await user.click(action("Agregar al carrito"));
    expect(screen.getByLabelText("Cantidad en carrito")).toHaveTextContent("2");
    expect(screen.getByText("Agregado al carrito")).toBeInTheDocument();
    expect(cartStore.getSnapshot()).toEqual([{ productId: makeProduct().id, quantity: 2 }]);
  });

  it("pide lo que falta, actualiza precio y foto, y agrega la variante exacta", async () => {
    const user = userEvent.setup();
    renderProduct(makeRing());
    expect(price()).toHaveTextContent("Desde $ 1.500");
    await user.click(action("Seleccioná tu talle"));
    expect(screen.getByRole("alert")).toHaveTextContent("Seleccioná tu talle para continuar.");
    expect(cartStore.getSnapshot()).toEqual([]);

    await user.click(screen.getByRole("radio", { name: "14" }));
    await user.click(screen.getByRole("radio", { name: "Azul" }));
    expect(price()).toHaveTextContent("$ 1.700");
    expect(price()).not.toHaveTextContent("Desde");
    expect(screen.getAllByAltText("Anillo Aurora azul")).not.toHaveLength(0);
    expect(screen.queryByAltText("Anillo Aurora verde")).not.toBeInTheDocument();
    await user.click(action("Agregar al carrito"));
    expect(cartStore.getSnapshot()).toEqual([{ productId: makeRing().id, variantId: "v14b", quantity: 1 }]);
    expect(window.location.search).toBe("?variante=v14b");
  });

  it("bloquea lo agotado y deriva a WhatsApp lo que se vende por consulta", async () => {
    const user = userEvent.setup();
    renderProduct(makeRing());
    await user.click(screen.getByRole("radio", { name: "Verde esmeralda" }));
    await user.click(screen.getByRole("radio", { name: "16, agotado" }));
    expect(action("Agotado")).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "18, a consultar" }));
    expect(screen.queryByRole("button", { name: "Agregar al carrito" })).not.toBeInTheDocument();
    expect(link("Consultar por WhatsApp")).toContain("Talle: 18\nPiedra: Verde esmeralda");
  });

  it("consulta otra medida con el producto, la piedra elegida y la URL", async () => {
    const user = userEvent.setup();
    renderProduct(makeRing());
    await user.click(screen.getByRole("radio", { name: "14" }));
    await user.click(screen.getByRole("radio", { name: "Azul" }));
    const message = link("Consultanos");
    expect(message).toContain("Hola, ¿cómo están? Me interesa el anillo Aurora y quería consultar si lo tienen disponible en otra medida.");
    expect(message).toContain("Piedra: Azul");
    expect(message).not.toContain("Talle: 14");
    expect(message).toContain("https://tienda.test/productos/x?variante=v14b");
  });

  it("mantiene líneas separadas por variante y lee carritos anteriores", () => {
    window.localStorage.setItem("siete-anillos-cart-v2", JSON.stringify([{ productId: "viejo", quantity: 1 }]));
    cartStore.subscribe(() => undefined)();
    cartStore.add("ring", 1, "a");
    cartStore.add("ring", 1, "b");
    cartStore.add("ring", 2, "a");
    expect(cartStore.getSnapshot()).toEqual([
      { productId: "viejo", quantity: 1 }, { productId: "ring", variantId: "a", quantity: 3 }, { productId: "ring", variantId: "b", quantity: 1 },
    ]);
    cartStore.remove("ring:a");
    expect(cartStore.getSnapshot()).toHaveLength(2);
  });

  it("resuelve cada línea con el catálogo vigente y marca las que ya no valen", () => {
    const products = [makeRing(), makeProduct()];
    const line = (productId: string, variantId?: string) => resolveCartLine({ productId, variantId, quantity: 2 }, products);
    expect(line(makeRing().id, "v14b")).toMatchObject({
      totalMinor: "340000", image: { id: "img-azul" }, issue: undefined, options: [{ name: "Talle", value: "14" }, { name: "Piedra", value: "Azul" }],
    });
    expect(line(makeRing().id).issue).toBe("choose-options");
    expect(line(makeRing().id, "eliminada").issue).toBe("choose-options");
    expect(line(makeRing().id, "v16g").issue).toBe("out-of-stock");
    expect(line(makeRing().id, "v18g").issue).toBe("on-request");
    expect(line(makeProduct().id, "sobrante").issue).toBe("choose-options");
    expect(line("inexistente").issue).toBe("not-published");
  });
});
