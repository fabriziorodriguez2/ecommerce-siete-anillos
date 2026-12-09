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
  await page.locator("header summary").click();
  await expect(page.locator('header a[href="/admin/login"]').filter({ visible: true })).toHaveText(/Ingresar como administrador/);
  await page.locator("header summary").click();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/catalogo$/);
  expect(await page.locator('script[type="application/ld\+json"]').evaluateAll((scripts) => scripts.some((script) => script.textContent?.includes("CollectionPage")))).toBe(true);

  const productLink = page.locator('main a[href^="/productos/"]').first();
  await expect(productLink).toBeVisible();
  await productLink.click();
  await expect(page.getByRole("button", { name: "Agregar al carrito" })).toBeVisible();
  await expectNoHorizontalOverflow(page, "detalle de producto");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/productos\//);
  expect(await page.locator('script[type="application/ld\+json"]').evaluateAll((scripts) => scripts.some((script) => script.textContent?.includes("BreadcrumbList")))).toBe(true);

  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await page.getByRole("link", { name: "Ver carrito" }).click();
  await expect(page.getByRole("heading", { name: "Datos de la solicitud" })).toBeVisible();
  await expectNoHorizontalOverflow(page, "carrito/checkout");
});
