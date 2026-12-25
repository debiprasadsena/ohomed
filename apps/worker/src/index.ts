export interface WorkerJob {
  jobId: string;
  scanId: string;
  kind: "ocr_pack" | "ocr_prescription" | "translate_passages";
  deadlineMs: number;
  cancelled: boolean;
}

/**
 * Prototype worker entrypoint.
 * Will poll PostgreSQL jobs and private temporary object storage for
 * Sarvam Document AI & translation tasks in Days 2-3.
 */
export async function processJob(job: WorkerJob): Promise<{ status: "cancelled" | "completed" }> {
  if (job.cancelled || Date.now() > job.deadlineMs) {
    return { status: "cancelled" };
  }
  return { status: "completed" };
}

if (process.env.NODE_ENV !== "test") {
  console.log("OhoMed worker ready (prototype standby — no external queue configured).");
}
