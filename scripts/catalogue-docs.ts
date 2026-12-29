import { readFileSync, writeFileSync } from "node:fs";
import { REAL_MEDICINE_CATALOGUE } from "../packages/domain/src/real-catalogue";
import { REAL_BRANDS } from "../packages/domain/src/brands";

const file = "docs/MEDICINE_CATALOGUE.md";
const doc = readFileSync(file, "utf8");
const start = "<!-- catalogue:start -->";
const end = "<!-- catalogue:end -->";
const before = doc.indexOf(start);
const after = doc.indexOf(end);
if (before < 0 || after <= before) throw new Error("Missing catalogue markers");

const cell = (text: string) => text.replace(/\s+/g, " ").replaceAll("|", "&#124;").replaceAll("<", "&lt;");
const items = Object.values(REAL_MEDICINE_CATALOGUE)
  .filter(item => item.labelStatus === "current")
  .sort((a,b) => a.product.brandName.localeCompare(b.product.brandName, "en", { numeric: true }) || a.id.localeCompare(b.id, "en"));
const monographs = new Set(items.map(item => REAL_BRANDS[item.id]!.monographKey));
const aliases = items.reduce((n, item) => n + (item.aliases?.length ?? 0), 0);
let links = 0;
const rows = items.map(({ product: p }) => {
  const ingredients = p.genericIngredients.map(g => [g.name, g.strength].join(" ")).join(" + ");
  let source = cell(p.sourceRevision);
  if (/^https?:\/\//i.test(source)) {
    const url = new URL(source);
    source = "[" + url.hostname.replace(/^www\./, "") + "](<" + url.href + ">)";
    links++;
  }
  return "| " + [p.brandName, ingredients, p.formulation, p.releaseType, p.manufacturer].map(cell).join(" | ") + " | " + source + " |";
});
const generated = [
  start, "",
  `**${items.length} current brand records** · ${monographs.size} shared monographs · ${aliases} OCR aliases`, "",
  `${links} records have a source URL. The other ${items.length - links} carry an internal revision identifier. A link may point to a product list rather than an individual label.`, "",
  "<details>", `<summary>Browse all ${items.length} product records</summary>`, "",
  "| Brand | Ingredients and strengths | Form | Release | Manufacturer | Source or revision |",
  "| --- | --- | --- | --- | --- | --- |",
  ...rows, "", "</details>", "", end
].join("\n");
const next = doc.slice(0, before) + generated + doc.slice(after + end.length);
if (process.argv.includes("--check")) {
  if (next !== doc) throw new Error("Catalogue documentation is stale. Run npm run catalog:docs.");
} else if (next !== doc) {
  writeFileSync(file, next);
}
console.log(`Checked ${items.length} products and ${monographs.size} monographs.`);
