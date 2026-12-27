import { readGtin } from "@ohomed/contracts";

type Detector = new () => { detect(image: HTMLImageElement): Promise<{rawValue:string}[]> };

export async function detectGtin(url: string): Promise<string | undefined> {
  const Barcode = (window as Window & {BarcodeDetector?: Detector}).BarcodeDetector;
  if (!Barcode || !url.startsWith("data:image/")) return;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const hits = await new Barcode().detect(image);
    const codes = new Set(hits.map(hit => readGtin(hit.rawValue)).filter(Boolean));
    if (codes.size === 1) return [...codes][0];
  } catch {
    // Optional browser capability. The printed label remains mandatory.
  }
}
