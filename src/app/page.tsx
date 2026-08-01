import { CatalogExperience } from "@/components/catalog/CatalogExperience";
import products from "../../data/products.json";
import brands from "../../data/brands.json";
import categories from "../../data/categories.json";
import catalogPages from "../../data/catalog-pages.json";
import pricingConfig from "../../data/pricing-config.json";
import type { BrandEntry, CategoryEntry, PricingConfig, Product } from "@/lib/types";

export default function HomePage() {
  return (
    <CatalogExperience
      products={products as Product[]}
      brands={brands as BrandEntry[]}
      categories={categories as CategoryEntry[]}
      catalogPages={catalogPages}
      pricingConfig={pricingConfig as PricingConfig}
    />
  );
}
