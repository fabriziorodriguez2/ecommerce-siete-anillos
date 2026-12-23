import type { PrismaClient } from "../src/generated/prisma/client";

/** Productos con variantes para revisar la tienda. Sólo para bases descartables. */
type Color = { label: string; hex: string; image?: string };
type VariantSpec = { price: number; stock?: number; compareAt?: number; onRequest?: boolean };
type FixtureOption = { name: string; kind: "RING_SIZE" | "LENGTH" | "COLOR" | "CUSTOM"; values: (string | Color)[] };
type Fixture = {
  slug: string; name: string; category: "anillos" | "cadenas"; description: string; images: string[]; featured?: boolean;
  options: FixtureOption[];
  /** Devuelve `null` para las combinaciones que no existen. */
  variant: (values: string[]) => VariantSpec | null;
};

type FixtureImages = { violet: string; blue: string; orange: string; group: string; bands: string };
const defaultImages: FixtureImages = {
  violet: "/images/editorial/anillo-espiral.webp",
  blue: "/images/editorial/anillo-piedra-roja.webp",
  orange: "/images/editorial/anillos-borde-dorado.webp",
  group: "/images/campaign/editorial-spirals.webp",
  bands: "/images/campaign/hero-bands.webp",
};

const labelOf = (value: string | Color) => (typeof value === "string" ? value : value.label);

function fixtures(images: FixtureImages): Fixture[] {
  return [
    {
      slug: "anillo-aurora", name: "Anillo Aurora", category: "anillos", featured: true,
      description: "Anillo de plata con frente circular y espiral sobre piedra de color.",
      images: [images.violet, images.blue, images.orange, images.group],
      options: [
        { name: "Talle", kind: "RING_SIZE", values: ["12", "14", "16", "18", "20"] },
        { name: "Piedra", kind: "COLOR", values: [
          { label: "Violeta", hex: "#5b2a5e", image: images.violet },
          { label: "Azul lapislázuli", hex: "#25408f", image: images.blue },
          { label: "Naranja", hex: "#d1592a", image: images.orange },
        ] },
      ],
      // Azul cuesta más; 20·Naranja no existe; 16·Violeta agotado; 20·Azul se consulta.
      variant: ([size, stone]) => {
        if (size === "20" && stone === "Naranja") return null;
        const price = stone === "Azul lapislázuli" ? 170000 : 150000;
        if (size === "20" && stone === "Azul lapislázuli") return { price, onRequest: true };
        return { price, stock: size === "16" && stone === "Violeta" ? 0 : 3 };
      },
    },
    {
      slug: "alianza-clasica", name: "Alianza Clásica", category: "anillos",
      description: "Alianza de plata con bordes dorados.", images: [images.bands],
      options: [{ name: "Talle", kind: "RING_SIZE", values: ["10", "12", "14", "16", "18", "20", "22"] }],
      variant: ([size]) => ({ price: 210000, compareAt: 240000, stock: size === "12" || size === "22" ? 0 : 2 }),
    },
    {
      slug: "cadena-clasica", name: "Cadena Clásica", category: "cadenas",
      description: "Cadena de plata 925.", images: [],
      options: [{ name: "Largo", kind: "LENGTH", values: ["40 cm", "45 cm", "50 cm", "60 cm", "70 cm"] }],
      variant: ([length]) => ({ price: { "40 cm": 120000, "45 cm": 130000, "50 cm": 140000, "60 cm": 165000 }[length] ?? 190000, stock: length === "70 cm" ? 0 : 4 }),
    },
    {
      slug: "anillo-agotado", name: "Anillo Luna", category: "anillos",
      description: "Anillo de plata.", images: [],
      options: [
        { name: "Talle", kind: "RING_SIZE", values: ["14", "16"] },
        { name: "Terminación", kind: "CUSTOM", values: ["Pulida", "Satinada"] },
      ],
      variant: () => ({ price: 98000, stock: 0 }),
    },
  ];
}

function combinations(options: FixtureOption[]) {
  return options.reduce<number[][]>((rows, option) => rows.flatMap((row) => option.values.map((_, index) => [...row, index])), [[]]);
}

async function seedVariantFixtures(prisma: PrismaClient, images: FixtureImages = defaultImages) {
  for (const fixture of fixtures(images)) {
    if (await prisma.product.findUnique({ where: { slug: fixture.slug } })) continue;
    const category = await prisma.category.upsert({
      where: { slug: fixture.category }, update: {},
      create: { slug: fixture.category, name: fixture.category === "anillos" ? "Anillos" : "Cadenas" },
    });
    const product = await prisma.product.create({
      data: {
        categoryId: category.id, sku: `FX-${fixture.slug.toUpperCase()}`, name: fixture.name, slug: fixture.slug,
        description: fixture.description, material: fixture.options.some((option) => option.kind === "COLOR") ? "STONES" : "SILVER_925",
        priceMinor: 100000n, status: "ACTIVE", isFeatured: fixture.featured ?? false, hasVariants: true,
        images: { create: fixture.images.map((secureUrl, sortOrder) => ({
          cloudinaryPublicId: `fixture-${fixture.slug}-${sortOrder}`, secureUrl, altText: `${fixture.name}, fotografía ${sortOrder + 1}`,
          width: 1000, height: 1250, format: "webp", sortOrder,
        })) },
      },
      include: { images: true },
    });
    const options: { id: string; values: { id: string }[] }[] = [];
    for (const [sortOrder, option] of fixture.options.entries()) {
      options.push(await prisma.productOption.create({
        data: {
          productId: product.id, name: option.name, kind: option.kind, sortOrder,
          values: { create: option.values.map((value, index) => ({ label: labelOf(value), colorHex: typeof value === "string" ? null : value.hex, sortOrder: index })) },
        },
        include: { values: { orderBy: { sortOrder: "asc" } } },
      }));
    }
    for (const [sortOrder, indexes] of combinations(fixture.options).entries()) {
      const values = indexes.map((valueIndex, optionIndex) => fixture.options[optionIndex].values[valueIndex]);
      const spec = fixture.variant(values.map(labelOf));
      if (!spec) continue;
      const valueIds = indexes.map((valueIndex, optionIndex) => options[optionIndex].values[valueIndex].id);
      const variantImages = product.images.filter((image) => values.some((value) => typeof value !== "string" && value.image === image.secureUrl));
      const variant = await prisma.productVariant.create({
        data: {
          productId: product.id, combinationKey: [...valueIds].sort().join(":"), title: values.map(labelOf).join(" · "),
          priceMinor: BigInt(spec.price), compareAtPriceMinor: spec.compareAt ? BigInt(spec.compareAt) : null,
          availability: spec.onRequest ? "ON_REQUEST" : "STOCK", stockOnHand: spec.stock ?? 0, sortOrder,
        },
      });
      await prisma.productVariantValue.createMany({
        data: valueIds.map((valueId, index) => ({ variantId: variant.id, optionId: options[index].id, valueId, productId: product.id })),
      });
      await prisma.productVariantImage.createMany({ data: variantImages.map((image) => ({ variantId: variant.id, imageId: image.id, productId: product.id })) });
    }
  }
}

export { seedVariantFixtures, type FixtureImages };
