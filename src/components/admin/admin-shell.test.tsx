import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminShell } from "./admin-shell";

let pathname = "/admin";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("next/image", () => ({ default: ({ alt = "", ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img alt={alt} {...props} />
) }));
vi.mock("@/components/admin/logout-button", () => ({ LogoutButton: () => <button type="button">Salir</button> }));

describe("AdminShell mobile navigation", () => {
  afterEach(cleanup);
  beforeEach(() => {
    pathname = "/admin";
    document.body.style.overflow = "";
  });

  it("abre como diálogo, bloquea scroll y cierra con Escape devolviendo el foco", () => {
    render(<AdminShell admin={{ name: "Admin", email: "admin@example.invalid" }}><p>Contenido</p></AdminShell>);
    const trigger = screen.getByRole("button", { name: "Abrir navegación administrativa" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Navegación administrativa" })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Navegación administrativa" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("cierra al seleccionar una sección", () => {
    render(<AdminShell admin={{ name: "Admin", email: "admin@example.invalid" }}><p>Contenido</p></AdminShell>);
    fireEvent.click(screen.getByRole("button", { name: "Abrir navegación administrativa" }));
    const link = screen.getByRole("dialog").querySelector('a[href="/admin/productos"]') as HTMLAnchorElement;
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
