import type { LocaleCode } from "./languages";
import type { PrescriptionSection } from "./scans";

export const prescriptionRetry: Record<LocaleCode,string> = {
  en:"I didn’t catch that. Tap a topic below or ask again.",
  hi:"मुझे समझ नहीं आया। नीचे कोई विषय चुनें या फिर से पूछें।",
  or:"ମୁଁ ବୁଝିପାରିଲି ନାହିଁ। ତଳୁ ଏକ ବିଷୟ ବାଛନ୍ତୁ କିମ୍ବା ପୁଣି ପଚାରନ୍ତୁ।",
  ml:"മനസ്സിലായില്ല. താഴെ ഒരു വിഷയം തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ വീണ്ടും ചോദിക്കുക.",
  kn:"ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ಕೆಳಗೆ ವಿಷಯ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಮತ್ತೆ ಕೇಳಿ.",
  te:"నాకు అర్థం కాలేదు. కింద ఒక అంశాన్ని ఎంచుకోండి లేదా మళ్లీ అడగండి.",
  ta:"புரியவில்லை. கீழே ஒரு தலைப்பைத் தேர்ந்தெடுங்கள் அல்லது மீண்டும் கேளுங்கள்.",
  mr:"मला समजले नाही. खाली विषय निवडा किंवा पुन्हा विचारा.",
  bn:"বুঝতে পারিনি। নীচে একটি বিষয় বাছুন বা আবার জিজ্ঞাসা করুন।",
  gu:"મને સમજાયું નહીં. નીચે વિષય પસંદ કરો અથવા ફરી પૂછો.",
  pa:"ਮੈਨੂੰ ਸਮਝ ਨਹੀਂ ਆਇਆ। ਹੇਠਾਂ ਵਿਸ਼ਾ ਚੁਣੋ ਜਾਂ ਦੁਬਾਰਾ ਪੁੱਛੋ।",
};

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

// Localize only fixed framing and complete, recognizable phrases. Keep the
// original scan available verbatim, including all numbers and abbreviations.
type Words = [intro:string, rest:string, fasting:string, beforeFood:string, afterFood:string,
  afterDinner:string, morning:string, night:string, followUp:string, check:string];
const words:Record<Exclude<LocaleCode,"en">,Words> = {
  or:["ଆପଣଙ୍କ ପର୍ଚ୍ଚାରେ ଏହା ଲେଖା ଅଛି।","ବିଶ୍ରାମ","ଖାଲି ପେଟରେ","ଖାଇବା ପୂର୍ବରୁ","ଖାଇବା ପରେ","ରାତି ଖାଇବା ପରେ","ସକାଳେ","ରାତିରେ","ପୁଣି ଦେଖାନ୍ତୁ","ମୂଳ ପର୍ଚ୍ଚା ସହ ମିଳାଇ ଦେଖନ୍ତୁ।"],
  hi:["आपके पर्चे में यह लिखा है।","आराम","खाली पेट","खाने से पहले","खाने के बाद","रात के खाने के बाद","सुबह","रात को","दोबारा दिखाएँ","मूल पर्चे से मिलाकर देखें।"],
  ml:["നിങ്ങളുടെ കുറിപ്പടിയിൽ ഇങ്ങനെ എഴുതിയിട്ടുണ്ട്.","വിശ്രമം","ഒഴിഞ്ഞ വയറ്റിൽ","ഭക്ഷണത്തിന് മുമ്പ്","ഭക്ഷണത്തിന് ശേഷം","അത്താഴത്തിന് ശേഷം","രാവിലെ","രാത്രിയിൽ","വീണ്ടും കാണിക്കുക","അസൽ കുറിപ്പടിയുമായി ഒത്തുനോക്കുക."],
  kn:["ನಿಮ್ಮ ಚೀಟಿಯಲ್ಲಿ ಹೀಗೆ ಬರೆದಿದೆ.","ವಿಶ್ರಾಂತಿ","ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ","ಊಟದ ಮೊದಲು","ಊಟದ ನಂತರ","ರಾತ್ರಿ ಊಟದ ನಂತರ","ಬೆಳಿಗ್ಗೆ","ರಾತ್ರಿ","ಮತ್ತೆ ತೋರಿಸಿ","ಮೂಲ ಚೀಟಿಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ."],
  te:["మీ చీటీలో ఇలా ఉంది.","విశ్రాంతి","ఖాళీ కడుపుతో","భోజనానికి ముందు","భోజనం తర్వాత","రాత్రి భోజనం తర్వాత","ఉదయం","రాత్రి","మళ్లీ చూపించండి","అసలు చీటీతో పోల్చి చూడండి."],
  ta:["உங்கள் மருந்துச் சீட்டில் இவ்வாறு உள்ளது.","ஓய்வு","வெறும் வயிற்றில்","உணவுக்கு முன்","உணவுக்குப் பின்","இரவு உணவுக்குப் பின்","காலையில்","இரவில்","மீண்டும் சந்திக்கவும்","அசல் சீட்டுடன் ஒப்பிடவும்."],
  mr:["तुमच्या चिठ्ठीत असे लिहिले आहे.","विश्रांती","रिकाम्या पोटी","जेवणापूर्वी","जेवणानंतर","रात्रीच्या जेवणानंतर","सकाळी","रात्री","पुन्हा दाखवा","मूळ चिठ्ठीशी तपासा."],
  bn:["আপনার প্রেসক্রিপশনে এটি লেখা আছে।","বিশ্রাম","খালি পেটে","খাওয়ার আগে","খাওয়ার পরে","রাতের খাবারের পরে","সকালে","রাতে","আবার দেখান","মূল প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।"],
  gu:["તમારી ચિઠ્ઠીમાં આ લખ્યું છે.","આરામ","ખાલી પેટે","જમ્યા પહેલાં","જમ્યા પછી","રાત્રે જમ્યા પછી","સવારે","રાત્રે","ફરી બતાવો","મૂળ ચિઠ્ઠી સાથે સરખાવો."],
  pa:["ਤੁਹਾਡੀ ਪਰਚੀ ਉੱਤੇ ਇਹ ਲਿਖਿਆ ਹੈ।","ਆਰਾਮ","ਖਾਲੀ ਪੇਟ","ਖਾਣ ਤੋਂ ਪਹਿਲਾਂ","ਖਾਣ ਤੋਂ ਬਾਅਦ","ਰਾਤ ਦੇ ਖਾਣੇ ਤੋਂ ਬਾਅਦ","ਸਵੇਰੇ","ਰਾਤ ਨੂੰ","ਦੁਬਾਰਾ ਦਿਖਾਓ","ਅਸਲ ਪਰਚੀ ਨਾਲ ਮਿਲਾਓ।"],
};

export function prescriptionNarration(locale:LocaleCode,kind:PrescriptionSection["kind"],lines:string[],full=false) {
  const title = prescriptionHeading(locale,kind);
  if (locale==="en") return [title,...lines].join("\n");
  const [intro,rest,fasting,before,after,dinner,morning,night,follow,check] = words[locale];
  const phrases = new Map([
    ["before food",before],["before meals",before],["after food",after],
    ["after meals",after],["after dinner",dinner],["in the morning",morning],["at night",night],
  ]);
  const localized = lines.map(line=>{
    const key=line.trim().replace(/\.$/,"").toLowerCase();
    if (kind==="care" && key==="rest") return rest;
    if (kind==="care" && /^follow[ -]up$/.test(key)) return follow;
    if (kind==="test") return key==="fasting" ? fasting : line;
    if (/\b(?:if|unless|avoid|never|except|not|stop|hold|skip|only|without)\b/i.test(line)) return line;
    return line.replace(/\b(before food|before meals|after food|after meals|after dinner|in the morning|at night)(?=\.?$)/i,
      match=>phrases.get(match.toLowerCase()) ?? match);
  });
  return full ? [title,...localized].join("\n") : [intro,title,...localized,check].join("\n");
}
