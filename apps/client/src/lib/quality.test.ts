import { expect, it } from "vitest";
import { readGtin } from "@ohomed/contracts";
import { hasGlare, hasWrittenPage, pageEdges, printRegion, writingDetail } from "./quality";

it("only straightens a page with two consistent, fully visible edges",()=>{
  const frame=new Float32Array(160*160).fill(65);
  for(let y=12;y<148;y++) {
    const inset=Math.round((y-12)/16);
    frame.fill(220,y*160+20+inset,y*160+140-inset);
  }
  expect(pageEdges(frame,160)?.first.left).toBe(20);
  frame.fill(220,80*160,80*160+30);
  expect(pageEdges(frame,160)).toBeUndefined();
  expect(pageEdges(frame.fill(255),160)).toBeUndefined();
});

it("prefers sharp writing over a sharp letterhead or a hand at the edge", () => {
  const page = new Uint8Array(120*144).fill(205);
  for (let y=0;y<144;y++) for (let x=0;x<120;x++) {
    if (y<25 || x<12) page[y*120+x] = x%2 ? 20 : 220;
  }
  expect(writingDetail(page,120)).toBe(0);
  for (let y=40;y<120;y+=12) page.fill(190,y*120+30,y*120+90);
  const faint = writingDetail(page,120);
  expect(faint).toBeGreaterThan(0);
  for (let y=40;y<120;y+=12) page.fill(95,y*120+30,y*120+90);
  expect(writingDetail(page,120)).toBeGreaterThan(faint);
});

it("flags a clipped patch but allows normal lighting and white backgrounds", () => {
  const pixels = new Uint8ClampedArray(64*64*4).fill(180);
  expect(hasGlare(pixels,64)).toBe(false);
  pixels.fill(255,0,64*8*4);
  expect(hasGlare(pixels,64)).toBe(true);
  expect(hasGlare(pixels.fill(255),64)).toBe(false);
});

it("retains only a checksum-valid product code from GS1 or retail symbols", () => {
  expect(readGtin("4006381333931")).toBe("04006381333931");
  expect(readGtin("(01)04006381333931(21)PRIVATE")).toBe("04006381333931");
  expect(readGtin("https://example.org/01/04006381333931/21/PRIVATE")).toBe("04006381333931");
  expect(readGtin("4006381333932")).toBeUndefined();
  expect(readGtin("https://example.org/other")).toBeUndefined();
});

it("finds a small stable printed region when the background moves", () => {
  const make = (shade: number) => {
    const image = new Uint8Array(120*144).fill(shade);
    for (let y=32; y<64; y++) for (let x=36; x<68; x++) {
      image[y*120+x] = x%5 === 0 && y%8 < 5 ? 25 : 220;
    }
    return image;
  };
  expect(printRegion(make(25),120,make(190))).toEqual({printed:true,stable:true,changed:false});
  expect(printRegion(new Uint8Array(120*144).fill(100),120).printed).toBe(false);
});

it("detects a new label even with stationary print elsewhere", () => {
  const before = new Uint8Array(120*144).fill(225);
  for (let y=30; y<54; y++) for (let x=4; x<36; x+=4) before[y*120+x] = 20;
  const after = before.slice();
  for (let y=90; y<110; y++) for (let x=68; x<100; x+=4) after[y*120+x] = 20;
  expect(printRegion(after,120,before)).toEqual({printed:true,stable:true,changed:true});
  expect(printRegion(after,120,after).changed).toBe(false);
});

it("requires writing on a page, including when a face is also detected", () => {
  const pixels = new Uint8ClampedArray(120*144*4);
  for (let i=0; i<pixels.length; i+=4) pixels.set([215,168,130,255],i);
  const ink = () => {
    for (const line of [39,55,72]) for (let y=line; y<line+4; y++) {
      for (let x=30; x<91; x+=5) pixels.set([25,25,25,255],(y*120+x)*4);
    }
  };
  ink();
  expect(hasWrittenPage(pixels,120)).toBe(false);
  for (let y=25; y<113; y++) pixels.fill(212,(y*120+24)*4,(y*120+96)*4);
  expect(hasWrittenPage(pixels,120)).toBe(false);
  ink();
  expect(hasWrittenPage(pixels,120,true)).toBe(true);
});
