import { describe, expect, it } from "vitest";
import {
  calculateSalePrice,
  formatPublicPrice,
  roundDisplayPrice,
} from "@/lib/pricing";

describe("pricing formula", () => {
  it("uses costoSinIVA × 1.21 × 1.70 without rounding internally", () => {
    const raw = calculateSalePrice(12397, 21, 70);
    expect(raw).toBeCloseTo(12397 * 1.21 * 1.7, 10);
    expect(Number.isInteger(raw)).toBe(false);
    expect(roundDisplayPrice(raw)).toBe(Math.round(raw));
  });

  it("rounds only for display", () => {
    const raw = calculateSalePrice(12397, 21, 70);
    expect(roundDisplayPrice(raw)).toBe(Math.round(raw));
    expect(formatPublicPrice({
      salePrice: raw,
      promotionalPrice: null,
      priceStatus: "calculated",
    })).toMatch(/^\$/);
  });

  it("shows consultar when pending", () => {
    expect(
      formatPublicPrice({
        salePrice: null,
        promotionalPrice: null,
        priceStatus: "pending",
      })
    ).toBe("Consultar precio");
  });
});
