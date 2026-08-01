import type { PricingConfig } from "@/lib/types";

/** Internal sale price — full precision, no rounding. */
export function calculateSalePrice(
  costWithoutTax: number,
  taxPercentage: number,
  commercialMargin: number
): number {
  return costWithoutTax * (1 + taxPercentage / 100) * (1 + commercialMargin / 100);
}

export function calculateCostWithTax(
  costWithoutTax: number,
  taxPercentage: number
): number {
  return costWithoutTax * (1 + taxPercentage / 100);
}

/** Round only for display / WhatsApp amounts. */
export function roundDisplayPrice(value: number): number {
  return Math.round(value);
}

export function formatDisplayMoney(value: number): string {
  return `$${roundDisplayPrice(value).toLocaleString("es-AR")}`;
}

export function formatPublicPrice(product: {
  salePrice: number | null;
  promotionalPrice: number | null;
  priceStatus: string;
}): string {
  if (product.promotionalPrice != null && product.priceStatus === "confirmed") {
    return formatDisplayMoney(product.promotionalPrice);
  }
  if (
    product.salePrice != null &&
    (product.priceStatus === "calculated" || product.priceStatus === "confirmed")
  ) {
    return formatDisplayMoney(product.salePrice);
  }
  return "Consultar precio";
}

export function formatStock(status: string): string {
  switch (status) {
    case "available":
      return "Disponible";
    case "unavailable":
      return "Sin stock";
    case "on-request":
      return "Consultar disponibilidad";
    default:
      return "Consultar disponibilidad";
  }
}

export function applyPricingConfig(
  costWithoutTax: number | null,
  matchingStatus: string,
  config: PricingConfig
): {
  taxPercentage: number | null;
  costWithTax: number | null;
  commercialMargin: number | null;
  salePrice: number | null;
  promotionalPrice: null;
  priceStatus: "pending" | "calculated" | "confirmed";
} {
  if (
    costWithoutTax == null ||
    config.taxPercentage == null ||
    config.commercialMargin == null ||
    (matchingStatus !== "exact" && matchingStatus !== "normalized")
  ) {
    return {
      taxPercentage: config.taxPercentage,
      costWithTax: null,
      commercialMargin: config.commercialMargin,
      salePrice: null,
      promotionalPrice: null,
      priceStatus: "pending",
    };
  }

  const costWithTax = calculateCostWithTax(costWithoutTax, config.taxPercentage);
  const salePrice = calculateSalePrice(
    costWithoutTax,
    config.taxPercentage,
    config.commercialMargin
  );

  return {
    taxPercentage: config.taxPercentage,
    costWithTax,
    commercialMargin: config.commercialMargin,
    salePrice,
    promotionalPrice: null,
    priceStatus: "calculated",
  };
}
