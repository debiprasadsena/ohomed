import type { LocaleCode } from "./languages";
import type { ScanStateResponse } from "./scans";
import { UI_TRANSLATIONS } from "./ui-translations";

export type ScanTarget = "pack" | "prescription";

const messages: Record<LocaleCode, [string, string]> = {
  en: ["I can’t see a medicine pack here.", "I can’t see a prescription here."],
  hi: ["यहाँ दवा का पैक नहीं दिख रहा है।", "यहाँ डॉक्टर की पर्ची नहीं दिख रही है।"],
  or: ["ଏଠାରେ ଔଷଧ ପ୍ୟାକେଟ୍ ଦେଖାଯାଉ ନାହିଁ।", "ଏଠାରେ ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପ୍ସନ୍ ଦେଖାଯାଉ ନାହିଁ।"],
  ml: ["ഇവിടെ മരുന്നിന്റെ പാക്കറ്റ് കാണുന്നില്ല.", "ഇവിടെ ഡോക്ടറുടെ കുറിപ്പടി കാണുന്നില്ല."],
  kn: ["ಇಲ್ಲಿ ಔಷಧದ ಪ್ಯಾಕ್ ಕಾಣಿಸುತ್ತಿಲ್ಲ.", "ಇಲ್ಲಿ ವೈದ್ಯರ ಚೀಟಿ ಕಾಣಿಸುತ್ತಿಲ್ಲ."],
  te: ["ఇక్కడ మందుల ప్యాక్ కనిపించడం లేదు.", "ఇక్కడ డాక్టర్ చీటీ కనిపించడం లేదు."],
  ta: ["இங்கே மருந்துப் பொதி தெரியவில்லை.", "இங்கே மருத்துவரின் மருந்துச் சீட்டு தெரியவில்லை."],
  mr: ["इथे औषधाचे पाकीट दिसत नाही.", "इथे डॉक्टरांची चिठ्ठी दिसत नाही."],
  bn: ["এখানে ওষুধের প্যাকেট দেখা যাচ্ছে না।", "এখানে ডাক্তারের প্রেসক্রিপশন দেখা যাচ্ছে না।"],
  gu: ["અહીં દવાનું પેકેટ દેખાતું નથી.", "અહીં ડૉક્ટરની ચિઠ્ઠી દેખાતી નથી."],
  pa: ["ਇੱਥੇ ਦਵਾਈ ਦਾ ਪੈਕਟ ਨਹੀਂ ਦਿਸ ਰਿਹਾ।", "ਇੱਥੇ ਡਾਕਟਰ ਦੀ ਪਰਚੀ ਨਹੀਂ ਦਿਸ ਰਹੀ।"],
};

const unclear: Record<LocaleCode,string> = {
  en:"I need a clearer view.", hi:"मुझे और साफ़ तस्वीर चाहिए।", or:"ଆଉ ଟିକେ ସ୍ପଷ୍ଟ ଫଟୋ ଦରକାର।",
  ml:"കൂടുതൽ വ്യക്തമായ ചിത്രം വേണം.", kn:"ಇನ್ನೂ ಸ್ಪಷ್ಟವಾದ ಫೋಟೋ ಬೇಕು.", te:"మరింత స్పష్టమైన ఫోటో కావాలి.",
  ta:"இன்னும் தெளிவான படம் தேவை.", mr:"अधिक स्पष्ट फोटो हवा आहे.", bn:"আরও পরিষ্কার ছবি দরকার।",
  gu:"વધુ સ્પષ્ટ ફોટો જોઈએ.", pa:"ਹੋਰ ਸਾਫ਼ ਫ਼ੋਟੋ ਚਾਹੀਦੀ ਹੈ।",
};

// Never interpolate model output into a rejection, including spoken feedback.
export function missingSubject(target: ScanTarget, locale: LocaleCode, scanId: string, revision: number, needsClarity = false, detectedSubject?: ScanTarget): ScanStateResponse {
  const rx = target === "prescription";
  const ui = UI_TRANSLATIONS[locale];
  return {scanId, revision, status:"unresolved", uncertainty:{
    reasonCode:needsClarity ? "unclear_subject" : "wrong_subject", missingOrConflictingField:target,
    explanation: needsClarity ? unclear[locale] : messages[locale][rx ? 1 : 0],
    nextUsefulAction: ui[rx ? "alignRxHint" : "alignPackHint"]!,
    offerPharmacistHelp:false,
    ...(detectedSubject ? {detectedSubject} : {}),
  }};
}
