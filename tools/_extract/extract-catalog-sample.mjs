import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";

const catalogPath =
  "c:\\Users\\JULIANA\\AppData\\Local\\Temp\\INV 2026_compressed (1) (1).pdf";
const outDir = path.resolve("../../sources");
fs.mkdirSync(outDir, { recursive: true });

const parser = new PDFParse({ data: fs.readFileSync(catalogPath) });

// First 12 pages for index + first product batch
const textResult = await parser.getText({ first: 1, last: 12 });
fs.writeFileSync(
  path.join(outDir, "catalog-pages-01-12.txt"),
  textResult.text,
  "utf8"
);

const info = await parser.getInfo().catch(() => null);
fs.writeFileSync(
  path.join(outDir, "catalog-meta.json"),
  JSON.stringify(
    {
      info,
      extractedPages: textResult.pages?.length ?? null,
      totalHint: textResult.total ?? null,
      preview: textResult.text.slice(0, 6000),
    },
    null,
    2
  ),
  "utf8"
);

console.log("extracted pages", textResult.pages?.length);
console.log("total", textResult.total);
console.log("---PREVIEW---");
console.log(textResult.text.slice(0, 6000));

await parser.destroy?.();
