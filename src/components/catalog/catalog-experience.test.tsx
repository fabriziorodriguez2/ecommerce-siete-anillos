import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CatalogExperience } from "./catalog-experience";
import { categories, materials, products } from "@/modules/catalog";

describe("CatalogExperience", () => {
  it("filtra productos por búsqueda y muestra el estado vacío", async () => {
    const user = userEvent.setup();
    render(
      <CatalogExperience products={products} categories={categories} materials={materials} />,
    );

    const search = screen.getByRole("searchbox", { name: "Buscar productos" });
    await user.type(search, "círculo orgánico");

    expect(screen.getByText("Demo · Collar círculo orgánico")).toBeInTheDocument();
    expect(screen.queryByText("Demo · Pulsera eslabones")).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "sin coincidencias posibles");

    expect(screen.getByText("No encontramos resultados")).toBeInTheDocument();
  });
});
