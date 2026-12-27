import type { LocaleCode } from "./languages";
import type { UncertaintyPanel } from "./scans";

// Keep the printed name literal in both the heading and narration.
const messages: Record<LocaleCode, [string, string, string]> = {
  en: ["I read “{name}” on the label.", "I don’t have verified information about this medicine yet.", "Before taking it, show the pack to a pharmacist."],
  ml: ["ലേബലിൽ ഞാൻ വായിച്ചത് “{name}” എന്നാണ്.", "ഈ മരുന്നിനെക്കുറിച്ചുള്ള സ്ഥിരീകരിച്ച വിവരങ്ങൾ ഇപ്പോൾ എന്റെ പക്കലില്ല.", "മരുന്ന് കഴിക്കുന്നതിന് മുമ്പ് പാക്കറ്റ് ഫാർമസിസ്റ്റിനെ കാണിക്കൂ."],
  hi: ["मुझे लेबल पर “{name}” लिखा दिखा।", "मेरे पास अभी इस दवा की पक्की जानकारी नहीं है।", "दवा लेने से पहले पैक किसी फार्मासिस्ट को दिखाएँ।"],
  or: ["ମୁଁ ଲେବେଲରେ “{name}” ପଢ଼ିଲି।", "ଏହି ଔଷଧ ବିଷୟରେ ମୋ ପାଖରେ ଏବେ ଯାଞ୍ଚ ହୋଇଥିବା ତଥ୍ୟ ନାହିଁ।", "ଔଷଧ ନେବା ପୂର୍ବରୁ ପ୍ୟାକେଟ୍‌ଟି ଫାର୍ମାସିଷ୍ଟଙ୍କୁ ଦେଖାନ୍ତୁ।"],
  kn: ["ನಾನು ಲೇಬಲ್‌ನಲ್ಲಿ “{name}” ಎಂದು ಓದಿದೆ.", "ಈ ಔಷಧದ ಬಗ್ಗೆ ನನ್ನ ಬಳಿ ಇನ್ನೂ ದೃಢೀಕರಿಸಿದ ಮಾಹಿತಿ ಇಲ್ಲ.", "ಔಷಧ ತೆಗೆದುಕೊಳ್ಳುವ ಮೊದಲು ಪ್ಯಾಕ್ ಅನ್ನು ಫಾರ್ಮಸಿಸ್ಟ್‌ಗೆ ತೋರಿಸಿ."],
  te: ["లేబుల్‌పై “{name}” అని చదివాను.", "ఈ మందు గురించి నా దగ్గర ఇంకా ధృవీకరించిన సమాచారం లేదు.", "మందు తీసుకునే ముందు ప్యాక్‌ను ఫార్మసిస్ట్‌కు చూపించండి."],
  ta: ["லேபிளில் “{name}” என்று படித்தேன்.", "இந்த மருந்தைப் பற்றிய சரிபார்க்கப்பட்ட தகவல் இன்னும் என்னிடம் இல்லை.", "மருந்தை எடுத்துக்கொள்ளும் முன் பொட்டலத்தை மருந்தாளரிடம் காட்டுங்கள்."],
  mr: ["मला लेबलवर “{name}” असे लिहिलेले दिसले.", "या औषधाबद्दल माझ्याकडे अजून पडताळलेली माहिती नाही.", "औषध घेण्यापूर्वी पॅक फार्मासिस्टला दाखवा."],
  bn: ["আমি লেবেলে “{name}” পড়েছি।", "এই ওষুধ সম্পর্কে আমার কাছে এখনও যাচাই করা তথ্য নেই।", "ওষুধ নেওয়ার আগে প্যাকেটটি ফার্মাসিস্টকে দেখান।"],
  gu: ["મેં લેબલ પર “{name}” વાંચ્યું.", "આ દવા વિશે મારી પાસે હજી ચકાસેલી માહિતી નથી.", "દવા લેતાં પહેલાં પેકેટ ફાર્માસિસ્ટને બતાવો."],
  pa: ["ਮੈਂ ਲੇਬਲ ਉੱਤੇ “{name}” ਪੜ੍ਹਿਆ।", "ਮੇਰੇ ਕੋਲ ਇਸ ਦਵਾਈ ਬਾਰੇ ਅਜੇ ਤਸਦੀਕ ਕੀਤੀ ਜਾਣਕਾਰੀ ਨਹੀਂ ਹੈ।", "ਦਵਾਈ ਲੈਣ ਤੋਂ ਪਹਿਲਾਂ ਪੈਕ ਫਾਰਮਾਸਿਸਟ ਨੂੰ ਦਿਖਾਓ।"],
};

export function unlistedLabel(locale: LocaleCode, labelName: string): UncertaintyPanel {
  const [title, explanation, nextUsefulAction] = messages[locale];
  return {
    reasonCode: "missing_source", labelName, heading: title.replace("{name}", labelName),
    explanation, nextUsefulAction, offerPharmacistHelp: true,
    missingOrConflictingField: "Verified catalogue entry",
  };
}
