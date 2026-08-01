import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFParse } from "pdf-parse";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const from = Number(process.argv[2] || 11);
const to = Number(process.argv[3] || 20);

const catalogPdf = path.join(root, "sources/raw/INV-2026-catalog.pdf");
const out = path.join(root, "sources", `catalog-pages-${String(from).padStart(2,"0")}-${String(to).padStart(2,"0")}.txt`);

const parser = new PDFParse({ data: fs.readFileSync(catalogPdf) });
const textResult = await parser.getText({ first: from, last: to });
fs.writeFileSync(out, textResult.text, "utf8");
console.log("Wrote", out, "pages", textResult.pages?.length, "total", textResult.total);
console.log(textResult.text.slice(0, 3500));
await parser.destroy?.();
