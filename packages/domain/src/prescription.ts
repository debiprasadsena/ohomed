import type { PrescriptionSection } from "@ohomed/contracts";
import { careLine, drugLine, isObservation, schedule, testLine } from "./subject";

type Kind = PrescriptionSection["kind"];
const metadata = /\b(?:patient(?:'s)?(?: name)?|name|age|gender|sex|dob|uhid|mrn|opd|ipd|registration|reg\.?\s*(?:no|number)|address|mobile|contact|phone|tel|email|signature|signed by|consultation|fees?|invoice|receipt|total|clinic|hospital|mbbs|pharmacy|diagnostic centre|laboratory address|printed on)\b|(?:^|\s)dr[. ]|@|https?:|www\.|(?:\d[ -]?){10}|मरीज|रोगी|नाम\s*:|डॉक्टर|ରୋଗୀ|ନାମ\s*:|ଡାକ୍ତର|രോഗി|ರೋಗಿ|రోగి|நோயாளி|রোগী|દર્દી|ਮਰੀਜ਼/iu;
const heading = /^(medicines?|medications?|drugs?|treatment|investigations?|(?:lab )?tests?|labs?|advice|care(?: instructions?)?|instructions?|plan|दवाइयाँ|जाँच|जांच|सलाह|ଔଷଧ|ପରୀକ୍ଷା|ପରାମର୍ଶ|ଯତ୍ନ)(?:\s*[:|–-]\s*|$)/iu;
const direction = /(?:\b(?:morning|night|evening|bedtime|twice|once|weekly|alternate days|after|before|with food|empty stomach|hours?|days?|weeks?|months?|as needed|if needed|when required|sos|prn|stat|continue|taper|reduce|increase|take|apply|use|repeat|fasting)\b|^\s*(?:if|except|until|and|or|then|unless)\b|\d\s*(?:mg|ml|mcg|tablets?|capsules?|drops?|puffs?)\b)/i;
const condition = /^(?:if\b|unless\b|except\b|only\b|do not\b|stop\b|hold\b|avoid\b|withhold\b|discontinue\b|don't\b|no\b|not\b|never\b|skip\b|allerg|warning)/i;
const standaloneQualifier = /^(?:do not(?: take| use)?|don't(?: take| use)?|stop|avoid|hold|withhold|discontinue|never take|skip|only if .+[:,]|if .+[:,])\s*[:\-]?$/i;
const review = /^(?:follow[ -]?up|review|revisit|return|contact|visit|go to|seek)\b/i;
const nonOrder = /^(?:dates?|time|diagnosis|complaints?|history|vitals?|bp|pulse|weight|height|temperature|ref(?:erred)? by|bill|id|results?|reference range|findings?|notes?)\s*[:|–-]/i;
const dateToken = /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4})\b/giu;

function cleanTestLine(line: string): string {
  return line.replace(dateToken, "").replace(/\s{2,}/g, " ").replace(/\s*[-–—,:|]\s*$/, "").trim();
}

// Select whole OCR lines, keeping their order and qualifiers. A new page or
// administrative block ends the previous context. Never synthesize a dose.
export function hasUnreadableText(text:string) {
  return /\b(?:unclear|illegible|unreadable|indecipherable)\b|[?�]/iu.test(text);
}

export function prescriptionSections(text: string): PrescriptionSection[] {
  // An empty administrative field isn't a missing part of an order. Keep
  // the original partial flag, and never remove free-form clinical notes.
  text = text.replace(/^[ \t]*(?:patient name|uhid|registration no|age|phone|address|notes)[ \t]*:[ \t]*\?[ \t]*\r?$/gim,"\n");
  if (hasUnreadableText(text)) {
    // Quarantine medication and dosing text if a qualifier could be missing.
    // Only an independently labelled test block may survive a damaged order.
    if (text.split(/\r?\n/).some(line=>condition.test(line.trim()) || standaloneQualifier.test(line.trim()))) return [];
    const blocks = text.split(/\n(?=(?:lab tests?|tests?|investigations?|medicines?|medications?|advice|instructions?|care|जाँच|जांच|दवाइयाँ|सलाह|ପରୀକ୍ଷା|ଔଷଧ|ପରାମର୍ଶ)\s*[:–-])/iu);
    const lines = blocks.flatMap(block => {
      if (!/^(?:lab tests?|tests?|investigations?|जाँच|जांच|ପରୀକ୍ଷା)\s*[:–-]/iu.test(block) ||
          hasUnreadableText(block) || drugLine.test(block) || schedule.test(block)) return [];
      const sections=prescriptionSections(block);
      return sections.length===1 && sections[0]?.kind==="test" && sections[0].lines.some(line=>testLine.test(line))
        ? sections[0].lines : [];
    });
    return lines.length ? [{kind:"test",lines:[...new Set(lines)]}] : [];
  }
  const sections: PrescriptionSection[] = [];
  let context: Kind | undefined;
  let current: PrescriptionSection | undefined;
  let pending: string[] = [];
  const lines = text.split(/\r?\n/);
  for (const [index,raw] of lines.entries()) {
    let line = raw.trim().replace(/\s*\|\s*$/, "").replace(/^(?:rx\b|℞)\s*[:.-]?\s*/i, "");
    if (isObservation(line) && condition.test(line)) return [];
    const administrative = metadata.test(line) && !(review.test(line) &&
      !/(?:\d[ -]?){10}|@|\b(?:dr|name|phone|patient|address|email)\b/i.test(line));
    if (!line || administrative || isObservation(cleanTestLine(line)) || nonOrder.test(line) || /\b(?:mg|g|mcg)\s*\/\s*(?:dl|l)\b/i.test(line) || /^prescription\s*:?$/i.test(line)) {
      if (pending.length) return [];
      context = current = undefined;
      continue;
    }
    const title = heading.exec(line);
    if (title) {
      context = /^(?:investigation|lab|test|जाँच|जांच|ପରୀକ୍ଷା)/iu.test(title[1]!) ? "test"
        : /^(?:medicine|medication|drug|treatment|दवाइयाँ|ଔଷଧ)/iu.test(title[1]!) ? "medicine" : "care";
      current = undefined;
      line = line.slice(title[0].length).trim();
      if (!line) continue;
    }
    if (standaloneQualifier.test(line)) {
      pending.push(line);
      continue;
    }
    let kind: Kind | undefined;
    if (condition.test(line) || review.test(line)) kind = "care";
    else if (testLine.test(line)) kind = "test";
    else if (drugLine.test(line)) kind = "medicine";
    else if (/\p{L}{3,}\s+\d{2,4}\b/u.test(line) &&
      (schedule.test(line) || schedule.test(lines[index+1] ?? ""))) kind = "medicine";
    else if (careLine.test(line)) kind = "care";
    else if (context && (direction.test(line) || schedule.test(line))) kind = context;
    // A section heading may introduce its first line, but once a section has
    // started, do not absorb arbitrary OCR text into it. Unclassified lines
    // are intentionally omitted from the user-facing prescription summary.
    else if (context && context !== "medicine" && !current && /\p{L}/u.test(line)) kind = context;
    else if (context === "test" && /^(?:\d+[.)]\s*)?[A-Z0-9]{2,8}(?:[ ,+/]+[A-Z0-9]{2,8})*$/.test(line)) kind = "test";
    if (!kind) {
      if (pending.length) return [];
      continue;
    }
    if (!current || current.kind !== kind) {
      current = {kind, lines:[]};
      sections.push(current);
    }
    const cleanLine = kind === "test" ? cleanTestLine(line) : line;
    const cleanPending = kind === "test" ? pending.map(cleanTestLine).filter(Boolean) : pending;
    if (cleanLine) current.lines.push(...cleanPending, cleanLine);
    pending = [];
    context = kind;
  }
  if (pending.length) return [];
  // OCR can repeat headings or switch away and back to tests. Keep one
  // user-facing block per supported category and remove duplicate lines.
  const grouped: PrescriptionSection[] = [];
  for (const kind of ["medicine", "test", "care"] as const) {
    const lines = sections.filter(section => section.kind === kind)
      .flatMap(section => section.lines)
      .filter((line, index, all) => line && all.indexOf(line) === index);
    if (lines.length) grouped.push({kind, lines});
  }
  return grouped;
}
