import type { IncomingMessage, ServerResponse } from "node:http";
import { handleRequest } from "../apps/api/src/server.js";

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return handleRequest(req, res);
}
