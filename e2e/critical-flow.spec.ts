import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env.E2E_ADMIN_EMAIL ?? process.env.SEED_ADMIN_EMAIL ?? "qa-admin@example.invalid";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD ?? "Qa-Only-Password-2026!";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(adminEmail);
  await page.getByLabel("Contraseña").fill(adminPassword);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("protege administración y entrega cabeceras de seguridad", async ({ browser, request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });
  expect(health.headers()["cache-control"]).toBe("no-store");

  const response = await request.get("/");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");

  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/admin/productos");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Ingresar" })).toBeVisible();
  await context.close();
});

test("flujo crítico de catálogo, carrito, pedido e inventario", async ({ page }) => {
  test.setTimeout(120_000);
  const suffix = Date.now().toString(36);
  const categoryName = `QA ${suffix}`;
  const categorySlug = `qa-${suffix}`;
  const productName = `Producto demostrativo QA ${suffix}`;
  const productSlug = `producto-demo-qa-${suffix}`;
  const sku = `QA-${suffix}`.toUpperCase();

  await login(page);

  await page.goto("/admin/categorias");
  await page.getByRole("button", { name: "Nueva categoría" }).click();
  const categoryDialog = page.getByRole("dialog", { name: "Crear categoría" });
  await categoryDialog.getByLabel("Nombre").fill(categoryName);
  await categoryDialog.getByLabel("Descripción").fill("Categoría creada exclusivamente por la prueba E2E.");
  await categoryDialog.getByLabel("Slug").fill(categorySlug);
  await categoryDialog.getByRole("button", { name: "Crear categoría" }).click();
  await expect(page.getByRole("cell", { name: categoryName })).toBeVisible();

  await page.goto("/admin/productos/nuevo");
  await page.getByLabel("Nombre").fill(productName);
  await page.getByLabel("SKU").fill(sku);
  await page.getByLabel("Slug").fill(productSlug);
  await page.getByLabel("Categoría").selectOption({ label: categoryName });
  await page.getByLabel("Material").selectOption("SILVER_925");
  await page.getByLabel("Descripción").fill("Producto demostrativo creado por la prueba integral de calidad.");
  await page.getByLabel("Precio UYU").fill("1234.56");
  await page.getByLabel("Estado").selectOption("ACTIVE");
  await page.getByLabel("Mostrar como destacado").check();
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.getByRole("heading", { name: `Editar ${productName}` })).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/productos\/[0-9a-f-]{36}$/);
  const productAdminUrl = page.url();

  await page.getByLabel("Precio UYU").fill("1350.75");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(productAdminUrl);
  await expect(page.getByLabel("Precio UYU")).toHaveValue("1350.75");

  await page.goto("/admin/productos");
  await expect(page.getByRole("cell", { name: productName })).toBeVisible();

  await page.goto("/admin/inventario");
  await page.getByRole("button", { name: "Nuevo ajuste" }).click();
  let adjustment = page.getByRole("dialog", { name: "Ajuste manual" });
  await adjustment.getByLabel("Producto").selectOption({ label: `${productName} · 0 u.` });
  await adjustment.getByLabel("Variación").fill("3");
  await adjustment.getByLabel("Motivo").fill("Carga inicial QA");
  await adjustment.getByRole("button", { name: "Guardar ajuste" }).click();
  await expect(page.getByRole("row").filter({ hasText: productName }).getByText("3", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Nuevo ajuste" }).click();
  adjustment = page.getByRole("dialog", { name: "Ajuste manual" });
  await adjustment.getByLabel("Producto").selectOption({ label: `${productName} · 3 u.` });
  await adjustment.getByLabel("Variación").fill("-4");
  await adjustment.getByLabel("Motivo").fill("Intento negativo QA");
  await adjustment.getByRole("button", { name: "Guardar ajuste" }).click();
  await expect(page.getByText(/El ajuste dejaría stock negativo/)).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: productName }).getByText("3", { exact: true }).first()).toBeVisible();

  await page.goto("/catalogo");
  await page.getByLabel("Buscar productos").fill(productName);
  await expect(page.getByText("1 resultado")).toBeVisible();
  await page.getByRole("radio", { name: categoryName }).check();
  await page.getByRole("checkbox", { name: "Plata 925" }).check();
  await expect(page.getByRole("link", { name: new RegExp(productName) })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(productName) }).click();
  await expect(page).toHaveURL(new RegExp(`/productos/${productSlug}$`));
  await expect(page.getByText("$ 1.350,75")).toBeVisible();
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await page.getByRole("link", { name: "Ver carrito" }).click();
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();

  await page.getByLabel("Nombre").fill("Cliente QA");
  await page.getByLabel("Teléfono con código de país").fill("59899123456");
  let whatsappUrl = "";
  await page.route("https://wa.me/**", async (route) => {
    whatsappUrl = route.request().url();
    await route.abort();
  });
  await page.getByRole("button", { name: "Continuar en WhatsApp" }).click();
  await expect.poll(() => whatsappUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  const whatsappMessage = new URL(whatsappUrl).searchParams.get("text");
  expect(whatsappMessage).not.toBeNull();
  const publicNumber = whatsappMessage?.match(/SA-[A-F0-9]{12}/)?.[0];
  expect(publicNumber).toMatch(/^SA-[A-F0-9]{12}$/);
  expect(whatsappMessage).toContain(productName);
  expect(whatsappMessage).toContain("$ 1.350,75");

  await page.goto("/admin/inventario");
  await expect(page.getByRole("row").filter({ hasText: productName }).getByText("3", { exact: true }).first()).toBeVisible();

  await page.goto("/admin/pedidos");
  await page.getByLabel("Buscar pedido").fill(publicNumber as string);
  await page.getByRole("link", { name: "Ver", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar orden" }).click();
  let orderDialog = page.getByRole("dialog", { name: "Confirmar orden" });
  await orderDialog.getByLabel("Motivo o nota operativa").fill("Confirmación QA");
  await orderDialog.getByRole("button", { name: "Confirmar orden" }).click();
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible();

  await page.goto("/admin/inventario");
  await expect(page.getByRole("row").filter({ hasText: productName }).getByText("2", { exact: true }).first()).toBeVisible();

  await page.goto("/admin/pedidos");
  await page.getByLabel("Buscar pedido").fill(publicNumber as string);
  await page.getByRole("link", { name: "Ver", exact: true }).click();
  await page.getByRole("button", { name: "Cancelar orden" }).click();
  orderDialog = page.getByRole("dialog", { name: "Cancelar orden" });
  await orderDialog.getByLabel("Motivo o nota operativa").fill("Cancelación QA");
  await orderDialog.getByRole("button", { name: "Cancelar orden" }).click();
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();

  await page.goto("/admin/inventario");
  await expect(page.getByRole("row").filter({ hasText: productName }).getByText("3", { exact: true }).first()).toBeVisible();
});

test("catálogo mobile no desborda y no presenta violaciones axe críticas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/catalogo");
  await expect(page.getByRole("heading", { name: "Joyas para explorar" })).toBeVisible();
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasOverflow).toBe(false);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
