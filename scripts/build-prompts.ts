// Run with node --import tsx scripts/build-prompts.ts. Only fixed UI prompts leave the machine.
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { guidance, UI_TRANSLATIONS, type LocaleCode } from "@ohomed/contracts";
import { sarvamClient } from "../apps/api/src/sarvam/client";
process.loadEnvFile?.();
const dir = "apps/client/public/prompts";
mkdirSync(dir, {recursive:true});
const greetings: Record<LocaleCode,string> = {
  en:"Hello! I'm Oho. I'll explain in English.",
  hi:"नमस्ते! मैं ओहो हूँ। मैं आपको हिंदी में समझाऊँगा।",
  or:"ନମସ୍କାର! ମୁଁ ଓହୋ। ମୁଁ ଆପଣଙ୍କୁ ଓଡ଼ିଆରେ ବୁଝାଇବି।",
  ml:"നമസ്കാരം! ഞാൻ ഓഹോ. മലയാളത്തിൽ വിശദീകരിക്കാം.",
  kn:"ನಮಸ್ಕಾರ! ನಾನು ಓಹೋ. ನಿಮಗೆ ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸುತ್ತೇನೆ.",
  te:"నమస్కారం! నేను ఓహో. మీకు తెలుగులో వివరిస్తాను.",
  ta:"வணக்கம்! நான் ஓஹோ. உங்களுக்குத் தமிழில் விளக்குகிறேன்.",
  mr:"नमस्कार! मी ओहो. मी तुम्हाला मराठीत समजावून सांगेन.",
  bn:"নমস্কার! আমি ওহো। আমি আপনাকে বাংলায় বুঝিয়ে বলব।",
  gu:"નમસ્તે! હું ઓહો છું. હું તમને ગુજરાતીમાં સમજાવીશ.",
  pa:"ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਓਹੋ ਹਾਂ। ਮੈਂ ਤੁਹਾਨੂੰ ਪੰਜਾਬੀ ਵਿੱਚ ਸਮਝਾਵਾਂਗਾ।",
};
const tasks = (Object.keys(guidance) as LocaleCode[]).flatMap(locale => {
  const {flip, closer, steady, glare} = guidance[locale];
  const {alignPackHint,alignRxHint} = UI_TRANSLATIONS[locale];
  const hello = greetings[locale];
  return Object.entries(process.argv.includes("--greetings") ? {hello} : {flip, closer, steady, glare, alignPackHint, alignRxHint, hello}).map(([id,text]) =>
    async () => {
      const path = dir + "/" + locale + "-" + id + ".mp3";
      if (existsSync(path)) return;
      try {
        const stream = await sarvamClient.streamSpeech({locale, text: text!, speed:"normal"});
        const bytes = Buffer.from(await new Response(stream).arrayBuffer());
        if (bytes.length < 512) throw new Error("Short clip");
        writeFileSync(path,bytes);
      } catch (error) {
        console.error(path, String(error));
        process.exitCode = 1;
      }
    });
});
async function worker() {
  while (tasks.length) await tasks.shift()!();
}
void Promise.all([worker(),worker(),worker()]);
