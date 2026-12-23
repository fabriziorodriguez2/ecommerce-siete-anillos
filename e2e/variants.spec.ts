import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { e2eAdmin } from "./env";

const price = (page: Page) => page.getByTestId("product-price");
// El botón principal se repite en la barra fija móvil; el primero es el de la ficha.
const main = (page: Page, name: string) => page.getByRole("button", { name }).first();

async function inquiry(page: Page, name: string) {
  return new URL((await page.getByRole("link", { name }).first().getAttribute("href")) ?? "").searchParams.get("text") ?? "";
}

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(e2eAdmin.email);
  await page.getByLabel("Contraseña").fill(e2eAdmin.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("anillo con talles y piedras: precio, foto, combinaciones y consultas", async ({ page }) => {
  await page.goto("/productos/anillo-aurora");
  await expect(price(page)).toHaveText("Desde $ 1.500");

  await main(page, "Seleccioná tu talle").click();
  await expect(page.getByRole("alert").filter({ hasText: "Seleccioná tu talle para continuar." })).toBeVisible();

  await page.getByRole("radio", { name: "14" }).check();
  await page.getByRole("radio", { name: "Azul lapislázuli" }).check();
  await expect(price(page)).toHaveText("$ 1.700");
  await expect(page).toHaveURL(/\?variante=[0-9a-f-]{36}$/);
  await expect(page.getByRole("group", { name: "Fotografías de Anillo Aurora" }).locator("li img").first()).toHaveAttribute("alt", "Anillo Aurora, fotografía 2");

  // Con teclado: las flechas recorren las piedras y el precio acompaña.
  await page.getByRole("radio", { name: "Azul lapislázuli" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Violeta" })).toBeChecked();
  await expect(price(page)).toHaveText("$ 1.500");

  // Agotado: se puede elegir para verlo o consultar, no para comprar.
  await page.getByRole("radio", { name: "16, agotado" }).check();
  await expect(main(page, "Agotado")).toBeDisabled();
  expect(await inquiry(page, "Consultar reposición")).toContain("va a volver a estar disponible");

  // 20 · Naranja no existe: la elección nueva gana y se pide el talle otra vez.
  await page.getByRole("radio", { name: "20" }).check();
  await expect(page.getByRole("radio", { name: "Naranja, no disponible con el resto de tu selección" })).toBeVisible();
  await page.getByRole("radio", { name: /^Naranja/ }).check();
  await expect(page.getByRole("radio", { name: /^20/ })).not.toBeChecked();
  await expect(main(page, "Seleccioná tu talle")).toBeVisible();

  // A consultar: no entra al carrito.
  await page.getByRole("radio", { name: "Azul lapislázuli" }).check();
  await page.getByRole("radio", { name: "20, a consultar" }).check();
  await expect(page.getByRole("button", { name: "Agregar al carrito" })).toHaveCount(0);
  expect(await inquiry(page, "Consultar por WhatsApp")).toContain("Talle: 20\nPiedra: Azul lapislázuli");

  const otherSize = await inquiry(page, "Consultanos");
  expect(otherSize).toContain("Hola, ¿cómo están? Me interesa el anillo Aurora y quería consultar si lo tienen disponible en otra medida.");
  expect(otherSize).toContain("Piedra: Azul lapislázuli");
  expect(otherSize).toMatch(/\/productos\/anillo-aurora\?variante=/);
});

test("largos de cadena con precio propio, guía ilustrada y consulta por otro largo", async ({ page }) => {
  await page.goto("/productos/cadena-clasica");
  await expect(price(page)).toHaveText("Desde $ 1.200");
  await page.getByRole("radio", { name: "50 cm" }).check();
  await expect(price(page)).toHaveText("$ 1.400");
  await page.getByRole("button", { name: "Ver guía de largos" }).click();
  const guide = page.getByRole("dialog", { name: "Guía de largos" });
  await expect(guide.getByRole("img")).toBeVisible();
  await expect(guide).toContainText(/orientativ/);
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
  await expect(page.getByRole("button", { name: "Ver guía de largos" })).toBeFocused();
  expect(await inquiry(page, "Consultanos")).toContain("disponible en otro largo");
});

test("pedido con dos variantes del mismo producto ignora precios manipulados y descuenta la variante", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/productos/anillo-aurora");
  await page.getByRole("radio", { name: "Azul lapislázuli" }).check();
  await page.getByRole("radio", { name: "12" }).check();
  await main(page, "Agregar al carrito").click();
  await page.getByRole("radio", { name: "Naranja" }).check();
  await main(page, "Agregar al carrito").click();
  await page.getByRole("link", { name: "Ver carrito" }).first().click();

  const lines = page.getByRole("list", { name: "Piezas elegidas" }).getByRole("listitem");
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(0)).toContainText("Azul lapislázuli");
  await expect(lines.nth(1)).toContainText("Naranja");
  await expect(page.getByText("$ 3.200")).toBeVisible();
  await page.reload();
  await expect(lines).toHaveCount(2);

  await page.getByLabel("Nombre").fill("Clienta QA");
  await page.getByLabel("Teléfono con código de país").fill("59899123456");
  await page.getByLabel("Dirección de entrega").fill("Rambla 100, Montevideo");
  // Cliente hostil: agrega precio y total propios al envío.
  await page.locator('input[name="items"]').evaluate((input: HTMLInputElement) => {
    input.value = JSON.stringify((JSON.parse(input.value) as object[]).map((item) => ({ ...item, unitPriceMinor: "1", priceMinor: "1", name: "Gratis" })));
  });
  let whatsappUrl = "";
  await page.route("https://wa.me/**", async (route) => { whatsappUrl = route.request().url(); await route.fulfill({ contentType: "text/html", body: "WhatsApp" }); });
  await page.getByRole("button", { name: "Continuar en WhatsApp" }).click();
  await page.waitForURL("https://wa.me/**");
  const message = (new URL(whatsappUrl).searchParams.get("text") ?? "").replace(/\u00a0/g, " ");
  expect(message).toContain("• Anillo Aurora\n  Talle: 12\n  Piedra: Azul lapislázuli\n  Cantidad: 1\n  Precio: $ 1.700");
  expect(message).toContain("Total: $ 3.200");
  const publicNumber = /SA-[A-F0-9]{12}/.exec(message)?.[0] ?? "";

  await login(page);
  const stockOf = async (title: string) => {
    await page.goto("/admin/inventario");
    const cells = page.getByRole("row").filter({ hasText: "Anillo Aurora" }).filter({ hasText: title }).filter({ has: page.getByRole("button", { name: "Ajustar" }) }).getByRole("cell");
    return Number(await cells.nth(4).textContent());
  };
  const before = await stockOf("12 · Azul lapislázuli");
  await page.goto("/admin/pedidos");
  await page.getByLabel("Buscar pedido").fill(publicNumber);
  await page.getByRole("link", { name: "Ver", exact: true }).click();
  await expect(page.getByText("Azul lapislázuli")).toBeVisible();
  const orderUrl = page.url();
  await page.getByRole("button", { name: "Confirmar orden" }).click();
  let dialog = page.getByRole("dialog", { name: "Confirmar orden" });
  await dialog.getByLabel("Motivo o nota operativa").fill("Confirmación QA");
  await dialog.getByRole("button", { name: "Confirmar orden" }).click();
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible();
  expect(await stockOf("12 · Azul lapislázuli")).toBe(before - 1);
  await page.goto(orderUrl);
  await page.getByRole("button", { name: "Cancelar orden" }).click();
  dialog = page.getByRole("dialog", { name: "Cancelar orden" });
  await dialog.getByLabel("Motivo o nota operativa").fill("Cancelación QA");
  await dialog.getByRole("button", { name: "Cancelar orden" }).click();
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();
  expect(await stockOf("12 · Azul lapislázuli")).toBe(before);
});

test("un carrito anterior a las variantes pide elegir de nuevo y no se puede enviar", async ({ page }) => {
  await page.goto("/productos/anillo-aurora");
  await page.getByRole("radio", { name: "12" }).check();
  await page.getByRole("radio", { name: "Naranja" }).check();
  await main(page, "Agregar al carrito").click();
  const productId = await page.evaluate(() => (JSON.parse(localStorage.getItem("siete-anillos-cart-v2") ?? "[]") as { productId: string }[])[0].productId);
  await page.evaluate((id) => localStorage.setItem("siete-anillos-cart-v2", JSON.stringify([{ productId: id, quantity: 2 }])), productId);
  await page.goto("/carrito");
  await expect(page.getByText("Las opciones de esta pieza cambiaron.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar en WhatsApp" })).toBeDisabled();
  await page.getByRole("link", { name: "Elegir de nuevo" }).click();
  await expect(page).toHaveURL(/\/productos\/anillo-aurora$/);
});

test("los filtros y la posición se conservan al volver desde un producto", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await page.getByRole("dialog", { name: "Filtrar" }).getByRole("checkbox", { name: "14", exact: true }).check();
  await page.getByRole("button", { name: /^Ver \d+ piezas?$/ }).click();
  await expect(page).toHaveURL(/talle=14/);
  await expect(page.getByRole("link", { name: "Cadena Clásica" })).toHaveCount(0);
  const target = page.getByRole("link", { name: "Anillo Luna" });
  await target.scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => window.scrollY);
  expect(scroll).toBeGreaterThan(50);
  await target.click();
  await expect(page).toHaveURL(/anillo-agotado/);
  await expect(main(page, "Agotado")).toBeDisabled();
  await page.goBack();
  await expect(page).toHaveURL(/talle=14/);
  await expect(page.getByRole("button", { name: "Quitar filtro Talle 14" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scroll - 60);
});

test("la administración convierte un producto simple en uno con variantes", async ({ page }) => {
  test.setTimeout(90_000);
  const suffix = Date.now().toString(36);
  const name = `Anillo Variantes QA ${suffix}`;
  await login(page);
  await page.goto("/admin/productos/nuevo");
  await page.getByLabel("Nombre").fill(name);
  await page.getByLabel("Descripción").fill("Producto de prueba.");
  await page.getByLabel("Categoría", { exact: true }).selectOption({ label: "Anillos" });
  await page.getByLabel("Precio ($)").fill("1500");
  await page.getByLabel("Stock inicial").fill("5");
  await page.getByLabel("Este producto tiene variantes").check();
  await page.getByRole("button", { name: "Guardar y configurar variantes" }).click();
  await expect(page).toHaveURL(/created=variants$/);

  await page.getByRole("button", { name: "Talle de anillo" }).click();
  await page.getByLabel("Agregar valores").fill("14, 16");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Color de piedra" }).click();
  await page.getByLabel("Agregar valores").last().fill("Verde esmeralda, Azul");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Elegir cuáles" }).click();
  for (const title of ["14 · Verde esmeralda", "14 · Azul", "16 · Verde esmeralda"]) await page.getByRole("checkbox", { name: title, exact: true }).check();
  await page.getByRole("button", { name: "Crear seleccionadas" }).click();
  await expect(page.getByText("Quedan 5 unidades sin asignar de 5.")).toBeVisible();

  // Precio en bloque por piedra y stock individual.
  await page.getByRole("button", { name: "Seleccionar Piedra Azul" }).click();
  const bulk = page.getByRole("group", { name: "Editar combinaciones seleccionadas" });
  await bulk.getByLabel("Precio").fill("1700");
  await bulk.getByRole("button", { name: "Aplicar precio" }).click();
  await expect(page.getByLabel("Precio de 14 · Azul")).toHaveValue("1700");
  await expect(page.getByLabel("Precio de 14 · Verde esmeralda")).toHaveValue("1500");
  await bulk.getByRole("button", { name: "Listo" }).click();

  // Repartir de más se bloquea sin perder lo cargado.
  await page.getByLabel("Stock de 14 · Azul").fill("9");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("complementary").getByRole("alert")).toContainText("sólo hay 5 sin asignar");
  await page.getByLabel("Stock de 14 · Azul").fill("2");
  await page.getByLabel("Stock de 14 · Verde esmeralda").fill("3");
  await expect(page.getByText("Repartiste todas las unidades del producto.")).toBeVisible();
  await page.getByLabel("Estado de 16 · Verde esmeralda").selectOption("ON_REQUEST");
  await page.getByText("Vista previa del selector en la tienda").click();
  await expect(page.getByRole("radio", { name: "16, a consultar" })).toBeVisible();
  await page.locator("#product-status").selectOption("ACTIVE");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Cambios guardados." })).toBeVisible();
  await expect(page.getByLabel("Stock de 14 · Verde esmeralda")).toHaveValue("3");
  await expect(page.getByLabel("Precio de 14 · Azul")).toHaveValue("1700");

  // Después del reparto, sumar mercadería exige motivo.
  await page.getByLabel("Stock de 14 · Azul").fill("4");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("complementary").getByRole("alert")).toContainText("Indicá el motivo");
  await page.getByLabel("Motivo del cambio de stock").fill("Ingreso QA");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/saved=\d+$/);
  await expect(page.getByLabel("Stock de 14 · Azul")).toHaveValue("4");
  await expect(page.getByLabel("Motivo del cambio de stock")).toHaveCount(0);

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);

  await page.goto(`/productos/anillo-variantes-qa-${suffix}`);
  await expect(price(page)).toHaveText("Desde $ 1.500");
  await page.getByRole("radio", { name: "Azul", exact: true }).check();
  await page.getByRole("radio", { name: "14" }).check();
  await expect(price(page)).toHaveText("$ 1.700");
  await expect(main(page, "Agregar al carrito")).toBeEnabled();
});

test("la guía de talles sólo publica equivalencias confirmadas", async ({ page }) => {
  await page.goto("/guia-de-talles");
  await expect(page.getByRole("heading", { name: "Guía de talles" })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByText("Con tu medida, te confirmamos el talle")).toBeVisible();

  await login(page);
  await page.goto("/admin/guia-de-talles");
  for (const [size, circumference] of [["QA1", "52"], ["QA2", "54"]]) {
    await page.getByRole("button", { name: "Agregar talle" }).click();
    await page.getByLabel(/^Talle de la fila/).last().fill(size);
    await page.getByLabel(/^Circunferencia de la fila/).last().fill(circumference);
  }
  await expect(page.getByLabel("Diámetro de la fila 2")).toHaveValue("17,19");
  await page.getByLabel("Publicar tabla y calculadora").check();
  await page.getByRole("button", { name: "Guardar guía" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "sistema de talles" })).toBeVisible();
  await page.getByLabel("Sistema de talles").fill("Sistema de prueba QA");
  await page.getByRole("button", { name: "Guardar guía" }).click();
  await expect(page.getByText("Guía guardada.")).toBeVisible();
  try {
    await page.goto("/productos/alianza-clasica");
    await page.getByRole("button", { name: "Guía de talles" }).click();
    const guide = page.getByRole("dialog", { name: "Guía de talles" });
    await guide.getByLabel("Medida en milímetros").fill("17,2");
    await expect(guide.getByText("Talle QA2")).toBeVisible();
    await guide.getByLabel("Medida en milímetros").fill("25");
    await expect(guide.getByText("fuera de nuestra tabla")).toBeVisible();
  } finally {
    await page.goto("/admin/guia-de-talles");
    for (let row = 0; row < 2; row += 1) await page.getByRole("button", { name: "Quitar la fila 1" }).click();
    await page.getByLabel("Publicar tabla y calculadora").uncheck();
    await page.getByLabel("Sistema de talles").fill("");
    await page.getByRole("button", { name: "Guardar guía" }).click();
    await expect(page.getByText("Guía guardada.")).toBeVisible();
  }
});

test("las páginas públicas cumplen axe, no desbordan y los enlaces inexistentes responden 404", async ({ page, request }) => {
  test.setTimeout(120_000);
  for (const path of ["/productos/no-existe", "/categorias/no-existe", "/colecciones/no-existe", "/no-existe"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  const paths = ["/", "/catalogo", "/productos/anillo-aurora", "/productos/cadena-clasica", "/guia-de-talles", "/carrito", "/envios", "/contacto", "/colecciones"];
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    // Axe mide contraste: se espera a que termine la entrada del hero.
    await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations, path).toEqual([]);
    for (const width of [320, 375, 430, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${path} a ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
