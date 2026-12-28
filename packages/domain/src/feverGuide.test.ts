import { describe, expect, it } from "vitest";
import { adultFeverGuide, isFeverQuestion } from "./feverGuide";
import { REAL_MONOGRAPHS } from "./monographs";

describe("adult fever information", () => {
  it.each(["What medicines are commonly used for fever in adults?",
    "Which medicine is used to reduce a fever?", "Tell me about fever medicines.",
    "What are common medicines for fever?"])("recognizes %s", question => {
    expect(isFeverQuestion(question)).toBe(true);
  });

  it.each(["I have a fever", "What can I take for fever?", "What medicines are used for fever in children?",
    "What medicines are used for fever in adults? I am pregnant", "What is a safe dose for fever?",
    "Is this used for fever?", "What medicines are used for fever in dengue?", "fever",
    "What medicines are used for fever with a stiff neck?"])("excludes %s", question => {
    expect(isFeverQuestion(question)).toBe(false);
  });

  it("exposes only general information from the approved pair", () => {
    const guide = adultFeverGuide();
    expect(guide?.medicines.map(item => item.name)).toEqual(["Paracetamol", "Ibuprofen"]);
    expect(JSON.stringify(guide)).not.toMatch(/mg|directions|duration|tablet|strength|dose\s+\d/i);
  });

  it("withholds the guide when a monograph changes", () => {
    const entry = REAL_MONOGRAPHS["ibuprofen:400mg|tablet"]!;
    const revision = entry.learn.revision;
    try {
      entry.learn.revision = "changed";
      expect(adultFeverGuide()).toBeUndefined();
    } finally { entry.learn.revision = revision; }
  });
});
