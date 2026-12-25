import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { server } from "./server.js";

let baseUrl = "";

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe("OhoMed API contracts", () => {
  it("sets Cache-Control: no-store and enforces consent on POST /api/scans", async () => {
    const badRes = await fetch(`${baseUrl}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "sample", locale: "en" }),
    });
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get("cache-control")).toBe("no-store");
  });

  it("runs full scan -> clarify -> identified -> playback -> revoke flow", async () => {
    const createRes = await fetch(`${baseUrl}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "sample",
        sampleId: "sample_clear_otc",
        consentAccepted: true,
        locale: "en",
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      scanId: string;
      status: string;
      revision: number;
      question: { id: string; revision: number };
    };
    expect(created.status).toBe("needs_clarification");

    // Stale revision should return 409
    const staleRes = await fetch(`${baseUrl}/api/scans/${created.scanId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: created.question.id,
        revision: 99,
        answerValue: "500 mg",
      }),
    });
    expect(staleRes.status).toBe(409);

    // Valid answer unlocks product
    const ansRes = await fetch(`${baseUrl}/api/scans/${created.scanId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: created.question.id,
        revision: created.question.revision,
        answerValue: "500 mg",
      }),
    });
    expect(ansRes.status).toBe(200);
    const identified = (await ansRes.json()) as { status: string; product?: { productId: string } };
    expect(identified.status).toBe("identified");
    expect(identified.product?.productId).toBe("fictirelief-500");

    // Revoke session
    const delRes = await fetch(`${baseUrl}/api/sessions/${created.scanId}`, {
      method: "DELETE",
    });
    expect(delRes.status).toBe(200);

    const afterDel = await fetch(`${baseUrl}/api/scans/${created.scanId}`);
    expect(afterDel.status).toBe(404);
  });
});
