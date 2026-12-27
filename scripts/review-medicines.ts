// Offline review only. Never writes to the catalogue or calls a remote service.
import { readFileSync } from "node:fs";
import { REAL_BRANDS } from "../packages/domain/src/brands";
import { z } from "zod";

const files = process.argv.slice(2);
if (!files.length) throw new Error("Pass one or more exported ohomed-review.json files.");
const input = z.object({ names: z.array(z.string().regex(/^[a-z][a-z0-9 .+-]{3,39}$/i)).max(5000) }).strict();
const normalize = (text: string) => text.toLowerCase().replace(/[\s-]/g, "");
const groups = new Map<string, { name: string; reports: number }>();
for (const file of new Set(files)) {
  const data = input.parse(JSON.parse(readFileSync(file,"utf8")));
  const seen = new Set<string>();
  for (const name of data.names) {
    const key = normalize(name);
    if (seen.has(key)) continue;
    seen.add(key);
    const row = groups.get(key) ?? { name, reports: 0 };
    row.reports++;
    groups.set(key,row);
  }
}

// Flag lookalikes to the reviewer, without suggesting substitutions to patients.
function resembles(a: string, b: string) {
  if (a.includes(b) || b.includes(a)) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + Number(a.length >= b.length)) === b.slice(i + Number(b.length >= a.length));
}

const queue = [...groups].sort((a,b) => b[1].reports - a[1].reports).map(([key,row]) => ({
  ...row, status: "needs_review",
  checkAgainst: Object.values(REAL_BRANDS).filter(brand =>
    [brand.brandName, ...brand.aliases ?? []].some(candidate => resembles(key,normalize(candidate)))
  ).map(brand => brand.id),
}));
console.log(JSON.stringify(queue,null,2));
