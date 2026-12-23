import { expect, test, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const result = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
    offenders: Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.right > window.innerWidth + 1 || rect.left < -1;
      })
      .slice(0, 10)
      .map((element) => ({
        tag: element.tagName,
        className: element.className,
        text: element.textContent?.trim().slice(0, 60),
        rect: element.getBoundingClientRect().toJSON(),
      })),
  }));
  expect(result, label).toEqual({ documentWidth: result.viewportWidth, viewportWidth: result.viewportWidth, offenders: [] });
}

test("catálogo, producto y carrito permanecen utilizables a 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/catalogo");
  await expectNoHorizontalOverflow(page, "catálogo");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await expect(page.getByRole("dialog", { name: "Menú" }).getByRole("link", { name: "Guía de talles" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Menú" })).toBeHidden();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Administración" })).toHaveAttribute("href", "/admin/login");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/catalogo$/);
  expect(await page.locator('script[type="application/ld\+json"]').evaluateAll((scripts) => scripts.some((script) => script.textContent?.includes("CollectionPage")))).toBe(true);

  await page.getByRole("link", { name: "Alianza Clásica" }).click();
  // La acción se repite en la barra fija: alguna de las dos está siempre a la vista.
  await expect(page.getByRole("button", { name: "Seleccioná tu talle" }).filter({ visible: true }).first()).toBeVisible();
  await expectNoHorizontalOverflow(page, "detalle de producto");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/productos\//);
  expect(await page.locator('script[type="application/ld\+json"]').evaluateAll((scripts) => scripts.some((script) => script.textContent?.includes("BreadcrumbList")))).toBe(true);

  await page.getByRole("radio", { name: "14" }).check();
  await page.getByRole("button", { name: "Agregar al carrito" }).first().click();
  await page.getByRole("link", { name: "Ver carrito" }).first().click();
  await expect(page.getByRole("heading", { name: "Datos de la solicitud" })).toBeVisible();
  await expectNoHorizontalOverflow(page, "carrito/checkout");
});
