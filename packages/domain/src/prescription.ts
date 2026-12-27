import type { PrescriptionSection } from "@ohomed/contracts";
import { careLine, drugLine, schedule, testLine } from "./subject";

type Kind = PrescriptionSection["kind"];
const metadata = /\b(?:patient(?:'s)?(?: name)?|name|age|gender|sex|dob|uhid|mrn|opd|ipd|registration|reg\.?\s*(?:no|number)|address|mobile|contact|phone|tel|email|signature|signed by|consultation|fees?|invoice|receipt|total|clinic|hospital|mbbs|pharmacy|diagnostic centre|laboratory address|printed on)\b|(?:^|\s)dr[. ]|@|https?:|www\.|(?:\d[ -]?){10}|मरीज|रोगी|नाम\s*:|डॉक्टर|ରୋଗୀ|ନାମ\s*:|ଡାକ୍ତର|രോഗി|ರೋಗಿ|రోగి|நோயாளி|রোগী|દર્દી|ਮਰੀਜ਼/iu;
const heading = /^(medicines?|medications?|drugs?|treatment|investigations?|(?:lab )?tests?|labs?|advice|care(?: instructions?)?|instructions?|plan|दवाइयाँ|जाँच|जांच|सलाह|ଔଷଧ|ପରୀକ୍ଷା|ପରାମର୍ଶ|ଯତ୍ନ)(?:\s*[:|–-]\s*|$)/iu;
const direction = /(?:\b(?:morning|night|evening|bedtime|twice|once|weekly|alternate days|after|before|with food|empty stomach|hours?|days?|weeks?|months?|as needed|if needed|when required|sos|prn|stat|continue|taper|reduce|increase|take|apply|use|repeat|fasting)\b|^\s*(?:if|except|until|and|or|then|unless)\b|\d\s*(?:mg|ml|mcg|tablets?|capsules?|drops?|puffs?)\b)/i;
const condition = /^(?:if\b|unless\b|except\b|only\b|do not\b|stop\b|hold\b|avoid\b|withhold\b|discontinue\b|don't\b|no\b|not\b|never\b|skip\b|allerg|warning)/i;
const standaloneQualifier = /^(?:do not(?: take| use)?|don't(?: take| use)?|stop|avoid|hold|withhold|discontinue|never take|skip|only if .+[:,]|if .+[:,])\s*[:\-]?$/i;
const review = /^(?:follow[ -]?up|review|revisit|return|contact|visit|go to|seek)\b/i;
const nonOrder = /^(?:dates?|time|diagnosis|complaints?|history|vitals?|bp|pulse|weight|height|temperature|ref(?:erred)? by|bill|id|results?|reference range|findings?|notes?)\s*[:|–-]/i;

// Select whole OCR lines, keeping their order and qualifiers. A new page or
// administrative block ends the previous context. Never synthesize a dose.
export function prescriptionSections(text: string): PrescriptionSection[] {
  const sections: PrescriptionSection[] = [];
  let context: Kind | undefined;
  let current: PrescriptionSection | undefined;
  let pending: string[] = [];
  const lines = text.split(/\r?\n/);
  for (const [index,raw] of lines.entries()) {
    let line = raw.trim().replace(/\s*\|\s*$/, "").replace(/^(?:rx\b|℞)\s*[:.-]?\s*/i, "");
    const administrative = metadata.test(line) && !(review.test(line) &&
      !/(?:\d[ -]?){10}|@|\b(?:dr|name|phone|patient|address|email)\b/i.test(line));
    if (!line || administrative || nonOrder.test(line) || /\b(?:mg|g|mcg)\s*\/\s*(?:dl|l)\b/i.test(line) || /^prescription\s*:?$/i.test(line)) {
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
    else if (context && (title || !current) && /\p{L}/u.test(line)) kind = context;
    else if (context === "test" && /^(?:\d+[.)]\s*)?[A-Z0-9]{2,8}(?:[ ,+/]+[A-Z0-9]{2,8})*$/.test(line)) kind = "test";
    else if (schedule.test(line) && /\p{L}{3}/u.test(line)) kind = "medicine";
    if (!kind) {
      if (pending.length) return [];
      continue;
    }
    if (!current || current.kind !== kind) {
      current = {kind, lines:[]};
      sections.push(current);
    }
    current.lines.push(...pending, line);
    pending = [];
    context = kind;
  }
  return pending.length ? [] : sections;
}
