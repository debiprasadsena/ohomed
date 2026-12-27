export interface BrandEntry {
  id: string;
  brandName: string;
  monographKey: string;
  manufacturer: string;
  releaseType: string;
  packPhotoAlt: string;
  aliases?: string[];
  packColor?: string;
  labelStatus: "current" | "retired";
  sourceRevision: string;
}

export const REAL_BRANDS: Record<string, BrandEntry> = {
  "dolo-650": {
    "id": "dolo-650",
    "brandName": "Dolo 650",
    "monographKey": "paracetamol:650mg|tablet",
    "manufacturer": "Micro Labs Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Dolo 650 mg Paracetamol tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "calpol-500": {
    "id": "calpol-500",
    "brandName": "Calpol 500",
    "monographKey": "paracetamol:500mg|tablet",
    "manufacturer": "GlaxoSmithKline Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Calpol 500 mg Paracetamol tablet pack",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "crocin-advance-500": {
    "id": "crocin-advance-500",
    "brandName": "Crocin Advance 500",
    "monographKey": "paracetamol:500mg|tablet",
    "manufacturer": "Haleon / GlaxoSmithKline Consumer",
    "releaseType": "Fast release",
    "packPhotoAlt": "Crocin Advance 500 mg tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "combiflam": {
    "id": "combiflam",
    "brandName": "Combiflam",
    "monographKey": "ibuprofen:400mg+paracetamol:325mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Combiflam Ibuprofen 400 mg and Paracetamol 325 mg strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "pan-40": {
    "id": "pan-40",
    "brandName": "Pan 40",
    "monographKey": "pantoprazole:40mg|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Pan 40 Pantoprazole 40 mg tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "pan-d": {
    "id": "pan-d",
    "brandName": "Pan-D",
    "monographKey": "domperidone:30mg+pantoprazole:40mg|capsule",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Modified release",
    "packPhotoAlt": "Pan-D Pantoprazole 40 mg and Domperidone 30 mg capsule strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "azithral-500": {
    "id": "azithral-500",
    "brandName": "Azithral 500",
    "monographKey": "azithromycin:500mg|tablet",
    "manufacturer": "Alembic Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Azithral 500 mg Azithromycin tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "augmentin-625": {
    "id": "augmentin-625",
    "brandName": "Augmentin 625 Duo",
    "monographKey": "amoxicillin:500mg+clavulanic-acid:125mg|tablet",
    "manufacturer": "GlaxoSmithKline Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Augmentin 625 Duo tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "allegra-120": {
    "id": "allegra-120",
    "brandName": "Allegra 120",
    "monographKey": "fexofenadine:120mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Allegra 120 mg Fexofenadine tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "montair-lc": {
    "id": "montair-lc",
    "brandName": "Montair LC",
    "monographKey": "levocetirizine:5mg+montelukast:10mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Montair LC tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "cetirizine-10": {
    "id": "cetirizine-10",
    "brandName": "Okacet / Cetirizine 10",
    "monographKey": "cetirizine:10mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Cetirizine 10 mg allergy tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "glycomet-500": {
    "id": "glycomet-500",
    "brandName": "Glycomet 500",
    "monographKey": "metformin:500mg|tablet",
    "manufacturer": "USV Private Limited",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Glycomet 500 Metformin 500 mg tablet strip",
    "aliases": [
      "Glycomet 500mg",
      "Glycomet-500"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "glycomet-850": {
    "id": "glycomet-850",
    "brandName": "Glycomet 850",
    "monographKey": "metformin:850mg|tablet",
    "manufacturer": "USV Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Glycomet 850 mg Metformin tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "telma-40": {
    "id": "telma-40",
    "brandName": "Telma 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Glenmark Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telma 40 mg Telmisartan tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "shelcal-500": {
    "id": "shelcal-500",
    "brandName": "Shelcal 500",
    "monographKey": "elemental-calcium:500mg+vitamin-d3:250iu|tablet",
    "manufacturer": "Torrent Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Shelcal 500 Calcium and Vitamin D3 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "zerodol-p": {
    "id": "zerodol-p",
    "brandName": "Zerodol-P",
    "monographKey": "aceclofenac:100mg+paracetamol:325mg|tablet",
    "manufacturer": "Ipca Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zerodol-P Aceclofenac 100 mg and Paracetamol 325 mg tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "zerodol-sp": {
    "id": "zerodol-sp",
    "brandName": "Zerodol-SP",
    "monographKey": "aceclofenac:100mg+paracetamol:325mg+serratiopeptidase:15mg|tablet",
    "manufacturer": "Ipca Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zerodol-SP Aceclofenac, Paracetamol and Serratiopeptidase tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "levocetirizine-5": {
    "id": "levocetirizine-5",
    "brandName": "1-AL / Levocetirizine 5",
    "monographKey": "levocetirizine:5mg|tablet",
    "manufacturer": "FDC Ltd / Generic",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Levocetirizine 5 mg allergy tablet strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "omez-20": {
    "id": "omez-20",
    "brandName": "Omez 20",
    "monographKey": "omeprazole:20mg|capsule",
    "manufacturer": "Dr. Reddy's Laboratories",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Omez 20 mg Omeprazole capsule strip",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "sinarest": {
    "id": "sinarest",
    "brandName": "Sinarest New",
    "monographKey": "chlorpheniramine:2mg+paracetamol:500mg+phenylephrine:10mg|tablet",
    "manufacturer": "Centaur Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Sinarest cold and fever tablet strip",
    "aliases": [
      "Sinarest",
      "Sinarest New",
      "Sinarest Tablet"
    ],
    "packColor": "#e8f2fc",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "calpol-650": {
    "id": "calpol-650",
    "brandName": "Calpol 650",
    "monographKey": "paracetamol:650mg|tablet",
    "manufacturer": "GlaxoSmithKline Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Calpol 650 mg Paracetamol tablet strip",
    "aliases": [
      "Calpol 650",
      "Calpol 650+",
      "Paracetamol 650"
    ],
    "packColor": "#fdecf0",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "brufen-400": {
    "id": "brufen-400",
    "brandName": "Brufen 400",
    "monographKey": "ibuprofen:400mg|tablet",
    "manufacturer": "Abbott India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Brufen 400 mg Ibuprofen tablet strip",
    "aliases": [
      "Brufen",
      "Brufen 400",
      "Ibuprofen 400"
    ],
    "packColor": "#fce8ee",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "digene": {
    "id": "digene",
    "brandName": "Digene",
    "monographKey": "dried-aluminium-hydroxide:300mg+simethicone:25mg|tablet",
    "manufacturer": "Abbott India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Digene chewable antacid tablet strip",
    "aliases": [
      "Digene",
      "Digene Tablet",
      "Antacid"
    ],
    "packColor": "#fce8f3",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "amaryl-1": {
    "id": "amaryl-1",
    "brandName": "Amaryl 1",
    "monographKey": "glimepiride:1mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amaryl 1 mg Glimepiride tablet strip",
    "aliases": [
      "Amaryl 1",
      "Amaryl 1mg",
      "Glimepiride 1mg",
      "Glimy 1"
    ],
    "packColor": "#e6f5ee",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "pantocid-40": {
    "id": "pantocid-40",
    "brandName": "Pantocid 40",
    "monographKey": "pantoprazole:40mg|tablet",
    "manufacturer": "Sun Pharmaceutical",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Pantocid 40 mg tablet strip",
    "aliases": [
      "Pantocid",
      "Pantocid 40",
      "Pantop 40"
    ],
    "packColor": "#fff4e5",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "moxikind-cv-625": {
    "id": "moxikind-cv-625",
    "brandName": "Moxikind-CV 625",
    "monographKey": "amoxicillin:500mg+clavulanic-acid:125mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Moxikind-CV 625 antibiotic tablet strip",
    "aliases": [
      "Moxikind CV",
      "Moxikind 625",
      "Clavam 625"
    ],
    "packColor": "#eef2ff",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "ciplox-500": {
    "id": "ciplox-500",
    "brandName": "Ciplox 500",
    "monographKey": "ciprofloxacin:500mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Ciplox 500 mg tablet strip",
    "aliases": [
      "Ciplox",
      "Ciplox 500",
      "Ciprofloxacin 500"
    ],
    "packColor": "#f3f4f6",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "atorva-10": {
    "id": "atorva-10",
    "brandName": "Atorva 10",
    "monographKey": "atorvastatin:10mg|tablet",
    "manufacturer": "Zydus Lifesciences",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Atorva 10 mg cholesterol tablet strip",
    "aliases": [
      "Atorva",
      "Atorva 10",
      "Atorvastatin 10",
      "Atorlip 10"
    ],
    "packColor": "#edf7f2",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "ecosprin-75": {
    "id": "ecosprin-75",
    "brandName": "Ecosprin 75",
    "monographKey": "aspirin:75mg|tablet",
    "manufacturer": "USV Pvt Ltd",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Ecosprin 75 mg tablet strip",
    "aliases": [
      "Ecosprin",
      "Ecosprin 75",
      "Aspirin 75"
    ],
    "packColor": "#fef2f2",
    "labelStatus": "current",
    "sourceRevision": "in-rx-2026-01"
  },
  "becosules": {
    "id": "becosules",
    "brandName": "Becosules",
    "monographKey": "vitamin-b-complex:50mg+vitamin-c:150mg|capsule",
    "manufacturer": "Pfizer India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Becosules orange vitamin capsule strip",
    "aliases": [
      "Becosules",
      "Becosules Z",
      "Vitamin B Complex"
    ],
    "packColor": "#fff7ed",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "limcee-500": {
    "id": "limcee-500",
    "brandName": "Limcee 500",
    "monographKey": "ascorbic-acid-vitamin-c:500mg|tablet",
    "manufacturer": "Abbott India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Limcee 500 mg chewable Vitamin C strip",
    "aliases": [
      "Limcee",
      "Limcee 500",
      "Vitamin C 500",
      "Celin 500"
    ],
    "packColor": "#fffbeb",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "electral-ors": {
    "id": "electral-ors",
    "brandName": "Electral ORS",
    "monographKey": "oral-rehydration-salts:21.8g|sachet",
    "manufacturer": "FDC Ltd",
    "releaseType": "Powder for solution",
    "packPhotoAlt": "Electral ORS powder sachet",
    "aliases": [
      "Electral",
      "ORS",
      "Electral ORS"
    ],
    "packColor": "#eff6ff",
    "labelStatus": "current",
    "sourceRevision": "in-otc-2026-01"
  },
  "pacimol-650": {
    "id": "pacimol-650",
    "brandName": "Pacimol 650",
    "monographKey": "paracetamol:650mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Pacimol 650 mg Paracetamol tablet strip",
    "aliases": [
      "Pacimol",
      "P-650"
    ],
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "p-650": {
    "id": "p-650",
    "brandName": "P-650",
    "monographKey": "paracetamol:650mg|tablet",
    "manufacturer": "Apex Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "P-650 Paracetamol 650 mg tablet strip",
    "aliases": [
      "P650"
    ],
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "pacimol-500": {
    "id": "pacimol-500",
    "brandName": "Pacimol 500",
    "monographKey": "paracetamol:500mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Pacimol 500 mg Paracetamol tablet strip",
    "aliases": [
      "P-500"
    ],
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "crocin-650": {
    "id": "crocin-650",
    "brandName": "Crocin 650",
    "monographKey": "paracetamol:650mg|tablet",
    "manufacturer": "Haleon / GlaxoSmithKline",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Crocin 650 mg Paracetamol tablet strip",
    "aliases": [
      "Crocin Pain Relief"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "febrinil-500": {
    "id": "febrinil-500",
    "brandName": "Febrinil 500",
    "monographKey": "paracetamol:500mg|tablet",
    "manufacturer": "Medley Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Febrinil 500 mg Paracetamol tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "sumo-l": {
    "id": "sumo-l",
    "brandName": "Sumo L 650",
    "monographKey": "paracetamol:650mg|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Sumo L 650 mg Paracetamol tablet strip",
    "aliases": [
      "Sumo L"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "ibugesic-plus": {
    "id": "ibugesic-plus",
    "brandName": "Ibugesic Plus",
    "monographKey": "ibuprofen:400mg+paracetamol:325mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Ibugesic Plus Ibuprofen + Paracetamol tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "flexon": {
    "id": "flexon",
    "brandName": "Flexon",
    "monographKey": "ibuprofen:400mg+paracetamol:325mg|tablet",
    "manufacturer": "Aristo Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Flexon Ibuprofen + Paracetamol tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "voveran-50": {
    "id": "voveran-50",
    "brandName": "Voveran 50 GE",
    "monographKey": "diclofenac-sodium:50mg|tablet",
    "manufacturer": "Novartis India",
    "releaseType": "Gastro-resistant",
    "packPhotoAlt": "Voveran 50 mg Diclofenac tablet strip",
    "aliases": [
      "Voveran 50"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "voveran-sr-100": {
    "id": "voveran-sr-100",
    "brandName": "Voveran SR 100",
    "monographKey": "diclofenac-sodium:100mg|tablet",
    "manufacturer": "Novartis India",
    "releaseType": "Sustained release",
    "packPhotoAlt": "Voveran SR 100 mg Diclofenac tablet strip",
    "aliases": [
      "Voveran SR"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "dynapar-50": {
    "id": "dynapar-50",
    "brandName": "Dynapar 50",
    "monographKey": "diclofenac-sodium:50mg|tablet",
    "manufacturer": "Troikaa Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Dynapar 50 mg Diclofenac tablet strip",
    "packColor": "#eef3f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "nise-100": {
    "id": "nise-100",
    "brandName": "Nise 100",
    "monographKey": "nimesulide:100mg|tablet",
    "manufacturer": "Dr. Reddy's Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Nise 100 mg Nimesulide tablet strip",
    "aliases": [
      "Nise"
    ],
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "nice-100": {
    "id": "nice-100",
    "brandName": "Nimulid 100",
    "monographKey": "nimesulide:100mg|tablet",
    "manufacturer": "Panacea Biotec",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Nimulid 100 mg Nimesulide tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "hifenac-p": {
    "id": "hifenac-p",
    "brandName": "Hifenac-P",
    "monographKey": "aceclofenac:100mg+paracetamol:325mg|tablet",
    "manufacturer": "Intas Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Hifenac-P Aceclofenac + Paracetamol tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "aceclo-plus": {
    "id": "aceclo-plus",
    "brandName": "Aceclo Plus",
    "monographKey": "aceclofenac:100mg+paracetamol:325mg|tablet",
    "manufacturer": "Aristo Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Aceclo Plus Aceclofenac + Paracetamol tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "hifenac-d": {
    "id": "hifenac-d",
    "brandName": "Aldigesic-SP",
    "monographKey": "aceclofenac:100mg+paracetamol:325mg+serratiopeptidase:15mg|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Aldigesic-SP Aceclofenac + Paracetamol + Serratiopeptidase tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "meftal-spas": {
    "id": "meftal-spas",
    "brandName": "Meftal-Spas",
    "monographKey": "dicyclomine:10mg+mefenamic-acid:250mg|tablet",
    "manufacturer": "Blue Cross Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Meftal-Spas antispasmodic tablet strip",
    "aliases": [
      "Meftal Spas"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "drotin-ds": {
    "id": "drotin-ds",
    "brandName": "Drotin-DS",
    "monographKey": "drotaverine:80mg|tablet",
    "manufacturer": "Walter Bushnell",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Drotin-DS 80 mg Drotaverine tablet strip",
    "aliases": [
      "Drotin 80"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "saridon": {
    "id": "saridon",
    "brandName": "Saridon",
    "monographKey": "caffeine:50mg+paracetamol:500mg+propyphenazone:150mg|tablet",
    "manufacturer": "Bayer Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Saridon headache relief tablet strip",
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "disprin": {
    "id": "disprin",
    "brandName": "Disprin",
    "monographKey": "aspirin:325mg|tablet",
    "manufacturer": "Reckitt Benckiser",
    "releaseType": "Dispersible",
    "packPhotoAlt": "Disprin Aspirin 325 mg dispersible tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "pantop-40": {
    "id": "pantop-40",
    "brandName": "Pantop 40",
    "monographKey": "pantoprazole:40mg|tablet",
    "manufacturer": "Aristo Pharmaceuticals",
    "releaseType": "Gastro-resistant",
    "packPhotoAlt": "Pantop 40 mg Pantoprazole tablet strip",
    "aliases": [
      "Pantop-40",
      "Pantop 40mg",
      "Pantop-40 mg"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "pantosec-40": {
    "id": "pantosec-40",
    "brandName": "Pantosec 40",
    "monographKey": "pantoprazole:40mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Gastro-resistant",
    "packPhotoAlt": "Pantosec 40 mg Pantoprazole tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "pantop-d-sr": {
    "id": "pantop-d-sr",
    "brandName": "Pantop-D SR",
    "monographKey": "domperidone:30mg+pantoprazole:40mg|capsule",
    "manufacturer": "Aristo Pharmaceuticals",
    "releaseType": "Sustained release",
    "packPhotoAlt": "Pantop-D SR capsule strip",
    "aliases": [
      "Pantop D"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "pantocid-d-sr": {
    "id": "pantocid-d-sr",
    "brandName": "Pantocid D SR",
    "monographKey": "domperidone:30mg+pantoprazole:40mg|capsule",
    "manufacturer": "Sun Pharmaceutical",
    "releaseType": "Sustained release",
    "packPhotoAlt": "Pantocid D SR capsule strip",
    "packColor": "#eef3f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "omee-20": {
    "id": "omee-20",
    "brandName": "Omee 20",
    "monographKey": "omeprazole:20mg|capsule",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Omee 20 mg Omeprazole capsule strip",
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "rantac-150": {
    "id": "rantac-150",
    "brandName": "Rantac 150",
    "monographKey": "ranitidine:150mg|tablet",
    "manufacturer": "J.B. Chemicals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Rantac 150 mg Ranitidine tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zinetac-150": {
    "id": "zinetac-150",
    "brandName": "Zinetac 150",
    "monographKey": "ranitidine:150mg|tablet",
    "manufacturer": "GlaxoSmithKline",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zinetac 150 mg Ranitidine tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "razo-d": {
    "id": "razo-d",
    "brandName": "Razo-D",
    "monographKey": "domperidone:30mg+rabeprazole:20mg|capsule",
    "manufacturer": "Dr. Reddy's Laboratories",
    "releaseType": "Sustained release",
    "packPhotoAlt": "Razo-D Rabeprazole + Domperidone capsule strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "rabicip-d": {
    "id": "rabicip-d",
    "brandName": "Rabicip-D",
    "monographKey": "domperidone:30mg+rabeprazole:20mg|capsule",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Sustained release",
    "packPhotoAlt": "Rabicip-D Rabeprazole + Domperidone capsule strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "nexpro-40": {
    "id": "nexpro-40",
    "brandName": "Nexpro 40",
    "monographKey": "esomeprazole:40mg|tablet",
    "manufacturer": "Torrent Pharmaceuticals",
    "releaseType": "Gastro-resistant",
    "packPhotoAlt": "Nexpro 40 mg Esomeprazole tablet strip",
    "packColor": "#eef3f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "gelusil-mps": {
    "id": "gelusil-mps",
    "brandName": "Gelusil MPS",
    "monographKey": "dried-aluminium-hydroxide:300mg+simethicone:25mg|tablet",
    "manufacturer": "Pfizer Ltd",
    "releaseType": "Chewable",
    "packPhotoAlt": "Gelusil MPS chewable antacid tablet strip",
    "aliases": [
      "Gelusil"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "eno-regular": {
    "id": "eno-regular",
    "brandName": "Eno Fruit Salt",
    "monographKey": "citric-acid:2.18g+sodium-bicarbonate:2.91g|powder",
    "manufacturer": "Haleon / GlaxoSmithKline",
    "releaseType": "Effervescent",
    "packPhotoAlt": "Eno Fruit Salt antacid sachet",
    "aliases": [
      "Eno"
    ],
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "ondem-4": {
    "id": "ondem-4",
    "brandName": "Ondem 4",
    "monographKey": "ondansetron:4mg|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Orally disintegrating",
    "packPhotoAlt": "Ondem 4 mg Ondansetron tablet strip",
    "aliases": [
      "Ondem-MD 4"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "vomikind-md-4": {
    "id": "vomikind-md-4",
    "brandName": "Vomikind-MD 4",
    "monographKey": "ondansetron:4mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Orally disintegrating",
    "packPhotoAlt": "Vomikind-MD 4 mg Ondansetron tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "domstal-10": {
    "id": "domstal-10",
    "brandName": "Domstal 10",
    "monographKey": "domperidone:10mg|tablet",
    "manufacturer": "Torrent Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Domstal 10 mg Domperidone tablet strip",
    "aliases": [
      "Domstal"
    ],
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "eldoper-2": {
    "id": "eldoper-2",
    "brandName": "Eldoper",
    "monographKey": "loperamide:2mg|capsule",
    "manufacturer": "Micro Labs Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Eldoper Loperamide 2 mg capsule strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "roko-2": {
    "id": "roko-2",
    "brandName": "Roko",
    "monographKey": "loperamide:2mg|capsule",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Roko Loperamide 2 mg capsule strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "dulcoflex-5": {
    "id": "dulcoflex-5",
    "brandName": "Dulcoflex 5",
    "monographKey": "bisacodyl:5mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Enteric coated",
    "packPhotoAlt": "Dulcoflex 5 mg Bisacodyl tablet strip",
    "aliases": [
      "Dulcolax"
    ],
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zentel-400": {
    "id": "zentel-400",
    "brandName": "Zentel 400",
    "monographKey": "albendazole:400mg|tablet",
    "manufacturer": "GlaxoSmithKline",
    "releaseType": "Chewable",
    "packPhotoAlt": "Zentel 400 mg Albendazole tablet pack",
    "aliases": [
      "Zentel"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "bandy-400": {
    "id": "bandy-400",
    "brandName": "Bandy 400",
    "monographKey": "albendazole:400mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Chewable",
    "packPhotoAlt": "Bandy 400 mg Albendazole tablet pack",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "cetzine-10": {
    "id": "cetzine-10",
    "brandName": "Cetzine 10",
    "monographKey": "cetirizine:10mg|tablet",
    "manufacturer": "GlaxoSmithKline",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Cetzine 10 mg Cetirizine tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "okacet-10": {
    "id": "okacet-10",
    "brandName": "Okacet 10",
    "monographKey": "cetirizine:10mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Okacet 10 mg Cetirizine tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "xyzal-5": {
    "id": "xyzal-5",
    "brandName": "Xyzal 5",
    "monographKey": "levocetirizine:5mg|tablet",
    "manufacturer": "UCB / Dr. Reddy's",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Xyzal 5 mg Levocetirizine tablet strip",
    "packColor": "#eef3f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "1-al-5": {
    "id": "1-al-5",
    "brandName": "1-AL 5",
    "monographKey": "levocetirizine:5mg|tablet",
    "manufacturer": "FDC Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "1-AL 5 mg Levocetirizine tablet strip",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "allegra-180": {
    "id": "allegra-180",
    "brandName": "Allegra 180",
    "monographKey": "fexofenadine:180mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Allegra 180 mg Fexofenadine tablet strip",
    "packColor": "#f4eef8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "montek-lc": {
    "id": "montek-lc",
    "brandName": "Montek LC",
    "monographKey": "levocetirizine:5mg+montelukast:10mg|tablet",
    "manufacturer": "Sun Pharmaceutical",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Montek LC Montelukast + Levocetirizine tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "telekast-l": {
    "id": "telekast-l",
    "brandName": "Telekast-L",
    "monographKey": "levocetirizine:5mg+montelukast:10mg|tablet",
    "manufacturer": "Lupin Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telekast-L Montelukast + Levocetirizine tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "avil-25": {
    "id": "avil-25",
    "brandName": "Avil 25",
    "monographKey": "pheniramine-maleate:25mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Avil 25 mg Pheniramine tablet strip",
    "aliases": [
      "Avil"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "cheston-cold": {
    "id": "cheston-cold",
    "brandName": "Cheston Cold",
    "monographKey": "chlorpheniramine:2mg+paracetamol:500mg+phenylephrine:10mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Cheston Cold cold & fever tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "wikoryl": {
    "id": "wikoryl",
    "brandName": "Wikoryl",
    "monographKey": "chlorpheniramine:2mg+paracetamol:500mg+phenylephrine:10mg|tablet",
    "manufacturer": "Alembic Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Wikoryl cold & fever tablet strip",
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "azee-500": {
    "id": "azee-500",
    "brandName": "Azee 500",
    "monographKey": "azithromycin:500mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Azee 500 mg Azithromycin tablet strip",
    "aliases": [
      "Azee-500",
      "Azee 500mg"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "azimax-500": {
    "id": "azimax-500",
    "brandName": "Azimax 500",
    "monographKey": "azithromycin:500mg|tablet",
    "manufacturer": "Glenmark Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Azimax 500 mg Azithromycin tablet strip",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "clavam-625": {
    "id": "clavam-625",
    "brandName": "Clavam 625",
    "monographKey": "amoxicillin:500mg+clavulanic-acid:125mg|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Clavam 625 Amoxicillin + Clavulanic Acid tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "taxim-o-200": {
    "id": "taxim-o-200",
    "brandName": "Taxim-O 200",
    "monographKey": "cefixime:200mg|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Taxim-O 200 mg Cefixime tablet strip",
    "aliases": [
      "Taxim O"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "mahacef-200": {
    "id": "mahacef-200",
    "brandName": "Mahacef 200",
    "monographKey": "cefixime:200mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Mahacef 200 mg Cefixime tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zifi-200": {
    "id": "zifi-200",
    "brandName": "Zifi 200",
    "monographKey": "cefixime:200mg|tablet",
    "manufacturer": "FDC Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zifi 200 mg Cefixime tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "cifran-500": {
    "id": "cifran-500",
    "brandName": "Cifran 500",
    "monographKey": "ciprofloxacin:500mg|tablet",
    "manufacturer": "Sun Pharmaceutical",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Cifran 500 mg Ciprofloxacin tablet strip",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "oflox-oz": {
    "id": "oflox-oz",
    "brandName": "Oflox-OZ",
    "monographKey": "ofloxacin:200mg+ornidazole:500mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Oflox-OZ Ofloxacin + Ornidazole tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zenflox-oz": {
    "id": "zenflox-oz",
    "brandName": "Zenflox-OZ",
    "monographKey": "ofloxacin:200mg+ornidazole:500mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zenflox-OZ Ofloxacin + Ornidazole tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "norflox-tz": {
    "id": "norflox-tz",
    "brandName": "Norflox-TZ",
    "monographKey": "norfloxacin:400mg+tinidazole:600mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Norflox-TZ Norfloxacin + Tinidazole tablet strip",
    "aliases": [
      "Norflox TZ"
    ],
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "metrogyl-400": {
    "id": "metrogyl-400",
    "brandName": "Metrogyl 400",
    "monographKey": "metronidazole:400mg|tablet",
    "manufacturer": "J.B. Chemicals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Metrogyl 400 mg Metronidazole tablet strip",
    "aliases": [
      "Metrogyl"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "flagyl-400": {
    "id": "flagyl-400",
    "brandName": "Flagyl 400",
    "monographKey": "metronidazole:400mg|tablet",
    "manufacturer": "Abbott India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Flagyl 400 mg Metronidazole tablet strip",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "doxy-1-l-dr": {
    "id": "doxy-1-l-dr",
    "brandName": "Doxy-1 L-DR",
    "monographKey": "doxycycline:100mg|capsule",
    "manufacturer": "USV Pvt Ltd",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Doxy-1 L-DR Doxycycline 100 mg capsule strip",
    "aliases": [
      "Doxt-SL"
    ],
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "forcan-150": {
    "id": "forcan-150",
    "brandName": "Forcan 150",
    "monographKey": "fluconazole:150mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Forcan 150 mg Fluconazole single-tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zocon-150": {
    "id": "zocon-150",
    "brandName": "Zocon 150",
    "monographKey": "fluconazole:150mg|tablet",
    "manufacturer": "FDC Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zocon 150 mg Fluconazole tablet pack",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "candid-cream": {
    "id": "candid-cream",
    "brandName": "Candid Cream",
    "monographKey": "clotrimazole:1%w/w|cream",
    "manufacturer": "Glenmark Pharmaceuticals",
    "releaseType": "Topical",
    "packPhotoAlt": "Candid Clotrimazole 1% antifungal cream tube",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "soframycin-cream": {
    "id": "soframycin-cream",
    "brandName": "Soframycin Skin Cream",
    "monographKey": "framycetin:1%w/w|cream",
    "manufacturer": "Sanofi India",
    "releaseType": "Topical",
    "packPhotoAlt": "Soframycin Framycetin skin cream tube",
    "aliases": [
      "Soframycin"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "betadine-ointment": {
    "id": "betadine-ointment",
    "brandName": "Betadine 5% Ointment",
    "monographKey": "povidone-iodine:5%w/w|ointment",
    "manufacturer": "Win-Medicare",
    "releaseType": "Topical",
    "packPhotoAlt": "Betadine Povidone-Iodine 5% antiseptic ointment tube",
    "aliases": [
      "Betadine"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "ciplox-drops": {
    "id": "ciplox-drops",
    "brandName": "Ciplox Eye/Ear Drops",
    "monographKey": "ciprofloxacin:0.3%w/v|drops",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Ophthalmic / Otic",
    "packPhotoAlt": "Ciplox Ciprofloxacin 0.3% eye and ear drops bottle",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "amlokind-at": {
    "id": "amlokind-at",
    "brandName": "Amlokind-AT",
    "monographKey": "amlodipine:5mg+atenolol:50mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amlokind-AT Amlodipine + Atenolol tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "stamlo-5": {
    "id": "stamlo-5",
    "brandName": "Stamlo 5",
    "monographKey": "amlodipine:5mg|tablet",
    "manufacturer": "Dr. Reddy's Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Stamlo 5 mg Amlodipine tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "amlopres-5": {
    "id": "amlopres-5",
    "brandName": "Amlopres 5",
    "monographKey": "amlodipine:5mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amlopres 5 mg Amlodipine tablet strip",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "telmikind-40": {
    "id": "telmikind-40",
    "brandName": "Telmikind 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Mankind Pharma",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telmikind 40 mg Telmisartan tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "telma-h": {
    "id": "telma-h",
    "brandName": "Telma-H",
    "monographKey": "hydrochlorothiazide:12.5mg+telmisartan:40mg|tablet",
    "manufacturer": "Glenmark Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telma-H Telmisartan + Hydrochlorothiazide tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "metolar-xr-50": {
    "id": "metolar-xr-50",
    "brandName": "Metolar XR 50",
    "monographKey": "metoprolol-succinate:50mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Extended release",
    "packPhotoAlt": "Metolar XR 50 mg Metoprolol tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "lasix-40": {
    "id": "lasix-40",
    "brandName": "Lasix 40",
    "monographKey": "furosemide:40mg|tablet",
    "manufacturer": "Sanofi India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Lasix 40 mg Furosemide tablet strip",
    "aliases": [
      "Lasix"
    ],
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "clopitab-a-75": {
    "id": "clopitab-a-75",
    "brandName": "Clopitab-A 75",
    "monographKey": "aspirin:75mg+clopidogrel:75mg|capsule",
    "manufacturer": "Lupin Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Clopitab-A 75 Clopidogrel + Aspirin capsule strip",
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "deplatt-a-75": {
    "id": "deplatt-a-75",
    "brandName": "Deplatt-A 75",
    "monographKey": "aspirin:75mg+clopidogrel:75mg|capsule",
    "manufacturer": "Torrent Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Deplatt-A 75 Clopidogrel + Aspirin capsule strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "rosuvas-10": {
    "id": "rosuvas-10",
    "brandName": "Rosuvas 10",
    "monographKey": "rosuvastatin:10mg|tablet",
    "manufacturer": "Sun Pharmaceutical",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Rosuvas 10 mg Rosuvastatin tablet strip",
    "packColor": "#eef3f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "atorlip-10": {
    "id": "atorlip-10",
    "brandName": "Atorlip 10",
    "monographKey": "atorvastatin:10mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Atorlip 10 mg Atorvastatin tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "janumet-50-500": {
    "id": "janumet-50-500",
    "brandName": "Janumet 50/500",
    "monographKey": "metformin:500mg+sitagliptin:50mg|tablet",
    "manufacturer": "MSD Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Janumet 50/500 Sitagliptin + Metformin tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "glycomet-gp-2": {
    "id": "glycomet-gp-2",
    "brandName": "Glycomet-GP 2",
    "monographKey": "glimepiride:2mg+metformin:500mg|tablet",
    "manufacturer": "USV Pvt Ltd",
    "releaseType": "Sustained release",
    "packPhotoAlt": "Glycomet-GP 2 Glimepiride + Metformin tablet strip",
    "aliases": [
      "Glycomet GP"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "thyronorm-50": {
    "id": "thyronorm-50",
    "brandName": "Thyronorm 50",
    "monographKey": "levothyroxine:50mcg|tablet",
    "manufacturer": "Abbott India",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Thyronorm 50 mcg Levothyroxine bottle/strip",
    "aliases": [
      "Thyronorm-50",
      "Thyronorm 50mcg"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "eltroxin-100": {
    "id": "eltroxin-100",
    "brandName": "Eltroxin 100",
    "monographKey": "levothyroxine:100mcg|tablet",
    "manufacturer": "GlaxoSmithKline",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Eltroxin 100 mcg Levothyroxine bottle",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "asthalin-4": {
    "id": "asthalin-4",
    "brandName": "Asthalin 4",
    "monographKey": "salbutamol:4mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Asthalin 4 mg Salbutamol tablet strip",
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "asthalin-inhaler": {
    "id": "asthalin-inhaler",
    "brandName": "Asthalin Inhaler",
    "monographKey": "salbutamol:100mcg|inhaler",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Metered dose inhaler",
    "packPhotoAlt": "Asthalin 100 mcg Salbutamol rescue inhaler",
    "aliases": [
      "Asthalin HFA",
      "Asthalin 100 mcg inhaler"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "deriphyllin": {
    "id": "deriphyllin",
    "brandName": "Deriphyllin",
    "monographKey": "etofylline:77mg+theophylline:23mg|tablet",
    "manufacturer": "Zydus Lifesciences",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Deriphyllin bronchodilator tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "d-rise-60k": {
    "id": "d-rise-60k",
    "brandName": "D-Rise 60K",
    "monographKey": "cholecalciferol-vitamin-d3:60000iu|capsule",
    "manufacturer": "USV Pvt Ltd",
    "releaseType": "Soft gelatin",
    "packPhotoAlt": "D-Rise 60K Vitamin D3 softgel capsule strip",
    "aliases": [
      "Uprise-D3 60K",
      "Tayo 60K"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "orofer-xt": {
    "id": "orofer-xt",
    "brandName": "Orofer-XT",
    "monographKey": "ferrous-ascorbate:100mg+folic-acid:1.5mg|tablet",
    "manufacturer": "Emcure Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Orofer-XT Iron + Folic Acid tablet strip",
    "aliases": [
      "Autrin",
      "Dexorange"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zincovit": {
    "id": "zincovit",
    "brandName": "Zincovit",
    "monographKey": "multivitamins:standard+zinc:22.5mg|tablet",
    "manufacturer": "Apex Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zincovit multivitamin & zinc tablet strip",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "neurobion-forte": {
    "id": "neurobion-forte",
    "brandName": "Neurobion Forte",
    "monographKey": "cyanocobalamin-b12:15mcg+pyridoxine-b6:3mg+thiamine-b1:10mg|tablet",
    "manufacturer": "Procter & Gamble Health",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Neurobion Forte Vitamin B-complex tablet strip",
    "aliases": [
      "Neurobion"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "supradyn": {
    "id": "supradyn",
    "brandName": "Supradyn Daily",
    "monographKey": "multivitamins:standard+zinc:22.5mg|tablet",
    "manufacturer": "Bayer Pharmaceuticals",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Supradyn Daily multivitamin tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "benadryl-dr": {
    "id": "benadryl-dr",
    "brandName": "Benadryl DR",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg|syrup",
    "manufacturer": "Johnson & Johnson / Kenvue",
    "releaseType": "Liquid",
    "packPhotoAlt": "Benadryl DR dry cough syrup bottle",
    "aliases": [
      "Benadryl Dry Cough"
    ],
    "packColor": "#f9ecec",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "ascoril-ls": {
    "id": "ascoril-ls",
    "brandName": "Ascoril LS",
    "monographKey": "ambroxol:30mg+guaifenesin:50mg+terbutaline:1.25mg|syrup",
    "manufacturer": "Glenmark Pharmaceuticals",
    "releaseType": "Liquid",
    "packPhotoAlt": "Ascoril LS wet cough expectorant syrup bottle",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "cipcal-500": {
    "id": "cipcal-500",
    "brandName": "Cipcal 500",
    "monographKey": "elemental-calcium:500mg+vitamin-d3:250iu|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Cipcal 500 Calcium + Vitamin D3 tablet strip",
    "packColor": "#f4f6f8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "gemcal": {
    "id": "gemcal",
    "brandName": "Gemcal",
    "monographKey": "elemental-calcium:500mg+vitamin-d3:250iu|tablet",
    "manufacturer": "Alkem Laboratories",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Gemcal Calcium + Vitamin D3 pack",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "celin-500": {
    "id": "celin-500",
    "brandName": "Celin 500",
    "monographKey": "ascorbic-acid-vitamin-c:500mg|tablet",
    "manufacturer": "GlaxoSmithKline",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Celin 500 mg Vitamin C tablet strip",
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "prolyte-ors": {
    "id": "prolyte-ors",
    "brandName": "Prolyte ORS",
    "monographKey": "oral-rehydration-salts:21.8g|sachet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Powder for oral solution",
    "packPhotoAlt": "Prolyte ORS WHO formula rehydration sachet",
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zerodol-100": {
    "id": "zerodol-100",
    "brandName": "Zerodol",
    "monographKey": "aceclofenac:100mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zerodol Aceclofenac 100 mg tablet strip",
    "aliases": [
      "Zerodol 100"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zerodol-cr": {
    "id": "zerodol-cr",
    "brandName": "Zerodol-CR",
    "monographKey": "aceclofenac:200mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Controlled release",
    "packPhotoAlt": "Zerodol-CR Aceclofenac 200 mg controlled-release tablet strip",
    "aliases": [
      "Zerodol CR 200"
    ],
    "packColor": "#fef3e7",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zerodol-mr": {
    "id": "zerodol-mr",
    "brandName": "Zerodol-MR",
    "monographKey": "aceclofenac:100mg+chlorzoxazone:250mg+paracetamol:325mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zerodol-MR muscle relaxant and pain relief tablet strip",
    "aliases": [
      "Zerodol MR"
    ],
    "packColor": "#e8f1fb",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zerodol-th4": {
    "id": "zerodol-th4",
    "brandName": "Zerodol-TH4",
    "monographKey": "aceclofenac:100mg+thiocolchicoside:4mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zerodol-TH4 Aceclofenac + Thiocolchicoside 4 mg tablet strip",
    "aliases": [
      "Zerodol TH 4",
      "Zerodol TH4"
    ],
    "packColor": "#eaf4ee",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "zerodol-th8": {
    "id": "zerodol-th8",
    "brandName": "Zerodol-TH8",
    "monographKey": "aceclofenac:100mg+thiocolchicoside:8mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zerodol-TH8 Aceclofenac + Thiocolchicoside 8 mg tablet strip",
    "aliases": [
      "Zerodol TH 8",
      "Zerodol TH8"
    ],
    "packColor": "#f4eef8",
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-02"
  },
  "naxdom-500": {
    "id": "naxdom-500",
    "brandName": "Naxdom 500",
    "monographKey": "domperidone:10mg+naproxen:500mg|tablet",
    "manufacturer": "Check the manufacturer on the strip",
    "releaseType": "Check pack",
    "packPhotoAlt": "Naxdom 500 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://www.1mg.com/drugs/naxdom-500-tablet-677272"
  },
  "naxdom-250": {
    "id": "naxdom-250",
    "brandName": "Naxdom 250",
    "monographKey": "domperidone:10mg+naproxen:250mg|tablet",
    "manufacturer": "Check the manufacturer on the strip",
    "releaseType": "Check pack",
    "packPhotoAlt": "Naxdom 250 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://www.1mg.com/drugs/naxdom-250-tablet-675808"
  },
  "losar-50": {
    "id": "losar-50",
    "brandName": "Losar 50",
    "monographKey": "losartan:50mg|tablet",
    "manufacturer": "Torrent Pharmaceuticals Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Losar 50 Losartan 50 mg tablet strip",
    "aliases": [
      "Losar-50",
      "Losar 50mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "repace-50": {
    "id": "repace-50",
    "brandName": "Repace 50",
    "monographKey": "losartan:50mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Repace 50 Losartan 50 mg tablet strip",
    "aliases": [
      "Repace-50",
      "Repace 50mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "actrapid-100": {
    "id": "actrapid-100",
    "brandName": "Actrapid 100 IU/ml",
    "monographKey": "human-insulin:100iu/ml|injection",
    "manufacturer": "Novo Nordisk India Pvt Ltd",
    "releaseType": "Solution for injection",
    "packPhotoAlt": "Actrapid human insulin 100 IU per ml injection",
    "aliases": [
      "Actrapid 100IU/ml",
      "Actrapid 100 IU/mL",
      "Actrapid HM"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "huminsulin-r-100": {
    "id": "huminsulin-r-100",
    "brandName": "Huminsulin R 100 IU/ml",
    "monographKey": "human-insulin:100iu/ml|injection",
    "manufacturer": "Eli Lilly and Company India Pvt Ltd",
    "releaseType": "Solution for injection",
    "packPhotoAlt": "Huminsulin R human insulin 100 IU per ml injection",
    "aliases": [
      "Huminsulin R 100IU/ml",
      "Huminsulin R 100 IU/mL"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "dolo-500": {
    "id": "dolo-500",
    "brandName": "Dolo 500",
    "monographKey": "paracetamol:500mg|tablet",
    "manufacturer": "Micro Labs Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Dolo 500 Paracetamol 500 mg tablet strip",
    "aliases": [
      "Dolo-500",
      "Dolo 500mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "paracip-500": {
    "id": "paracip-500",
    "brandName": "ParaCIP 500",
    "monographKey": "paracetamol:500mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "ParaCIP 500 Paracetamol 500 mg tablet strip",
    "aliases": [
      "Paracip 500",
      "ParaCIP 500mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "ibugesic-400": {
    "id": "ibugesic-400",
    "brandName": "IBUgesic 400",
    "monographKey": "ibuprofen:400mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "IBUgesic 400 Ibuprofen 400 mg tablet strip",
    "aliases": [
      "Ibugesic 400",
      "IBUgesic-400"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "ocid-20": {
    "id": "ocid-20",
    "brandName": "OCid 20",
    "monographKey": "omeprazole:20mg|capsule",
    "manufacturer": "Zydus Cadila",
    "releaseType": "Delayed release",
    "packPhotoAlt": "OCid 20 Omeprazole 20 mg capsule strip",
    "aliases": [
      "Ocid 20",
      "OCid-20"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "telsartan-40": {
    "id": "telsartan-40",
    "brandName": "Telsartan 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Dr. Reddy's Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telsartan 40 Telmisartan 40 mg tablet strip",
    "aliases": [
      "Telsartan-40",
      "Telsartan 40mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "amlodac-5": {
    "id": "amlodac-5",
    "brandName": "Amlodac 5",
    "monographKey": "amlodipine:5mg|tablet",
    "manufacturer": "Zydus Cadila",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amlodac 5 Amlodipine 5 mg tablet strip",
    "aliases": [
      "Amlodac-5",
      "Amlodac 5mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "eltroxin-50": {
    "id": "eltroxin-50",
    "brandName": "Eltroxin 50",
    "monographKey": "levothyroxine:50mcg|tablet",
    "manufacturer": "GlaxoSmithKline Pharmaceuticals Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Eltroxin 50 Levothyroxine 50 mcg tablet bottle",
    "aliases": [
      "Eltroxin 50mcg",
      "Eltroxin-50"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "thyrox-50": {
    "id": "thyrox-50",
    "brandName": "Thyrox 50",
    "monographKey": "levothyroxine:50mcg|tablet",
    "manufacturer": "Macleods Pharmaceuticals Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Thyrox 50 Levothyroxine 50 mcg tablet bottle",
    "aliases": [
      "Thyrox-50",
      "Thyrox 50mcg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "telartan-40": {
    "id": "telartan-40",
    "brandName": "Telartan 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Check the manufacturer on the strip",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telartan 40 Telmisartan 40 mg tablet strip",
    "aliases": [
      "Telartan-40",
      "Telartan 40mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "in-cat-2026-12"
  },
  "lumia-60k": {
    "id": "lumia-60k",
    "brandName": "Lumia 60K",
    "monographKey": "cholecalciferol-vitamin-d3:60000iu|capsule",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Lumia 60K capsule strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "d-well-aq": {
    "id": "d-well-aq",
    "brandName": "D Well AQ",
    "monographKey": "cholecalciferol-vitamin-d3:60000iu|capsule",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "D Well AQ capsule strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "dolima-d3": {
    "id": "dolima-d3",
    "brandName": "Dolima D3",
    "monographKey": "cholecalciferol-vitamin-d3:60000iu|capsule",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Dolima D3 capsule strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "uprise-d3-60k": {
    "id": "uprise-d3-60k",
    "brandName": "Uprise-D3 60K",
    "monographKey": "cholecalciferol-vitamin-d3:60000iu|capsule",
    "manufacturer": "Alkem Laboratories Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Uprise-D3 60K capsule strip",
    "labelStatus": "current",
    "sourceRevision": "https://www.1mg.com/drugs/918999"
  },
  "teleact-40": {
    "id": "teleact-40",
    "brandName": "Teleact 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Teleact 40 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "tigatel-40": {
    "id": "tigatel-40",
    "brandName": "Tigatel 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Tigatel 40 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "rozavel-10": {
    "id": "rozavel-10",
    "brandName": "Rozavel 10",
    "monographKey": "rosuvastatin:10mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Rozavel 10 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "aztor-10": {
    "id": "aztor-10",
    "brandName": "Aztor 10",
    "monographKey": "atorvastatin:10mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Aztor 10 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "storvas-10": {
    "id": "storvas-10",
    "brandName": "Storvas 10",
    "monographKey": "atorvastatin:10mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Storvas 10 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "teczine-5": {
    "id": "teczine-5",
    "brandName": "Teczine 5",
    "monographKey": "levocetirizine:5mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Teczine 5 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "covance-50": {
    "id": "covance-50",
    "brandName": "Covance 50",
    "monographKey": "losartan:50mg|tablet",
    "manufacturer": "Sun Pharmaceutical Industries Ltd",
    "releaseType": "Check pack",
    "packPhotoAlt": "Covance 50 tablet strip",
    "labelStatus": "current",
    "sourceRevision": "https://sunpharma.com/india-products/"
  },
  "amlip-5": {
    "id": "amlip-5",
    "brandName": "Amlip 5",
    "monographKey": "amlodipine:5mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amlip 5 amlodipine tablet strip",
    "aliases": [
      "Amlip-5"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "amlip-at": {
    "id": "amlip-at",
    "brandName": "Amlip AT",
    "monographKey": "amlodipine:5mg+atenolol:50mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amlip AT amlodipine and atenolol tablet strip",
    "aliases": [
      "Amlip-AT"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "cosart-50": {
    "id": "cosart-50",
    "brandName": "Cosart 50",
    "monographKey": "losartan:50mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Cosart 50 losartan tablet strip",
    "aliases": [
      "Cosart-50"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "zaart-50": {
    "id": "zaart-50",
    "brandName": "Zaart 50",
    "monographKey": "losartan:50mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zaart 50 losartan tablet strip",
    "aliases": [
      "Zaart-50"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "rosugard-10": {
    "id": "rosugard-10",
    "brandName": "Rosugard 10",
    "monographKey": "rosuvastatin:10mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Rosugard 10 rosuvastatin tablet strip",
    "aliases": [
      "Rosugard-10"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "telgard-40": {
    "id": "telgard-40",
    "brandName": "Telgard 40",
    "monographKey": "telmisartan:40mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telgard 40 telmisartan tablet strip",
    "aliases": [
      "Telgard-40"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "telgard-h": {
    "id": "telgard-h",
    "brandName": "Telgard H",
    "monographKey": "hydrochlorothiazide:12.5mg+telmisartan:40mg|tablet",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Telgard H telmisartan and hydrochlorothiazide tablet strip",
    "aliases": [
      "Telgard-H"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "clopicard-ap-75": {
    "id": "clopicard-ap-75",
    "brandName": "Clopicard AP 75",
    "monographKey": "aspirin:75mg+clopidogrel:75mg|capsule",
    "manufacturer": "Cipla Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Clopicard AP 75 aspirin and clopidogrel capsule strip",
    "aliases": [
      "Clopicard-AP 75"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.cipla.com/generic-product-list"
  },
  "amlokind-5": {
    "id": "amlokind-5",
    "brandName": "Amlokind 5",
    "monographKey": "amlodipine:5mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Amlokind 5 amlodipine tablet strip",
    "aliases": [
      "Amlokind-5"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/amlokind-5mg-tablet"
  },
  "brutacef-200": {
    "id": "brutacef-200",
    "brandName": "Brutacef 200",
    "monographKey": "cefixime:200mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Brutacef 200 cefixime tablet strip",
    "aliases": [
      "Brutacef-200"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/brutacef-200-mg-tablet-10-s"
  },
  "zady-500": {
    "id": "zady-500",
    "brandName": "Zady 500",
    "monographKey": "azithromycin:500mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Zady 500 azithromycin tablet strip",
    "aliases": [
      "Zady-500"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/zady-500mg-tablet"
  },
  "mefkind-spas": {
    "id": "mefkind-spas",
    "brandName": "Mefkind-Spas",
    "monographKey": "dicyclomine:10mg+mefenamic-acid:250mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Mefkind-Spas dicyclomine and mefenamic acid tablet strip",
    "aliases": [
      "Mefkind Spas"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/mefkind-spas-tablet"
  },
  "mahacef-oz-new": {
    "id": "mahacef-oz-new",
    "brandName": "Mahacef-OZ New",
    "monographKey": "ofloxacin:200mg+ornidazole:500mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Mahacef-OZ New ofloxacin and ornidazole tablet strip",
    "aliases": [
      "Mahacef OZ New",
      "Mahacef-OZ"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/mahacef-oz-new-tablet-10-s"
  },
  "thyronorm-100": {
    "id": "thyronorm-100",
    "brandName": "Thyronorm 100",
    "monographKey": "levothyroxine:100mcg|tablet",
    "manufacturer": "Abbott India Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Thyronorm 100 levothyroxine tablet bottle",
    "aliases": [
      "Thyronorm-100"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/thyronorm-100mcg-tab-100-s"
  },
  "pantakind-40": {
    "id": "pantakind-40",
    "brandName": "Pantakind 40",
    "monographKey": "pantoprazole:40mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Pantakind 40 pantoprazole tablet strip",
    "aliases": [
      "Pantakind-40",
      "Pantakind 40 mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/pantakind-40mg-tablet-15s"
  },
  "pantakind-dsr": {
    "id": "pantakind-dsr",
    "brandName": "Pantakind-DSR",
    "monographKey": "domperidone:30mg+pantoprazole:40mg|capsule",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Delayed release",
    "packPhotoAlt": "Pantakind DSR domperidone and pantoprazole capsule strip",
    "aliases": [
      "Pantakind DSR",
      "Pantakind-DSR"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf"
  },
  "dolokind-100": {
    "id": "dolokind-100",
    "brandName": "Dolokind 100",
    "monographKey": "aceclofenac:100mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Dolokind 100 aceclofenac tablet strip",
    "aliases": [
      "Dolokind",
      "Dolokind-100"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/dolokind-tablet"
  },
  "dolokind-plus": {
    "id": "dolokind-plus",
    "brandName": "Dolokind Plus",
    "monographKey": "aceclofenac:100mg+paracetamol:325mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Dolokind Plus aceclofenac and paracetamol tablet strip",
    "aliases": [
      "Dolokind-Plus"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf"
  },
  "dolokind-mr": {
    "id": "dolokind-mr",
    "brandName": "Dolokind-MR",
    "monographKey": "aceclofenac:100mg+chlorzoxazone:250mg+paracetamol:325mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Dolokind MR aceclofenac paracetamol and chlorzoxazone tablet strip",
    "aliases": [
      "Dolokind MR",
      "Dolokind-MR"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf"
  },
  "metatime-500": {
    "id": "metatime-500",
    "brandName": "Metatime 500",
    "monographKey": "metformin:500mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Metatime 500 metformin tablet strip",
    "aliases": [
      "Metatime-500",
      "Metatime 500 mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/metatime-500mg-tablet"
  },
  "glimestar-1": {
    "id": "glimestar-1",
    "brandName": "Glimestar 1",
    "monographKey": "glimepiride:1mg|tablet",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Glimestar 1 glimepiride tablet strip",
    "aliases": [
      "Glimestar-1",
      "Glimestar 1 mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/glimestar-1mg-tablet"
  },
  "calchek-5": {
    "id": "calchek-5",
    "brandName": "Calchek 5",
    "monographKey": "amlodipine:5mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Calchek 5 amlodipine tablet strip",
    "aliases": [
      "Calchek-5",
      "Calchek 5 mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.ipcalabs.com/pharmaceutical-formulations-manufacturers-india/"
  },
  "azifast-500": {
    "id": "azifast-500",
    "brandName": "Azifast 500",
    "monographKey": "azithromycin:500mg|tablet",
    "manufacturer": "Ipca Laboratories Ltd",
    "releaseType": "Immediate release",
    "packPhotoAlt": "Azifast 500 azithromycin tablet strip",
    "aliases": [
      "Azifast-500",
      "Azifast 500 mg"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.ipcalabs.com/pharmaceutical-formulations-manufacturers-india/"
  },
  "grilinctus": {
    "id": "grilinctus",
    "brandName": "Grilinctus",
    "monographKey": "ammonium-chloride:60mg+chlorpheniramine:2.5mg+dextromethorphan:5mg+guaifenesin:50mg|syrup",
    "manufacturer": "Franco-Indian Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Grilinctus cough syrup bottle",
    "aliases": [
      "Grilinctus Syrup",
      "Grilinctus cough syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.francoindian.com/products/grilinctus.htm"
  },
  "grilinctus-dx": {
    "id": "grilinctus-dx",
    "brandName": "Grilinctus-DX",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg|syrup",
    "manufacturer": "Franco-Indian Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Grilinctus DX cough syrup bottle",
    "aliases": [
      "Grilinctus DX",
      "Grilinctus-Dx"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.1mg.com/drugs/grilinctus-dx-syrup-334852"
  },
  "grilinctus-bm": {
    "id": "grilinctus-bm",
    "brandName": "Grilinctus-BM",
    "monographKey": "bromhexine:8mg+terbutaline:2.5mg|syrup",
    "manufacturer": "Franco-Indian Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Grilinctus BM cough syrup bottle",
    "aliases": [
      "Grilinctus BM",
      "Grilinctus-BM Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://ijcp.in/Admin/CMS/PDF/8.CaseReport_IJCPJan2023.pdf"
  },
  "grilinctus-ls": {
    "id": "grilinctus-ls",
    "brandName": "Grilinctus-LS",
    "monographKey": "ambroxol:30mg+guaifenesin:50mg+levosalbutamol:1mg|syrup",
    "manufacturer": "Franco-Indian Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Grilinctus LS cough syrup bottle",
    "aliases": [
      "Grilinctus LS",
      "Grilinctus-LS Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://ijcp.in/Admin/CMS/PDF/8.CaseReport_IJCPJan2023.pdf"
  },
  "corex-dx": {
    "id": "corex-dx",
    "brandName": "Corex DX",
    "monographKey": "chlorpheniramine:4mg+dextromethorphan:10mg|syrup",
    "manufacturer": "Pfizer Ltd India",
    "releaseType": "Syrup",
    "packPhotoAlt": "Corex DX cough syrup bottle",
    "aliases": [
      "Corex-DX",
      "Corex DX Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://labeling.pfizer.com/ShowLabeling.aspx?id=14886"
  },
  "asthakind-ls": {
    "id": "asthakind-ls",
    "brandName": "Asthakind-LS",
    "monographKey": "ambroxol:30mg+guaifenesin:50mg+levosalbutamol:1mg|syrup",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Asthakind LS cough syrup bottle",
    "aliases": [
      "Asthakind LS",
      "Asthakind-LS Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.mkcpharma.in/product/asthakind-ls"
  },
  "asthakind": {
    "id": "asthakind",
    "brandName": "Asthakind",
    "monographKey": "bromhexine:2mg+guaifenesin:50mg+terbutaline:1.25mg|syrup",
    "manufacturer": "Mankind Pharma Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Asthakind cough syrup bottle",
    "aliases": [
      "Asthakind Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf"
  },
  "ascoril-d": {
    "id": "ascoril-d",
    "brandName": "Ascoril-D",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg+phenylephrine:5mg|syrup",
    "manufacturer": "Glenmark Pharmaceuticals Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ascoril D cough syrup bottle",
    "aliases": [
      "Ascoril D",
      "Ascoril-D Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf"
  },
  "ascoril-d-junior": {
    "id": "ascoril-d-junior",
    "brandName": "Ascoril-D Junior",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg+phenylephrine:5mg|syrup",
    "manufacturer": "Glenmark Pharmaceuticals Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ascoril D Junior cough syrup bottle",
    "aliases": [
      "Ascoril D Junior",
      "Ascoril-D Junior Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://dca.telangana.gov.in/open_record.php?ID=84"
  },
  "ascoril-d-plus": {
    "id": "ascoril-d-plus",
    "brandName": "Ascoril-D Plus",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg+phenylephrine:5mg|syrup",
    "manufacturer": "Glenmark Pharmaceuticals Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ascoril D Plus cough syrup bottle",
    "aliases": [
      "Ascoril D Plus",
      "Ascoril-D+"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://dca.telangana.gov.in/open_record.php?ID=84"
  },
  "ambrodil-s": {
    "id": "ambrodil-s",
    "brandName": "Ambrodil-S",
    "monographKey": "ambroxol:15mg+salbutamol:1mg|syrup",
    "manufacturer": "Aristo Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ambrodil S cough syrup bottle",
    "aliases": [
      "Ambrodil S",
      "Ambrodil-S Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.apollopharmacy.in/medicine/ambrodil-s-syrup-100ml"
  },
  "ambrodil-lx": {
    "id": "ambrodil-lx",
    "brandName": "Ambrodil-LX",
    "monographKey": "ambroxol:30mg+guaifenesin:50mg+levosalbutamol:1mg|syrup",
    "manufacturer": "Aristo Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ambrodil LX cough syrup bottle",
    "aliases": [
      "Ambrodil LX",
      "Ambrodil-LX Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.aristopharma.co.in/products/page/2/"
  },
  "ambrodil-d": {
    "id": "ambrodil-d",
    "brandName": "Ambrodil-D",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg|syrup",
    "manufacturer": "Aristo Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ambrodil D cough syrup bottle",
    "aliases": [
      "Ambrodil D",
      "Ambrodil-D Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.aristopharma.co.in/products/page/2/"
  },
  "ambrodil-d-junior": {
    "id": "ambrodil-d-junior",
    "brandName": "Ambrodil-D Junior",
    "monographKey": "chlorpheniramine:2mg+dextromethorphan:10mg|syrup",
    "manufacturer": "Aristo Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ambrodil D Junior cough syrup bottle",
    "aliases": [
      "Ambrodil D Junior",
      "Ambrodil-D Junior Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.aristopharma.co.in/products/page/2/"
  },
  "ascoril-ls-plus": {
    "id": "ascoril-ls-plus",
    "brandName": "Ascoril-LS Plus",
    "monographKey": "ambroxol:30mg+guaifenesin:50mg+levosalbutamol:1mg|syrup",
    "manufacturer": "Glenmark Pharmaceuticals Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ascoril LS Plus cough syrup bottle",
    "aliases": [
      "Ascoril LS+",
      "Ascoril-LS Plus"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf"
  },
  "ambrodil": {
    "id": "ambrodil",
    "brandName": "Ambrodil",
    "monographKey": "ambroxol:30mg|syrup",
    "manufacturer": "Aristo Pharmaceuticals Pvt Ltd",
    "releaseType": "Syrup",
    "packPhotoAlt": "Ambrodil cough syrup bottle",
    "aliases": [
      "Ambrodil Syrup"
    ],
    "labelStatus": "current",
    "sourceRevision": "https://www.aristopharma.co.in/products/page/2/"
  }
};
