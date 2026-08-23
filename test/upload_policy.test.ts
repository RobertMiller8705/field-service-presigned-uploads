import { describe, expect, it } from "vitest";
import { decidePhotoUpload, uploadRequestSchema } from "../src/upload_policy.js";

const request = {
  workOrderId: "wo_4821",
  dispatchStatus: "on_site" as const,
  followUp: "repair" as const,
  fileName: "panel-before.jpg",
  contentType: "image/jpeg" as const,
  sizeBytes: 2_400_000,
};

describe("work-order photo policy", () => {
  it("scopes an on-site repair photo to its dispatch and follow-up", () => {
    const decision = decidePhotoUpload(uploadRequestSchema.parse(request));
    expect(decision.objectKey).toBe(
      "work-orders/wo_4821/on_site/repair/panel-before.jpg",
    );
    expect(decision.maxBytes).toBe(2_400_000);
  });

  it("rejects photos before technician travel starts", () => {
    expect(() => decidePhotoUpload({ ...request, dispatchStatus: "scheduled" })).toThrow(
      "must be en route",
    );
  });
});
