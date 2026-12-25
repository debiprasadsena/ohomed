import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      scanMedicine: "Scan medicine",
      uploadPhoto: "Upload photo",
      trySample: "Try a sample",
      cantTell: "I can't tell",
      backHome: "Start over",
      listen: "Listen",
      stopSpeaking: "Stop speaking",
      findPharmacist: "Find nearby pharmacist or doctor",
    },
  },
  hi: {
    translation: {
      scanMedicine: "दवा स्कैन करें",
      uploadPhoto: "फ़ोटो अपलोड करें",
      trySample: "नमूना आज़माएँ",
      cantTell: "मैं नहीं बता सकता",
      backHome: "फिर से शुरू करें",
      listen: "सुनें",
      stopSpeaking: "रोकें",
      findPharmacist: "नज़दीकी फ़ार्मासिस्ट या डॉक्टर खोजें",
    },
  },
  or: {
    translation: {
      scanMedicine: "ଔଷଧ ସ୍କାନ୍ କରନ୍ତୁ",
      uploadPhoto: "ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ",
      trySample: "ନମୁନା ପରୀକ୍ଷା କରନ୍ତୁ",
      cantTell: "ମୁଁ କହିପାରିବି ନାହିଁ",
      backHome: "ପୁଣି ଆରମ୍ଭ କରନ୍ତୁ",
      listen: "ଶୁଣନ୍ତୁ",
      stopSpeaking: "ବନ୍ଦ କରନ୍ତୁ",
      findPharmacist: "ନିକଟସ୍ଥ ଫାର୍ମାସିଷ୍ଟ ବା ଡାକ୍ତର ଖୋଜନ୍ତୁ",
    },
  },
  ml: {
    translation: {
      scanMedicine: "മരുന്ന് സ്കാൻ ചെയ്യുക",
      uploadPhoto: "ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക",
      trySample: "സാമ്പിൾ പരീക്ഷിക്കുക",
      cantTell: "എനിക്ക് പറയാനാകുന്നില്ല",
      backHome: "വീണ്ടും തുടങ്ങുക",
      listen: "കേൾക്കുക",
      stopSpeaking: "നിർത്തുക",
      findPharmacist: "അടുത്തുള്ള ഫാർമസിസ്റ്റിനെ കണ്ടെത്തുക",
    },
  },
  kn: {
    translation: {
      scanMedicine: "ಔಷಧಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
      uploadPhoto: "ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ",
      trySample: "ಮಾದರಿ ಪ್ರಯತ್ನಿಸಿ",
      cantTell: "ನನಗೆ ಹೇಳಲು ಸಾಧ್ಯವಿಲ್ಲ",
      backHome: "ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ",
      listen: "ಕೇಳಿ",
      stopSpeaking: "ನಿಲ್ಲಿಸಿ",
      findPharmacist: "ಹತ್ತಿರದ ಔಷಧಿಕಾರರನ್ನು ಹುಡುಕಿ",
    },
  },
  te: {
    translation: {
      scanMedicine: "మందును స్కాన్ చేయండి",
      uploadPhoto: "ఫోటో అప్‌లోడ్ చేయండి",
      trySample: "నమూనా ప్రయత్నించండి",
      cantTell: "నేను చెప్పలేను",
      backHome: "మళ్లీ ప్రారంభించండి",
      listen: "వినండి",
      stopSpeaking: "నిలిపివేయండి",
      findPharmacist: "సమీప ఫార్మసిస్ట్‌ను కనుగొనండి",
    },
  },
  ta: {
    translation: {
      scanMedicine: "மருந்தை ஸ்கேன் செய்க",
      uploadPhoto: "புகைப்படம் பதிவேற்றவும்",
      trySample: "மாதிரியை முயற்சிக்கவும்",
      cantTell: "என்னால் சொல்ல முடியவில்லை",
      backHome: "மீண்டும் தொடங்கவும்",
      listen: "கேளுங்கள்",
      stopSpeaking: "நிறுத்து",
      findPharmacist: "அருகிலுள்ள மருந்தாளரைக் கண்டறியவும்",
    },
  },
  mr: {
    translation: {
      scanMedicine: "औषध स्कॅन करा",
      uploadPhoto: "फोटो अपलोड करा",
      trySample: "नमुना वापरून पहा",
      cantTell: "मला सांगता येत नाही",
      backHome: "पुन्हा सुरू करा",
      listen: "ऐका",
      stopSpeaking: "बंद करा",
      findPharmacist: "जवळचा फार्मासिस्ट शोधा",
    },
  },
};

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
}

export default i18n;
