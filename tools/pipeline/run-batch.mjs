import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFParse } from "pdf-parse";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");

const BRAND_ALIASES = {
  kaury: ["kaury", "cauri"],
  maxima: ["maxima", "máxima"],
  acrobata: ["acrobata", "acróbata"],
  cocot: ["cocot", "cocot medias", "cocot sale"],
  "lody-men": ["lody men", "lody"],
  "sexy-laly": ["sexy laly", "sexy lali"],
  "cris-latina": ["crislatina", "cris latina"],
  "so-pink": ["so pink", "sopink", "sopink corseteria"],
  yewell: ["yewell", "yewel"],
  mozzione: ["mozzione", "mozione"],
};

function stripAccents(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function normalizeSpaces(value) {
  return value.replace(/\s+/g, " ").trim();
}
function normalizeCase(value) {
  return normalizeSpaces(value).toLowerCase();
}
function normalizeSigns(value) {
  return normalizeSpaces(value)
    .replace(/[“”"']/g, "")
    .replace(/[·•]/g, " ")
    .replace(/[_/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function normalizeBrand(value) {
  const base = stripAccents(normalizeSigns(normalizeCase(value)))
    .replace(/\bsale\b/g, "")
    .replace(/\bmedias\b/g, "")
    .replace(/\bcorseteria\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  for (const [canonical, aliases] of Object.entries(BRAND_ALIASES)) {
    if (aliases.some((alias) => stripAccents(alias) === base)) return canonical;
  }
  return base.replace(/\s+/g, "-");
}
function normalizeCode(value, brandOriginal) {
  let code = stripAccents(normalizeSigns(normalizeCase(value)));
  if (brandOriginal) {
    const brand = stripAccents(normalizeSigns(normalizeCase(brandOriginal)));
    if (brand && code.startsWith(brand)) code = code.slice(brand.length).trim();
    const brandNorm = normalizeBrand(brandOriginal).replace(/-/g, " ");
    if (brandNorm && code.startsWith(brandNorm)) {
      code = code.slice(brandNorm.length).trim();
    }
  }
  return code
    .replace(/\bsale\b/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim()
    .toUpperCase();
}
function slugify(parts) {
  return parts
    .map((p) =>
      stripAccents(normalizeCase(p))
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    )
    .filter(Boolean)
    .join("-");
}
function parseSizeRange(raw) {
  const text = normalizeSpaces(raw || "");
  if (!text) return [];
  if (/único|unico/i.test(text)) return ["Único"];
  if (/s-m\s*\/\s*l-xl/i.test(text)) return ["S-M", "L-XL"];
  const alMatch = text.match(/(\d+)\s*al\s*(\d+)/i);
  if (alMatch) {
    const from = Number(alMatch[1]);
    const to = Number(alMatch[2]);
    if (Number.isFinite(from) && Number.isFinite(to) && to >= from && to - from <= 40) {
      const step = from >= 80 ? 5 : 1;
      const sizes = [];
      for (let n = from; n <= to; n += step) sizes.push(String(n));
      return sizes;
    }
  }
  return text
    .split(/[\/,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}
function parseColors(raw) {
  if (!raw) return [];
  return raw
    .split(/\s*\/\s*|\s+-\s+|\s+y\s+/i)
    .map((c) => normalizeSpaces(c.replace(/^C:\s*/i, "")))
    .filter(Boolean)
    .filter((c) => !/^t:/i.test(c));
}

function loadPriceList() {
  const parsed = JSON.parse(
    fs.readFileSync(path.join(root, "sources/lista-besol-parsed.json"), "utf8")
  );
  return parsed.rows.map((r) => ({
    brandOriginal: r.marca,
    brandNormalized: normalizeBrand(r.marca),
    codeOriginal: r.codigo,
    codeNormalized: normalizeCode(r.codigo, r.marca),
    name: r.nombre,
    costWithoutTax: r.costWithoutTax,
    priceSource: "Lista Besol 29062026",
  }));
}

function matchPrice(product, priceList) {
  const brandN = product.brandNormalized;
  const codeN = product.codeNormalized;

  const exact = priceList.filter(
    (p) =>
      p.brandOriginal.toLowerCase() === product.brandOriginal.toLowerCase() &&
      normalizeCode(p.codeOriginal, p.brandOriginal) === codeN
  );
  if (exact.length === 1) {
    return { status: "exact", hits: exact, confidence: 0.98 };
  }
  if (exact.length > 1) {
    return { status: "ambiguous", hits: exact, confidence: 0.4 };
  }

  const byCodeBrand = priceList.filter(
    (p) => p.brandNormalized === brandN && p.codeNormalized === codeN
  );
  if (byCodeBrand.length === 1) {
    return { status: "normalized", hits: byCodeBrand, confidence: 0.92 };
  }
  if (byCodeBrand.length > 1) {
    return { status: "ambiguous", hits: byCodeBrand, confidence: 0.45 };
  }

  const byCode = priceList.filter((p) => p.codeNormalized === codeN);
  if (byCode.length === 1) {
    return { status: "probable", hits: byCode, confidence: 0.55 };
  }
  if (byCode.length > 1) {
    return { status: "ambiguous", hits: byCode, confidence: 0.35 };
  }

  return { status: "not-found", hits: [], confidence: 0.2 };
}

function parseCatalogPages(text) {
  /** @type {Array<{page:number, text:string}>} */
  const pages = [];
  const re = /--\s*(\d+)\s+of\s+\d+\s*--/gi;
  const markers = [...text.matchAll(re)];
  if (markers.length === 0) return pages;

  // Detect whether markers are leading (content after) or trailing (content before)
  const first = markers[0];
  const leadingOrphan = text.slice(0, first.index).trim();
  const afterFirst =
    text.slice(first.index + first[0].length, markers[1]?.index ?? text.length).trim();

  const trailingStyle = leadingOrphan.length > 20 && leadingOrphan.length >= afterFirst.length;

  if (trailingStyle) {
    for (let i = 0; i < markers.length; i++) {
      const start = i === 0 ? 0 : markers[i - 1].index + markers[i - 1][0].length;
      const end = markers[i].index;
      pages.push({
        page: Number(markers[i][1]),
        text: text.slice(start, end),
      });
    }
  } else {
    for (let i = 0; i < markers.length; i++) {
      const start = markers[i].index + markers[i][0].length;
      const end = markers[i + 1]?.index ?? text.length;
      pages.push({
        page: Number(markers[i][1]),
        text: text.slice(start, end),
      });
    }
  }
  return pages;
}

/** Printed-page start from catalog index (Corsetería first brands). */
const BRAND_BY_PRINTED_PAGE = [
  { from: 4, brand: "Kaury" },
  { from: 20, brand: "Avril Morena" },
  { from: 23, brand: "Brigitte" },
  { from: 32, brand: "Sigry" },
  { from: 40, brand: "Belén" },
  { from: 47, brand: "Lara Teens" },
  { from: 53, brand: "Crislatina" },
  { from: 57, brand: "Marcela Koury" },
  { from: 62, brand: "Tiento" },
  { from: 68, brand: "Melifera" },
  { from: 77, brand: "Maia" },
  { from: 81, brand: "Sexy Laly" },
  { from: 85, brand: "So Pink" },
  { from: 92, brand: "Coramina" },
  { from: 97, brand: "Yewell" },
  { from: 100, brand: "Frashe" },
  { from: 107, brand: "Chill Out" },
  { from: 111, brand: "Aretha" },
  { from: 113, brand: "Trenda" },
  { from: 115, brand: "Vintage" },
  { from: 118, brand: "Dolcisima" },
  { from: 121, brand: "Takki" },
  { from: 125, brand: "Berlin" },
  { from: 127, brand: "Gabela" },
  { from: 130, brand: "Sayka" },
  { from: 133, brand: "Maxima" },
  { from: 148, brand: "Elemento" },
  { from: 150, brand: "Floyd" },
  { from: 151, brand: "Cocot" },
  { from: 154, brand: "Almendra" },
];

function brandForPrintedPage(printedPage) {
  let brand = "Kaury";
  for (const entry of BRAND_BY_PRINTED_PAGE) {
    if (printedPage >= entry.from) brand = entry.brand;
  }
  return brand;
}

const PRODUCT_START =
  /^(Conjunto|Body|Pack|Remera|Cola|Bombacha|Corpiño|Corpino|Vedetina|Vedettina|Top|Short|Bóxer|Boxer|Media|Panty|Slip|Calza|Bretel|Culotte|Micro)/i;

function detectPrintedPage(pageNum, pageText) {
  const m = pageText.match(/^\s*(\d{1,3})\b/);
  if (!m) return pageNum;
  const printed = Number(m[1]);
  // Printed page usually close to PDF page index in this catalog
  if (Math.abs(printed - pageNum) <= 2) return printed;
  return pageNum;
}

function extractProductsFromPage(pageNum, pageText) {
  const products = [];
  if (pageNum <= 2) return products; // índice

  const printedPage = detectPrintedPage(pageNum, pageText);
  const brandHint = brandForPrintedPage(printedPage);
  const cleaned = pageText
    .replace(/\bTALLES\s*GRANDES\b/gi, " ")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Remove leading printed page marker
  const body = cleaned.replace(new RegExp(`^\\s*${printedPage}\\b`), "").trim();

  const re = /\b(\d{2,5})\s+([A-Za-zÁÉÍÓÚáéíóúÑñ].*?)(?=\s+\d{2,5}\s+[A-Za-zÁÉÍÓÚáéíóúÑñ]|$)/g;
  let match;
  while ((match = re.exec(body)) !== null) {
    const code = match[1];
    const fullIndex = match.index ?? 0;
    const before = body.slice(Math.max(0, fullIndex - 4), fullIndex);

    // Size-range endpoints: "85 al 100" / "90 al 105"
    if (/\bal\s*$/i.test(before)) continue;
    if (code === String(pageNum) || code === String(printedPage)) continue;

    let desc = normalizeSpaces(match[2])
      .replace(new RegExp(`\\b${printedPage}\\b\\s*$`), "")
      .replace(new RegExp(`\\b${pageNum}\\b\\s*$`), "")
      .trim();

    // Reject fragments that are only color leftovers from size lines
    if (/^C:\s*/i.test(desc) && !PRODUCT_START.test(desc)) continue;
    if (/^al\s+\d+/i.test(desc)) continue;

    // Short codes (2-3 digits) only if clearly product-like (Pack, etc.)
    if (code.length <= 3 && !PRODUCT_START.test(desc)) continue;
    if (code.length >= 4 && !(PRODUCT_START.test(desc) || /\bT:\s*/i.test(desc))) {
      // still allow 4+ digit Kaury style with description body
      if (desc.length < 10) continue;
    }

    const sizeMatch = desc.match(/T:\s*([^.]*)\.?/i);
    const colorMatch = desc.match(/C:\s*(.+)$/i);
    const sizes = parseSizeRange(sizeMatch?.[1] || "");
    let colors = parseColors(colorMatch?.[1] || "");
    colors = colors.map((c) => c.replace(/[.\s]+$/g, "").trim()).filter(Boolean);

    let description = desc;
    if (sizeMatch) {
      description = desc.slice(0, sizeMatch.index).trim().replace(/[.\s]+$/g, "");
    }
    if (description.length < 6) continue;

    products.push({
      brandOriginal: brandHint,
      codeOriginal: code,
      description,
      sizes,
      colors,
      catalogPage: printedPage,
      pdfPage: pageNum,
      raw: match[0],
    });
  }
  return products;
}

async function renderPages(from, to) {
  const catalogPdf = path.join(root, "sources/raw/INV-2026-catalog.pdf");
  const pagesDir = path.join(root, "public/catalog/pages");
  const thumbsDir = path.join(root, "public/catalog/thumbs");
  fs.mkdirSync(pagesDir, { recursive: true });
  fs.mkdirSync(thumbsDir, { recursive: true });

  const parser = new PDFParse({ data: fs.readFileSync(catalogPdf) });
  const result = await parser.getScreenshot({
    first: from,
    last: to,
    scale: 2,
  });

  const rendered = [];
  for (const page of result.pages || []) {
    const num = page.pageNumber ?? page.num ?? page.page;
    const data = page.data || page.buffer || page.image;
    if (!data || !num) continue;
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const file = `page-${String(num).padStart(3, "0")}.png`;
    const fullPath = path.join(pagesDir, file);
    fs.writeFileSync(fullPath, buf);
    // thumb: reuse full for now; later optimize
    fs.copyFileSync(fullPath, path.join(thumbsDir, file));
    rendered.push({ page: num, path: `/catalog/pages/${file}`, thumb: `/catalog/thumbs/${file}` });
  }
  await parser.destroy?.();
  return rendered;
}

async function main() {
  const batch = {
    from: Number(process.argv[2] || 1),
    to: Number(process.argv[3] || 10),
  };
  const priceList = loadPriceList();

  // Ensure price list parsed exists
  if (!fs.existsSync(path.join(root, "sources/lista-besol-parsed.json"))) {
    throw new Error("Missing sources/lista-besol-parsed.json");
  }

  const textCandidates = [
    path.join(
      root,
      `sources/catalog-pages-${String(batch.from).padStart(2, "0")}-${String(batch.to).padStart(2, "0")}.txt`
    ),
    path.join(root, "sources/catalog-pages-01-12.txt"),
  ];
  const catalogTextPath = textCandidates.find((p) => fs.existsSync(p));
  if (!catalogTextPath) throw new Error("Missing catalog text extract");
  const catalogText = fs.readFileSync(catalogTextPath, "utf8");
  const pages = parseCatalogPages(catalogText).filter(
    (p) => p.page >= batch.from && p.page <= batch.to
  );

  const extracted = [];
  for (const page of pages) {
    if (page.page < 3) continue; // PDF 1-2 = índice
    extracted.push(...extractProductsFromPage(page.page, page.text));
  }

  console.log("Extracted raw products:", extracted.length);

  /** @type {any[]} */
  const products = [];
  /** @type {any[]} */
  const ambiguous = [];
  /** @type {any[]} */
  const unmatchedCatalog = [];
  const stats = {
    exact: 0,
    normalized: 0,
    probable: 0,
    ambiguous: 0,
    notFound: 0,
    withoutPrice: 0,
    withoutVerifiedImage: 0,
  };

  const seen = new Set();

  for (const item of extracted) {
    const brandNormalized = normalizeBrand(item.brandOriginal);
    const codeNormalized = normalizeCode(item.codeOriginal, item.brandOriginal);
    const key = `${brandNormalized}::${codeNormalized}`;
    if (seen.has(key)) {
      ambiguous.push({
        reason: "duplicate-in-batch",
        item,
      });
      stats.ambiguous++;
      continue;
    }
    seen.add(key);

    const match = matchPrice(
      {
        brandOriginal: item.brandOriginal,
        brandNormalized,
        codeNormalized,
      },
      priceList
    );

    const highConfidence =
      match.status === "exact" || match.status === "normalized";
    const name = highConfidence
      ? match.hits[0]?.name ||
        `${item.brandOriginal} ${item.codeOriginal}`.trim()
      : `${item.brandOriginal} ${item.codeOriginal}`.trim();

    const pdfPage = item.pdfPage || item.catalogPage;
    const pageImage = `/catalog/pages/page-${String(pdfPage).padStart(3, "0")}.png`;

    const product = {
      id: `${brandNormalized}-${codeNormalized.toLowerCase()}`,
      slug: slugify([brandNormalized, codeNormalized, item.description.slice(0, 40)]),
      brandOriginal: item.brandOriginal,
      brandNormalized,
      codeOriginal: item.codeOriginal,
      codeNormalized,
      name,
      description: item.description,
      category: item.catalogPage >= 197 ? "hombres" : "corseteria",
      catalogPage: item.catalogPage,
      catalogSource: "INV 2026_compressed (1).pdf",
      priceSource: highConfidence ? match.hits[0]?.priceSource || null : null,
      images: [
        {
          sourcePage: pdfPage,
          sourceFile: "INV 2026_compressed (1).pdf",
          path: pageImage,
          type: "official-catalog",
          verified: false,
        },
      ],
      sizes: item.sizes,
      colors: item.colors,
      variants: item.sizes.flatMap((size) =>
        (item.colors.length ? item.colors : [null]).map((color) => ({
          size,
          color,
          stockStatus: "unknown",
        }))
      ),
      costWithoutTax: null,
      taxPercentage: null,
      costWithTax: null,
      commercialMargin: null,
      salePrice: null,
      promotionalPrice: null,
      priceStatus: "pending",
      stockStatus: "unknown",
      matchingStatus: match.status,
      confidence: match.confidence,
      reviewNotes: [
        "Imagen a nivel de página (sin recorte individual verificado).",
        "IVA y margen comercial no definidos: no publicar costo como precio de venta.",
      ],
      active: true,
    };

    if (highConfidence) {
      product.costWithoutTax = match.hits[0].costWithoutTax;
      product.priceSource = match.hits[0].priceSource;
      product.priceStatus = "pending"; // cost known, sale price pending
      product.reviewNotes.push(
        `Costo sin IVA cruzado desde lista (${match.status}). No mostrado como precio público.`
      );
      if (match.status === "exact") stats.exact++;
      else stats.normalized++;
      products.push(product);
    } else if (match.status === "probable" || match.status === "ambiguous") {
      stats[match.status === "probable" ? "probable" : "ambiguous"]++;
      ambiguous.push({
        reason: match.status,
        catalog: item,
        priceHits: match.hits,
      });
      product.active = true;
      product.reviewNotes.push(
        `Matching ${match.status}: requiere revisión manual. Precio no aplicado.`
      );
      products.push(product);
      unmatchedCatalog.push({ ...item, matchStatus: match.status });
    } else {
      stats.notFound++;
      stats.withoutPrice++;
      unmatchedCatalog.push({ ...item, matchStatus: "not-found" });
      products.push(product);
    }

    stats.withoutVerifiedImage++;
  }

  // Render images
  console.log("Rendering pages", batch.from, "-", batch.to);
  let rendered = [];
  try {
    rendered = await renderPages(batch.from, batch.to);
    console.log("Rendered", rendered.length, "pages");
  } catch (e) {
    console.error("Screenshot render failed:", e.message);
    productImageFallbackNote(products);
  }

  // Control files
  const dataDir = path.join(root, "data");
  fs.mkdirSync(path.join(dataDir, "review"), { recursive: true });
  fs.mkdirSync(path.join(dataDir, "reports"), { recursive: true });

  // Merge: replace non-confirmed products whose source pages are in this batch
  const existingPath = path.join(dataDir, "products.json");
  let existing = [];
  if (fs.existsSync(existingPath)) {
    existing = JSON.parse(fs.readFileSync(existingPath, "utf8"));
  }
  const batchPdfPages = new Set(
    Array.from({ length: batch.to - batch.from + 1 }, (_, i) => batch.from + i)
  );
  const preserved = existing.filter((p) => {
    const verified = p.images?.some((i) => i.verified) && p.confidence >= 0.9;
    if (verified) return true;
    const src = p.images?.[0]?.sourcePage;
    // Drop previous unverified items from pages we are reprocessing
    if (src != null && batchPdfPages.has(src)) return false;
    if (p.catalogPage != null && batchPdfPages.has(p.catalogPage)) return false;
    return true;
  });
  const byId = new Map();
  for (const p of preserved) byId.set(p.id, p);
  for (const p of products) {
    const prev = byId.get(p.id);
    if (prev && prev.images?.some((i) => i.verified) && prev.confidence >= 0.9) {
      continue;
    }
    byId.set(p.id, p);
  }
  const finalProducts = [...byId.values()].sort((a, b) => {
    const pa = a.catalogPage ?? 9999;
    const pb = b.catalogPage ?? 9999;
    if (pa !== pb) return pa - pb;
    return a.codeNormalized.localeCompare(b.codeNormalized);
  });

  fs.writeFileSync(path.join(dataDir, "products.json"), JSON.stringify(finalProducts, null, 2));

  // Update brands.json from products
  const brandMap = new Map();
  for (const p of finalProducts) {
    if (!brandMap.has(p.brandNormalized)) {
      brandMap.set(p.brandNormalized, {
        id: p.brandNormalized,
        nameOriginal: [p.brandOriginal],
        nameNormalized: p.brandNormalized,
        aliases: [],
        categoryHints: [p.category],
      });
    } else {
      const b = brandMap.get(p.brandNormalized);
      if (!b.nameOriginal.includes(p.brandOriginal)) b.nameOriginal.push(p.brandOriginal);
    }
  }
  if (brandMap.has("kaury") && !brandMap.get("kaury").nameOriginal.includes("CAURI")) {
    brandMap.get("kaury").nameOriginal.push("CAURI");
    brandMap.get("kaury").aliases = ["kaury", "cauri"];
  }
  fs.writeFileSync(
    path.join(dataDir, "brands.json"),
    JSON.stringify([...brandMap.values()], null, 2)
  );

  fs.writeFileSync(
    path.join(dataDir, "categories.json"),
    JSON.stringify(
      [
        {
          id: "corseteria",
          label: "Corsetería",
          pageRanges: [{ from: 4, to: 171 }],
        },
        { id: "lenceria", label: "Lencería", pageRanges: [] },
        { id: "sport", label: "Sport", pageRanges: [] },
        { id: "ninos", label: "Niños", pageRanges: [] },
        { id: "hombres", label: "Hombres", pageRanges: [] },
        { id: "sin-clasificar", label: "Sin clasificar", pageRanges: [] },
      ],
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(dataDir, "pricing-config.json"),
    JSON.stringify(
      {
        taxPercentage: null,
        commercialMargin: null,
        updatedAt: null,
        note: "Definir IVA y margen antes de calcular precioVenta. No publicar costos S/IVA.",
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(dataDir, "review/ambiguous-products.json"),
    JSON.stringify(ambiguous, null, 2)
  );
  fs.writeFileSync(
    path.join(dataDir, "review/unmatched-catalog-products.json"),
    JSON.stringify(unmatchedCatalog, null, 2)
  );

  // Unmatched price items for Kaury codes not in this batch
  const batchCodes = new Set(finalProducts.map((p) => p.codeNormalized));
  const unmatchedPrice = priceList
    .filter((p) => p.brandNormalized === "kaury" && !batchCodes.has(p.codeNormalized))
    .map((p) => ({
      ...p,
      note: "En lista de precios; aún no procesado en catálogo o sin página en lote actual.",
    }));
  fs.writeFileSync(
    path.join(dataDir, "review/unmatched-price-products.json"),
    JSON.stringify(unmatchedPrice, null, 2)
  );

  const report = {
    batch,
    pagesProcessed: Array.from({ length: batch.to - batch.from + 1 }, (_, i) => batch.from + i),
    productsFound: extracted.length,
    productsIntegrated: finalProducts.length,
    stats,
    renderedPages: rendered.length,
    timestamp: new Date().toISOString(),
    nextBatch: { from: batch.to + 1, to: Math.min(218, batch.to + 10) },
    notes: [
      `Lote páginas PDF ${batch.from}-${batch.to} (Kaury / Corsetería).`,
      "Imágenes: páginas completas oficiales; recorte por producto pendiente de verificación visual.",
      "Precios de venta pendientes (IVA/margen no definidos).",
    ],
  };

  fs.writeFileSync(
    path.join(dataDir, "reports/last-processed-batch.json"),
    JSON.stringify(report, null, 2)
  );
  fs.writeFileSync(
    path.join(dataDir, "reports/import-summary.json"),
    JSON.stringify(
      {
        catalogPagesTotal: 218,
        priceListRows: priceList.length,
        priceListBrands: [...new Set(priceList.map((p) => p.brandOriginal))].length,
        productsLoaded: finalProducts.length,
        lastBatch: report,
        sources: {
          catalog: "INV 2026_compressed (1).pdf",
          prices: "Lista Besol 29062026",
        },
      },
      null,
      2
    )
  );

  // Catalog pages manifest (merge available pages)
  const pagesManifestPath = path.join(dataDir, "catalog-pages.json");
  let prevManifest = { total: 218, available: [], pages: [] };
  if (fs.existsSync(pagesManifestPath)) {
    prevManifest = JSON.parse(fs.readFileSync(pagesManifestPath, "utf8"));
  }
  const pageMap = new Map(prevManifest.pages.map((p) => [p.page, p]));
  for (const r of rendered) pageMap.set(r.page, r);
  const mergedPages = [...pageMap.values()].sort((a, b) => a.page - b.page);
  fs.writeFileSync(
    pagesManifestPath,
    JSON.stringify(
      {
        total: 218,
        available: mergedPages.map((p) => p.page),
        pages: mergedPages,
      },
      null,
      2
    )
  );

  console.log(JSON.stringify(report, null, 2));
}

function productImageFallbackNote(products) {
  for (const p of products) {
    p.reviewNotes.push("No se pudo renderizar screenshot en este entorno; path reservado.");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
