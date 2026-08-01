import fs from "fs";
import path from "path";

const text = fs.readFileSync(
  path.resolve("../../sources/lista-besol-raw.txt"),
  "utf8"
);

const lines = text
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean)
  .filter((l) => !/^--\s*\d+\s+of\s+\d+\s*--$/i.test(l))
  .filter((l) => !/^Marca\s+/i.test(l));

const rows = [];
for (const line of lines) {
  // Format: Marca \t Código \t Nombre \t $precio  OR sometimes nombre$precio stuck
  const parts = line.split(/\t+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) {
    let marca = parts[0];
    let codigo = parts[1];
    let nombre = parts[2];
    let precioRaw = parts[3] || "";
    // Handle stuck price in nombre: "...Lycra Combinado$6.490,00"
    const stuck = nombre.match(/^(.*?)(\$\s*[\d\.]+,\d{2})$/);
    if (!precioRaw && stuck) {
      nombre = stuck[1].trim();
      precioRaw = stuck[2];
    }
    const priceMatch = precioRaw.match(/\$?\s*([\d\.]+),(\d{2})/);
    const costWithoutTax = priceMatch
      ? Number(priceMatch[1].replace(/\./g, "") + "." + priceMatch[2])
      : null;
    rows.push({
      marca,
      codigo,
      nombre,
      precioRaw,
      costWithoutTax,
    });
  }
}

const brands = [...new Set(rows.map((r) => r.marca))].sort((a, b) =>
  a.localeCompare(b, "es")
);

const out = {
  totalRows: rows.length,
  brandsCount: brands.length,
  brands,
  withPrice: rows.filter((r) => r.costWithoutTax != null).length,
  sample: rows.slice(0, 15),
  lastSample: rows.slice(-5),
};

fs.writeFileSync(
  path.resolve("../../sources/lista-besol-parsed.json"),
  JSON.stringify({ ...out, rows }, null, 2),
  "utf8"
);

console.log(JSON.stringify({ totalRows: out.totalRows, brandsCount: out.brandsCount, withPrice: out.withPrice, brands }, null, 2));
