import type { LocaleCode } from "./languages";
import type { UncertaintyPanel } from "./scans";
import { unlistedLabel } from "./unlisted";

export const noMoreViews: Record<LocaleCode,string> = {
  en:"That’s all I have", ml:"എന്റെ കൈയിൽ ഇത്രയേ ഉള്ളൂ", hi:"मेरे पास बस इतना ही है",
  or:"ମୋ ପାଖରେ ଏତିକି ଅଛି", kn:"ನನ್ನ ಬಳಿ ಇಷ್ಟೇ ಇದೆ", te:"నా దగ్గర ఇంతే ఉంది",
  ta:"என்னிடம் இவ்வளவுதான் உள்ளது", mr:"माझ्याकडे एवढेच आहे", bn:"আমার কাছে এটুকুই আছে",
  gu:"મારી પાસે આટલું જ છે", pa:"ਮੇਰੇ ਕੋਲ ਬੱਸ ਇੰਨਾ ਹੀ ਹੈ",
};

function copy(name: string, composition: string, partial: string, loose: string, save: string, download: string, clear: string) {
  return { name, composition, partial, loose, save, download, clear };
}

export const stripText: Record<LocaleCode, ReturnType<typeof copy>> = {
  en: copy("Show the full name on this strip or its box.", "Show the ingredients and their strengths on this pack.", "I can only read part of the label. I can’t identify this medicine.", "I can’t identify a loose tablet. Please show its original pack.", "Save this name on this device for review", "Download saved names", "Clear saved names"),
  ml: copy("സ്ട്രിപ്പിലോ പെട്ടിയിലോ ഉള്ള മുഴുവൻ പേരും കാണിക്കൂ.", "പാക്കറ്റിലെ ചേരുവകളും അവയുടെ അളവും കാണിക്കൂ.", "ലേബലിന്റെ ഒരു ഭാഗം മാത്രമേ വായിക്കാൻ കഴിയുന്നുള്ളൂ. മരുന്ന് തിരിച്ചറിയാനായില്ല.", "ഒറ്റ ഗുളിക തിരിച്ചറിയാനാവില്ല. അതിന്റെ പാക്കറ്റ് കാണിക്കൂ.", "പരിശോധനയ്ക്കായി ഈ പേര് ഈ ഉപകരണത്തിൽ സൂക്ഷിക്കുക", "പേരുകൾ ഡൗൺലോഡ് ചെയ്യുക", "പേരുകൾ മായ്ക്കുക"),
  hi: copy("स्ट्रिप या डिब्बे पर पूरा नाम दिखाएँ।", "पैक पर दवा के घटक और उनकी मात्रा दिखाएँ।", "लेबल का कुछ हिस्सा ही पढ़ पाई। दवा की पहचान नहीं हो सकी।", "खुली गोली की पहचान नहीं हो सकती। उसका असली पैक दिखाएँ।", "जाँच के लिए नाम इसी डिवाइस पर सहेजें", "नाम डाउनलोड करें", "नाम मिटाएँ"),
  or: copy("ଷ୍ଟ୍ରିପ୍ କିମ୍ବା ବାକ୍ସରେ ପୂରା ନାମ ଦେଖାନ୍ତୁ।", "ପ୍ୟାକେଟରେ ଉପାଦାନ ଓ ସେଗୁଡ଼ିକର ପରିମାଣ ଦେଖାନ୍ତୁ।", "ଲେବେଲର କିଛି ଅଂଶ ପଢ଼ିପାରିଲି। ଔଷଧ ଚିହ୍ନିପାରିଲି ନାହିଁ।", "ଖୋଲା ବଟିକା ଚିହ୍ନିପାରିବି ନାହିଁ। ମୂଳ ପ୍ୟାକେଟ ଦେଖାନ୍ତୁ।", "ଯାଞ୍ଚ ପାଇଁ ଏହି ଡିଭାଇସରେ ନାମ ରଖନ୍ତୁ", "ନାମ ଡାଉନଲୋଡ୍ କରନ୍ତୁ", "ନାମ ଲିଭାନ୍ତୁ"),
  kn: copy("ಸ್ಟ್ರಿಪ್ ಅಥವಾ ಪೆಟ್ಟಿಗೆಯ ಮೇಲಿನ ಪೂರ್ಣ ಹೆಸರು ತೋರಿಸಿ.", "ಪ್ಯಾಕ್‌ನಲ್ಲಿರುವ ಘಟಕಗಳು ಮತ್ತು ಅವುಗಳ ಪ್ರಮಾಣವನ್ನು ತೋರಿಸಿ.", "ಲೇಬಲ್‌ನ ಒಂದು ಭಾಗ ಮಾತ್ರ ಓದಿದೆ. ಔಷಧ ಗುರುತಿಸಲು ಆಗಲಿಲ್ಲ.", "ಬಿಡಿ ಮಾತ್ರೆಯನ್ನು ಗುರುತಿಸಲು ಆಗುವುದಿಲ್ಲ. ಮೂಲ ಪ್ಯಾಕ್ ತೋರಿಸಿ.", "ಪರಿಶೀಲನೆಗೆ ಈ ಸಾಧನದಲ್ಲಿ ಹೆಸರು ಉಳಿಸಿ", "ಹೆಸರುಗಳನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ", "ಹೆಸರುಗಳನ್ನು ಅಳಿಸಿ"),
  te: copy("స్ట్రిప్ లేదా పెట్టెపై పూర్తి పేరు చూపించండి.", "ప్యాక్‌పై పదార్థాలు, వాటి పరిమాణాలు చూపించండి.", "లేబుల్‌లో కొంత భాగమే చదవగలిగాను. మందును గుర్తించలేకపోయాను.", "విడిగా ఉన్న మాత్రను గుర్తించలేను. అసలు ప్యాక్ చూపించండి.", "సమీక్ష కోసం ఈ పరికరంలో పేరు దాచండి", "పేర్లు డౌన్‌లోడ్ చేయండి", "పేర్లు తొలగించండి"),
  ta: copy("அட்டையில் அல்லது பெட்டியில் உள்ள முழுப் பெயரைக் காட்டுங்கள்.", "பொட்டலத்தில் உள்ள மூலப்பொருட்களையும் அளவுகளையும் காட்டுங்கள்.", "லேபிளின் ஒரு பகுதியை மட்டுமே படிக்க முடிந்தது. மருந்தை அடையாளம் காண முடியவில்லை.", "தனி மாத்திரையை அடையாளம் காண முடியாது. அதன் பொட்டலத்தைக் காட்டுங்கள்.", "சரிபார்க்க இந்தச் சாதனத்தில் பெயரைச் சேமிக்கவும்", "பெயர்களைப் பதிவிறக்கவும்", "பெயர்களை அழிக்கவும்"),
  mr: copy("पट्टीवर किंवा डब्यावर पूर्ण नाव दाखवा.", "पॅकवरील घटक आणि त्यांचे प्रमाण दाखवा.", "लेबलचा काही भागच वाचता आला. औषध ओळखता आले नाही.", "सुटी गोळी ओळखता येत नाही. मूळ पॅक दाखवा.", "तपासणीसाठी नाव या उपकरणावर जतन करा", "नावे डाउनलोड करा", "नावे हटवा"),
  bn: copy("স্ট্রিপ বা বাক্সে পুরো নামটি দেখান।", "প্যাকেটে উপাদান ও সেগুলোর পরিমাণ দেখান।", "লেবেলের কিছু অংশ পড়তে পেরেছি। ওষুধটি চিনতে পারিনি।", "খোলা ট্যাবলেট চিনতে পারি না। আসল প্যাকেট দেখান।", "যাচাইয়ের জন্য এই ডিভাইসে নাম রাখুন", "নাম ডাউনলোড করুন", "নাম মুছুন"),
  gu: copy("સ્ટ્રિપ અથવા બોક્સ પર પૂરું નામ બતાવો.", "પેકેટ પર ઘટકો અને તેમનું પ્રમાણ બતાવો.", "લેબલનો થોડો ભાગ જ વાંચી શકી. દવા ઓળખી શકી નથી.", "છૂટી ગોળી ઓળખી શકાતી નથી. મૂળ પેકેટ બતાવો.", "ચકાસણી માટે આ ઉપકરણ પર નામ સાચવો", "નામ ડાઉનલોડ કરો", "નામ ભૂંસો"),
  pa: copy("ਪੱਤੇ ਜਾਂ ਡੱਬੇ ਉੱਤੇ ਪੂਰਾ ਨਾਂ ਦਿਖਾਓ।", "ਪੈਕ ਉੱਤੇ ਸਮੱਗਰੀ ਅਤੇ ਮਾਤਰਾ ਦਿਖਾਓ।", "ਲੇਬਲ ਦਾ ਕੁਝ ਹਿੱਸਾ ਹੀ ਪੜ੍ਹ ਸਕੀ। ਦਵਾਈ ਪਛਾਣ ਨਹੀਂ ਸਕੀ।", "ਖੁੱਲ੍ਹੀ ਗੋਲੀ ਦੀ ਪਛਾਣ ਨਹੀਂ ਹੋ ਸਕਦੀ। ਅਸਲੀ ਪੈਕ ਦਿਖਾਓ।", "ਜਾਂਚ ਲਈ ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਨਾਂ ਰੱਖੋ", "ਨਾਂ ਡਾਊਨਲੋਡ ਕਰੋ", "ਨਾਂ ਮਿਟਾਓ"),
};

// Lead with uncertainty so even interrupted audio does not sound like a confirmed product.
export function speakUncertainty(message: UncertaintyPanel) {
  const lines = message.stripIssue ? [message.explanation, message.heading] : [message.heading, message.explanation];
  return [...lines, message.nextUsefulAction].filter(Boolean).join(" ");
}

export function stripHelp(locale: LocaleCode, kind: "partial" | "loose", printed?: string): UncertaintyPanel {
  return {
    reasonCode: "insufficient_evidence", stripIssue: kind, printed,
    heading: printed ? "“" + printed + "”" : undefined,
    explanation: stripText[locale][kind],
    nextUsefulAction: unlistedLabel(locale, "").nextUsefulAction,
    offerPharmacistHelp: true, missingOrConflictingField: "Printed medicine label",
  };
}
