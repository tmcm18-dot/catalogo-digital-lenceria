"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem, Product } from "@/lib/types";

const STORAGE_KEY = "besol-cart-v1";
const WHATSAPP_PHONE = "5493876106268";

type CartContextValue = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateItem: (index: number, patch: Partial<CartItem>) => void;
  removeItem: (index: number) => void;
  clear: () => void;
  count: number;
  buildWhatsAppUrl: (products: Product[]) => string;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (p) =>
          p.productId === item.productId &&
          p.size === item.size &&
          p.color === item.color &&
          JSON.stringify(p.componentSizes ?? null) ===
            JSON.stringify(item.componentSizes ?? null)
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: next[idx].quantity + item.quantity,
        };
        return next;
      }
      return [...prev, item];
    });
  }, []);

  const updateItem = useCallback((index: number, patch: Partial<CartItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }, []);

  const removeItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const buildWhatsAppUrl = (products: Product[]) => {
      const byId = new Map(products.map((p) => [p.id, p]));
      const lines: string[] = ["Hola! Quiero consultar este pedido:", ""];
      let allPriced = true;
      let total = 0;

      items.forEach((item, i) => {
        const product = byId.get(item.productId);
        if (!product) return;
        const priceUsable =
          product.salePrice != null &&
          (product.priceStatus === "confirmed" ||
            product.priceStatus === "calculated");
        if (!priceUsable) allPriced = false;

        const unitDisplay = priceUsable
          ? Math.round(product.salePrice!)
          : null;
        if (unitDisplay != null) total += unitDisplay * item.quantity;

        lines.push(`${i + 1}. ${product.name}`);
        lines.push(`   Marca: ${product.brandOriginal}`);
        lines.push(`   Código: ${product.codeOriginal}`);
        if (product.packPresentation) {
          lines.push(`   Presentación: ${product.packPresentation}`);
        }
        if (item.size) lines.push(`   Talle: ${item.size}`);
        if (item.color) lines.push(`   Color: ${item.color}`);
        lines.push(`   Cantidad: ${item.quantity}`);
        if (unitDisplay != null) {
          lines.push(`   Precio: $${unitDisplay.toLocaleString("es-AR")}`);
          lines.push(
            `   Subtotal: $${(unitDisplay * item.quantity).toLocaleString("es-AR")}`
          );
        } else {
          lines.push("   Precio: Consultar precio");
        }
        lines.push("");
      });

      if (allPriced && items.length > 0) {
        lines.push(`Total: $${total.toLocaleString("es-AR")}`);
      } else {
        lines.push(
          "Total: a coordinar (hay productos sin precio confirmado)."
        );
      }
      lines.push("");
      lines.push(
        "Por favor coordinemos disponibilidad, forma de pago y entrega. Gracias!"
      );

      return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(lines.join("\n"))}`;
    };

    return {
      items,
      addItem,
      updateItem,
      removeItem,
      clear,
      count: items.reduce((acc, i) => acc + i.quantity, 0),
      buildWhatsAppUrl,
    };
  }, [items, addItem, updateItem, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
