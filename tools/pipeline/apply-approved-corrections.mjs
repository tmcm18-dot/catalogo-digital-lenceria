/**
 * Approved corrections only — does not process batch 3.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const productsPath = path.join(root, "data/products.json");
const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));

const CORPINO_SIZES = ["85", "90", "95", "100"];

function cleanColorToken(raw) {
  let c = String(raw)
    .replace(/\bPACK\s*X\s*\d+\b/gi, " ")
    .replace(/\bMORLEY\b/gi, " ")
    .replace(/\bMICROFIBRA\b/gi, " ")
    .replace(/\bSEAMLESS\b/gi, " ")
    .replace(/[.\s]+$/g, "")
    .replace(/^[.\s]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return c;
}

function detectPackPresentation(product) {
  const fromDesc = product.description?.match(/\bPack\s*x\s*(\d+)\b/i);
  if (fromDesc) return `PACK X${fromDesc[1]}`;
  const blob = [...(product.colors || []), product.name || "", product.description || ""].join(" ");
  const packs = [...blob.matchAll(/\bPACK\s*X\s*(\d+)\b/gi)].map((m) => Number(m[1]));
  if (packs.length === 0) return product.packPresentation ?? null;
  // Prefer the pack count mentioned in description context; else max unique label
  const unique = [...new Set(packs)].sort((a, b) => a - b);
  if (unique.length === 1) return `PACK X${unique[0]}`;
  // If both X2 and X3 appear as noise, prefer description; else PACK X3 as common pack page label
  if (/\bPack\s*x\s*2\b/i.test(product.description || "")) return "PACK X2";
  if (/\bPack\s*x\s*3\b/i.test(product.description || "")) return "PACK X3";
  return `PACK X${unique[unique.length - 1]}`;
}

function rebuildVariants(product) {
  const sizes =
    product.sizeComponents?.length
      ? product.sizeComponents.flatMap((c) =>
          c.sizes.map((s) => `${c.label} ${s}`)
        )
      : product.sizes;
  const colors = product.colors.length ? product.colors : [null];
  const sizeList = sizes.length ? sizes : [null];
  return sizeList.flatMap((size) =>
    colors.map((color) => ({
      size,
      color,
      stockStatus: "unknown",
    }))
  );
}

let changed = [];

for (const p of products) {
  // 1) Image fix only for 8248 and 8244
  if (p.id === "kaury-8248" || p.id === "kaury-8244") {
    const before = p.images[0]?.path;
    p.images = [
      {
        sourcePage: 4,
        sourceFile: "INV 2026_compressed (1).pdf",
        path: "/catalog/pages/page-004.png",
        type: "official-catalog",
        verified: true,
      },
    ];
    changed.push(`${p.id}: image ${before} → page-004.png (verified)`);
  }

  // 2) Kaury 8244 component sizes
  if (p.id === "kaury-8244") {
    p.sizeComponents = [
      {
        component: "corpino",
        label: "Corpiño",
        sizes: [...CORPINO_SIZES],
      },
      {
        component: "bombacha",
        label: "Bombacha",
        sizes: ["Único"],
      },
    ];
    // Keep aggregated sizes for search/filters without losing structure
    p.sizes = [...CORPINO_SIZES, "Único"];
    p.reviewNotes = [
      ...(p.reviewNotes || []).filter(
        (n) => !/talle|bombacha|corpiño/i.test(n)
      ),
      "Talles por componente verificados en página impresa 4: corpiño 85 al 100; bombacha talle único.",
    ];
    changed.push("kaury-8244: sizeComponents corpiño 85-100 + bombacha Único");
  }

  // 3) Avril Morena page 20 literal sizes/colors
  const avril = {
    "avril-morena-1016": {
      sizes: [...CORPINO_SIZES],
      colors: ["Blanco", "Negro", "Rojo"],
      description: "Conjunto de puntilla con aro. Cola less.",
    },
    "avril-morena-1001": {
      sizes: [...CORPINO_SIZES],
      colors: ["Blanco", "Negro", "Rosa Vintage"],
      description:
        "Conjunto de puntilla, corpiño triangulito. Cola less regulable.",
    },
    "avril-morena-1004": {
      sizes: [...CORPINO_SIZES],
      colors: ["Blanco", "Negro"],
      description: "Conjunto de encaje, corpiño triangulito. Cola less.",
    },
    "avril-morena-6000": {
      sizes: [...CORPINO_SIZES],
      colors: ["Blanco", "Negro", "Rojo"],
      description:
        "Conjunto de tul, corpiño triangulito. Cola less regulable.",
    },
  };
  if (avril[p.id]) {
    p.sizes = avril[p.id].sizes;
    p.colors = avril[p.id].colors;
    p.description = avril[p.id].description;
    p.reviewNotes = [
      ...(p.reviewNotes || []).filter((n) => !/talles y colores/i.test(n)),
      "Talles y colores completados literalmente desde página impresa 20.",
    ];
    changed.push(`${p.id}: sizes/colors from page 20`);
  }

  // 4) Clean PACK from colors; keep as packPresentation
  const hadPackNoise = (p.colors || []).some((c) => /pack\s*x\s*\d+/i.test(c));
  if (hadPackNoise || /\bPack\s*x\s*\d+/i.test(p.description || "")) {
    const pack = detectPackPresentation(p);
    const cleaned = [];
    for (const raw of p.colors || []) {
      const c = cleanColorToken(raw);
      if (!c) continue;
      if (!cleaned.includes(c)) cleaned.push(c);
    }
    p.colors = cleaned;
    if (pack) p.packPresentation = pack;
    if (hadPackNoise) changed.push(`${p.id}: cleaned PACK from colors → packPresentation=${pack}`);
  }

  p.variants = rebuildVariants(p);
}

fs.writeFileSync(productsPath, JSON.stringify(products, null, 2));

console.log(JSON.stringify({ changedCount: changed.length, changed }, null, 2));

// Verify key products
for (const id of [
  "kaury-8248",
  "kaury-8244",
  "avril-morena-1001",
  "avril-morena-1004",
  "avril-morena-1016",
  "avril-morena-6000",
]) {
  const p = products.find((x) => x.id === id);
  console.log(
    id,
    JSON.stringify({
      img: p.images[0],
      sizes: p.sizes,
      sizeComponents: p.sizeComponents,
      colors: p.colors,
      pack: p.packPresentation ?? null,
    })
  );
}

const stillPackInColors = products.filter((p) =>
  p.colors?.some((c) => /pack/i.test(c))
);
console.log(
  "colors still containing PACK:",
  stillPackInColors.map((p) => p.id)
);

// Ensure pending cases untouched on price
const pending = ["153", "135", "115", "137", "131", "142", "101", "150", "152", "102"];
for (const code of pending) {
  const p = products.find(
    (x) => x.brandNormalized === "kaury" && x.codeNormalized === code
  );
  if (!p) continue;
  if (p.salePrice != null || p.priceStatus === "calculated") {
    console.error("ERROR: pending case got price", code);
  }
}
