/**
 * Apply pricing config to products that already have a crossed cost.
 * Does NOT change identity, matching, images, sizes, or colors.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const TAX = 21;
const MARGIN = 70;

const config = {
  taxPercentage: TAX,
  commercialMargin: MARGIN,
  updatedAt: new Date().toISOString().slice(0, 10),
  formula: "costoSinIVA * (1 + IVA/100) * (1 + margen/100)",
  formulaExample: "costoSinIVA × 1,21 × 1,70",
  promotionalPriceEnabled: false,
  note: "Redondear solo al mostrar. Conservar costWithoutTax original. No promociones automáticas.",
};

fs.writeFileSync(
  path.join(root, "data/pricing-config.json"),
  JSON.stringify(config, null, 2)
);

const productsPath = path.join(root, "data/products.json");
const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));

let updated = 0;
let skipped = 0;

for (const p of products) {
  const canPrice =
    p.costWithoutTax != null &&
    (p.matchingStatus === "exact" || p.matchingStatus === "normalized");

  if (!canPrice) {
    p.taxPercentage = TAX;
    p.commercialMargin = MARGIN;
    p.costWithTax = null;
    p.salePrice = null;
    p.promotionalPrice = null;
    p.priceStatus = "pending";
    skipped++;
    continue;
  }

  const cost = Number(p.costWithoutTax);
  p.taxPercentage = TAX;
  p.commercialMargin = MARGIN;
  p.costWithTax = cost * (1 + TAX / 100);
  p.salePrice = cost * (1 + TAX / 100) * (1 + MARGIN / 100);
  p.promotionalPrice = null;
  p.priceStatus = "calculated";
  // Keep original costWithoutTax untouched
  updated++;
}

fs.writeFileSync(productsPath, JSON.stringify(products, null, 2));

console.log(
  JSON.stringify(
    {
      updated,
      skippedPending: skipped,
      sample: products
        .filter((p) => p.priceStatus === "calculated")
        .slice(0, 3)
        .map((p) => ({
          id: p.id,
          costWithoutTax: p.costWithoutTax,
          costWithTax: p.costWithTax,
          salePrice: p.salePrice,
          displayRounded: Math.round(p.salePrice),
        })),
    },
    null,
    2
  )
);
