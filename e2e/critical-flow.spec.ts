import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { e2eAdmin } from "./env";

const adminEmail = e2eAdmin.email;
const adminPassword = e2eAdmin.password;

// Fila con acción "Ajustar" (tablas de stock y de stock bajo, que muestran el mismo saldo);
// excluye la tabla de movimientos recientes.
function stockRow(page: Page, productName: string) {
  return page
    .getByRole("row")
    .filter({ hasText: productName })
    .filter({ has: page.getByRole("button", { name: "Ajustar" }) })
    .filter({ visible: true })
    .first();
}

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
  await expect(page.getByRole("heading", { name: "Bienvenido de nuevo" })).toBeVisible();
  await context.close();
});

test("gestiona administradores e invalida una cuenta desactivada", async ({ page }) => {
  const suffix = Date.now().toString(36);
  const email = `qa-user-${suffix}@example.invalid`;
  await login(page);
  await page.goto("/admin/usuarios");
  await page.getByLabel("Nombre", { exact: true }).first().fill(`Admin QA ${suffix}`);
  await page.getByLabel("Correo", { exact: true }).first().fill(email);
  await page.getByLabel("Contraseña inicial").fill("Qa-Temporary-Password-2026!");
  await page.getByRole("button", { name: "Crear administrador" }).click();
  const account = page.getByRole("article").filter({ hasText: email });
  await expect(account).toContainText("Activo");

  await account.getByText("Editar datos").click();
  await account.getByLabel("Nombre").fill(`Administración QA ${suffix}`);
  await account.getByRole("button", { name: "Guardar datos" }).click();
  await expect(page.getByRole("article").filter({ hasText: email })).toContainText(`Administración QA ${suffix}`);

  const updated = page.getByRole("article").filter({ hasText: email });
  await updated.getByRole("button", { name: "Desactivar" }).click();
  await expect(page.getByRole("article").filter({ hasText: email })).toContainText("Inactivo");
});

test("el menú administrativo se cierra al navegar en anchos móviles", async ({ page }) => {
  await login(page);
  for (const width of [320, 375, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/admin");
    await page.getByRole("button", { name: "Abrir navegación administrativa" }).click();
    const dialog = page.getByRole("dialog", { name: "Navegación administrativa" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("link", { name: "Productos" }).click();
    await expect(page).toHaveURL(/\/admin\/productos$/);
    await expect(dialog).not.toBeVisible();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/admin");
  await expect(page.getByRole("button", { name: "Abrir navegación administrativa" })).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Navegación administrativa" })).toBeVisible();
});

test("flujo crítico de catálogo, carrito, pedido e inventario", async ({ page }) => {
  test.setTimeout(120_000);
  const suffix = Date.now().toString(36);
  const categoryName = `QA ${suffix}`;
  const categorySlug = `qa-${suffix}`;
  const productName = `Producto demostrativo QA ${suffix}`;
  const productSlug = `producto-demo-qa-${suffix}`;

  await login(page);

  await page.goto("/admin/categorias");
  await page.getByRole("button", { name: "Nueva categoría" }).click();
  const categoryDialog = page.getByRole("dialog", { name: "Nueva categoría" });
  await categoryDialog.getByLabel("Nombre").fill(categoryName);
  await categoryDialog.getByLabel("Descripción").fill("Categoría creada exclusivamente por la prueba E2E.");
  await categoryDialog.getByLabel("Dirección web").fill(categorySlug);
  await categoryDialog.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("heading", { name: categoryName })).toBeVisible();

  await page.goto("/admin/productos/nuevo");
  await page.getByLabel("Nombre").fill(productName);
  await page.getByLabel("Dirección web").fill(productSlug);
  await page.getByLabel("Categoría", { exact: true }).selectOption({ label: categoryName });
  await page.getByLabel("Material").selectOption("SILVER_925");
  await page.getByLabel("Descripción").fill("Producto demostrativo creado por la prueba integral de calidad.");
  await page.getByLabel("Precio ($)").fill("1234.56");
  await page.getByLabel("Estado").selectOption("ACTIVE");
  await page.getByLabel("Mostrar en Destacados").check();
  await page.getByRole("button", { name: "Crear producto" }).click();
  // Tras crear, se continúa en la edición para cargar fotografías.
  await expect(page).toHaveURL(/\/admin\/productos\/[0-9a-f-]{36}\?created=1$/);
  const productAdminUrl = page.url().replace(/\?.*$/, "");
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Producto creado y publicado");

  await page.getByLabel("Precio ($)").fill("1350.75");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/\?saved=\d+$/);
  await expect(page.getByRole("status")).toContainText("Cambios guardados");
  await page.goto(productAdminUrl);
  await expect(page.getByLabel("Precio ($)")).toHaveValue("1350.75");

  await page.goto("/admin/productos");
  // La lista tiene tarjetas (móvil) y tabla (escritorio); sólo una versión es visible.
  await expect(page.getByText(productName).filter({ visible: true }).first()).toBeVisible();

  await page.goto("/admin/inventario");
  await page.getByRole("button", { name: "Nuevo ajuste" }).click();
  let adjustment = page.getByRole("dialog", { name: "Ajuste manual" });
  await adjustment.getByLabel("Producto").selectOption({ label: `${productName} · 0 u.` });
  await adjustment.getByLabel("Variación").fill("3");
  await adjustment.getByLabel("Motivo").fill("Carga inicial QA");
  await adjustment.getByRole("button", { name: "Guardar ajuste" }).click();
  await expect(stockRow(page, productName).getByText("3", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Nuevo ajuste" }).click();
  adjustment = page.getByRole("dialog", { name: "Ajuste manual" });
  await adjustment.getByLabel("Producto").selectOption({ label: `${productName} · 3 u.` });
  await adjustment.getByLabel("Variación").fill("-4");
  await adjustment.getByLabel("Motivo").fill("Intento negativo QA");
  await adjustment.getByRole("button", { name: "Guardar ajuste" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "stock negativo" })).toBeVisible();
  await expect(stockRow(page, productName).getByText("3", { exact: true })).toBeVisible();

  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await page.getByRole("dialog", { name: "Filtrar" }).getByLabel("Buscar productos").fill(productName);
  await expect(page.getByRole("button", { name: "Ver 1 pieza" })).toBeVisible();
  await page.getByRole("radio", { name: categoryName, exact: true }).check();
  await page.getByLabel("Plata 925").check();
  await page.getByRole("button", { name: "Ver 1 pieza" }).click();
  await expect(page.getByRole("link", { name: new RegExp(productName) })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(productName) }).click();
  await expect(page).toHaveURL(new RegExp(`/productos/${productSlug}$`));
  await expect(page.getByTestId("product-price")).toHaveText("$ 1.350,75");
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await page.getByRole("link", { name: "Ver carrito" }).click();
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();

  await page.getByLabel("Nombre").fill("Cliente QA");
  await page.getByLabel("Teléfono con código de país").fill("59899123456");
  await page.getByLabel("Dirección de entrega").fill("18 de Julio 1234, Montevideo");
  let whatsappUrl = "";
  await page.route("https://wa.me/**", async (route) => {
    whatsappUrl = route.request().url();
    await route.fulfill({ contentType: "text/html", body: "WhatsApp" });
  });
  await page.getByRole("button", { name: "Continuar en WhatsApp" }).click();
  await page.waitForURL("https://wa.me/**");
  expect(whatsappUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  // La pestaña navega a wa.me (simulado en la prueba). Al volver, como quien no pudo abrir
  // WhatsApp, la tienda conserva la solicitud en sessionStorage y ofrece reabrirla.
  await page.goto("/carrito");
  const continuation = await page.evaluate(() => sessionStorage.getItem("siete-anillos-last-request-v1"));
  expect(continuation).not.toBeNull();
  const request = JSON.parse(continuation as string) as { publicNumber: string; message: string };
  expect(request.publicNumber).toMatch(/^SA-[A-F0-9]{12}$/);
  await expect(page.getByRole("heading", { name: `Referencia ${request.publicNumber}` })).toBeVisible();
  expect(decodeURIComponent(whatsappUrl)).toContain(request.publicNumber);
  expect(request.message).toContain(productName);
  expect(request.message).toContain("$ 1.350,75");
  expect(request.message).toContain("Dirección: 18 de Julio 1234, Montevideo");

  await page.goto("/admin/inventario");
  await expect(stockRow(page, productName).getByText("3", { exact: true })).toBeVisible();

  await page.goto("/admin/pedidos");
  await page.getByLabel("Buscar pedido").fill(request.publicNumber);
  await page.getByRole("link", { name: "Ver", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar orden" }).click();
  let orderDialog = page.getByRole("dialog", { name: "Confirmar orden" });
  await orderDialog.getByLabel("Motivo o nota operativa").fill("Confirmación QA");
  await orderDialog.getByRole("button", { name: "Confirmar orden" }).click();
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible();

  await page.goto("/admin/inventario");
  await expect(stockRow(page, productName).getByText("2", { exact: true })).toBeVisible();

  await page.goto("/admin/pedidos");
  await page.getByLabel("Buscar pedido").fill(request.publicNumber);
  await page.getByRole("link", { name: "Ver", exact: true }).click();
  await page.getByRole("button", { name: "Cancelar orden" }).click();
  orderDialog = page.getByRole("dialog", { name: "Cancelar orden" });
  await orderDialog.getByLabel("Motivo o nota operativa").fill("Cancelación QA");
  await orderDialog.getByRole("button", { name: "Cancelar orden" }).click();
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();

  await page.goto("/admin/inventario");
  await expect(stockRow(page, productName).getByText("3", { exact: true })).toBeVisible();
});

test("catálogo a 320 px no desborda y no presenta violaciones axe críticas", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/catalogo");
  await expect(page.getByRole("heading", { name: "Catálogo" })).toBeVisible();
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasOverflow).toBe(false);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
