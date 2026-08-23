import { z } from "zod";

export const uploadRequestSchema = z.object({
  workOrderId: z.string().regex(/^wo_[a-zA-Z0-9-]{3,40}$/),
  dispatchStatus: z.enum(["scheduled", "en_route", "on_site", "completed"]),
  followUp: z.enum(["arrival", "diagnostic", "repair", "completion"]),
  fileName: z.string().min(1).max(120).regex(/^[a-zA-Z0-9._-]+$/),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().positive().max(10_000_000),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;

export type UploadDecision = {
  objectKey: string;
  contentType: UploadRequest["contentType"];
  maxBytes: number;
  idempotencyKey: string;
};

export function decidePhotoUpload(input: UploadRequest): UploadDecision {
  if (input.dispatchStatus === "scheduled") {
    throw new Error("A technician must be en route before attaching work-order photos");
  }
  const objectKey = [
    "work-orders",
    input.workOrderId,
    input.dispatchStatus,
    input.followUp,
    input.fileName,
  ].join("/");
  return {
    objectKey,
    contentType: input.contentType,
    maxBytes: input.sizeBytes,
    idempotencyKey: `photo:${input.workOrderId}:${input.followUp}:${input.fileName}`,
  };
}
