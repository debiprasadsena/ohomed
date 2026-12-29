# Medicine catalogue

[OhoMed](../README.md) · [Browse products](#current-products) · [Add a product](#adding-a-product) · [Developer guide](DEVELOPER_GUIDE.md)

OhoMed matches printed pack details against a local catalogue. To look up a brand, ingredient or manufacturer, expand the [product table](#current-products) and use **Find in page**. The table excludes retired labels and the four fictional demo scenarios. A listing does not guarantee recognition of a photo, availability in a pharmacy or suitability for a patient.

## What counts as a product?

- A **brand record** identifies a specific branded product and links it to an ingredient record. Different strengths or forms can have separate entries.
- A **monograph** stores the ingredients, their strengths, dosage form and educational text. Multiple brands can share one monograph. That does not establish interchangeability.
- An **OCR alias** is another spelling or spacing pattern that the text matcher can recognize. Aliases do not add products or bypass strength checks.

The [runtime catalogue](../packages/domain/src/real-catalogue.ts) joins [brands](../packages/domain/src/brands.ts) and [monographs](../packages/domain/src/monographs.ts). The [pack matcher](../packages/domain/src/pack.ts) checks printed evidence. The [fictional scenarios](../packages/domain/src/catalogue.ts) exercise the interface without testing photo recognition.

## Data sources and provenance

A brand’s `sourceRevision` can be a URL or an internal revision code. Ingredient references live separately in `learn.sourceReference` and `learn.revision`. A revision code does not provide a public citation. The catalogue uses official manufacturer product lists and labels where available, including [Sun Pharma](https://sunpharma.com/wp-content/uploads/2021/04/INDIA-BUSINESS-product-List-1.pdf), [Cipla](https://www.cipla.com/generic-product-list), [Mankind](https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf), [IPCA](https://ipca.com/wp-content/pdf/Product-List-for-Medical-Professionals.pdf), [Franco-Indian](https://www.francoindian.com/products/grilinctus.htm), [Pfizer/Corex](https://labeling.pfizer.com/ShowLabeling.aspx?id=14886), and [Glenmark](https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf). Exact strengths may also be cross-checked against pharmacy listings. [CDSCO's NLEM 2022](https://cdsco.gov.in/opencms/opencms/en/consumer/Essential-Medicines/) and [Jan Aushadhi's product list](https://janaushadhi.gov.in/) are reference sources for generic medicines, not brand-popularity rankings.

Sources support catalogue review and provenance; they do not make OhoMed a licensed CDSCO database or guarantee that every product is currently stocked in every location.

## Cut strips and incomplete labels

For a cut blister, OhoMed checks the complete printed brand, dosage form and every ingredient with its strength. Separate views can contribute composition lines only when each carries the same complete brand. Conflicting evidence blocks a match. A fragment, tablet appearance, manufacturer or barcode cannot confirm a product by itself. The scanner can quote a single legible ingredient and amount without identifying the medicine. “That’s all I have” ends a cut-strip scan early. Loose pills require their original packaging.

When an unlisted label is readable, the user can choose to save its name in the current browser tab. The review list contains names only. Download the JSON before closing the tab. Clear saved names on shared phones and treat downloads as sensitive. No report is uploaded automatically.

Run `npm run --silent catalog:review -- report1.json report2.json` on consented exports. This lists names by number of reporting files and flags similar names for review. It never changes the catalogue. Verify exact brand, formulation, strength, release type and source with a pharmacist before importing. Never use lookalike results as substitutions.

## Adding a product

1. Check the exact label against manufacturer information and record a traceable source. Confirm the brand suffix, strengths, units, formulation and release type. Leave uncertain or conflicting variants out pending review.
2. Edit the [seed JSON](../scripts/data/indian-common-medicines.json). Reuse a monograph only if every ingredient, strength and form agrees. Otherwise add a reviewed monograph with source details and educational text. Check the impact on every brand sharing the key.
3. Add the brand with a stable unique ID, printed name, ingredients and formulation or an existing monograph key, manufacturer, release type, pack description and source revision. Limit aliases to equivalent text. Never map a similar product to the same ID by spelling alone.
4. Run `npm run catalog:import` at the repository root. The [importer](../scripts/import-medicines.ts) starts with the existing TypeScript records and merges the seed by brand ID and monograph key. An existing key can be overwritten. Removing a seed row does not retire an existing record. Use an explicit reviewed label status for retirement and test that it no longer matches.
5. Inspect the generated TypeScript and documentation diff. Add [pack tests](../packages/domain/src/pack.test.ts) for a complete label, a missing strength, a different variant and a conflict. Follow the [validation steps](DEVELOPER_GUIDE.md#7-validate-changes). The importer checks structure and references. It cannot validate the clinical accuracy of the content.

## Future data integrations

Developers could use a licensed medicine data API such as [DrugSetu](https://drugsetu.com/) to find candidate products for review. Map each candidate to the seed format, retain its source and verify the exact label before importing it. A provider result alone should never confirm a scan.

For a separate use case, [ABDM HIE-CM v3](https://docs.abdm.gov.in/docs/hiecm/v3) could support [consent-based exchange of health records](https://abdm.gov.in/strapicms/uploads/HIP_HIU_Guidelines_f85df336ec.pdf#page=8), such as a patient sharing a prescription. It does not provide a general medicine catalogue. OhoMed currently uses neither integration.

### Expansion priorities

Prioritize frequently reported names from consented exports, replace internal source codes with traceable references, and test real packaging under glare and partial visibility. Report field results separately from synthetic label tests. No user submission automatically expands the catalogue.

## Current products

This table is generated by [catalogue-docs.ts](../scripts/catalogue-docs.ts). Run `npm run catalog:docs` to refresh it or `npm run catalog:docs -- --check` to check for drift. Edit the underlying records rather than the generated rows.

<!-- catalogue:start -->

**200 current brand records** · 93 shared monographs · 182 OCR aliases

52 records have a source URL. The other 148 carry an internal revision identifier. A link may point to a product list rather than an individual label.

<details>
<summary>Browse all 200 product records</summary>

| Brand | Ingredients and strengths | Form | Release | Manufacturer | Source or revision |
| --- | --- | --- | --- | --- | --- |
| 1-AL / Levocetirizine 5 | Levocetirizine 5 mg | Tablet | Immediate release | FDC Ltd / Generic | in-otc-2026-01 |
| 1-AL 5 | Levocetirizine 5 mg | Tablet | Immediate release | FDC Ltd | in-cat-2026-02 |
| Aceclo Plus | Aceclofenac 100 mg + Paracetamol 325 mg | Tablet | Immediate release | Aristo Pharmaceuticals | in-cat-2026-02 |
| Actrapid 100 IU/ml | Human insulin 100 IU/ml | Injection | Solution for injection | Novo Nordisk India Pvt Ltd | in-cat-2026-12 |
| Aldigesic-SP | Aceclofenac 100 mg + Paracetamol 325 mg + Serratiopeptidase 15 mg | Tablet | Immediate release | Alkem Laboratories | in-cat-2026-02 |
| Allegra 120 | Fexofenadine 120 mg | Tablet | Immediate release | Sanofi India | in-otc-2026-01 |
| Allegra 180 | Fexofenadine 180 mg | Tablet | Immediate release | Sanofi India | in-cat-2026-02 |
| Amaryl 1 | Glimepiride 1 mg | Tablet | Immediate release | Sanofi India | in-rx-2026-01 |
| Ambrodil | Ambroxol 30 mg | Syrup | Syrup | Aristo Pharmaceuticals Pvt Ltd | [aristopharma.co.in](<https://www.aristopharma.co.in/products/page/2/>) |
| Ambrodil-D | Dextromethorphan 10 mg + Chlorpheniramine 2 mg | Syrup | Syrup | Aristo Pharmaceuticals Pvt Ltd | [aristopharma.co.in](<https://www.aristopharma.co.in/products/page/2/>) |
| Ambrodil-D Junior | Dextromethorphan 10 mg + Chlorpheniramine 2 mg | Syrup | Syrup | Aristo Pharmaceuticals Pvt Ltd | [aristopharma.co.in](<https://www.aristopharma.co.in/products/page/2/>) |
| Ambrodil-LX | Ambroxol 30 mg + Guaifenesin 50 mg + Levosalbutamol 1 mg | Syrup | Syrup | Aristo Pharmaceuticals Pvt Ltd | [aristopharma.co.in](<https://www.aristopharma.co.in/products/page/2/>) |
| Ambrodil-S | Ambroxol 15 mg + Salbutamol 1 mg | Syrup | Syrup | Aristo Pharmaceuticals Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/ambrodil-s-syrup-100ml>) |
| Amlip 5 | Amlodipine 5 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Amlip AT | Amlodipine 5 mg + Atenolol 50 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Amlodac 5 | Amlodipine 5 mg | Tablet | Immediate release | Zydus Cadila | in-cat-2026-12 |
| Amlokind 5 | Amlodipine 5 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/amlokind-5mg-tablet>) |
| Amlokind-AT | Amlodipine 5 mg + Atenolol 50 mg | Tablet | Immediate release | Mankind Pharma | in-cat-2026-02 |
| Amlopres 5 | Amlodipine 5 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Ascoril LS | Ambroxol 30 mg + Guaifenesin 50 mg + Terbutaline 1.25 mg | Syrup | Liquid | Glenmark Pharmaceuticals | in-cat-2026-02 |
| Ascoril-D | Dextromethorphan 10 mg + Chlorpheniramine 2 mg + Phenylephrine 5 mg | Syrup | Syrup | Glenmark Pharmaceuticals Ltd | [rb.indianrailways.gov.in](<https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf>) |
| Ascoril-D Junior | Dextromethorphan 10 mg + Chlorpheniramine 2 mg + Phenylephrine 5 mg | Syrup | Syrup | Glenmark Pharmaceuticals Ltd | [dca.telangana.gov.in](<https://dca.telangana.gov.in/open_record.php?ID=84>) |
| Ascoril-D Plus | Dextromethorphan 10 mg + Chlorpheniramine 2 mg + Phenylephrine 5 mg | Syrup | Syrup | Glenmark Pharmaceuticals Ltd | [dca.telangana.gov.in](<https://dca.telangana.gov.in/open_record.php?ID=84>) |
| Ascoril-LS Plus | Ambroxol 30 mg + Guaifenesin 50 mg + Levosalbutamol 1 mg | Syrup | Syrup | Glenmark Pharmaceuticals Ltd | [rb.indianrailways.gov.in](<https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf>) |
| Asthakind | Bromhexine 2 mg + Guaifenesin 50 mg + Terbutaline 1.25 mg | Syrup | Syrup | Mankind Pharma Pvt Ltd | [mankindpharma.com](<https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf>) |
| Asthakind-LS | Ambroxol 30 mg + Guaifenesin 50 mg + Levosalbutamol 1 mg | Syrup | Syrup | Mankind Pharma Pvt Ltd | [mkcpharma.in](<https://www.mkcpharma.in/product/asthakind-ls>) |
| Asthalin 4 | Salbutamol 4 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Asthalin Inhaler | Salbutamol 100 mcg | Inhaler | Metered dose inhaler | Cipla Ltd | in-cat-2026-02 |
| Atorlip 10 | Atorvastatin 10 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Atorva 10 | Atorvastatin 10 mg | Tablet | Immediate release | Zydus Lifesciences | in-rx-2026-01 |
| Augmentin 625 Duo | Amoxicillin 500 mg + Clavulanic Acid 125 mg | Tablet | Immediate release | GlaxoSmithKline Pharmaceuticals | in-rx-2026-01 |
| Avil 25 | Pheniramine Maleate 25 mg | Tablet | Immediate release | Sanofi India | in-cat-2026-02 |
| Azee 500 | Azithromycin 500 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Azifast 500 | Azithromycin 500 mg | Tablet | Immediate release | Ipca Laboratories Ltd | [ipcalabs.com](<https://www.ipcalabs.com/pharmaceutical-formulations-manufacturers-india/>) |
| Azimax 500 | Azithromycin 500 mg | Tablet | Immediate release | Glenmark Pharmaceuticals | in-cat-2026-02 |
| Azithral 500 | Azithromycin 500 mg | Tablet | Immediate release | Alembic Pharmaceuticals | in-rx-2026-01 |
| Aztor 10 | Atorvastatin 10 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Bandy 400 | Albendazole 400 mg | Tablet | Chewable | Mankind Pharma | in-cat-2026-02 |
| Becosules | Vitamin B Complex 50 mg + Vitamin C 150 mg | Capsule | Immediate release | Pfizer India | in-otc-2026-01 |
| Benadryl DR | Dextromethorphan 10 mg + Chlorpheniramine 2 mg | Syrup | Liquid | Johnson & Johnson / Kenvue | in-cat-2026-02 |
| Betadine 5% Ointment | Povidone-Iodine 5% w/w | Ointment | Topical | Win-Medicare | in-cat-2026-02 |
| Brufen 400 | Ibuprofen 400 mg | Tablet | Immediate release | Abbott India | in-otc-2026-01 |
| Brutacef 200 | Cefixime 200 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/brutacef-200-mg-tablet-10-s>) |
| Calchek 5 | Amlodipine 5 mg | Tablet | Immediate release | Ipca Laboratories Ltd | [ipcalabs.com](<https://www.ipcalabs.com/pharmaceutical-formulations-manufacturers-india/>) |
| Calpol 500 | Paracetamol 500 mg | Tablet | Immediate release | GlaxoSmithKline Pharmaceuticals | in-otc-2026-01 |
| Calpol 650 | Paracetamol 650 mg | Tablet | Immediate release | GlaxoSmithKline Pharmaceuticals | in-otc-2026-01 |
| Candid Cream | Clotrimazole 1% w/w | Cream | Topical | Glenmark Pharmaceuticals | in-cat-2026-02 |
| Celin 500 | Ascorbic Acid (Vitamin C) 500 mg | Tablet | Immediate release | GlaxoSmithKline | in-cat-2026-02 |
| Cetzine 10 | Cetirizine 10 mg | Tablet | Immediate release | GlaxoSmithKline | in-cat-2026-02 |
| Cheston Cold | Paracetamol 500 mg + Phenylephrine 10 mg + Chlorpheniramine 2 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Cifran 500 | Ciprofloxacin 500 mg | Tablet | Immediate release | Sun Pharmaceutical | in-cat-2026-02 |
| Cipcal 500 | Elemental Calcium 500 mg + Vitamin D3 250 IU | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Ciplox 500 | Ciprofloxacin 500 mg | Tablet | Immediate release | Cipla Ltd | in-rx-2026-01 |
| Ciplox Eye/Ear Drops | Ciprofloxacin 0.3% w/v | Drops | Ophthalmic / Otic | Cipla Ltd | in-cat-2026-02 |
| Clavam 625 | Amoxicillin 500 mg + Clavulanic Acid 125 mg | Tablet | Immediate release | Alkem Laboratories | in-cat-2026-02 |
| Clopicard AP 75 | Clopidogrel 75 mg + Aspirin 75 mg | Capsule | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Clopitab-A 75 | Clopidogrel 75 mg + Aspirin 75 mg | Capsule | Immediate release | Lupin Ltd | in-cat-2026-02 |
| Combiflam | Ibuprofen 400 mg + Paracetamol 325 mg | Tablet | Immediate release | Sanofi India | in-otc-2026-01 |
| Corex DX | Dextromethorphan 10 mg + Chlorpheniramine 4 mg | Syrup | Syrup | Pfizer Ltd India | [labeling.pfizer.com](<https://labeling.pfizer.com/ShowLabeling.aspx?id=14886>) |
| Cosart 50 | Losartan 50 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Covance 50 | Losartan 50 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Crocin 650 | Paracetamol 650 mg | Tablet | Immediate release | Haleon / GlaxoSmithKline | in-cat-2026-02 |
| Crocin Advance 500 | Paracetamol 500 mg | Tablet | Fast release | Haleon / GlaxoSmithKline Consumer | in-otc-2026-01 |
| D Well AQ | Cholecalciferol (Vitamin D3) 60000 IU | Capsule | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| D-Rise 60K | Cholecalciferol (Vitamin D3) 60000 IU | Capsule | Soft gelatin | USV Pvt Ltd | in-cat-2026-02 |
| Deplatt-A 75 | Clopidogrel 75 mg + Aspirin 75 mg | Capsule | Immediate release | Torrent Pharmaceuticals | in-cat-2026-02 |
| Deriphyllin | Etofylline 77 mg + Theophylline 23 mg | Tablet | Immediate release | Zydus Lifesciences | in-cat-2026-02 |
| Digene | Dried Aluminium Hydroxide 300 mg + Simethicone 25 mg | Tablet | Immediate release | Abbott India | in-otc-2026-01 |
| Disprin | Aspirin 325 mg | Tablet | Dispersible | Reckitt Benckiser | in-cat-2026-02 |
| Dolima D3 | Cholecalciferol (Vitamin D3) 60000 IU | Capsule | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Dolo 500 | Paracetamol 500 mg | Tablet | Immediate release | Micro Labs Ltd | in-cat-2026-12 |
| Dolo 650 | Paracetamol 650 mg | Tablet | Immediate release | Micro Labs Ltd | in-otc-2026-01 |
| Dolokind 100 | Aceclofenac 100 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/dolokind-tablet>) |
| Dolokind Plus | Aceclofenac 100 mg + Paracetamol 325 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [mankindpharma.com](<https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf>) |
| Dolokind-MR | Aceclofenac 100 mg + Paracetamol 325 mg + Chlorzoxazone 250 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [mankindpharma.com](<https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf>) |
| Domstal 10 | Domperidone 10 mg | Tablet | Immediate release | Torrent Pharmaceuticals | in-cat-2026-02 |
| Doxy-1 L-DR | Doxycycline 100 mg | Capsule | Delayed release | USV Pvt Ltd | in-cat-2026-02 |
| Drotin-DS | Drotaverine 80 mg | Tablet | Immediate release | Walter Bushnell | in-cat-2026-02 |
| Dulcoflex 5 | Bisacodyl 5 mg | Tablet | Enteric coated | Sanofi India | in-cat-2026-02 |
| Dynapar 50 | Diclofenac Sodium 50 mg | Tablet | Immediate release | Troikaa Pharmaceuticals | in-cat-2026-02 |
| Ecosprin 75 | Aspirin 75 mg | Tablet | Delayed release | USV Pvt Ltd | in-rx-2026-01 |
| Eldoper | Loperamide 2 mg | Capsule | Immediate release | Micro Labs Ltd | in-cat-2026-02 |
| Electral ORS | Oral Rehydration Salts 21.8 g | Sachet | Powder for solution | FDC Ltd | in-otc-2026-01 |
| Eltroxin 50 | Levothyroxine 50 mcg | Tablet | Immediate release | GlaxoSmithKline Pharmaceuticals Ltd | in-cat-2026-12 |
| Eltroxin 100 | Levothyroxine 100 mcg | Tablet | Immediate release | GlaxoSmithKline | in-cat-2026-02 |
| Eno Fruit Salt | Sodium Bicarbonate 2.91 g + Citric Acid 2.18 g | Powder | Effervescent | Haleon / GlaxoSmithKline | in-cat-2026-02 |
| Febrinil 500 | Paracetamol 500 mg | Tablet | Immediate release | Medley Pharmaceuticals | in-cat-2026-02 |
| Flagyl 400 | Metronidazole 400 mg | Tablet | Immediate release | Abbott India | in-cat-2026-02 |
| Flexon | Ibuprofen 400 mg + Paracetamol 325 mg | Tablet | Immediate release | Aristo Pharmaceuticals | in-cat-2026-02 |
| Forcan 150 | Fluconazole 150 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Gelusil MPS | Dried Aluminium Hydroxide 300 mg + Simethicone 25 mg | Tablet | Chewable | Pfizer Ltd | in-cat-2026-02 |
| Gemcal | Elemental Calcium 500 mg + Vitamin D3 250 IU | Tablet | Immediate release | Alkem Laboratories | in-cat-2026-02 |
| Glimestar 1 | Glimepiride 1 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/glimestar-1mg-tablet>) |
| Glycomet 500 | Metformin 500 mg | Tablet | Immediate release | USV Private Limited | in-cat-2026-12 |
| Glycomet 850 | Metformin 850 mg | Tablet | Immediate release | USV Pvt Ltd | in-rx-2026-01 |
| Glycomet-GP 2 | Glimepiride 2 mg + Metformin 500 mg | Tablet | Sustained release | USV Pvt Ltd | in-cat-2026-02 |
| Grilinctus | Dextromethorphan 5 mg + Chlorpheniramine 2.5 mg + Guaifenesin 50 mg + Ammonium Chloride 60 mg | Syrup | Syrup | Franco-Indian Pharmaceuticals Pvt Ltd | [francoindian.com](<https://www.francoindian.com/products/grilinctus.htm>) |
| Grilinctus-BM | Bromhexine 8 mg + Terbutaline 2.5 mg | Syrup | Syrup | Franco-Indian Pharmaceuticals Pvt Ltd | [ijcp.in](<https://ijcp.in/Admin/CMS/PDF/8.CaseReport_IJCPJan2023.pdf>) |
| Grilinctus-DX | Dextromethorphan 10 mg + Chlorpheniramine 2 mg | Syrup | Syrup | Franco-Indian Pharmaceuticals Pvt Ltd | [1mg.com](<https://www.1mg.com/drugs/grilinctus-dx-syrup-334852>) |
| Grilinctus-LS | Ambroxol 30 mg + Guaifenesin 50 mg + Levosalbutamol 1 mg | Syrup | Syrup | Franco-Indian Pharmaceuticals Pvt Ltd | [ijcp.in](<https://ijcp.in/Admin/CMS/PDF/8.CaseReport_IJCPJan2023.pdf>) |
| Hifenac-P | Aceclofenac 100 mg + Paracetamol 325 mg | Tablet | Immediate release | Intas Pharmaceuticals | in-cat-2026-02 |
| Huminsulin R 100 IU/ml | Human insulin 100 IU/ml | Injection | Solution for injection | Eli Lilly and Company India Pvt Ltd | in-cat-2026-12 |
| IBUgesic 400 | Ibuprofen 400 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-12 |
| Ibugesic Plus | Ibuprofen 400 mg + Paracetamol 325 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Janumet 50/500 | Sitagliptin 50 mg + Metformin 500 mg | Tablet | Immediate release | MSD Pharmaceuticals | in-cat-2026-02 |
| Lasix 40 | Furosemide 40 mg | Tablet | Immediate release | Sanofi India | in-cat-2026-02 |
| Limcee 500 | Ascorbic Acid (Vitamin C) 500 mg | Tablet | Immediate release | Abbott India | in-otc-2026-01 |
| Losar 50 | Losartan 50 mg | Tablet | Immediate release | Torrent Pharmaceuticals Ltd | in-cat-2026-12 |
| Lumia 60K | Cholecalciferol (Vitamin D3) 60000 IU | Capsule | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Mahacef 200 | Cefixime 200 mg | Tablet | Immediate release | Mankind Pharma | in-cat-2026-02 |
| Mahacef-OZ New | Ofloxacin 200 mg + Ornidazole 500 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/mahacef-oz-new-tablet-10-s>) |
| Mefkind-Spas | Mefenamic Acid 250 mg + Dicyclomine 10 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/mefkind-spas-tablet>) |
| Meftal-Spas | Mefenamic Acid 250 mg + Dicyclomine 10 mg | Tablet | Immediate release | Blue Cross Laboratories | in-cat-2026-02 |
| Metatime 500 | Metformin 500 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/metatime-500mg-tablet>) |
| Metolar XR 50 | Metoprolol Succinate 50 mg | Tablet | Extended release | Cipla Ltd | in-cat-2026-02 |
| Metrogyl 400 | Metronidazole 400 mg | Tablet | Immediate release | J.B. Chemicals | in-cat-2026-02 |
| Montair LC | Montelukast 10 mg + Levocetirizine 5 mg | Tablet | Immediate release | Cipla Ltd | in-rx-2026-01 |
| Montek LC | Montelukast 10 mg + Levocetirizine 5 mg | Tablet | Immediate release | Sun Pharmaceutical | in-cat-2026-02 |
| Moxikind-CV 625 | Amoxicillin 500 mg + Clavulanic Acid 125 mg | Tablet | Immediate release | Mankind Pharma | in-rx-2026-01 |
| Naxdom 250 | Naproxen 250 mg + Domperidone 10 mg | Tablet | Check pack | Check the manufacturer on the strip | [1mg.com](<https://www.1mg.com/drugs/naxdom-250-tablet-675808>) |
| Naxdom 500 | Naproxen 500 mg + Domperidone 10 mg | Tablet | Check pack | Check the manufacturer on the strip | [1mg.com](<https://www.1mg.com/drugs/naxdom-500-tablet-677272>) |
| Neurobion Forte | Thiamine (B1) 10 mg + Pyridoxine (B6) 3 mg + Cyanocobalamin (B12) 15 mcg | Tablet | Immediate release | Procter & Gamble Health | in-cat-2026-02 |
| Nexpro 40 | Esomeprazole 40 mg | Tablet | Gastro-resistant | Torrent Pharmaceuticals | in-cat-2026-02 |
| Nimulid 100 | Nimesulide 100 mg | Tablet | Immediate release | Panacea Biotec | in-cat-2026-02 |
| Nise 100 | Nimesulide 100 mg | Tablet | Immediate release | Dr. Reddy's Laboratories | in-cat-2026-02 |
| Norflox-TZ | Norfloxacin 400 mg + Tinidazole 600 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| OCid 20 | Omeprazole 20 mg | Capsule | Delayed release | Zydus Cadila | in-cat-2026-12 |
| Oflox-OZ | Ofloxacin 200 mg + Ornidazole 500 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Okacet / Cetirizine 10 | Cetirizine 10 mg | Tablet | Immediate release | Cipla Ltd | in-otc-2026-01 |
| Okacet 10 | Cetirizine 10 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Omee 20 | Omeprazole 20 mg | Capsule | Delayed release | Alkem Laboratories | in-cat-2026-02 |
| Omez 20 | Omeprazole 20 mg | Capsule | Delayed release | Dr. Reddy's Laboratories | in-otc-2026-01 |
| Ondem 4 | Ondansetron 4 mg | Tablet | Orally disintegrating | Alkem Laboratories | in-cat-2026-02 |
| Orofer-XT | Ferrous Ascorbate 100 mg + Folic Acid 1.5 mg | Tablet | Immediate release | Emcure Pharmaceuticals | in-cat-2026-02 |
| P-650 | Paracetamol 650 mg | Tablet | Immediate release | Apex Laboratories | in-cat-2026-02 |
| Pacimol 500 | Paracetamol 500 mg | Tablet | Immediate release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Pacimol 650 | Paracetamol 650 mg | Tablet | Immediate release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Pan 40 | Pantoprazole 40 mg | Tablet | Delayed release | Alkem Laboratories | in-rx-2026-01 |
| Pan-D | Pantoprazole 40 mg + Domperidone 30 mg | Capsule | Modified release | Alkem Laboratories | in-rx-2026-01 |
| Pantakind 40 | Pantoprazole 40 mg | Tablet | Delayed release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/pantakind-40mg-tablet-15s>) |
| Pantakind-DSR | Pantoprazole 40 mg + Domperidone 30 mg | Capsule | Delayed release | Mankind Pharma Pvt Ltd | [mankindpharma.com](<https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf>) |
| Pantocid 40 | Pantoprazole 40 mg | Tablet | Delayed release | Sun Pharmaceutical | in-rx-2026-01 |
| Pantocid D SR | Pantoprazole 40 mg + Domperidone 30 mg | Capsule | Sustained release | Sun Pharmaceutical | in-cat-2026-02 |
| Pantop 40 | Pantoprazole 40 mg | Tablet | Gastro-resistant | Aristo Pharmaceuticals | in-cat-2026-02 |
| Pantop-D SR | Pantoprazole 40 mg + Domperidone 30 mg | Capsule | Sustained release | Aristo Pharmaceuticals | in-cat-2026-02 |
| Pantosec 40 | Pantoprazole 40 mg | Tablet | Gastro-resistant | Cipla Ltd | in-cat-2026-02 |
| ParaCIP 500 | Paracetamol 500 mg | Tablet | Immediate release | Cipla Ltd | in-cat-2026-12 |
| Prolyte ORS | Oral Rehydration Salts 21.8 g | Sachet | Powder for oral solution | Cipla Ltd | in-cat-2026-02 |
| Rabicip-D | Rabeprazole 20 mg + Domperidone 30 mg | Capsule | Sustained release | Cipla Ltd | in-cat-2026-02 |
| Rantac 150 | Ranitidine 150 mg | Tablet | Immediate release | J.B. Chemicals | in-cat-2026-02 |
| Razo-D | Rabeprazole 20 mg + Domperidone 30 mg | Capsule | Sustained release | Dr. Reddy's Laboratories | in-cat-2026-02 |
| Repace 50 | Losartan 50 mg | Tablet | Immediate release | Sun Pharmaceutical Industries Ltd | in-cat-2026-12 |
| Roko | Loperamide 2 mg | Capsule | Immediate release | Cipla Ltd | in-cat-2026-02 |
| Rosugard 10 | Rosuvastatin 10 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Rosuvas 10 | Rosuvastatin 10 mg | Tablet | Immediate release | Sun Pharmaceutical | in-cat-2026-02 |
| Rozavel 10 | Rosuvastatin 10 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Saridon | Paracetamol 500 mg + Caffeine 50 mg + Propyphenazone 150 mg | Tablet | Immediate release | Bayer Pharmaceuticals | in-cat-2026-02 |
| Shelcal 500 | Elemental Calcium 500 mg + Vitamin D3 250 IU | Tablet | Immediate release | Torrent Pharmaceuticals | in-otc-2026-01 |
| Sinarest New | Paracetamol 500 mg + Phenylephrine 10 mg + Chlorpheniramine 2 mg | Tablet | Immediate release | Centaur Pharmaceuticals | in-otc-2026-01 |
| Soframycin Skin Cream | Framycetin 1% w/w | Cream | Topical | Sanofi India | in-cat-2026-02 |
| Stamlo 5 | Amlodipine 5 mg | Tablet | Immediate release | Dr. Reddy's Laboratories | in-cat-2026-02 |
| Storvas 10 | Atorvastatin 10 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Sumo L 650 | Paracetamol 650 mg | Tablet | Immediate release | Alkem Laboratories | in-cat-2026-02 |
| Supradyn Daily | Multivitamins Standard + Zinc 22.5 mg | Tablet | Immediate release | Bayer Pharmaceuticals | in-cat-2026-02 |
| Taxim-O 200 | Cefixime 200 mg | Tablet | Immediate release | Alkem Laboratories | in-cat-2026-02 |
| Teczine 5 | Levocetirizine 5 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Telartan 40 | Telmisartan 40 mg | Tablet | Immediate release | Check the manufacturer on the strip | in-cat-2026-12 |
| Teleact 40 | Telmisartan 40 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Telekast-L | Montelukast 10 mg + Levocetirizine 5 mg | Tablet | Immediate release | Lupin Ltd | in-cat-2026-02 |
| Telgard 40 | Telmisartan 40 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Telgard H | Telmisartan 40 mg + Hydrochlorothiazide 12.5 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Telma 40 | Telmisartan 40 mg | Tablet | Immediate release | Glenmark Pharmaceuticals | in-rx-2026-01 |
| Telma-H | Telmisartan 40 mg + Hydrochlorothiazide 12.5 mg | Tablet | Immediate release | Glenmark Pharmaceuticals | in-cat-2026-02 |
| Telmikind 40 | Telmisartan 40 mg | Tablet | Immediate release | Mankind Pharma | in-cat-2026-02 |
| Telsartan 40 | Telmisartan 40 mg | Tablet | Immediate release | Dr. Reddy's Laboratories Ltd | in-cat-2026-12 |
| Thyronorm 50 | Levothyroxine 50 mcg | Tablet | Immediate release | Abbott India | in-cat-2026-02 |
| Thyronorm 100 | Levothyroxine 100 mcg | Tablet | Immediate release | Abbott India Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/thyronorm-100mcg-tab-100-s>) |
| Thyrox 50 | Levothyroxine 50 mcg | Tablet | Immediate release | Macleods Pharmaceuticals Pvt Ltd | in-cat-2026-12 |
| Tigatel 40 | Telmisartan 40 mg | Tablet | Check pack | Sun Pharmaceutical Industries Ltd | [sunpharma.com](<https://sunpharma.com/india-products/>) |
| Uprise-D3 60K | Cholecalciferol (Vitamin D3) 60000 IU | Capsule | Check pack | Alkem Laboratories Ltd | [1mg.com](<https://www.1mg.com/drugs/918999>) |
| Vomikind-MD 4 | Ondansetron 4 mg | Tablet | Orally disintegrating | Mankind Pharma | in-cat-2026-02 |
| Voveran 50 GE | Diclofenac Sodium 50 mg | Tablet | Gastro-resistant | Novartis India | in-cat-2026-02 |
| Voveran SR 100 | Diclofenac Sodium 100 mg | Tablet | Sustained release | Novartis India | in-cat-2026-02 |
| Wikoryl | Paracetamol 500 mg + Phenylephrine 10 mg + Chlorpheniramine 2 mg | Tablet | Immediate release | Alembic Pharmaceuticals | in-cat-2026-02 |
| Xyzal 5 | Levocetirizine 5 mg | Tablet | Immediate release | UCB / Dr. Reddy's | in-cat-2026-02 |
| Zaart 50 | Losartan 50 mg | Tablet | Immediate release | Cipla Ltd | [cipla.com](<https://www.cipla.com/generic-product-list>) |
| Zady 500 | Azithromycin 500 mg | Tablet | Immediate release | Mankind Pharma Pvt Ltd | [apollopharmacy.in](<https://www.apollopharmacy.in/medicine/zady-500mg-tablet>) |
| Zenflox-OZ | Ofloxacin 200 mg + Ornidazole 500 mg | Tablet | Immediate release | Mankind Pharma | in-cat-2026-02 |
| Zentel 400 | Albendazole 400 mg | Tablet | Chewable | GlaxoSmithKline | in-cat-2026-02 |
| Zerodol | Aceclofenac 100 mg | Tablet | Immediate release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Zerodol-CR | Aceclofenac 200 mg | Tablet | Controlled release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Zerodol-MR | Aceclofenac 100 mg + Paracetamol 325 mg + Chlorzoxazone 250 mg | Tablet | Immediate release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Zerodol-P | Aceclofenac 100 mg + Paracetamol 325 mg | Tablet | Immediate release | Ipca Laboratories | in-rx-2026-01 |
| Zerodol-SP | Aceclofenac 100 mg + Paracetamol 325 mg + Serratiopeptidase 15 mg | Tablet | Immediate release | Ipca Laboratories | in-rx-2026-01 |
| Zerodol-TH4 | Aceclofenac 100 mg + Thiocolchicoside 4 mg | Tablet | Immediate release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Zerodol-TH8 | Aceclofenac 100 mg + Thiocolchicoside 8 mg | Tablet | Immediate release | Ipca Laboratories Ltd | in-cat-2026-02 |
| Zifi 200 | Cefixime 200 mg | Tablet | Immediate release | FDC Ltd | in-cat-2026-02 |
| Zincovit | Multivitamins Standard + Zinc 22.5 mg | Tablet | Immediate release | Apex Laboratories | in-cat-2026-02 |
| Zinetac 150 | Ranitidine 150 mg | Tablet | Immediate release | GlaxoSmithKline | in-cat-2026-02 |
| Zocon 150 | Fluconazole 150 mg | Tablet | Immediate release | FDC Ltd | in-cat-2026-02 |

</details>

<!-- catalogue:end -->
