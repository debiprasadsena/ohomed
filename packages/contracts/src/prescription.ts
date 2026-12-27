import type { LocaleCode } from "./languages";
import type { PrescriptionSection } from "./scans";

const headings: Record<LocaleCode, [string,string,string]> = {
  en:["Medicines","Lab tests","Care & follow-up"],
  hi:["दवाइयाँ","जाँचें","देखभाल और अगली मुलाकात"],
  or:["ଔଷଧ","ପରୀକ୍ଷା","ଯତ୍ନ ଓ ପରବର୍ତ୍ତୀ ଦେଖା"],
  ml:["മരുന്നുകൾ","പരിശോധനകൾ","പരിചരണവും തുടർസന്ദർശനവും"],
  kn:["ಔಷಧಗಳು","ಪರೀಕ್ಷೆಗಳು","ಆರೈಕೆ ಮತ್ತು ಮರುಭೇಟಿ"],
  te:["మందులు","పరీక్షలు","సంరక్షణ మరియు తదుపరి సందర్శన"],
  ta:["மருந்துகள்","பரிசோதனைகள்","பராமரிப்பும் அடுத்த வருகையும்"],
  mr:["औषधे","तपासण्या","काळजी आणि पुढील भेट"],
  bn:["ওষুধ","পরীক্ষা","যত্ন ও পরবর্তী সাক্ষাৎ"],
  gu:["દવાઓ","તપાસ","સંભાળ અને ફરી મુલાકાત"],
  pa:["ਦਵਾਈਆਂ","ਜਾਂਚਾਂ","ਦੇਖਭਾਲ ਅਤੇ ਅਗਲੀ ਮੁਲਾਕਾਤ"],
};

export function prescriptionHeading(locale:LocaleCode, kind:PrescriptionSection["kind"]) {
  return headings[locale][kind === "medicine" ? 0 : kind === "test" ? 1 : 2];
}
