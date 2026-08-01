const BRAND_ALIASES: Record<string, string[]> = {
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

export function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function normalizeSpaces(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeCase(value: string): string {
  return normalizeSpaces(value).toLowerCase();
}

export function normalizeSigns(value: string): string {
  return normalizeSpaces(value)
    .replace(/[“”"']/g, "")
    .replace(/[·•]/g, " ")
    .replace(/[_/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeBrand(value: string): string {
  const base = stripAccents(normalizeSigns(normalizeCase(value)))
    .replace(/\bsale\b/g, "")
    .replace(/\bmedias\b/g, "")
    .replace(/\bcorseteria\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

  for (const [canonical, aliases] of Object.entries(BRAND_ALIASES)) {
    if (aliases.some((alias) => stripAccents(alias) === base || base.includes(stripAccents(alias)))) {
      if (canonical === "cocot" && /sale/.test(normalizeCase(value))) {
        return "cocot";
      }
      return canonical;
    }
  }

  return base.replace(/\s+/g, "-");
}

export function normalizeCode(value: string, brandOriginal?: string): string {
  let code = stripAccents(normalizeSigns(normalizeCase(value)));
  if (brandOriginal) {
    const brand = stripAccents(normalizeSigns(normalizeCase(brandOriginal)));
    if (brand && code.startsWith(brand)) {
      code = code.slice(brand.length).trim();
    }
    const brandNorm = normalizeBrand(brandOriginal).replace(/-/g, " ");
    if (brandNorm && code.startsWith(brandNorm)) {
      code = code.slice(brandNorm.length).trim();
    }
  }
  code = code
    .replace(/\bsale\b/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
  return code.toUpperCase();
}

export function slugify(parts: string[]): string {
  return parts
    .map((p) =>
      stripAccents(normalizeCase(p))
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    )
    .filter(Boolean)
    .join("-");
}

export function parseArgentineMoney(value: string): number | null {
  const match = value.match(/\$?\s*([\d.]+),(\d{2})/);
  if (!match) return null;
  return Number(match[1].replace(/\./g, "") + "." + match[2]);
}

export function parseSizeRange(raw: string): string[] {
  const text = normalizeSpaces(raw);
  if (!text) return [];
  if (/único|unico/i.test(text)) return ["Único"];
  if (/s-m\s*\/\s*l-xl/i.test(text)) return ["S-M", "L-XL"];
  if (/s\/m|s-m/i.test(text) && /l\/xl|l-xl/i.test(text)) return ["S-M", "L-XL"];

  const alMatch = text.match(/(\d+)\s*al\s*(\d+)/i);
  if (alMatch) {
    const from = Number(alMatch[1]);
    const to = Number(alMatch[2]);
    if (Number.isFinite(from) && Number.isFinite(to) && to >= from && to - from <= 40) {
      const step = from >= 80 ? 5 : 1;
      const sizes: string[] = [];
      for (let n = from; n <= to; n += step) sizes.push(String(n));
      return sizes;
    }
  }

  return text
    .split(/[\/,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseColors(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/\s*\/\s*|\s+-\s+|\s+y\s+/i)
    .map((c) => normalizeSpaces(c.replace(/^C:\s*/i, "")))
    .filter(Boolean)
    .filter((c) => !/^t:/i.test(c));
}
