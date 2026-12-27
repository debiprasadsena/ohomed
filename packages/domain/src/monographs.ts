import type { LearnPanel, NonPrescriptionPanel } from "@ohomed/contracts";

export interface MonographIngredient {
  name: string;
  strength: string;
}

export interface MonographEntry {
  key: string;
  genericIngredients: MonographIngredient[];
  expectedStrength: string;
  expectedFormulation: string;
  symptomTags: string[];
  learn: LearnPanel;
  nonPrescription: NonPrescriptionPanel;
}

/**
 * Builds a canonical monograph key from ingredients and dosage form,
 * e.g. "paracetamol:650mg|tablet" or "amoxicillin:500mg+clavulanic-acid:125mg|tablet".
 */
export function buildMonographKey(
  ingredients: MonographIngredient[],
  formulation: string
): string {
  const ingPart = ingredients
    .map((g) => {
      const nameNorm = g.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const strNorm = g.strength.toLowerCase().replace(/\s+/g, "");
      return `${nameNorm}:${strNorm}`;
    })
    .sort()
    .join("+");
  const formNorm = formulation.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return `${ingPart}|${formNorm}`;
}

export const REAL_MONOGRAPHS: Record<string, MonographEntry> = {
  "paracetamol:650mg|tablet": {
    "key": "paracetamol:650mg|tablet",
    "genericIngredients": [
      {
        "name": "Paracetamol",
        "strength": "650 mg"
      }
    ],
    "expectedStrength": "650 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "fever",
      "bukhar",
      "temperature",
      "headache",
      "sir dard",
      "body ache",
      "pain",
      "dard"
    ],
    "learn": {
      "commonUses": [
        "Relief of fever, headache, body ache, and mild to moderate pain."
      ],
      "precautions": [
        "Do not take with any other medicine containing paracetamol.",
        "Consult a doctor before use if you have liver disease or drink alcohol regularly."
      ],
      "sideEffects": [
        "Usually well tolerated; rare nausea or skin rash."
      ],
      "sourceReference": "Indian Pharmacopoeia / CDSCO Paracetamol 650 mg Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet every 6 to 8 hours if needed after food. Do not exceed 4 tablets in 24 hours.",
      "durationLimit": "Do not use for more than 3 days for fever without consulting a doctor.",
      "sourceReference": "CDSCO Standard OTC Guidance"
    }
  },
  "paracetamol:500mg|tablet": {
    "key": "paracetamol:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Paracetamol",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "fever",
      "bukhar",
      "temperature",
      "headache",
      "sir dard",
      "body ache",
      "cold",
      "pain",
      "dard"
    ],
    "learn": {
      "commonUses": [
        "Fever reduction and relief from headache, toothache, or mild pain."
      ],
      "precautions": [
        "Avoid combining with other paracetamol-containing cold or pain medicines.",
        "Ask a doctor if you have liver or kidney problems."
      ],
      "sideEffects": [
        "Rare allergic skin reaction or stomach discomfort."
      ],
      "sourceReference": "CDSCO Paracetamol 500 mg Reviewed Label",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 to 2 tablets every 6 hours as needed. Do not exceed 4000 mg in 24 hours.",
      "durationLimit": "Consult a doctor if fever lasts longer than 3 days.",
      "sourceReference": "CDSCO Standard OTC Guidance"
    }
  },
  "ibuprofen:400mg+paracetamol:325mg|tablet": {
    "key": "ibuprofen:400mg+paracetamol:325mg|tablet",
    "genericIngredients": [
      {
        "name": "Ibuprofen",
        "strength": "400 mg"
      },
      {
        "name": "Paracetamol",
        "strength": "325 mg"
      }
    ],
    "expectedStrength": "400 mg / 325 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "fever",
      "bukhar",
      "pain",
      "dard",
      "ache",
      "tooth",
      "joint",
      "back",
      "sprain",
      "muscle",
      "swelling",
      "soojan",
      "inflam"
    ],
    "learn": {
      "commonUses": [
        "Short-term relief of toothache, joint pain, muscle ache, and fever."
      ],
      "precautions": [
        "Always take after food or milk to protect your stomach.",
        "Avoid if you have stomach ulcers, kidney disease, or are in late pregnancy."
      ],
      "sideEffects": [
        "Acidity, heartburn, nausea, or mild stomach upset."
      ],
      "sourceReference": "CDSCO Ibuprofen + Paracetamol Fixed Dose Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet after a meal, up to 3 times a day if needed.",
      "durationLimit": "Use the lowest effective dose for the shortest duration, not over 3 days without advice.",
      "sourceReference": "CDSCO Standard Analgesic Guidance"
    }
  },
  "pantoprazole:40mg|tablet": {
    "key": "pantoprazole:40mg|tablet",
    "genericIngredients": [
      {
        "name": "Pantoprazole",
        "strength": "40 mg"
      }
    ],
    "expectedStrength": "40 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "gastric",
      "ulcer",
      "reflux",
      "bloat"
    ],
    "learn": {
      "commonUses": [
        "Reduces stomach acid for acidity, heartburn, and acid reflux."
      ],
      "precautions": [
        "Swallow the tablet whole; do not crush or chew.",
        "Usually taken on an empty stomach 30 to 60 minutes before breakfast."
      ],
      "sideEffects": [
        "Mild headache, gas, or stomach discomfort."
      ],
      "sourceReference": "CDSCO Pantoprazole 40 mg Monograph",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "domperidone:30mg+pantoprazole:40mg|capsule": {
    "key": "domperidone:30mg+pantoprazole:40mg|capsule",
    "genericIngredients": [
      {
        "name": "Pantoprazole",
        "strength": "40 mg"
      },
      {
        "name": "Domperidone",
        "strength": "30 mg"
      }
    ],
    "expectedStrength": "40 mg / 30 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "gastric",
      "ulcer",
      "reflux",
      "bloat",
      "nausea",
      "vomit"
    ],
    "learn": {
      "commonUses": [
        "Acidity, acid reflux, bloating, and nausea when prescribed."
      ],
      "precautions": [
        "Prescription medicine. Take whole on an empty stomach before breakfast as advised.",
        "Tell your doctor if you have heart rhythm conditions."
      ],
      "sideEffects": [
        "Dry mouth, mild headache, or dizziness."
      ],
      "sourceReference": "CDSCO Pantoprazole + Domperidone Monograph",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "azithromycin:500mg|tablet": {
    "key": "azithromycin:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Azithromycin",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "infection",
      "throat",
      "tonsil",
      "bacterial",
      "ear",
      "chest"
    ],
    "learn": {
      "commonUses": [
        "Antibiotic prescribed for bacterial respiratory, throat, or skin infections."
      ],
      "precautions": [
        "Schedule H prescription antibiotic — only take when prescribed by a doctor.",
        "Complete the full prescribed course even if you feel better early."
      ],
      "sideEffects": [
        "Loose stools, mild stomach cramps, or nausea."
      ],
      "sourceReference": "CDSCO Azithromycin 500 mg Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "amoxicillin:500mg+clavulanic-acid:125mg|tablet": {
    "key": "amoxicillin:500mg+clavulanic-acid:125mg|tablet",
    "genericIngredients": [
      {
        "name": "Amoxicillin",
        "strength": "500 mg"
      },
      {
        "name": "Clavulanic Acid",
        "strength": "125 mg"
      }
    ],
    "expectedStrength": "625 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "infection",
      "throat",
      "tonsil",
      "bacterial",
      "ear",
      "urinary",
      "chest"
    ],
    "learn": {
      "commonUses": [
        "Antibiotic prescribed for bacterial ear, sinus, chest, or urinary infections."
      ],
      "precautions": [
        "Do not take if you have a known allergy to penicillin antibiotics.",
        "Take at the start of a meal and finish the full prescribed course."
      ],
      "sideEffects": [
        "Mild diarrhea, nausea, or indigestion."
      ],
      "sourceReference": "CDSCO Amoxicillin + Clavulanic Acid Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "fexofenadine:120mg|tablet": {
    "key": "fexofenadine:120mg|tablet",
    "genericIngredients": [
      {
        "name": "Fexofenadine",
        "strength": "120 mg"
      }
    ],
    "expectedStrength": "120 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "allergy",
      "sneeze",
      "runny",
      "itch",
      "khujli",
      "rash",
      "hives",
      "zukam",
      "nose"
    ],
    "learn": {
      "commonUses": [
        "Non-drowsy relief from sneezing, runny nose, itchy eyes, and skin allergies."
      ],
      "precautions": [
        "Take with plain water; avoid taking with fruit juices like orange or apple juice as they reduce absorption."
      ],
      "sideEffects": [
        "Usually non-drowsy; occasional mild headache."
      ],
      "sourceReference": "CDSCO Fexofenadine 120 mg Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily with water.",
      "durationLimit": "Consult a doctor if allergy symptoms persist beyond 7 days.",
      "sourceReference": "CDSCO Standard Antihistamine Guidance"
    }
  },
  "levocetirizine:5mg+montelukast:10mg|tablet": {
    "key": "levocetirizine:5mg+montelukast:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Montelukast",
        "strength": "10 mg"
      },
      {
        "name": "Levocetirizine",
        "strength": "5 mg"
      }
    ],
    "expectedStrength": "10 mg / 5 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "allergy",
      "sneeze",
      "runny",
      "itch",
      "khujli",
      "zukam",
      "nose",
      "blocked",
      "sinus",
      "asthma"
    ],
    "learn": {
      "commonUses": [
        "Allergic rhinitis, sneezing, blocked nose, and seasonal allergies."
      ],
      "precautions": [
        "May cause mild drowsiness; be careful while driving or operating machinery.",
        "Usually taken once daily in the evening as prescribed."
      ],
      "sideEffects": [
        "Sleepiness, dry mouth, or mild fatigue."
      ],
      "sourceReference": "CDSCO Montelukast + Levocetirizine Monograph",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "cetirizine:10mg|tablet": {
    "key": "cetirizine:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Cetirizine",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "allergy",
      "sneeze",
      "runny",
      "itch",
      "khujli",
      "rash",
      "hives",
      "zukam",
      "nose",
      "blocked",
      "cold"
    ],
    "learn": {
      "commonUses": [
        "Relief from sneezing, itching, hives, and watery eyes."
      ],
      "precautions": [
        "Can cause drowsiness in some people; avoid alcohol and use caution while driving."
      ],
      "sideEffects": [
        "Sleepiness, dry mouth, or mild tiredness."
      ],
      "sourceReference": "CDSCO Cetirizine 10 mg Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily, preferably in the evening.",
      "durationLimit": "Check with a doctor if symptoms continue beyond 7 days.",
      "sourceReference": "CDSCO Standard Antihistamine Guidance"
    }
  },
  "metformin:500mg|tablet": {
    "key": "metformin:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Metformin",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "sugar",
      "diabetes",
      "glucose",
      "diabetic"
    ],
    "learn": {
      "commonUses": [
        "Blood sugar control in Type 2 diabetes as prescribed by a doctor."
      ],
      "precautions": [
        "Prescription diabetes medicine. Take with or immediately after meals.",
        "Do not change your dose without consulting your doctor."
      ],
      "sideEffects": [
        "Mild stomach upset or nausea during early use."
      ],
      "sourceReference": "CDSCO Metformin 500 mg Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "metformin:850mg|tablet": {
    "key": "metformin:850mg|tablet",
    "genericIngredients": [
      {
        "name": "Metformin",
        "strength": "850 mg"
      }
    ],
    "expectedStrength": "850 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "sugar",
      "diabetes",
      "glucose",
      "diabetic"
    ],
    "learn": {
      "commonUses": [
        "Higher-strength Metformin prescribed for Type 2 diabetes management."
      ],
      "precautions": [
        "Prescription medicine. Verify carefully whether your prescription says 500 mg or 850 mg.",
        "Take with meals as directed by your doctor."
      ],
      "sideEffects": [
        "Nausea, loose stools, or metallic taste."
      ],
      "sourceReference": "CDSCO Metformin 850 mg Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "telmisartan:40mg|tablet": {
    "key": "telmisartan:40mg|tablet",
    "genericIngredients": [
      {
        "name": "Telmisartan",
        "strength": "40 mg"
      }
    ],
    "expectedStrength": "40 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "bp",
      "blood pressure",
      "hypertension"
    ],
    "learn": {
      "commonUses": [
        "High blood pressure management as prescribed by a doctor."
      ],
      "precautions": [
        "Prescription medicine. Take at the same time every day and do not stop suddenly.",
        "Avoid during pregnancy."
      ],
      "sideEffects": [
        "Occasional mild dizziness when standing up quickly."
      ],
      "sourceReference": "CDSCO Telmisartan 40 mg Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "elemental-calcium:500mg+vitamin-d3:250iu|tablet": {
    "key": "elemental-calcium:500mg+vitamin-d3:250iu|tablet",
    "genericIngredients": [
      {
        "name": "Elemental Calcium",
        "strength": "500 mg"
      },
      {
        "name": "Vitamin D3",
        "strength": "250 IU"
      }
    ],
    "expectedStrength": "500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "calcium",
      "bone",
      "vitamin",
      "weakness",
      "joint strength"
    ],
    "learn": {
      "commonUses": [
        "Calcium and Vitamin D3 supplement for bone health."
      ],
      "precautions": [
        "Take after food for better absorption; keep a 2-hour gap from iron tablets or thyroid medicines."
      ],
      "sideEffects": [
        "Occasional mild constipation or bloating."
      ],
      "sourceReference": "CDSCO Calcium + Vitamin D3 Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily after a meal.",
      "durationLimit": "Use as advised for dietary supplementation.",
      "sourceReference": "CDSCO Supplement Guidance"
    }
  },
  "aceclofenac:100mg+paracetamol:325mg|tablet": {
    "key": "aceclofenac:100mg+paracetamol:325mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "100 mg"
      },
      {
        "name": "Paracetamol",
        "strength": "325 mg"
      }
    ],
    "expectedStrength": "100 mg / 325 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "ache",
      "tooth",
      "joint",
      "back",
      "sprain",
      "muscle",
      "swelling",
      "soojan",
      "inflam"
    ],
    "learn": {
      "commonUses": [
        "Pain and inflammation relief in joint pain, toothache, backache, or sprains."
      ],
      "precautions": [
        "Prescription painkiller. Always take after food to protect your stomach.",
        "Do not combine with other paracetamol or NSAID painkillers."
      ],
      "sideEffects": [
        "Acidity, stomach discomfort, or mild dizziness."
      ],
      "sourceReference": "CDSCO Aceclofenac + Paracetamol Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "aceclofenac:100mg+paracetamol:325mg+serratiopeptidase:15mg|tablet": {
    "key": "aceclofenac:100mg+paracetamol:325mg+serratiopeptidase:15mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "100 mg"
      },
      {
        "name": "Paracetamol",
        "strength": "325 mg"
      },
      {
        "name": "Serratiopeptidase",
        "strength": "15 mg"
      }
    ],
    "expectedStrength": "100 mg / 325 mg / 15 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "ache",
      "tooth",
      "joint",
      "back",
      "sprain",
      "muscle",
      "swelling",
      "soojan",
      "inflam"
    ],
    "learn": {
      "commonUses": [
        "Pain and swelling relief after dental work, injury, or joint inflammation."
      ],
      "precautions": [
        "Prescription medicine. Take after meals; avoid if you have stomach ulcers or kidney disease.",
        "Do not take with other paracetamol medicines."
      ],
      "sideEffects": [
        "Acidity, nausea, or mild gastric irritation."
      ],
      "sourceReference": "CDSCO Aceclofenac + Paracetamol + Serratiopeptidase Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "levocetirizine:5mg|tablet": {
    "key": "levocetirizine:5mg|tablet",
    "genericIngredients": [
      {
        "name": "Levocetirizine",
        "strength": "5 mg"
      }
    ],
    "expectedStrength": "5 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "allergy",
      "sneeze",
      "runny",
      "itch",
      "khujli",
      "rash",
      "hives",
      "zukam",
      "nose",
      "blocked",
      "cold"
    ],
    "learn": {
      "commonUses": [
        "Relief from sneezing, runny nose, skin itching, and allergic rashes."
      ],
      "precautions": [
        "May cause mild drowsiness; avoid alcohol and use caution when driving."
      ],
      "sideEffects": [
        "Mild sleepiness, dry mouth, or tiredness."
      ],
      "sourceReference": "CDSCO Levocetirizine 5 mg Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily in the evening.",
      "durationLimit": "Check with a doctor if allergy symptoms continue beyond 7 days.",
      "sourceReference": "CDSCO Standard Antihistamine Guidance"
    }
  },
  "omeprazole:20mg|capsule": {
    "key": "omeprazole:20mg|capsule",
    "genericIngredients": [
      {
        "name": "Omeprazole",
        "strength": "20 mg"
      }
    ],
    "expectedStrength": "20 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "gastric",
      "ulcer",
      "reflux",
      "bloat"
    ],
    "learn": {
      "commonUses": [
        "Reduces excess stomach acid for heartburn, acidity, and indigestion."
      ],
      "precautions": [
        "Swallow the capsule whole with water 30 minutes before breakfast; do not crush or open."
      ],
      "sideEffects": [
        "Mild headache, gas, or stomach discomfort."
      ],
      "sourceReference": "CDSCO Omeprazole 20 mg Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 capsule once daily before breakfast.",
      "durationLimit": "Do not use for more than 14 days without consulting a doctor.",
      "sourceReference": "CDSCO Acid Reducer Guidance"
    }
  },
  "chlorpheniramine:2mg+paracetamol:500mg+phenylephrine:10mg|tablet": {
    "key": "chlorpheniramine:2mg+paracetamol:500mg+phenylephrine:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Paracetamol",
        "strength": "500 mg"
      },
      {
        "name": "Phenylephrine",
        "strength": "10 mg"
      },
      {
        "name": "Chlorpheniramine",
        "strength": "2 mg"
      }
    ],
    "expectedStrength": "500 mg / 10 mg / 2 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "fever",
      "bukhar",
      "cold",
      "chills",
      "allergy",
      "sneeze",
      "runny",
      "zukam",
      "nose",
      "blocked",
      "sinus",
      "headache"
    ],
    "learn": {
      "commonUses": [
        "Relief from common cold, blocked nose, sneezing, headache, and fever."
      ],
      "precautions": [
        "Contains paracetamol — do not take with Dolo, Crocin, or other paracetamol tablets.",
        "May cause drowsiness; consult a doctor if you have high blood pressure."
      ],
      "sideEffects": [
        "Sleepiness, dry mouth, or mild restlessness."
      ],
      "sourceReference": "CDSCO Cold Combination Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet every 6 to 8 hours after food if needed, up to 3 tablets in 24 hours.",
      "durationLimit": "Consult a doctor if symptoms last more than 3 to 5 days.",
      "sourceReference": "CDSCO Standard Cold Guidance"
    }
  },
  "ibuprofen:400mg|tablet": {
    "key": "ibuprofen:400mg|tablet",
    "genericIngredients": [
      {
        "name": "Ibuprofen",
        "strength": "400 mg"
      }
    ],
    "expectedStrength": "400 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "ache",
      "tooth",
      "joint",
      "back",
      "sprain",
      "muscle",
      "swelling",
      "soojan",
      "fever"
    ],
    "learn": {
      "commonUses": [
        "Pain and inflammation relief in headache, dental pain, or joint ache."
      ],
      "precautions": [
        "Take after food; avoid if you have stomach ulcers or kidney disease."
      ],
      "sideEffects": [
        "Acidity or mild stomach upset."
      ],
      "sourceReference": "CDSCO Ibuprofen 400 mg Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet after food every 8 hours if needed, up to 3 tablets in 24 hours.",
      "durationLimit": "Do not use beyond 3 days without medical advice.",
      "sourceReference": "CDSCO Standard Analgesic Guidance"
    }
  },
  "dried-aluminium-hydroxide:300mg+simethicone:25mg|tablet": {
    "key": "dried-aluminium-hydroxide:300mg+simethicone:25mg|tablet",
    "genericIngredients": [
      {
        "name": "Dried Aluminium Hydroxide",
        "strength": "300 mg"
      },
      {
        "name": "Simethicone",
        "strength": "25 mg"
      }
    ],
    "expectedStrength": "300 mg / 25 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "gastric",
      "bloat"
    ],
    "learn": {
      "commonUses": [
        "Quick relief from acidity, gas, heartburn, and indigestion."
      ],
      "precautions": [
        "Chew thoroughly; keep a 2-hour gap from other medicines."
      ],
      "sideEffects": [
        "Rare mild constipation or chalky taste."
      ],
      "sourceReference": "CDSCO Antacid Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "Chew 1 to 2 tablets after meals or at bedtime when acidity occurs.",
      "durationLimit": "See a doctor if acidity persists for more than 14 days.",
      "sourceReference": "CDSCO Standard Antacid Guidance"
    }
  },
  "glimepiride:1mg|tablet": {
    "key": "glimepiride:1mg|tablet",
    "genericIngredients": [
      {
        "name": "Glimepiride",
        "strength": "1 mg"
      }
    ],
    "expectedStrength": "1 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "sugar",
      "diabetes",
      "glucose",
      "diabetic"
    ],
    "learn": {
      "commonUses": [
        "Blood sugar control in Type 2 diabetes as prescribed."
      ],
      "precautions": [
        "Prescription medicine. Take just before or with your first meal to avoid low sugar."
      ],
      "sideEffects": [
        "Low blood sugar (sweating, shakiness) if a meal is skipped."
      ],
      "sourceReference": "CDSCO Glimepiride 1 mg Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "ciprofloxacin:500mg|tablet": {
    "key": "ciprofloxacin:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Ciprofloxacin",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "infection",
      "bacterial",
      "urinary",
      "stomach"
    ],
    "learn": {
      "commonUses": [
        "Prescription antibiotic for urinary or bacterial infections."
      ],
      "precautions": [
        "Take with plenty of water; keep a 2-hour gap from milk or calcium/antacids."
      ],
      "sideEffects": [
        "Nausea or mild dizziness."
      ],
      "sourceReference": "CDSCO Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "atorvastatin:10mg|tablet": {
    "key": "atorvastatin:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Atorvastatin",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "cholesterol",
      "heart",
      "lipid"
    ],
    "learn": {
      "commonUses": [
        "Cholesterol and heart risk management as prescribed."
      ],
      "precautions": [
        "Prescription medicine. Report unexplained muscle pain to your doctor."
      ],
      "sideEffects": [
        "Mild muscle ache or indigestion."
      ],
      "sourceReference": "CDSCO Schedule H Label",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "aspirin:75mg|tablet": {
    "key": "aspirin:75mg|tablet",
    "genericIngredients": [
      {
        "name": "Aspirin",
        "strength": "75 mg"
      }
    ],
    "expectedStrength": "75 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "heart",
      "blood thinner",
      "clot"
    ],
    "learn": {
      "commonUses": [
        "Blood thinner prescribed for heart and stroke prevention."
      ],
      "precautions": [
        "Take after food; consult a doctor before stopping."
      ],
      "sideEffects": [
        "Acidity or easy bruising."
      ],
      "sourceReference": "CDSCO Aspirin 75 mg Monograph",
      "revision": "in-rx-2026-01"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "vitamin-b-complex:50mg+vitamin-c:150mg|capsule": {
    "key": "vitamin-b-complex:50mg+vitamin-c:150mg|capsule",
    "genericIngredients": [
      {
        "name": "Vitamin B Complex",
        "strength": "50 mg"
      },
      {
        "name": "Vitamin C",
        "strength": "150 mg"
      }
    ],
    "expectedStrength": "50 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "vitamin",
      "weakness",
      "mouth ulcer",
      "nutrition"
    ],
    "learn": {
      "commonUses": [
        "Vitamin B-complex and Vitamin C supplement for mouth ulcers and weakness."
      ],
      "precautions": [
        "Harmless bright yellow urine is normal while taking B-complex vitamins."
      ],
      "sideEffects": [
        "Generally well tolerated."
      ],
      "sourceReference": "CDSCO Multivitamin Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 capsule once daily after a meal.",
      "durationLimit": "Use as advised for vitamin supplementation.",
      "sourceReference": "CDSCO Supplement Guidance"
    }
  },
  "ascorbic-acid-vitamin-c:500mg|tablet": {
    "key": "ascorbic-acid-vitamin-c:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Ascorbic Acid (Vitamin C)",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "vitamin",
      "immunity",
      "cold",
      "weakness"
    ],
    "learn": {
      "commonUses": [
        "Vitamin C supplement for immunity and dietary deficiency."
      ],
      "precautions": [
        "Ask a doctor if you have a history of kidney stones."
      ],
      "sideEffects": [
        "Mild stomach upset in high doses."
      ],
      "sourceReference": "CDSCO Vitamin C Monograph",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "Chew 1 tablet once daily.",
      "durationLimit": "Use as advised for supplementation.",
      "sourceReference": "CDSCO Supplement Guidance"
    }
  },
  "oral-rehydration-salts:21.8g|sachet": {
    "key": "oral-rehydration-salts:21.8g|sachet",
    "genericIngredients": [
      {
        "name": "Oral Rehydration Salts",
        "strength": "21.8 g"
      }
    ],
    "expectedStrength": "21.8 g",
    "expectedFormulation": "Sachet",
    "symptomTags": [
      "dehydration",
      "diarrhea",
      "loose motion",
      "vomiting",
      "weakness",
      "ors",
      "electrolyte"
    ],
    "learn": {
      "commonUses": [
        "Rehydration for diarrhea, vomiting, heat exhaustion, or dehydration."
      ],
      "precautions": [
        "Dissolve the entire sachet in 1 liter of clean drinking water; do not boil after mixing."
      ],
      "sideEffects": [
        "Generally safe when mixed in the full 1 liter of water."
      ],
      "sourceReference": "WHO / CDSCO ORS Standard Formula",
      "revision": "in-otc-2026-01"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General guidance (not a personal prescription):",
      "directions": "Dissolve 1 full sachet in 1 liter of clean water and sip frequently; discard unused solution after 24 hours.",
      "durationLimit": "Seek medical care if diarrhea or vomiting continues beyond 24 to 48 hours.",
      "sourceReference": "WHO / CDSCO ORS Guidance"
    }
  },
  "diclofenac-sodium:50mg|tablet": {
    "key": "diclofenac-sodium:50mg|tablet",
    "genericIngredients": [
      {
        "name": "Diclofenac Sodium",
        "strength": "50 mg"
      }
    ],
    "expectedStrength": "50 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "joint",
      "back",
      "sprain",
      "swelling",
      "soojan"
    ],
    "learn": {
      "commonUses": [
        "Relief of joint pain, muscle ache, back pain, and swelling."
      ],
      "precautions": [
        "Take after food to protect your stomach.",
        "Avoid if you have stomach ulcers, kidney disease, or heart problems."
      ],
      "sideEffects": [
        "Stomach upset, acidity, or mild dizziness."
      ],
      "sourceReference": "NFI / CDSCO Diclofenac Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription pain/anti-inflammatory medicine; confirm dose with your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "diclofenac-sodium:100mg|tablet": {
    "key": "diclofenac-sodium:100mg|tablet",
    "genericIngredients": [
      {
        "name": "Diclofenac Sodium",
        "strength": "100 mg"
      }
    ],
    "expectedStrength": "100 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "joint",
      "back",
      "arthritis",
      "swelling"
    ],
    "learn": {
      "commonUses": [
        "Sustained-release relief for joint, back, and arthritis pain."
      ],
      "precautions": [
        "Swallow whole with water after a meal; do not crush or chew.",
        "Not recommended in pregnancy or severe kidney/stomach ulcer disease."
      ],
      "sideEffects": [
        "Acidity, nausea, or stomach discomfort."
      ],
      "sourceReference": "NFI / CDSCO Diclofenac SR Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription medicine; follow your doctor's dosing schedule.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "nimesulide:100mg|tablet": {
    "key": "nimesulide:100mg|tablet",
    "genericIngredients": [
      {
        "name": "Nimesulide",
        "strength": "100 mg"
      }
    ],
    "expectedStrength": "100 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "fever",
      "bukhar",
      "tooth",
      "body ache"
    ],
    "learn": {
      "commonUses": [
        "Short-term relief of acute pain and fever."
      ],
      "precautions": [
        "Not for children under 12 years of age.",
        "Do not use if you have liver disease or drink alcohol regularly."
      ],
      "sideEffects": [
        "Nausea, stomach upset, or rare liver enzyme changes."
      ],
      "sourceReference": "CDSCO Nimesulide Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription medicine; use only for the shortest duration advised.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "dicyclomine:10mg+mefenamic-acid:250mg|tablet": {
    "key": "dicyclomine:10mg+mefenamic-acid:250mg|tablet",
    "genericIngredients": [
      {
        "name": "Mefenamic Acid",
        "strength": "250 mg"
      },
      {
        "name": "Dicyclomine",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "250 mg / 10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "stomach pain",
      "cramps",
      "period pain",
      "pet dard",
      "spasm"
    ],
    "learn": {
      "commonUses": [
        "Relief of stomach cramps, abdominal spasms, and menstrual pain."
      ],
      "precautions": [
        "Take after food with plenty of water.",
        "Avoid driving if you feel dizzy or experience blurred vision."
      ],
      "sideEffects": [
        "Dry mouth, mild dizziness, or nausea."
      ],
      "sourceReference": "CDSCO Mefenamic Acid + Dicyclomine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antispasmodic combination; follow your doctor's instructions.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "drotaverine:80mg|tablet": {
    "key": "drotaverine:80mg|tablet",
    "genericIngredients": [
      {
        "name": "Drotaverine",
        "strength": "80 mg"
      }
    ],
    "expectedStrength": "80 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "stomach pain",
      "cramps",
      "pet dard",
      "spasm",
      "period pain"
    ],
    "learn": {
      "commonUses": [
        "Relief of smooth muscle spasms in the stomach, intestine, or urinary tract."
      ],
      "precautions": [
        "Consult a doctor if you have low blood pressure or severe liver/kidney disease."
      ],
      "sideEffects": [
        "Mild nausea, headache, or dizziness."
      ],
      "sourceReference": "NFI Drotaverine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antispasmodic; take only as directed by a doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "caffeine:50mg+paracetamol:500mg+propyphenazone:150mg|tablet": {
    "key": "caffeine:50mg+paracetamol:500mg+propyphenazone:150mg|tablet",
    "genericIngredients": [
      {
        "name": "Paracetamol",
        "strength": "500 mg"
      },
      {
        "name": "Caffeine",
        "strength": "50 mg"
      },
      {
        "name": "Propyphenazone",
        "strength": "150 mg"
      }
    ],
    "expectedStrength": "500 mg / 50 mg / 150 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "headache",
      "sir dard",
      "migraine",
      "tooth",
      "pain"
    ],
    "learn": {
      "commonUses": [
        "Fast relief of headache, toothache, and mild body pain."
      ],
      "precautions": [
        "Do not combine with other paracetamol medicines.",
        "Avoid taking late at night as caffeine may disturb sleep."
      ],
      "sideEffects": [
        "Mild acidity, restlessness, or nausea."
      ],
      "sourceReference": "CDSCO OTC Analgesic Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet with water when needed. Do not take more than 3 tablets in 24 hours.",
      "durationLimit": "Consult a doctor if headache lasts longer than 3 days.",
      "sourceReference": "CDSCO OTC Label"
    }
  },
  "aspirin:325mg|tablet": {
    "key": "aspirin:325mg|tablet",
    "genericIngredients": [
      {
        "name": "Aspirin",
        "strength": "325 mg"
      }
    ],
    "expectedStrength": "325 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "headache",
      "sir dard",
      "fever",
      "bukhar",
      "pain"
    ],
    "learn": {
      "commonUses": [
        "Relief of headache, mild pain, and fever."
      ],
      "precautions": [
        "Not for children or teenagers with viral fever.",
        "Avoid if you have stomach ulcers, bleeding disorders, or take blood thinners."
      ],
      "sideEffects": [
        "Stomach irritation or acidity."
      ],
      "sourceReference": "CDSCO / openFDA Aspirin OTC Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet dissolved in water after food every 6 hours if needed. Max 4 tablets in 24 hours.",
      "durationLimit": "Do not use for more than 3 days without medical advice.",
      "sourceReference": "CDSCO Standard OTC Guidance"
    }
  },
  "ranitidine:150mg|tablet": {
    "key": "ranitidine:150mg|tablet",
    "genericIngredients": [
      {
        "name": "Ranitidine",
        "strength": "150 mg"
      }
    ],
    "expectedStrength": "150 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "ulcer"
    ],
    "learn": {
      "commonUses": [
        "Reduces stomach acid to relieve heartburn and indigestion."
      ],
      "precautions": [
        "Consult a doctor if you have kidney disease or persistent stomach pain."
      ],
      "sideEffects": [
        "Mild headache or constipation."
      ],
      "sourceReference": "NFI Ranitidine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Confirm with your doctor or pharmacist before use.",
      "sourceReference": "CDSCO Guidance"
    }
  },
  "domperidone:30mg+rabeprazole:20mg|capsule": {
    "key": "domperidone:30mg+rabeprazole:20mg|capsule",
    "genericIngredients": [
      {
        "name": "Rabeprazole",
        "strength": "20 mg"
      },
      {
        "name": "Domperidone",
        "strength": "30 mg"
      }
    ],
    "expectedStrength": "20 mg / 30 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "nausea",
      "vomit",
      "reflux"
    ],
    "learn": {
      "commonUses": [
        "Treats acid reflux, heartburn, bloating, and nausea."
      ],
      "precautions": [
        "Take 30 minutes before breakfast.",
        "Consult a doctor if you have heart rhythm issues."
      ],
      "sideEffects": [
        "Dry mouth, mild headache, or abdominal discomfort."
      ],
      "sourceReference": "CDSCO Rabeprazole + Domperidone Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription medicine; follow your doctor's duration.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "esomeprazole:40mg|tablet": {
    "key": "esomeprazole:40mg|tablet",
    "genericIngredients": [
      {
        "name": "Esomeprazole",
        "strength": "40 mg"
      }
    ],
    "expectedStrength": "40 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "stomach",
      "acidity",
      "ulcer",
      "reflux"
    ],
    "learn": {
      "commonUses": [
        "Reduces excess stomach acid in GERD, ulcers, and severe acidity."
      ],
      "precautions": [
        "Take on an empty stomach before a meal."
      ],
      "sideEffects": [
        "Headache, nausea, or mild bloating."
      ],
      "sourceReference": "openFDA / CDSCO Esomeprazole Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription medicine; follow your doctor's instructions.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "ondansetron:4mg|tablet": {
    "key": "ondansetron:4mg|tablet",
    "genericIngredients": [
      {
        "name": "Ondansetron",
        "strength": "4 mg"
      }
    ],
    "expectedStrength": "4 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "nausea",
      "vomit",
      "ulti",
      "motion sickness"
    ],
    "learn": {
      "commonUses": [
        "Prevents and stops nausea and vomiting."
      ],
      "precautions": [
        "Inform your doctor if you have heart rhythm problems or liver disease."
      ],
      "sideEffects": [
        "Mild headache, constipation, or drowsiness."
      ],
      "sourceReference": "openFDA / NFI Ondansetron Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription anti-emetic; use as directed by your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "domperidone:10mg|tablet": {
    "key": "domperidone:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Domperidone",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "nausea",
      "vomit",
      "ulti",
      "bloat",
      "gas",
      "indigestion"
    ],
    "learn": {
      "commonUses": [
        "Relieves nausea, vomiting, and fullness after meals."
      ],
      "precautions": [
        "Take 15 to 30 minutes before meals.",
        "Do not exceed recommended dose if you have heart conditions."
      ],
      "sideEffects": [
        "Dry mouth or mild stomach cramps."
      ],
      "sourceReference": "NFI Domperidone Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription medicine; confirm dosing with your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "loperamide:2mg|capsule": {
    "key": "loperamide:2mg|capsule",
    "genericIngredients": [
      {
        "name": "Loperamide",
        "strength": "2 mg"
      }
    ],
    "expectedStrength": "2 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "diarrhea",
      "loose motion",
      "dast",
      "stomach"
    ],
    "learn": {
      "commonUses": [
        "Short-term control of acute watery diarrhea."
      ],
      "precautions": [
        "Do not use if there is high fever or blood in the stool.",
        "Always drink ORS alongside to prevent dehydration."
      ],
      "sideEffects": [
        "Constipation, mild stomach cramps, or dizziness."
      ],
      "sourceReference": "openFDA / NFI Loperamide OTC Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "2 capsules initially, then 1 capsule after each loose stool. Max 8 capsules in 24 hours.",
      "durationLimit": "Stop and see a doctor if diarrhea lasts more than 2 days or fever develops.",
      "sourceReference": "CDSCO / openFDA OTC Label"
    }
  },
  "bisacodyl:5mg|tablet": {
    "key": "bisacodyl:5mg|tablet",
    "genericIngredients": [
      {
        "name": "Bisacodyl",
        "strength": "5 mg"
      }
    ],
    "expectedStrength": "5 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "constipation",
      "kabz",
      "stomach"
    ],
    "learn": {
      "commonUses": [
        "Overnight relief of occasional constipation."
      ],
      "precautions": [
        "Swallow whole; do not take within 1 hour of milk or antacids.",
        "Do not use daily for long periods."
      ],
      "sideEffects": [
        "Mild abdominal cramping or loose stools."
      ],
      "sourceReference": "openFDA / NFI Bisacodyl OTC Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 to 2 tablets at bedtime with water.",
      "durationLimit": "Do not use for more than 5 days without consulting a doctor.",
      "sourceReference": "CDSCO / openFDA OTC Label"
    }
  },
  "citric-acid:2.18g+sodium-bicarbonate:2.91g|powder": {
    "key": "citric-acid:2.18g+sodium-bicarbonate:2.91g|powder",
    "genericIngredients": [
      {
        "name": "Sodium Bicarbonate",
        "strength": "2.91 g"
      },
      {
        "name": "Citric Acid",
        "strength": "2.18 g"
      }
    ],
    "expectedStrength": "5 g sachet",
    "expectedFormulation": "Powder",
    "symptomTags": [
      "acid",
      "gas",
      "heartburn",
      "acidity",
      "indigestion",
      "bloat"
    ],
    "learn": {
      "commonUses": [
        "Fast temporary relief from acidity, sour stomach, and gas."
      ],
      "precautions": [
        "Dissolve completely in a glass of water before drinking.",
        "Avoid frequent use if you have high blood pressure or kidney disease (high sodium)."
      ],
      "sideEffects": [
        "Mild belching or bloating."
      ],
      "sourceReference": "CDSCO OTC Antacid Powder Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "Mix 1 sachet (5 g) in a glass of cold water and drink. May repeat after 2–3 hours if needed.",
      "durationLimit": "Do not exceed 2 sachets in 24 hours or use for more than 14 days.",
      "sourceReference": "CDSCO Standard OTC Guidance"
    }
  },
  "albendazole:400mg|tablet": {
    "key": "albendazole:400mg|tablet",
    "genericIngredients": [
      {
        "name": "Albendazole",
        "strength": "400 mg"
      }
    ],
    "expectedStrength": "400 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "worm",
      "deworm",
      "stomach",
      "keede"
    ],
    "learn": {
      "commonUses": [
        "Treats intestinal worm infections."
      ],
      "precautions": [
        "Chew or crush the tablet and take with a meal.",
        "Avoid during pregnancy."
      ],
      "sideEffects": [
        "Mild stomach pain, nausea, or headache."
      ],
      "sourceReference": "WHO EML / NFI Albendazole Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription/program deworming dose; confirm with a doctor or ASHA worker.",
      "sourceReference": "NFI / MoHFW Guidance"
    }
  },
  "fexofenadine:180mg|tablet": {
    "key": "fexofenadine:180mg|tablet",
    "genericIngredients": [
      {
        "name": "Fexofenadine",
        "strength": "180 mg"
      }
    ],
    "expectedStrength": "180 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "allergy",
      "itching",
      "khujli",
      "rash",
      "hives",
      "sneeze"
    ],
    "learn": {
      "commonUses": [
        "Relief of chronic skin hives, itching, and allergic rhinitis."
      ],
      "precautions": [
        "Take with water, not fruit juice (which reduces absorption)."
      ],
      "sideEffects": [
        "Usually non-drowsy; occasional mild headache."
      ],
      "sourceReference": "openFDA Fexofenadine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily with water.",
      "durationLimit": "Consult a doctor if symptoms persist beyond 7 days.",
      "sourceReference": "CDSCO / openFDA OTC Guidance"
    }
  },
  "pheniramine-maleate:25mg|tablet": {
    "key": "pheniramine-maleate:25mg|tablet",
    "genericIngredients": [
      {
        "name": "Pheniramine Maleate",
        "strength": "25 mg"
      }
    ],
    "expectedStrength": "25 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "allergy",
      "sneeze",
      "runny",
      "itch",
      "khujli",
      "cold",
      "zukam"
    ],
    "learn": {
      "commonUses": [
        "Relieves sneezing, runny nose, watery eyes, and skin itching."
      ],
      "precautions": [
        "Causes drowsiness—do not drive or operate machinery.",
        "Avoid alcohol while taking this medicine."
      ],
      "sideEffects": [
        "Drowsiness, dry mouth, or blurred vision."
      ],
      "sourceReference": "NFI Pheniramine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Confirm dose with your doctor or pharmacist.",
      "sourceReference": "CDSCO Schedule G/H"
    }
  },
  "cefixime:200mg|tablet": {
    "key": "cefixime:200mg|tablet",
    "genericIngredients": [
      {
        "name": "Cefixime",
        "strength": "200 mg"
      }
    ],
    "expectedStrength": "200 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "infection",
      "fever",
      "typhoid",
      "throat",
      "urinary"
    ],
    "learn": {
      "commonUses": [
        "Antibiotic for bacterial throat, urinary, ear, and typhoid infections."
      ],
      "precautions": [
        "Complete the full prescribed course even if fever settles.",
        "Inform your doctor if you are allergic to cephalosporins or penicillins."
      ],
      "sideEffects": [
        "Loose stools, mild stomach upset, or nausea."
      ],
      "sourceReference": "NFI / CDSCO Cefixime Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antibiotic (Schedule H1); never self-medicate.",
      "sourceReference": "CDSCO Schedule H1"
    }
  },
  "ofloxacin:200mg+ornidazole:500mg|tablet": {
    "key": "ofloxacin:200mg+ornidazole:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Ofloxacin",
        "strength": "200 mg"
      },
      {
        "name": "Ornidazole",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "200 mg / 500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "diarrhea",
      "loose motion",
      "infection",
      "stomach"
    ],
    "learn": {
      "commonUses": [
        "Treats mixed bacterial and protozoal stomach or intestinal infections."
      ],
      "precautions": [
        "Avoid alcohol during and for 48 hours after finishing the course.",
        "Complete the full prescribed course."
      ],
      "sideEffects": [
        "Metallic taste, nausea, or mild dizziness."
      ],
      "sourceReference": "CDSCO Ofloxacin + Ornidazole Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antibiotic combination; take only as prescribed.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "norfloxacin:400mg+tinidazole:600mg|tablet": {
    "key": "norfloxacin:400mg+tinidazole:600mg|tablet",
    "genericIngredients": [
      {
        "name": "Norfloxacin",
        "strength": "400 mg"
      },
      {
        "name": "Tinidazole",
        "strength": "600 mg"
      }
    ],
    "expectedStrength": "400 mg / 600 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "diarrhea",
      "loose motion",
      "infection",
      "stomach"
    ],
    "learn": {
      "commonUses": [
        "Antibiotic combination for acute infectious diarrhea and dysentery."
      ],
      "precautions": [
        "Avoid alcohol during treatment.",
        "Drink plenty of fluids and ORS."
      ],
      "sideEffects": [
        "Metallic taste, nausea, or mild headache."
      ],
      "sourceReference": "CDSCO Norfloxacin + Tinidazole Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antibiotic; follow your doctor's course.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "metronidazole:400mg|tablet": {
    "key": "metronidazole:400mg|tablet",
    "genericIngredients": [
      {
        "name": "Metronidazole",
        "strength": "400 mg"
      }
    ],
    "expectedStrength": "400 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "antibiotic",
      "infection",
      "diarrhea",
      "tooth",
      "dental",
      "stomach"
    ],
    "learn": {
      "commonUses": [
        "Treats amoebic stomach infections, dental infections, and anaerobic bacteria."
      ],
      "precautions": [
        "Strictly avoid alcohol during treatment and for 48 hours afterward.",
        "Take after food."
      ],
      "sideEffects": [
        "Metallic taste in the mouth, nausea, or dark urine."
      ],
      "sourceReference": "WHO EML / NFI Metronidazole Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antibiotic; complete the prescribed course.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "doxycycline:100mg|capsule": {
    "key": "doxycycline:100mg|capsule",
    "genericIngredients": [
      {
        "name": "Doxycycline",
        "strength": "100 mg"
      }
    ],
    "expectedStrength": "100 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "antibiotic",
      "infection",
      "acne",
      "chest",
      "fever"
    ],
    "learn": {
      "commonUses": [
        "Antibiotic for chest, skin, urinary, and tick-borne infections."
      ],
      "precautions": [
        "Swallow with a full glass of water while sitting upright; do not lie down for 30 minutes.",
        "Avoid in pregnancy and children under 8 years."
      ],
      "sideEffects": [
        "Sun sensitivity, mild nausea, or throat irritation if taken dry."
      ],
      "sourceReference": "openFDA / NFI Doxycycline Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antibiotic; follow your doctor's schedule.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "fluconazole:150mg|tablet": {
    "key": "fluconazole:150mg|tablet",
    "genericIngredients": [
      {
        "name": "Fluconazole",
        "strength": "150 mg"
      }
    ],
    "expectedStrength": "150 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "fungal",
      "infection",
      "itch",
      "khujli",
      "rash",
      "dad"
    ],
    "learn": {
      "commonUses": [
        "Antifungal medicine for yeast and fungal skin/mucosal infections."
      ],
      "precautions": [
        "Inform your doctor if you have liver disease or take blood thinners."
      ],
      "sideEffects": [
        "Mild nausea, headache, or abdominal discomfort."
      ],
      "sourceReference": "openFDA / NFI Fluconazole Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription antifungal; take only as advised by your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "clotrimazole:1%w/w|cream": {
    "key": "clotrimazole:1%w/w|cream",
    "genericIngredients": [
      {
        "name": "Clotrimazole",
        "strength": "1% w/w"
      }
    ],
    "expectedStrength": "1% w/w",
    "expectedFormulation": "Cream",
    "symptomTags": [
      "fungal",
      "ringworm",
      "dad",
      "itch",
      "khujli",
      "skin",
      "rash"
    ],
    "learn": {
      "commonUses": [
        "Topical antifungal cream for ringworm, athlete's foot, and skin fungal rashes."
      ],
      "precautions": [
        "For external skin use only; keep away from eyes.",
        "Continue applying for the full advised days even after itching stops."
      ],
      "sideEffects": [
        "Rare mild skin redness or stinging."
      ],
      "sourceReference": "openFDA / NFI Clotrimazole OTC Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General external-use guidance (not a personal prescription):",
      "directions": "Wash and dry the affected skin, then apply a thin layer twice daily.",
      "durationLimit": "See a doctor if the rash does not improve within 2 weeks.",
      "sourceReference": "CDSCO / openFDA OTC Label"
    }
  },
  "framycetin:1%w/w|cream": {
    "key": "framycetin:1%w/w|cream",
    "genericIngredients": [
      {
        "name": "Framycetin",
        "strength": "1% w/w"
      }
    ],
    "expectedStrength": "1% w/w",
    "expectedFormulation": "Cream",
    "symptomTags": [
      "wound",
      "cut",
      "burn",
      "skin",
      "infection",
      "antibiotic"
    ],
    "learn": {
      "commonUses": [
        "Topical antibiotic cream for minor cuts, scrapes, burns, and skin infections."
      ],
      "precautions": [
        "For external use only; do not apply on deep puncture wounds or eyes."
      ],
      "sideEffects": [
        "Occasional mild local itching or irritation."
      ],
      "sourceReference": "CDSCO Framycetin Skin Cream Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General external-use guidance (not a personal prescription):",
      "directions": "Clean the minor wound gently and apply a thin layer 2 to 3 times daily.",
      "durationLimit": "See a doctor if redness, pus, or swelling worsens after 3 days.",
      "sourceReference": "CDSCO OTC Topical Label"
    }
  },
  "povidone-iodine:5%w/w|ointment": {
    "key": "povidone-iodine:5%w/w|ointment",
    "genericIngredients": [
      {
        "name": "Povidone-Iodine",
        "strength": "5% w/w"
      }
    ],
    "expectedStrength": "5% w/w",
    "expectedFormulation": "Ointment",
    "symptomTags": [
      "wound",
      "cut",
      "burn",
      "antiseptic",
      "skin",
      "infection"
    ],
    "learn": {
      "commonUses": [
        "Antiseptic ointment to prevent infection in minor cuts, scrapes, and burns."
      ],
      "precautions": [
        "For external use only.",
        "Consult a doctor before prolonged use if you have thyroid problems or iodine allergy."
      ],
      "sideEffects": [
        "Temporary brown skin staining or mild stinging."
      ],
      "sourceReference": "NFI / openFDA Povidone-Iodine OTC Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General external-use guidance (not a personal prescription):",
      "directions": "Apply a small amount to the cleaned area 1 to 3 times daily.",
      "durationLimit": "Consult a doctor for deep wounds, animal bites, or serious burns.",
      "sourceReference": "CDSCO OTC Antiseptic Label"
    }
  },
  "ciprofloxacin:0.3%w/v|drops": {
    "key": "ciprofloxacin:0.3%w/v|drops",
    "genericIngredients": [
      {
        "name": "Ciprofloxacin",
        "strength": "0.3% w/v"
      }
    ],
    "expectedStrength": "0.3% w/v",
    "expectedFormulation": "Drops",
    "symptomTags": [
      "eye",
      "ear",
      "infection",
      "aankh",
      "kaan",
      "redness"
    ],
    "learn": {
      "commonUses": [
        "Antibiotic drops for bacterial eye or ear infections."
      ],
      "precautions": [
        "Do not touch the dropper tip to your eye, ear, or fingers.",
        "Discard the bottle 4 weeks after opening."
      ],
      "sideEffects": [
        "Temporary mild burning or stinging after instilling."
      ],
      "sourceReference": "openFDA / NFI Ciprofloxacin Ophthalmic Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription eye/ear drops; use only as prescribed.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "amlodipine:5mg+atenolol:50mg|tablet": {
    "key": "amlodipine:5mg+atenolol:50mg|tablet",
    "genericIngredients": [
      {
        "name": "Amlodipine",
        "strength": "5 mg"
      },
      {
        "name": "Atenolol",
        "strength": "50 mg"
      }
    ],
    "expectedStrength": "5 mg / 50 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "bp",
      "blood pressure",
      "hypertension",
      "heart"
    ],
    "learn": {
      "commonUses": [
        "Controls high blood pressure and reduces heart strain."
      ],
      "precautions": [
        "Do not stop taking suddenly—blood pressure can rebound.",
        "Take at the same time every day."
      ],
      "sideEffects": [
        "Mild ankle swelling, fatigue, or slow heartbeat."
      ],
      "sourceReference": "NFI Amlodipine + Atenolol Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription blood pressure medicine; never skip or alter dose without a doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "amlodipine:5mg|tablet": {
    "key": "amlodipine:5mg|tablet",
    "genericIngredients": [
      {
        "name": "Amlodipine",
        "strength": "5 mg"
      }
    ],
    "expectedStrength": "5 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "bp",
      "blood pressure",
      "hypertension",
      "heart"
    ],
    "learn": {
      "commonUses": [
        "Lowers high blood pressure and prevents chest pain (angina)."
      ],
      "precautions": [
        "Stand up slowly if you feel dizzy."
      ],
      "sideEffects": [
        "Mild ankle swelling, flushing, or headache."
      ],
      "sourceReference": "openFDA / WHO EML Amlodipine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription blood pressure medicine; follow your doctor's daily schedule.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "hydrochlorothiazide:12.5mg+telmisartan:40mg|tablet": {
    "key": "hydrochlorothiazide:12.5mg+telmisartan:40mg|tablet",
    "genericIngredients": [
      {
        "name": "Telmisartan",
        "strength": "40 mg"
      },
      {
        "name": "Hydrochlorothiazide",
        "strength": "12.5 mg"
      }
    ],
    "expectedStrength": "40 mg / 12.5 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "bp",
      "blood pressure",
      "hypertension",
      "heart"
    ],
    "learn": {
      "commonUses": [
        "Dual-action medicine to control high blood pressure."
      ],
      "precautions": [
        "Avoid during pregnancy.",
        "Take in the morning to avoid nighttime urination."
      ],
      "sideEffects": [
        "Dizziness or increased urination."
      ],
      "sourceReference": "openFDA / NFI Telmisartan + HCTZ Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription blood pressure medicine; take daily as directed.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "metoprolol-succinate:50mg|tablet": {
    "key": "metoprolol-succinate:50mg|tablet",
    "genericIngredients": [
      {
        "name": "Metoprolol Succinate",
        "strength": "50 mg"
      }
    ],
    "expectedStrength": "50 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "bp",
      "blood pressure",
      "hypertension",
      "heart",
      "palpitation"
    ],
    "learn": {
      "commonUses": [
        "Manages high blood pressure, fast heartbeat, and heart protection."
      ],
      "precautions": [
        "Swallow whole; do not stop suddenly.",
        "Consult your doctor if you have asthma or very slow pulse."
      ],
      "sideEffects": [
        "Tiredness, cold hands/feet, or mild dizziness."
      ],
      "sourceReference": "openFDA Metoprolol Succinate Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription heart/BP medicine; follow your doctor's instructions.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "furosemide:40mg|tablet": {
    "key": "furosemide:40mg|tablet",
    "genericIngredients": [
      {
        "name": "Furosemide",
        "strength": "40 mg"
      }
    ],
    "expectedStrength": "40 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "swelling",
      "soojan",
      "water pill",
      "bp",
      "heart",
      "kidney"
    ],
    "learn": {
      "commonUses": [
        "Removes excess fluid/swelling in heart, kidney, or liver conditions."
      ],
      "precautions": [
        "Take in the morning so urination does not disturb sleep.",
        "Regularly check electrolytes/potassium if advised by your doctor."
      ],
      "sideEffects": [
        "Frequent urination, thirst, or dizziness."
      ],
      "sourceReference": "openFDA / WHO EML Furosemide Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription diuretic; take only as directed by your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "aspirin:75mg+clopidogrel:75mg|capsule": {
    "key": "aspirin:75mg+clopidogrel:75mg|capsule",
    "genericIngredients": [
      {
        "name": "Clopidogrel",
        "strength": "75 mg"
      },
      {
        "name": "Aspirin",
        "strength": "75 mg"
      }
    ],
    "expectedStrength": "75 mg / 75 mg",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "heart",
      "blood thinner",
      "clot",
      "stent",
      "stroke"
    ],
    "learn": {
      "commonUses": [
        "Prevents blood clots in patients with heart stents, heart attack, or stroke risk."
      ],
      "precautions": [
        "Do not stop without your cardiologist's advice.",
        "Report unusual bruising, black stools, or nosebleeds immediately."
      ],
      "sideEffects": [
        "Easy bruising or mild stomach acidity."
      ],
      "sourceReference": "NFI Clopidogrel + Aspirin Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Critical prescription heart medicine; never stop without consulting your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "rosuvastatin:10mg|tablet": {
    "key": "rosuvastatin:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Rosuvastatin",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "cholesterol",
      "heart",
      "lipid"
    ],
    "learn": {
      "commonUses": [
        "Lowers bad cholesterol (LDL) and reduces heart/stroke risk."
      ],
      "precautions": [
        "Report any unexplained muscle pain or weakness to your doctor."
      ],
      "sideEffects": [
        "Mild muscle ache, headache, or stomach upset."
      ],
      "sourceReference": "openFDA Rosuvastatin Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription cholesterol medicine; follow your doctor's daily dose.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "metformin:500mg+sitagliptin:50mg|tablet": {
    "key": "metformin:500mg+sitagliptin:50mg|tablet",
    "genericIngredients": [
      {
        "name": "Sitagliptin",
        "strength": "50 mg"
      },
      {
        "name": "Metformin",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "50 mg / 500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "sugar",
      "diabetes",
      "glucose",
      "diabetic"
    ],
    "learn": {
      "commonUses": [
        "Controls blood sugar in adults with type 2 diabetes."
      ],
      "precautions": [
        "Take with meals to reduce stomach upset.",
        "Monitor blood sugar regularly."
      ],
      "sideEffects": [
        "Mild stomach upset or headache."
      ],
      "sourceReference": "openFDA Sitagliptin + Metformin Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription diabetes medicine; follow your doctor's meal-time schedule.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "glimepiride:2mg+metformin:500mg|tablet": {
    "key": "glimepiride:2mg+metformin:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Glimepiride",
        "strength": "2 mg"
      },
      {
        "name": "Metformin",
        "strength": "500 mg"
      }
    ],
    "expectedStrength": "2 mg / 500 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "sugar",
      "diabetes",
      "glucose",
      "diabetic"
    ],
    "learn": {
      "commonUses": [
        "Dual medicine for controlling blood sugar in type 2 diabetes."
      ],
      "precautions": [
        "Take with or immediately before a meal; do not skip meals to avoid low blood sugar.",
        "Keep glucose/sugar handy if you feel shaky or sweaty."
      ],
      "sideEffects": [
        "Low blood sugar if meals are skipped, or mild nausea."
      ],
      "sourceReference": "CDSCO Glimepiride + Metformin Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription diabetes medicine; follow your doctor's exact dose.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "levothyroxine:50mcg|tablet": {
    "key": "levothyroxine:50mcg|tablet",
    "genericIngredients": [
      {
        "name": "Levothyroxine",
        "strength": "50 mcg"
      }
    ],
    "expectedStrength": "50 mcg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "thyroid",
      "hypothyroid",
      "hormone"
    ],
    "learn": {
      "commonUses": [
        "Replaces thyroid hormone in hypothyroidism."
      ],
      "precautions": [
        "Take first thing in the morning on an empty stomach, 30–60 minutes before breakfast.",
        "Keep a gap of 4 hours from calcium or iron tablets."
      ],
      "sideEffects": [
        "Usually well tolerated when dose is right; palpitations if dose is too high."
      ],
      "sourceReference": "openFDA / NFI Levothyroxine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription thyroid hormone; dose is adjusted based on TSH blood tests.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "levothyroxine:100mcg|tablet": {
    "key": "levothyroxine:100mcg|tablet",
    "genericIngredients": [
      {
        "name": "Levothyroxine",
        "strength": "100 mcg"
      }
    ],
    "expectedStrength": "100 mcg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "thyroid",
      "hypothyroid",
      "hormone"
    ],
    "learn": {
      "commonUses": [
        "Replaces thyroid hormone in hypothyroidism (100 mcg strength)."
      ],
      "precautions": [
        "Take on an empty stomach early morning, 30–60 minutes before tea or breakfast.",
        "Do not take together with calcium or iron supplements."
      ],
      "sideEffects": [
        "Usually well tolerated; report racing heartbeat or restlessness."
      ],
      "sourceReference": "openFDA / NFI Levothyroxine Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription thyroid hormone; confirm strength carefully before taking.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "salbutamol:4mg|tablet": {
    "key": "salbutamol:4mg|tablet",
    "genericIngredients": [
      {
        "name": "Salbutamol",
        "strength": "4 mg"
      }
    ],
    "expectedStrength": "4 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "asthma",
      "breathing",
      "saans",
      "wheeze",
      "cough"
    ],
    "learn": {
      "commonUses": [
        "Opens airways to relieve wheezing and breathing difficulty in asthma."
      ],
      "precautions": [
        "Inform your doctor if you have heart disease or high blood pressure."
      ],
      "sideEffects": [
        "Mild hand tremors or fast heartbeat."
      ],
      "sourceReference": "NFI / WHO EML Salbutamol Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription airway medicine; use only as advised by your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "salbutamol:100mcg|inhaler": {
    "key": "salbutamol:100mcg|inhaler",
    "genericIngredients": [
      {
        "name": "Salbutamol",
        "strength": "100 mcg"
      }
    ],
    "expectedStrength": "100 mcg / puff",
    "expectedFormulation": "Inhaler",
    "symptomTags": [
      "asthma",
      "breathing",
      "saans",
      "wheeze",
      "inhaler",
      "pump"
    ],
    "learn": {
      "commonUses": [
        "Quick-relief rescue inhaler for sudden wheezing or breathlessness."
      ],
      "precautions": [
        "Shake well before each puff.",
        "Seek urgent medical help if you need rescue puffs much more often than usual."
      ],
      "sideEffects": [
        "Mild shakiness or brief fast heartbeat."
      ],
      "sourceReference": "NFI / openFDA Albuterol Inhaler Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription rescue inhaler; follow your asthma action plan.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "etofylline:77mg+theophylline:23mg|tablet": {
    "key": "etofylline:77mg+theophylline:23mg|tablet",
    "genericIngredients": [
      {
        "name": "Etofylline",
        "strength": "77 mg"
      },
      {
        "name": "Theophylline",
        "strength": "23 mg"
      }
    ],
    "expectedStrength": "100 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "asthma",
      "breathing",
      "saans",
      "cough",
      "wheeze"
    ],
    "learn": {
      "commonUses": [
        "Helps open airways in asthma and chronic breathing conditions."
      ],
      "precautions": [
        "Take after food; avoid excess caffeine."
      ],
      "sideEffects": [
        "Nausea, restlessness, or mild acidity."
      ],
      "sourceReference": "CDSCO Etofylline + Theophylline Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription bronchodilator; follow your doctor's dosing.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "cholecalciferol-vitamin-d3:60000iu|capsule": {
    "key": "cholecalciferol-vitamin-d3:60000iu|capsule",
    "genericIngredients": [
      {
        "name": "Cholecalciferol (Vitamin D3)",
        "strength": "60000 IU"
      }
    ],
    "expectedStrength": "60000 IU",
    "expectedFormulation": "Capsule",
    "symptomTags": [
      "vitamin d",
      "bone",
      "weakness",
      "calcium",
      "joint"
    ],
    "learn": {
      "commonUses": [
        "Treats Vitamin D deficiency and supports bone and muscle strength."
      ],
      "precautions": [
        "This is a high-strength supplement. Check your prescribed schedule with a doctor or pharmacist."
      ],
      "sideEffects": [
        "Rare nausea or constipation if taken in excess."
      ],
      "sourceReference": "NFI Cholecalciferol 60K Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Confirm the prescribed schedule with your doctor.",
      "sourceReference": "CDSCO Clinical Guidance"
    }
  },
  "ferrous-ascorbate:100mg+folic-acid:1.5mg|tablet": {
    "key": "ferrous-ascorbate:100mg+folic-acid:1.5mg|tablet",
    "genericIngredients": [
      {
        "name": "Ferrous Ascorbate",
        "strength": "100 mg"
      },
      {
        "name": "Folic Acid",
        "strength": "1.5 mg"
      }
    ],
    "expectedStrength": "100 mg / 1.5 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "iron",
      "anemia",
      "khoon ki kami",
      "weakness",
      "pregnancy",
      "hemoglobin"
    ],
    "learn": {
      "commonUses": [
        "Treats iron deficiency anemia and supports healthy hemoglobin levels."
      ],
      "precautions": [
        "Keep a 2-hour gap from tea, coffee, milk, or calcium tablets.",
        "Dark or black stools are normal and harmless while taking iron."
      ],
      "sideEffects": [
        "Dark stools, mild constipation, or stomach heaviness."
      ],
      "sourceReference": "NFI Iron + Folic Acid Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Confirm duration and dose with your doctor or ASHA worker.",
      "sourceReference": "MoHFW / NFI Guidance"
    }
  },
  "multivitamins:standard+zinc:22.5mg|tablet": {
    "key": "multivitamins:standard+zinc:22.5mg|tablet",
    "genericIngredients": [
      {
        "name": "Multivitamins",
        "strength": "Standard"
      },
      {
        "name": "Zinc",
        "strength": "22.5 mg"
      }
    ],
    "expectedStrength": "Multivitamin + Zinc",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "vitamin",
      "immunity",
      "weakness",
      "nutrition",
      "energy"
    ],
    "learn": {
      "commonUses": [
        "Daily vitamin and zinc supplement for general nutrition and recovery."
      ],
      "precautions": [
        "Take after a meal to avoid mild stomach upset from zinc."
      ],
      "sideEffects": [
        "Usually well tolerated; rare mild nausea on an empty stomach."
      ],
      "sourceReference": "CDSCO Nutritional Supplement Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily after a meal.",
      "durationLimit": "Consult a doctor if weakness or fatigue persists.",
      "sourceReference": "CDSCO OTC Supplement Label"
    }
  },
  "cyanocobalamin-b12:15mcg+pyridoxine-b6:3mg+thiamine-b1:10mg|tablet": {
    "key": "cyanocobalamin-b12:15mcg+pyridoxine-b6:3mg+thiamine-b1:10mg|tablet",
    "genericIngredients": [
      {
        "name": "Thiamine (B1)",
        "strength": "10 mg"
      },
      {
        "name": "Pyridoxine (B6)",
        "strength": "3 mg"
      },
      {
        "name": "Cyanocobalamin (B12)",
        "strength": "15 mcg"
      }
    ],
    "expectedStrength": "B1 / B6 / B12",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "vitamin",
      "nerve",
      "tingling",
      "jhunjhuni",
      "weakness",
      "b12"
    ],
    "learn": {
      "commonUses": [
        "Supports nerve health and relieves vitamin B deficiency or tingling."
      ],
      "precautions": [
        "Do not exceed 1 tablet daily unless advised by a doctor."
      ],
      "sideEffects": [
        "Usually well tolerated; harmless bright yellow urine."
      ],
      "sourceReference": "CDSCO Neurotropic B-Vitamin Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "1 tablet once daily after food.",
      "durationLimit": "Consult a doctor if numbness or tingling continues.",
      "sourceReference": "CDSCO OTC Supplement Label"
    }
  },
  "chlorpheniramine:2mg+dextromethorphan:10mg|syrup": {
    "key": "chlorpheniramine:2mg+dextromethorphan:10mg|syrup",
    "genericIngredients": [
      {
        "name": "Dextromethorphan",
        "strength": "10 mg"
      },
      {
        "name": "Chlorpheniramine",
        "strength": "2 mg"
      }
    ],
    "expectedStrength": "10 mg / 2 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "dry cough",
      "cold",
      "throat"
    ],
    "learn": {
      "commonUses": [
        "Relieves dry, irritating cough and allergic throat tickle."
      ],
      "precautions": [
        "May cause drowsiness; avoid driving.",
        "Do not give to children under 4 years without a doctor's advice."
      ],
      "sideEffects": [
        "Drowsiness or dry mouth."
      ],
      "sourceReference": "CDSCO / openFDA Cough Suppressant Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": true,
      "generalLabelNote": "General adult guidance (not a personal prescription):",
      "directions": "5 to 10 ml every 6 to 8 hours as needed. Use a measuring spoon, not a kitchen spoon.",
      "durationLimit": "See a doctor if cough lasts more than 7 days or is accompanied by high fever.",
      "sourceReference": "CDSCO OTC Cough Label"
    }
  },
  "ambroxol:30mg+guaifenesin:50mg+terbutaline:1.25mg|syrup": {
    "key": "ambroxol:30mg+guaifenesin:50mg+terbutaline:1.25mg|syrup",
    "genericIngredients": [
      {
        "name": "Ambroxol",
        "strength": "30 mg"
      },
      {
        "name": "Guaifenesin",
        "strength": "50 mg"
      },
      {
        "name": "Terbutaline",
        "strength": "1.25 mg"
      }
    ],
    "expectedStrength": "30 mg / 50 mg / 1.25 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "phlegm",
      "balgam",
      "chest",
      "mucus"
    ],
    "learn": {
      "commonUses": [
        "Loosens thick mucus and eases wet/chesty cough."
      ],
      "precautions": [
        "Drink plenty of warm water to help thin mucus.",
        "Consult a doctor if you have heart disease or high blood pressure."
      ],
      "sideEffects": [
        "Mild hand tremors, fast heartbeat, or nausea."
      ],
      "sourceReference": "CDSCO Mucolytic Bronchodilator Label",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription wet-cough syrup; confirm dose with your doctor.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "aceclofenac:100mg|tablet": {
    "key": "aceclofenac:100mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "100 mg"
      }
    ],
    "expectedStrength": "100 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "joint",
      "back",
      "arthritis",
      "swelling",
      "soojan"
    ],
    "learn": {
      "commonUses": [
        "Relieves joint pain, arthritis, back pain, and inflammation."
      ],
      "precautions": [
        "Take after food to reduce stomach irritation.",
        "Avoid if you have stomach ulcers, severe kidney/liver disease, or are in late pregnancy."
      ],
      "sideEffects": [
        "Mild acidity, nausea, or dizziness."
      ],
      "sourceReference": "NFI / CDSCO Aceclofenac Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription pain/anti-inflammatory medicine; follow your doctor's dose.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "aceclofenac:200mg|tablet": {
    "key": "aceclofenac:200mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "200 mg"
      }
    ],
    "expectedStrength": "200 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "joint",
      "back",
      "arthritis",
      "swelling",
      "soojan"
    ],
    "learn": {
      "commonUses": [
        "Once-daily controlled-release relief for joint, back, and arthritis pain."
      ],
      "precautions": [
        "Swallow whole with water after a meal; do not crush or chew.",
        "Avoid if you have stomach ulcers or severe kidney/heart disease."
      ],
      "sideEffects": [
        "Acidity, stomach discomfort, or mild dizziness."
      ],
      "sourceReference": "CDSCO Aceclofenac CR 200 mg Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription controlled-release medicine; take only as prescribed.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "aceclofenac:100mg+chlorzoxazone:250mg+paracetamol:325mg|tablet": {
    "key": "aceclofenac:100mg+chlorzoxazone:250mg+paracetamol:325mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "100 mg"
      },
      {
        "name": "Paracetamol",
        "strength": "325 mg"
      },
      {
        "name": "Chlorzoxazone",
        "strength": "250 mg"
      }
    ],
    "expectedStrength": "100 mg / 325 mg / 250 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "muscle",
      "spasm",
      "back",
      "neck",
      "sprain"
    ],
    "learn": {
      "commonUses": [
        "Relieves painful muscle spasms, stiff neck, backache, and sprains."
      ],
      "precautions": [
        "May cause drowsiness; avoid driving or alcohol.",
        "Do not combine with other paracetamol medicines; take after food."
      ],
      "sideEffects": [
        "Drowsiness, dizziness, or mild stomach upset."
      ],
      "sourceReference": "CDSCO Aceclofenac + Paracetamol + Chlorzoxazone Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription muscle-relaxant combination; follow your doctor's instructions.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "aceclofenac:100mg+thiocolchicoside:4mg|tablet": {
    "key": "aceclofenac:100mg+thiocolchicoside:4mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "100 mg"
      },
      {
        "name": "Thiocolchicoside",
        "strength": "4 mg"
      }
    ],
    "expectedStrength": "100 mg / 4 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "muscle",
      "spasm",
      "back",
      "neck",
      "sprain"
    ],
    "learn": {
      "commonUses": [
        "Treats acute back pain, neck stiffness, and painful muscle spasms."
      ],
      "precautions": [
        "Take after food; may cause mild drowsiness.",
        "Avoid during pregnancy and breastfeeding."
      ],
      "sideEffects": [
        "Drowsiness, nausea, or mild stomach discomfort."
      ],
      "sourceReference": "CDSCO Aceclofenac + Thiocolchicoside 4 mg Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription muscle-relaxant combination; use only for the prescribed days.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "aceclofenac:100mg+thiocolchicoside:8mg|tablet": {
    "key": "aceclofenac:100mg+thiocolchicoside:8mg|tablet",
    "genericIngredients": [
      {
        "name": "Aceclofenac",
        "strength": "100 mg"
      },
      {
        "name": "Thiocolchicoside",
        "strength": "8 mg"
      }
    ],
    "expectedStrength": "100 mg / 8 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "pain",
      "dard",
      "muscle",
      "spasm",
      "back",
      "neck",
      "sprain"
    ],
    "learn": {
      "commonUses": [
        "Stronger muscle-relaxant combination for severe back or muscle spasms."
      ],
      "precautions": [
        "Take after food; avoid driving if drowsy.",
        "Avoid in pregnancy and do not exceed prescribed duration."
      ],
      "sideEffects": [
        "Drowsiness, dizziness, or mild acidity."
      ],
      "sourceReference": "CDSCO Aceclofenac + Thiocolchicoside 8 mg Monograph",
      "revision": "in-cat-2026-02"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription muscle-relaxant combination; follow your doctor's exact dose.",
      "sourceReference": "CDSCO Schedule H"
    }
  },
  "domperidone:10mg+naproxen:500mg|tablet": {
    "key": "domperidone:10mg+naproxen:500mg|tablet",
    "genericIngredients": [
      {
        "name": "Naproxen",
        "strength": "500 mg"
      },
      {
        "name": "Domperidone",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "500 mg / 10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [],
    "learn": {
      "commonUses": [
        "Used for migraine with nausea."
      ],
      "precautions": [
        "Use only as prescribed. Ask your doctor or pharmacist to check your other medicines."
      ],
      "sideEffects": [
        "Dizziness or dry mouth."
      ],
      "sourceReference": "Tata 1mg · Naxdom 500",
      "revision": "https://www.1mg.com/drugs/naxdom-500-tablet-677272"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "domperidone:10mg+naproxen:250mg|tablet": {
    "key": "domperidone:10mg+naproxen:250mg|tablet",
    "genericIngredients": [
      {
        "name": "Naproxen",
        "strength": "250 mg"
      },
      {
        "name": "Domperidone",
        "strength": "10 mg"
      }
    ],
    "expectedStrength": "250 mg / 10 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [],
    "learn": {
      "commonUses": [
        "Used for migraine with nausea."
      ],
      "precautions": [
        "Use only as prescribed. Ask your doctor or pharmacist to check your other medicines."
      ],
      "sideEffects": [
        "Dizziness or dry mouth."
      ],
      "sourceReference": "Tata 1mg · Naxdom 250",
      "revision": "https://www.1mg.com/drugs/naxdom-250-tablet-675808"
    },
    "nonPrescription": {
      "applicable": false
    }
  },
  "losartan:50mg|tablet": {
    "key": "losartan:50mg|tablet",
    "genericIngredients": [
      {
        "name": "Losartan",
        "strength": "50 mg"
      }
    ],
    "expectedStrength": "50 mg",
    "expectedFormulation": "Tablet",
    "symptomTags": [
      "blood pressure",
      "hypertension",
      "heart"
    ],
    "learn": {
      "commonUses": [
        "Used for high blood pressure and some heart conditions when prescribed."
      ],
      "precautions": [
        "Take only as prescribed. Ask a doctor or pharmacist to check your other medicines."
      ],
      "sideEffects": [
        "Dizziness or tiredness can occur."
      ],
      "sourceReference": "Tata 1mg · Losar 50 · https://www.1mg.com/drugs/losar-50-tablet-74731",
      "revision": "in-cat-2026-12"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription medicine; confirm the dose with your doctor.",
      "sourceReference": "Tata 1mg · Losar 50"
    }
  },
  "human-insulin:100iu/ml|injection": {
    "key": "human-insulin:100iu/ml|injection",
    "genericIngredients": [
      {
        "name": "Human insulin",
        "strength": "100 IU/ml"
      }
    ],
    "expectedStrength": "100 IU/ml",
    "expectedFormulation": "Injection",
    "symptomTags": [
      "diabetes",
      "blood sugar"
    ],
    "learn": {
      "commonUses": [
        "Prescription insulin used to control blood glucose."
      ],
      "precautions": [
        "Dose and timing must be set by a clinician. Follow the printed storage instructions and never change the dose yourself."
      ],
      "sideEffects": [
        "Low blood sugar can occur and needs urgent attention."
      ],
      "sourceReference": "CDSCO · Recombinant Human Insulin 100 Units/ml · https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2018/UploadCTApprovals/78.pdf",
      "revision": "in-cat-2026-12"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription injection; verify the exact product and dose with a clinician.",
      "sourceReference": "CDSCO · Recombinant Human Insulin 100 Units/ml"
    }
  },
  "ammonium-chloride:60mg+chlorpheniramine:2.5mg+dextromethorphan:5mg+guaifenesin:50mg|syrup": {
    "key": "ammonium-chloride:60mg+chlorpheniramine:2.5mg+dextromethorphan:5mg+guaifenesin:50mg|syrup",
    "genericIngredients": [
      {
        "name": "Dextromethorphan",
        "strength": "5 mg"
      },
      {
        "name": "Chlorpheniramine",
        "strength": "2.5 mg"
      },
      {
        "name": "Guaifenesin",
        "strength": "50 mg"
      },
      {
        "name": "Ammonium Chloride",
        "strength": "60 mg"
      }
    ],
    "expectedStrength": "5 mg / 2.5 mg / 50 mg / 60 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "dry cough",
      "allergy"
    ],
    "learn": {
      "commonUses": [
        "Symptomatic relief of dry, irritating, or allergic cough."
      ],
      "precautions": [
        "May cause drowsiness; avoid alcohol and driving.",
        "Do not use for children without a clinician's advice."
      ],
      "sideEffects": [
        "Drowsiness, dry mouth, or stomach upset."
      ],
      "sourceReference": "Franco-Indian Grilinctus product page",
      "revision": "https://www.francoindian.com/products/grilinctus.htm"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Cough syrup; use only as directed by a doctor or pharmacist.",
      "sourceReference": "Franco-Indian product label"
    }
  },
  "chlorpheniramine:4mg+dextromethorphan:10mg|syrup": {
    "key": "chlorpheniramine:4mg+dextromethorphan:10mg|syrup",
    "genericIngredients": [
      {
        "name": "Dextromethorphan",
        "strength": "10 mg"
      },
      {
        "name": "Chlorpheniramine",
        "strength": "4 mg"
      }
    ],
    "expectedStrength": "10 mg / 4 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "dry cough"
    ],
    "learn": {
      "commonUses": [
        "Symptomatic relief of dry, irritating cough."
      ],
      "precautions": [
        "May cause drowsiness; avoid alcohol and driving.",
        "Check with a clinician before use with antidepressants or sedatives."
      ],
      "sideEffects": [
        "Drowsiness, dizziness, or dry mouth."
      ],
      "sourceReference": "Pfizer Corex DX product label",
      "revision": "https://labeling.pfizer.com/ShowLabeling.aspx?id=14886"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription cough syrup; follow the prescribed dose.",
      "sourceReference": "Pfizer product label"
    }
  },
  "bromhexine:8mg+terbutaline:2.5mg|syrup": {
    "key": "bromhexine:8mg+terbutaline:2.5mg|syrup",
    "genericIngredients": [
      {
        "name": "Bromhexine",
        "strength": "8 mg"
      },
      {
        "name": "Terbutaline",
        "strength": "2.5 mg"
      }
    ],
    "expectedStrength": "8 mg / 2.5 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "phlegm",
      "balgam"
    ],
    "learn": {
      "commonUses": [
        "Helps loosen mucus in a productive cough."
      ],
      "precautions": [
        "Use under medical advice, especially with heart disease, high blood pressure, or thyroid disease."
      ],
      "sideEffects": [
        "Nausea, tremor, or fast heartbeat."
      ],
      "sourceReference": "Franco-Indian Grilinctus-BM product information",
      "revision": "https://ijcp.in/Admin/CMS/PDF/8.CaseReport_IJCPJan2023.pdf"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription expectorant/bronchodilator syrup; confirm the dose with a clinician.",
      "sourceReference": "Product label"
    }
  },
  "ambroxol:30mg+guaifenesin:50mg+levosalbutamol:1mg|syrup": {
    "key": "ambroxol:30mg+guaifenesin:50mg+levosalbutamol:1mg|syrup",
    "genericIngredients": [
      {
        "name": "Ambroxol",
        "strength": "30 mg"
      },
      {
        "name": "Guaifenesin",
        "strength": "50 mg"
      },
      {
        "name": "Levosalbutamol",
        "strength": "1 mg"
      }
    ],
    "expectedStrength": "30 mg / 50 mg / 1 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "phlegm",
      "balgam",
      "chest"
    ],
    "learn": {
      "commonUses": [
        "Helps loosen mucus and ease wheezing with a wet or chesty cough."
      ],
      "precautions": [
        "Use under medical advice, particularly with heart disease, high blood pressure, or diabetes."
      ],
      "sideEffects": [
        "Tremor, fast heartbeat, nausea, or headache."
      ],
      "sourceReference": "Mankind Asthakind-LS product information",
      "revision": "https://www.mkcpharma.in/product/asthakind-ls"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription bronchodilator syrup; use only as directed.",
      "sourceReference": "Mankind product information"
    }
  },
  "ambroxol:15mg+salbutamol:1mg|syrup": {
    "key": "ambroxol:15mg+salbutamol:1mg|syrup",
    "genericIngredients": [
      {
        "name": "Ambroxol",
        "strength": "15 mg"
      },
      {
        "name": "Salbutamol",
        "strength": "1 mg"
      }
    ],
    "expectedStrength": "15 mg / 1 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "phlegm",
      "wheezing"
    ],
    "learn": {
      "commonUses": [
        "Helps loosen mucus and open the airways in prescribed cough conditions."
      ],
      "precautions": [
        "Use with caution in heart disease, high blood pressure, thyroid disease, or diabetes."
      ],
      "sideEffects": [
        "Tremor, palpitations, headache, or nausea."
      ],
      "sourceReference": "Aristo Ambrodil-S product listing",
      "revision": "https://www.aristopharma.co.in/products/page/2/"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription bronchodilator syrup; confirm the dose with a clinician.",
      "sourceReference": "Aristo product listing"
    }
  },
  "bromhexine:2mg+guaifenesin:50mg+terbutaline:1.25mg|syrup": {
    "key": "bromhexine:2mg+guaifenesin:50mg+terbutaline:1.25mg|syrup",
    "genericIngredients": [
      {
        "name": "Bromhexine",
        "strength": "2 mg"
      },
      {
        "name": "Guaifenesin",
        "strength": "50 mg"
      },
      {
        "name": "Terbutaline",
        "strength": "1.25 mg"
      }
    ],
    "expectedStrength": "2 mg / 50 mg / 1.25 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "phlegm",
      "balgam"
    ],
    "learn": {
      "commonUses": [
        "Helps loosen mucus in a productive cough."
      ],
      "precautions": [
        "Use under medical advice, especially for children or people with heart disease."
      ],
      "sideEffects": [
        "Nausea, tremor, or fast heartbeat."
      ],
      "sourceReference": "Mankind Asthakind product listing",
      "revision": "https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Prescription cough syrup; follow the label or clinician's instructions.",
      "sourceReference": "Mankind product list"
    }
  },
  "chlorpheniramine:2mg+dextromethorphan:10mg+phenylephrine:5mg|syrup": {
    "key": "chlorpheniramine:2mg+dextromethorphan:10mg+phenylephrine:5mg|syrup",
    "genericIngredients": [
      {
        "name": "Dextromethorphan",
        "strength": "10 mg"
      },
      {
        "name": "Chlorpheniramine",
        "strength": "2 mg"
      },
      {
        "name": "Phenylephrine",
        "strength": "5 mg"
      }
    ],
    "expectedStrength": "10 mg / 2 mg / 5 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "cold",
      "nasal congestion"
    ],
    "learn": {
      "commonUses": [
        "Temporary relief of dry cough and associated cold symptoms."
      ],
      "precautions": [
        "May cause drowsiness or raise blood pressure; use cautiously with hypertension."
      ],
      "sideEffects": [
        "Drowsiness, dry mouth, dizziness, or palpitations."
      ],
      "sourceReference": "Glenmark Ascoril-D product information",
      "revision": "https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Cough-and-cold syrup; use only as directed by a doctor or pharmacist.",
      "sourceReference": "Glenmark product information"
    }
  },
  "ambroxol:30mg|syrup": {
    "key": "ambroxol:30mg|syrup",
    "genericIngredients": [
      {
        "name": "Ambroxol",
        "strength": "30 mg"
      }
    ],
    "expectedStrength": "30 mg per 5 ml",
    "expectedFormulation": "Syrup",
    "symptomTags": [
      "cough",
      "khansi",
      "phlegm",
      "balgam"
    ],
    "learn": {
      "commonUses": [
        "Helps loosen and clear mucus in a productive cough."
      ],
      "precautions": [
        "Use under medical advice for children, pregnancy, or persistent cough."
      ],
      "sideEffects": [
        "Nausea, stomach upset, or dry mouth."
      ],
      "sourceReference": "Aristo Ambrodil product listing",
      "revision": "https://www.aristopharma.co.in/products/page/2/"
    },
    "nonPrescription": {
      "applicable": false,
      "generalLabelNote": "Cough expectorant; follow the label or clinician's instructions.",
      "sourceReference": "Aristo product listing"
    }
  }
};
