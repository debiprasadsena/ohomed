import type { ExtractedPackFields } from "./catalogue";

// Check each OCR line separately so an unrelated caption cannot supply
// evidence for a medicine, or veto a separate legible prescription.
const caption = /\b(?:portrait|selfie|headshot|wearing|(?:hand|fingers?|person|someone) (?:is )?(?:visible|holding|covering|gripping)|(?:in the )?background (?:is|shows|contains)|(?:photo|image) description|looking (?:at|into) the camera|(?:man|woman|person|boy|girl|child) (?:is |with |in |standing|sitting|holding)|(?:image|picture|photo(?:graph)?) (?:shows|depicts|contains|of)|no (?:visible |readable )?(?:text|prescription)|not a prescription)\b|!\[.*?\]\(|<(?:img|figure)\b/i;
const header = /(?:℞|(?:^|\s)r[x℞](?:\b|:)|\b(?:prescription|prescribed|prescriber|patient|doctor|dr\.?|clinic|hospital|mbbs|opd)\b|डॉ|चिकित्सक|रोगी|मरीज|दवाइयाँ|ଡାକ୍ତର|ରୋଗୀ|ପ୍ରେସକ୍ରିପ୍ସନ୍|ഡോക്ടർ|രോഗി|ವೈದ್ಯ|ರೋಗಿ|డాక్టర్|రోగి|மருத்துவர்|நோயாளி|ডাক্তার|রোগী|রোগীর|ડૉ|દર્દી|ਡਾਕਟਰ|ਮਰੀਜ਼)/iu;
export const drugLine = /(?:\b(?:tab(?:lets?)?|cap(?:sules?)?|syr(?:up)?|inj(?:ection)?|drops|ointment|syp)\b[. :\-]+\p{L}{2}|\p{L}{2,}[^\n]{0,40}\p{N}\s*(?:mg|mcg|ml|iu|µg|g)\b(?!\s*\/\s*(?:dl|l)\b)|गोली|टैबलेट|दवा|औषध|ଔଷଧ|ଟାବଲେଟ|ମିଗ୍ରା|ഗുളിക|ಮಾತ್ರೆ|మాత్ర|மாத்திரை|ওষুধ|ট্যাবলেট|ગોળી|ਦਵਾਈ)/iu;
export const schedule = /(?:\b[01]\s*[-–/]\s*[01]\s*[-–/]\s*[01]\b|\b(?:bid|tid|bd|tds|sos|od|hs|daily|(?:before|after) (?:food|meals?)|for \d+ days?)\b|दिन में|खाने के|ଦିନକୁ|ଖାଇବା|ദിവസം|ದಿನಕ್ಕೆ|రోజుకు|தினமும்|দিনে|દિવસમાં|ਦਿਨ ਵਿੱਚ)/iu;

export const testLine = /\b(?:cbc|cbp|esr|crp|hba1c|fbs|ppbs|rbs|lft|kft|rft|tsh|ft[34]|ecg|ekg|usg|mri|x[- ]?ray|ct scan|blood (?:test|sugar|count|culture|glucose)|lipid profile|thyroid profile|urine (?:test|routine|culture|analysis)|serum \p{L}+|vitamin (?:d|b12) (?:level|test)|(?:lab )?tests? advised|lab tests?)\b|जाँच|जांच|ପରୀକ୍ଷା|പരിശോധന|ಪರೀಕ್ಷೆ|పరీక్ష|பரிசோதனை|तपासण|পরীক্ষা|તપાસ|ਜਾਂਚ/iu;
export const careLine = /\b(?:follow[ -]?up|revisit|review (?:on|in|after|with)|return (?:on|in|after|if|to)|recheck|bed rest|rest|hydrate|hydration|drink|fluids|diet|exercise|wound care|dressing|monitor|avoid|warning|allerg(?:y|ies|ic)|precautions?|urgent care|seek (?:care|help)|do not|don't|stop|discontinue|withhold|hold|unless|only if)\b|सलाह|आराम|परहेज|दोबारा|ପରାମର୍ଶ|ବିଶ୍ରାମ|ଯତ୍ନ|വീണ്ടും|വിശ്രമം|ವಿಶ್ರಾಂತಿ|విశ్రాంతి|ஓய்வு|काळजी|বিশ্রাম|આરામ|ਆਰਾਮ/iu;
const clinicalHeading = /^(?:medicines?|medications?|drugs?|treatment|investigations?|(?:lab )?tests?|advice|care(?: instructions?)?|instructions?|follow[ -]?up|plan)\s*[:\-]/i;
const order = /(?:^|\n)\s*(?:℞|rx\b|prescription\b|investigations? (?:advised|required)|tests? advised|care instructions\s*:|ପ୍ରେସକ୍ରିପ୍ସନ୍)/iu;

const medicalContent = /\b(?:mg|mcg|ml|iu|dose|allergy|avoid|stop|continue|warning|contraindication|take|do not|tablet|capsule)\b|\p{N}/iu;

export function splitEvidence(lines: string[]) {
  const kept: string[] = [];
  let ambiguous = false;
  let scene = false;
  for (const line of lines.flatMap(value => value.split(/\r?\n/))) {
    if (!caption.test(line)) {
      kept.push(line);
      continue;
    }
    scene = true;
    // Don't silently drop a potentially clinical instruction or a conflicting
    // amount when the caption and printed content are on the same line.
    if (drugLine.test(line) || schedule.test(line) || medicalContent.test(line) || testLine.test(line) || careLine.test(line)) ambiguous = true;
  }
  return {lines:kept, scene, ambiguous};
}

export function possiblePrescription(text: string) {
  return header.test(text) || drugLine.test(text) || schedule.test(text) || order.test(text);
}

// Clinical history can look like an order ("3/day", "9.46 G.T").
// Keep it out of both the evidence gate and the lines offered for playback.
export function isObservation(line:string) {
  // Circled list markers are Unicode numbers, not strengths. OCR can join
  // the preceding investigation and the next medicine on a single row.
  if (/\b(?:u(?:ric)?\s*acid|alt|ast|hba1c|tsh|creatinine)\s*[:|–-]?\s*\p{No}/iu.test(line)) return true;
  return /^(?:general examination|clinical findings|past (?:medical )?history|social history|smok(?:er|ing)|non[- ]?smoker|tobacco|alcohol|allergies\s*[:|]|vitals?\b|diagnosis\b|(?:lab(?:oratory)? )?results?\b)/i.test(line.trim()) ||
    /\b(?:alt|ast|sgot|sgpt|ggt|u(?:ric)?\s*acid|glucose|creatinine|hba1c|tsh|ha?emoglobin|hb|wbc|platelets?)\s*[:=|–-]?\s*\d/i.test(line) ||
    /\b\d+(?:\.\d+)?\s*g\.\s*[a-z]\b/i.test(line);
}

export function hasPrescriptionEvidence(text: string): boolean {
  if (!text.trim() || caption.test(text)) return false;
  text = text.split("\n").filter(line => !isObservation(line)).join("\n");
  // A header, schedule or medicine on its own is insufficient.
  if (drugLine.test(text) && (header.test(text) || schedule.test(text))) return true;
  // A lab report or contact header alone is not an order.
  if (order.test(text) && schedule.test(text) && /\p{L}{3,}[ \t]+\d{2,4}\b/u.test(text)) return true;
  return (order.test(text) || (header.test(text) && text.split("\n").some(line => clinicalHeading.test(line)))) && text.split("\n").some(line =>
    testLine.test(line) || careLine.test(line) || clinicalHeading.test(line) && /:\s*\p{L}/u.test(line));
}

export function unrelatedPack(view: ExtractedPackFields): boolean {
  if (view.isPrescription) return true;
  if (view.unclearSubject) return false;
  const evidence = splitEvidence([view.rawText ?? ""]);
  if (evidence.ambiguous) return false;
  if (view.notMedicine && !drugLine.test(evidence.lines.join(" "))) return true;
  if (view.frontSideOnly || view.cutStrip || view.partialOrLoose || view.barcodeProductId) return false;
  return !(view.brandName?.trim() || view.ingredients?.length || view.strength?.trim() ||
    view.formulation?.trim() || view.partialFragments?.length || drugLine.test(evidence.lines.join(" ")));
}
