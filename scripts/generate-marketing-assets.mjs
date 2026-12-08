import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const sourceDir = path.join(root, "assets", "marketing", "source");
const outputDir = path.join(root, "assets", "marketing", "exports");

const images = {
  bands: `data:image/png;base64,${(await readFile(path.join(sourceDir, "campaign-bands.png"))).toString("base64")}`,
  spirals: `data:image/png;base64,${(await readFile(path.join(sourceDir, "campaign-spirals.png"))).toString("base64")}`,
  pendants: `data:image/png;base64,${(await readFile(path.join(sourceDir, "campaign-pendants.png"))).toString("base64")}`,
};

const specs = [
  { file: "instagram-square-01.png", width: 1080, height: 1080, image: "bands", layout: "split", kicker: "Siete Anillos", title: "Belleza en cada detalle", footer: "Joyería · Montevideo" },
  { file: "instagram-square-02.png", width: 1080, height: 1080, image: "spirals", layout: "frame", kicker: "Color, plata y forma", title: "Piezas para expresarte", footer: "siete.anillos" },
  { file: "instagram-square-03.png", width: 1080, height: 1080, image: "pendants", layout: "band", kicker: "Detalles artesanales", title: "Descubrí una pieza distinta", footer: "Plata 925 y 950" },
  { file: "instagram-feed-01.png", width: 1080, height: 1350, image: "bands", layout: "portrait", kicker: "Siete Anillos", title: "Joyas para llevar cerca", footer: "Explorá el catálogo" },
  { file: "instagram-feed-02.png", width: 1080, height: 1350, image: "spirals", layout: "portrait-dark", kicker: "Color, plata y forma", title: "Tu próxima pieza", footer: "siete.anillos" },
  { file: "instagram-feed-03.png", width: 1080, height: 1350, image: "pendants", layout: "portrait", kicker: "Plata y color", title: "Detalles que hablan de vos", footer: "Envíos a todo Uruguay" },
  { file: "instagram-story-01.png", width: 1080, height: 1920, image: "bands", layout: "story", kicker: "Siete Anillos", title: "Belleza en cada detalle", footer: "Explorá las piezas disponibles" },
  { file: "instagram-story-02.png", width: 1080, height: 1920, image: "spirals", layout: "story-dark", kicker: "Plata · Color · Forma", title: "Piezas que no pasan desapercibidas", footer: "siete.anillos" },
  { file: "instagram-story-03.png", width: 1080, height: 1920, image: "pendants", layout: "story", kicker: "Detalles artesanales", title: "Encontrá tu próxima pieza", footer: "Envíos a todo Uruguay" },
  { file: "campaign-banner-01.png", width: 1920, height: 720, image: "bands", layout: "banner", kicker: "Siete Anillos", title: "Joyas para llevar cerca", footer: "Plata 925 y 950" },
  { file: "campaign-banner-02.png", width: 1920, height: 720, image: "pendants", layout: "banner-light", kicker: "Detalles artesanales", title: "Una pieza, una forma de expresarte", footer: "Montevideo · Uruguay" },
];

function documentFor(spec) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box} html,body{margin:0;width:100%;height:100%;overflow:hidden}
    body{font-family:Arial,sans-serif;background:#f6f1e8;color:#171513}
    .art{position:relative;width:100vw;height:100vh;overflow:hidden;background:#f6f1e8}
    img{position:absolute;width:100%;height:100%;object-fit:cover}
    .copy{position:absolute;z-index:2}.kicker{font-size:22px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}.title{font-family:Georgia,serif;font-weight:400;letter-spacing:-.055em;line-height:.86}.footer{font-size:22px;font-weight:700;letter-spacing:.04em}
    .split img{left:44%;width:56%;object-position:64% center}.split .copy{inset:0 56% 0 0;padding:78px 56px;background:#201c18;color:#fbf7ef;display:flex;flex-direction:column;justify-content:space-between}.split .title{font-size:92px}
    .frame{padding:54px;background:#201c18}.frame img{inset:54px;width:calc(100% - 108px);height:calc(100% - 108px)}.frame .copy{left:92px;right:92px;bottom:92px;padding:38px;background:#f6f1e8}.frame .title{margin-top:16px;font-size:72px}.frame .footer{margin-top:24px;color:#68615a}
    .band img{height:70%;object-position:center}.band .copy{inset:70% 0 0;padding:44px 60px;background:#f6f1e8}.band .title{margin-top:12px;font-size:68px}.band .footer{position:absolute;right:60px;bottom:46px;color:#765626}
    .portrait img{height:76%;object-position:center}.portrait .copy{inset:72% 0 0;padding:55px 65px;background:#f6f1e8}.portrait .title{margin-top:15px;font-size:78px}.portrait .footer{position:absolute;right:65px;bottom:58px}
    .portrait-dark{background:#201c18;color:#fbf7ef}.portrait-dark img{inset:70px 70px 360px;width:calc(100% - 140px);height:auto;object-fit:cover}.portrait-dark .copy{left:70px;right:70px;bottom:72px}.portrait-dark .title{margin-top:18px;font-size:82px}.portrait-dark .footer{margin-top:30px;color:#ead9b8}
    .story img{height:68%;object-position:center}.story .copy{inset:64% 0 0;padding:86px 72px;background:#f6f1e8}.story .title{margin-top:22px;font-size:96px}.story .footer{position:absolute;bottom:78px}
    .story-dark{background:#201c18;color:#fbf7ef}.story-dark img{inset:120px 70px 520px;width:calc(100% - 140px);height:auto}.story-dark .copy{left:70px;right:70px;bottom:90px}.story-dark .title{margin-top:24px;font-size:92px}.story-dark .footer{margin-top:40px;color:#ead9b8}
    .banner img{left:43%;width:57%;object-position:center}.banner .copy{inset:0 57% 0 0;padding:90px 80px;background:#201c18;color:#fbf7ef;display:flex;flex-direction:column;justify-content:center}.banner .title,.banner-light .title{margin-top:22px;font-size:88px}.banner .footer,.banner-light .footer{margin-top:34px;color:#ead9b8}
    .banner-light img{left:42%;width:58%;object-position:center}.banner-light .copy{inset:0 58% 0 0;padding:90px 80px;background:#f6f1e8;display:flex;flex-direction:column;justify-content:center}.banner-light .footer{color:#765626}
  </style></head><body><main class="art ${spec.layout}"><img src="${images[spec.image]}" alt=""><div class="copy"><div><div class="kicker">${spec.kicker}</div><div class="title">${spec.title}</div></div><div class="footer">${spec.footer}</div></div></main></body></html>`;
}

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const spec of specs) {
    const page = await browser.newPage({ viewport: { width: spec.width, height: spec.height }, deviceScaleFactor: 1 });
    await page.setContent(documentFor(spec), { waitUntil: "load" });
    await page.screenshot({ path: path.join(outputDir, spec.file), type: "png" });
    await page.close();
  }
} finally {
  await browser.close();
}

console.log(`Generated ${specs.length} marketing assets in ${outputDir}`);
