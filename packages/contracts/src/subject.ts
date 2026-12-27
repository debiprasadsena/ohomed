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

const detected: Record<LocaleCode, [string,string]> = {
  en:["This looks like a medicine pack.", "This looks like a prescription."],
  hi:["यह दवा का पैक लगता है।","यह डॉक्टर की पर्ची लगती है।"],
  or:["ଏହା ଔଷଧ ପ୍ୟାକେଟ୍ ଭଳି ଲାଗୁଛି।","ଏହା ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପ୍ସନ୍ ଭଳି ଲାଗୁଛି।"],
  ml:["ഇത് മരുന്നിന്റെ പാക്കറ്റ് പോലെ തോന്നുന്നു.","ഇത് കുറിപ്പടി പോലെ തോന്നുന്നു."],
  kn:["ಇದು ಔಷಧದ ಪ್ಯಾಕೆಟ್‌ನಂತಿದೆ.","ಇದು ವೈದ್ಯರ ಚೀಟಿಯಂತಿದೆ."],
  te:["ఇది మందుల ప్యాకెట్‌లా ఉంది.","ఇది డాక్టర్ చీటీలా ఉంది."],
  ta:["இது மருந்துப் பொதி போல் தெரிகிறது.","இது மருந்துச் சீட்டு போல் தெரிகிறது."],
  mr:["हे औषधाचे पाकीट दिसते.","ही डॉक्टरांची चिठ्ठी दिसते."],
  bn:["এটি ওষুধের প্যাকেট মনে হচ্ছে।","এটি ডাক্তারের প্রেসক্রিপশন মনে হচ্ছে।"],
  gu:["આ દવાનું પેકેટ લાગે છે.","આ ડૉક્ટરની ચિઠ્ઠી લાગે છે."],
  pa:["ਇਹ ਦਵਾਈ ਦਾ ਪੈਕਟ ਲੱਗਦਾ ਹੈ।","ਇਹ ਡਾਕਟਰ ਦੀ ਪਰਚੀ ਲੱਗਦੀ ਹੈ।"],
};

// Never interpolate model output into a rejection, including spoken feedback.
export function missingSubject(target: ScanTarget, locale: LocaleCode, scanId: string, revision: number, needsClarity = false, detectedSubject?: ScanTarget): ScanStateResponse {
  const rx = target === "prescription";
  const ui = UI_TRANSLATIONS[locale];
  if (detectedSubject && detectedSubject !== target && !needsClarity) {
    const pack = detectedSubject === "pack";
    return {scanId, revision, status:"unresolved", uncertainty:{
      reasonCode:"wrong_subject", missingOrConflictingField:target, detectedSubject,
      explanation:detected[locale][pack ? 0 : 1],
      nextUsefulAction:locale === "en" ? (pack ? "Switch to Medicine" : "Switch to Prescription")
        : ui[pack ? "storyStepMedicine" : "storyStepPrescription"]!,
      offerPharmacistHelp:false,
    }};
  }
  return {scanId, revision, status:"unresolved", uncertainty:{
    reasonCode:needsClarity ? "unclear_subject" : "wrong_subject", missingOrConflictingField:target,
    explanation: needsClarity ? unclear[locale] : messages[locale][rx ? 1 : 0],
    nextUsefulAction: ui[rx ? "alignRxHint" : "alignPackHint"]!,
    offerPharmacistHelp:false,

  }};
}
