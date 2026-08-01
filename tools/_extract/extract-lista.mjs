import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";

const listaPath =
  "c:\\Users\\JULIANA\\AppData\\Local\\Temp\\Lista Besol 29062026(1)";
const outDir = path.resolve("../../sources");
fs.mkdirSync(outDir, { recursive: true });

const parser = new PDFParse({ data: fs.readFileSync(listaPath) });

const info = await parser.getInfo();
const textResult = await parser.getText();
let tableResult = null;
try {
  tableResult = await parser.getTable();
} catch (e) {
  console.error("getTable failed:", e.message);
}

fs.writeFileSync(
  path.join(outDir, "lista-besol-raw.txt"),
  textResult.text,
  "utf8"
);
fs.writeFileSync(
  path.join(outDir, "lista-besol-meta.json"),
  JSON.stringify(
    {
      info,
      pages: textResult.total ?? textResult.numpages ?? null,
      textLength: textResult.text.length,
      tablePages: tableResult?.pages?.length ?? null,
      preview: textResult.text.slice(0, 5000),
    },
    null,
    2
  ),
  "utf8"
);

if (tableResult) {
  fs.writeFileSync(
    path.join(outDir, "lista-besol-tables.json"),
    JSON.stringify(tableResult, null, 2),
    "utf8"
  );
}

console.log("info keys", Object.keys(info || {}));
console.log("pages text total", textResult.total ?? textResult.pages?.length);
console.log("text length", textResult.text.length);
console.log("table pages", tableResult?.pages?.length);
console.log("---PREVIEW---");
console.log(textResult.text.slice(0, 5000));

await parser.destroy?.();
