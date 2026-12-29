type Block = { text?: string; reading_order?: number };
type Page = { page_num: number; status?: string; blocks: Block[] };
type Document = { partial?: boolean; error?: unknown; page_count?: number; pages: Page[] };

// Sarvam returns documents -> pages -> blocks. Never flatten a failed page
// into a seemingly complete prescription, or mix table cells across rows.
export function documentLines(input: unknown, onBlankPage?:()=>void): string[] {
  const result = input as { status?: string; documents?: Document[] };
  if (result?.status !== "completed" || !Array.isArray(result.documents) ||
      result.documents.length !== 1) return [];
  const doc = result.documents[0];
  if (!doc || doc.error || doc.partial || !Array.isArray(doc.pages) ||
      (doc.page_count !== undefined && doc.page_count !== doc.pages.length)) return [];
  const lines: string[] = [];
  for (const [index,page] of [...doc.pages].sort((a,b) => a.page_num - b.page_num).entries()) {
    if (page.page_num !== index+1 || !Array.isArray(page.blocks) || !page.blocks.length ||
        (page.status && /fail|reject|partial|error/i.test(page.status))) return [];
    const blocks = [...page.blocks].sort((a,b) => (a.reading_order ?? 0) - (b.reading_order ?? 0));
    const pageLines = blocks.flatMap(block => typeof block.text === "string" ?
      block.text.replace(/<\/tr>|<br\s*\/?>/gi,"\n").replace(/<\/t[dh]>/gi," | ")
        .replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ").split("\n")
        .map(line => line.trim().replace(/[ \t]+/g," ")).filter(Boolean) : []);
    if (!pageLines.length) {
      if (doc.pages.length === 1 && blocks.every(block=>typeof block.text==="string" && !block.text.trim())) onBlankPage?.();
      return [];
    }
    if (index) lines.push("");
    lines.push(...pageLines);
  }
  return lines;
}
