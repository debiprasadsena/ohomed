// Fit the long paper edges only when both are visible against a darker
// surface. Don't straighten a table, a shadow or a page touching the frame.
export function pageEdges(luma:Float32Array,width:number) {
  const height=luma.length/width;
  const rows:{y:number;left:number;right:number}[]=[];
  for(let y=0;y<height;y++) {
    let left=width,right=-1,count=0;
    for(let x=0;x<width;x++) {
      const value=luma[y*width+x]!;
      if(value<170) continue;
      left=Math.min(left,x);right=x;count++;
    }
    if(right-left<width*.42) continue;
    if(left<4 || right>=width-4 || count<(right-left)*.68 ||
       luma[y*width+left-4]!>120 || luma[y*width+right+4]!>120) return;
    rows.push({y,left,right});
  }
  if(rows.length<height*.52) return;
  const first=rows[0]!,last=rows[rows.length-1]!;
  if(first.y<3 || last.y>=height-3 || last.y-first.y+1!==rows.length) return;
  const dl=last.left-first.left,dr=last.right-first.right;
  const shift=Math.max(Math.abs(dl),Math.abs(dr));
  if(shift<3 || shift>width*.12) return;
  for(const row of rows) {
    const t=(row.y-first.y)/(last.y-first.y);
    if(Math.abs(row.left-first.left-t*dl)>2 || Math.abs(row.right-first.right-t*dr)>2) return;
  }
  return {first,last};
}

// Count clusters of clipped pixels, rather than rejecting a bright background.
export function hasGlare(pixels: Uint8ClampedArray, width: number) {
  const height = pixels.length / (4 * width);
  let bright = 0;
  let blocks = 0;
  for (let y = 0; y + 8 <= height; y += 8) {
    for (let x = 0; x + 8 <= width; x += 8) {
      let clipped = 0;
      for (let j = y; j < y + 8; j++) {
        for (let i = x; i < x + 8; i++) {
          const p = (j * width + i) * 4;
          if (pixels[p]! >= 250 && pixels[p+1]! >= 250 && pixels[p+2]! >= 250) clipped++;
        }
      }
      if (clipped > 50) bright++;
      blocks++;
    }
  }
  return bright > blocks * 0.06 && bright < blocks * 0.6;
}

// Optional on-device check. A large face alone is a framing signal, never a veto.
// No identification, face crops or landmarks are kept.
export function createPortraitCheck() {
  type Detector = {detect(input: HTMLCanvasElement): Promise<{boundingBox: DOMRectReadOnly}[]>};
  const Detector = (window as Window & {FaceDetector?: new () => Detector}).FaceDetector;
  if (!Detector) return;
  try {
    const detector = new Detector();
    return async (frame: HTMLCanvasElement) => {
      const faces = await detector.detect(frame);
      return faces.some(({boundingBox: box}) =>
        box.width >= frame.width * .42 && box.height >= frame.height * .4 &&
        Math.abs(box.x + box.width/2 - frame.width/2) < frame.width * .25 &&
        Math.abs(box.y + box.height/2 - frame.height/2) < frame.height * .3);
    };
  } catch { return; }
}

// Look for nearby rows of contrasting strokes, rather than averaging the
// entire frame. Keep the full guide crop for OCR so edge text isn't lost.
export function printRegion(luma: Uint8Array, width: number, previous?: Uint8Array | null) {
  const height = luma.length / width;
  let printed = false;
  let stable = false;
  let changed = false;
  for (let y = 6; y + 24 <= height; y += 12) {
    for (let x = 4; x + 32 <= width; x += 16) {
      let rows = 0, delta = 0, changedRows = 0;
      for (let dy = 0; dy < 24; dy++) {
        const offset = (y + dy) * width + x;
        let dark = false, strokes = 0, newStrokes = 0, rowDelta = 0;
        for (let dx = 0; dx < 32; dx++) {
          const i = offset + dx;
          const edge = luma[i]! - luma[i-1]!;
          if (edge < -32) dark = true;
          if (dark && edge > 32) {
            strokes++;
            dark = false;
            if (previous && previous[i]! - previous[i-1]! < 16) newStrokes++;
          }
          if (previous) rowDelta += Math.abs(luma[i]! - previous[i]!);
        }
        if (strokes >= 3) {
          rows++;
          delta += rowDelta;
          if (newStrokes >= 3) changedRows++;
        }
      }
      if (rows >= 5) {
        printed = true;
        if (changedRows >= 5) changed = true;
        if (previous && delta / (32 * rows) < 10) stable = true;
      }
    }
  }
  return {printed, stable, changed};
}

// Look for separate lines of narrow ink strokes on a continuous light surface.
// A face or a single high-contrast edge alone is insufficient. This is only
// a framing check. The server still verifies prescription evidence.
// Score the central writing area, ignoring the heading, outer edges and isolated strong borders.
export function writingDetail(luma: Uint8Array, width: number) {
  const height = luma.length / width;
  let score = 0;
  for (let y = Math.ceil(height*.22); y < Math.floor(height*.9); y++) {
    for (let x = Math.ceil(width*.15); x < Math.floor(width*.85); x++) {
      const i = y*width + x;
      const contrast = 4*luma[i]! - luma[i-1]! - luma[i+1]! - luma[i-width]! - luma[i+width]!;
      score += Math.min(80, Math.abs(contrast));
    }
  }
  return score;
}

export function hasWrittenPage(pixels: Uint8ClampedArray, width: number, portrait = false) {
  const height = pixels.length / (4 * width);
  const span = Math.floor(width * 0.5);
  for (const x of [0.25, 0.08, 0.42].map(f => Math.floor(width * f))) {
    let paperRows = 0, bands = 0, inkRows = 0, lastInk = -10, gap = 0;
    for (let y = 0; y < height; y++) {
      let paper = 0, strokes = 0, dark = -1;
      for (let dx = 0; dx < span; dx++) {
        const i = ((y * width) + x + dx) * 4;
        const r = pixels[i]!, g = pixels[i+1]!, b = pixels[i+2]!;
        const low = Math.min(r,g,b);
        if (low >= 132 && Math.max(r,g,b) - low < 48) paper++;
        if (!dx) continue;
        const edge = g - pixels[i-3]!;
        if (edge < -26) dark = dx;
        if (edge > 26 && dark >= 0) {
          if (dx - dark <= 4) strokes++;
          dark = -1;
        }
      }
      if (paper < span * 0.55) {
        if (++gap > 4) { paperRows = bands = inkRows = 0; lastInk = -10; }
        continue;
      }
      gap = 0;
      paperRows++;
      if (strokes >= 4) {
        if (y - lastInk >= 3) bands++;
        inkRows++;
        lastInk = y;
      }
      if (paperRows >= height * 0.32 && bands >= (portrait ? 3 : 2) && inkRows >= 5) return true;
    }
  }
  return false;
}
