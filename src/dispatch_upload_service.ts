import { createServer, type ServerResponse } from "node:http";
import { ZodError } from "zod";
import { InfraiError, infrai } from "./infrai_storage.js";
import { decidePhotoUpload, uploadRequestSchema } from "./upload_policy.js";
import { PHOTO_BUCKET } from "./setup_bucket.js";

const port = Number(process.env.PORT ?? 3000);

function json(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/work-orders/photo-upload") {
    json(response, 404, { error: "Route not found" });
    return;
  }

  try {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const input = uploadRequestSchema.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    const decision = decidePhotoUpload(input);
    const signed = await infrai.storage.object.presign(PHOTO_BUCKET, decision.objectKey, {
      op: "put",
      expires_seconds: 600,
      content_type: decision.contentType,
      max_bytes: decision.maxBytes,
      idempotency_key: decision.idempotencyKey,
    });
    json(response, 200, {
      uploadUrl: signed.url,
      method: "PUT",
      objectKey: decision.objectKey,
      nextStatus: "photo_pending_upload",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      json(response, 400, { error: "Invalid upload request", issues: error.issues });
    } else if (error instanceof InfraiError) {
      json(response, error.status >= 400 && error.status < 500 ? error.status : 502, {
        error: error.code,
        message: error.message,
      });
    } else {
      json(response, 409, { error: error instanceof Error ? error.message : "Upload rejected" });
    }
  }
}).listen(port, () => console.log(`Upload signer listening on http://localhost:${port}`));
