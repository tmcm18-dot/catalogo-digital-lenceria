import { describe, expect, it } from "vitest";
import {
  normalizeBrand,
  normalizeCode,
  parseColors,
  parseSizeRange,
} from "@/lib/normalize";
import { filterProducts } from "@/lib/search";
import type { Product } from "@/lib/types";

describe("normalize", () => {
  it("maps Kaury and CAURI", () => {
    expect(normalizeBrand("Kaury")).toBe("kaury");
    expect(normalizeBrand("CAURI")).toBe("kaury");
  });

  it("normalizes codes stripping brand", () => {
    expect(normalizeCode("KAURY 8248", "Kaury")).toBe("8248");
    expect(normalizeCode("Kaury 8204", "Kaury")).toBe("8204");
  });

  it("parses sizes and colors literally", () => {
    expect(parseSizeRange("85 al 100")).toEqual([
      "85",
      "90",
      "95",
      "100",
    ]);
    expect(parseColors("Blanco / Negro / Rosa vintage")).toEqual([
      "Blanco",
      "Negro",
      "Rosa vintage",
    ]);
  });
});

describe("search", () => {
  const sample: Product[] = [
    {
      id: "1",
      slug: "kaury-8248",
      brandOriginal: "Kaury",
      brandNormalized: "kaury",
      codeOriginal: "8248",
      codeNormalized: "8248",
      name: "Kaury 8248",
      description: "Conjunto de puntilla",
      category: "corseteria",
      catalogPage: 4,
      catalogSource: "INV",
      priceSource: null,
      images: [],
      sizes: [],
      colors: [],
      variants: [],
      costWithoutTax: null,
      taxPercentage: null,
      costWithTax: null,
      commercialMargin: null,
      salePrice: null,
      promotionalPrice: null,
      priceStatus: "pending",
      stockStatus: "unknown",
      matchingStatus: "exact",
      confidence: 0.9,
      reviewNotes: [],
      active: true,
    },
  ];

  it("filters by code", () => {
    expect(filterProducts(sample, { query: "8248", brand: "", category: "" })).toHaveLength(1);
    expect(filterProducts(sample, { query: "9999", brand: "", category: "" })).toHaveLength(0);
  });
});
